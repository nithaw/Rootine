"""Fitur jendela waktu. HARUS identik dengan web/focusModel.js (dijaga oleh tests/test_parity.py).

Masukan per frame (urutan sama dengan CSV): ear_l, ear_r, ear, mar, yaw, pitch, roll.
Roll sengaja tidak dipakai model: kepala miring bukan berarti mengantuk.
"""
import numpy as np

BASE = ["ear_l", "ear_r", "ear", "mar", "yaw", "pitch", "roll"]
LABELS = ["normal", "distraksi", "mengantuk"]

WINDOW_SEC = 10.0    # panjang riwayat yang dilihat model
MIN_SEC = 2.0        # prediksi pertama keluar setelah 2 detik data
TICK = 0.1           # frame dijarangkan ke 10 Hz agar hasil tidak tergantung FPS kamera
MIN_FRAMES = 12      # minimal frame berwajah di dalam jendela
CLOSED = 0.7         # rasio EAR terhadap kalibrasi; di bawah ini = mata tertutup

_Q = [0.1, 0.25, 0.5, 0.75, 0.9]
_SIGNALS = ["ear", "ear_min", "ear_max", "yaw", "abs_yaw", "pitch", "abs_pitch"]
FEATURE_NAMES = (
    [f"{s}_{k}" for s in _SIGNALS for k in ["mean", "std", "q10", "q25", "q50", "q75", "q90"]]
    + ["ear_frontal", "closed50", "closed65", "closed80", "both_closed60", "both_closed80",
       "turned10", "turned20", "turned35", "longest_closed", "blink_rate",
       "yaw_motion", "ear_motion", "pitch_motion", "mar_median"]
)


def normalize(arr, ref):
    """EAR dibagi nilai kalibrasi; fitur lain dikurangi nilai kalibrasi."""
    out = np.array(arr, dtype=float)
    out[:, :3] /= ref[:3]
    out[:, 3:] -= ref[3:]
    return out


def thin(t, arr):
    """Ambil paling banyak satu frame (yang pertama) per 0,1 detik."""
    if len(t) == 0:
        return t, arr
    _, idx = np.unique(np.floor(np.asarray(t) / TICK + 1e-9).astype(int), return_index=True)
    return t[idx], arr[idx]


def window_features(w):
    """w: (N, 7) frame ternormalisasi yang sudah dijarangkan -> vektor len(FEATURE_NAMES)."""
    ear, mar, yaw, pitch = w[:, 2], w[:, 3], w[:, 4], w[:, 5]
    emin, emax = np.minimum(w[:, 0], w[:, 1]), np.maximum(w[:, 0], w[:, 1])
    f = []
    for s in (ear, emin, emax, yaw, np.abs(yaw), pitch, np.abs(pitch)):
        f += [s.mean(), s.std(), *np.quantile(s, _Q)]
    frontal = np.abs(yaw) < 0.12      # EAR paling bisa dipercaya saat wajah menghadap kamera
    f.append(np.median(ear[frontal]) if frontal.sum() >= 5 else np.median(ear))
    f += [(ear < 0.5).mean(), (ear < 0.65).mean(), (ear < 0.8).mean(),
          (emax < 0.6).mean(), (emax < 0.8).mean()]
    f += [(np.abs(yaw) > k).mean() for k in (0.1, 0.2, 0.35)]
    closed = ear < CLOSED
    run = best = 0
    for c in closed:
        run = run + 1 if c else 0
        best = max(best, run)
    f += [best / len(closed), (np.diff(closed.astype(int)) == 1).mean(),
          np.abs(np.diff(yaw)).mean(), np.abs(np.diff(ear)).mean(), np.abs(np.diff(pitch)).mean(),
          np.median(mar)]
    return np.array(f)
