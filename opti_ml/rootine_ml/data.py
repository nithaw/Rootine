"""Muat rekaman CSV dan ubah menjadi jendela berlabel."""
from functools import lru_cache
from pathlib import Path
import zlib
import numpy as np
import pandas as pd
from .features import BASE, LABELS, MIN_FRAMES, MIN_SEC, WINDOW_SEC, normalize, thin, window_features

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
TRAIN_SESSIONS = ["sesi_ujicoba", "aceng_test_rtb", "11-16-2026_aceng_bli_1",
                  "Sesi1_Timothy", "Sesi2_Timothy", "Sesi3_Timothy_Lockin_DB", "sesi5_timothy_lockinmm",
                  "Sesi6_timothy_mainhp", "Sesi7_Timothy_distraksi", "sesi1_nitnit"]
HOLDOUT_SESSIONS = ["sesi1 mouri", "sesi1_megan"]
STEP_SEC = 0.5


def load_session(name):
    """Kembalikan (frame berlabel, ref kalibrasi).

    Rekaman lama tanpa kalibrasi memakai 10 detik pertama 'normal' sebagai kalibrasi, dan 10 detik
    itu DIBUANG dari data evaluasi supaya tidak bocor.
    """
    d = pd.read_csv(DATA / f"{name}.csv").sort_values("t").drop_duplicates("t")
    cal = d[d.label == "kalibrasi"]
    if len(cal) < 30:
        n = d[d.label == "normal"]
        cut = n.t.iloc[0] + 10
        cal = n[n.t < cut]
        d = d[~((d.label == "normal") & (d.t < cut))]
    # label lain (kalibrasi, atau "lirik" dari collector.html yang kelasnya belum diputuskan) dilewati
    d = d[d.label.isin([*LABELS, "miring"])].reset_index(drop=True)
    return d, cal[BASE].median().to_numpy()


def _jitter(ref, rng):
    r = ref.copy()
    r[:3] *= 1 + rng.normal(0, 0.08)
    r[3:6] += rng.normal(0, 0.02, 3)
    return r


def windows(name, window_sec=WINDOW_SEC, mirror=False, rng=None, keep_every=1):
    """Jendela tiap 0,5 detik. Satu jendela tidak pernah melewati batas label atau jeda > 1 detik.

    mirror: cerminkan wajah (augmentasi). rng: goyangkan kalibrasi (augmentasi).
    """
    d, ref = load_session(name)
    if rng is not None:
        ref = _jitter(ref, rng)
    seg = ((d.label != d.label.shift()) | (d.t.diff() > 1.0)).cumsum()
    X, y, raw = [], [], []
    for _, s in d.groupby(seg):
        s = s.iloc[::keep_every]
        a = normalize(s[BASE].to_numpy(), ref)
        if mirror:
            a = a[:, [1, 0, 2, 3, 4, 5, 6]] * np.array([1, 1, 1, 1, -1, 1, -1])
        t, a = thin(s.t.to_numpy(), a)
        lab = "normal" if s.label.iloc[0] == "miring" else s.label.iloc[0]
        for end in np.arange(t[0] + MIN_SEC, t[-1], STEP_SEC):
            i, j = np.searchsorted(t, [end - window_sec, end])
            if j - i >= MIN_FRAMES:
                X.append(window_features(a[i:j]))
                y.append(LABELS.index(lab))
                raw.append(s.label.iloc[0])
    return np.array(X), np.array(y), np.array(raw)


@lru_cache(maxsize=None)
def session_parts(name, augment=True, window_sec=WINDOW_SEC):
    """Jendela latih satu sesi (asli + cermin + cermin dengan kalibrasi digoyang), di-cache."""
    parts = [windows(name, window_sec)[:2]]
    if augment:
        rng = np.random.default_rng(zlib.crc32(name.encode()))   # acak tetap per sesi
        parts.append(windows(name, window_sec, mirror=True)[:2])
        parts.append(windows(name, window_sec, mirror=True, rng=rng)[:2])
    return np.vstack([p[0] for p in parts]), np.concatenate([p[1] for p in parts])


def train_set(names, augment=True, window_sec=WINDOW_SEC):
    """Gabungan jendela; augmentasi hanya untuk data latih."""
    parts = [session_parts(n, augment, window_sec) for n in names]
    return np.vstack([p[0] for p in parts]), np.concatenate([p[1] for p in parts])
