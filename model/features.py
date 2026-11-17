import numpy as np

WINDOW = 30   # frame per jendela untuk model scikit-learn (train.ipynb)
STRIDE = 5

SEQ_LEN = 60      # frame per jendela untuk model PyTorch (sekitar 2 detik di 30 FPS)
SEQ_STRIDE = 5

# urutan kolom CSV: 0 ear_l, 1 ear_r, 2 ear, 3 mar, 4 yaw, 5 pitch, 6 roll
BASE = ["ear_l", "ear_r", "ear", "mar", "yaw", "pitch", "roll"]
EYE_IDX = [0, 1, 2, 3]    # dipakai cabang mengantuk
POSE_IDX = [4, 5]         # dipakai cabang distraksi (roll sengaja tidak dipakai)

STATS = ["mean", "std", "min", "max"]
CLOSED_TH = 0.75    # EAR ternormalisasi di bawah ini dianggap mata tertutup

EYE_BASE = ["ear_l", "ear_r", "ear", "mar"]
EYE_NAMES = [f"{b}_{s}" for s in STATS for b in EYE_BASE] + ["perclos", "closed_run", "blink_rate"]
POSE_BASE = ["yaw", "pitch"]
POSE_NAMES = [f"{b}_{s}" for s in STATS for b in POSE_BASE] + ["abs_yaw_mean", "abs_pitch_mean"]

R_EYE = [33, 160, 158, 133, 153, 144]
L_EYE = [362, 385, 387, 263, 373, 380]


def _pt(lm, i, w, h):
    return np.array([lm[i].x * w, lm[i].y * h])


def _ear(lm, idx, w, h):
    p = [_pt(lm, i, w, h) for i in idx]
    return (np.linalg.norm(p[1] - p[5]) + np.linalg.norm(p[2] - p[4])) / (
        2 * np.linalg.norm(p[0] - p[3])
    )


def frame_features(lm, w, h):
    """7 fitur mentah satu frame: [ear_l, ear_r, ear, mar, yaw, pitch, roll]"""
    ear_r = _ear(lm, R_EYE, w, h)
    ear_l = _ear(lm, L_EYE, w, h)
    mar = np.linalg.norm(_pt(lm, 13, w, h) - _pt(lm, 14, w, h)) / np.linalg.norm(
        _pt(lm, 78, w, h) - _pt(lm, 308, w, h)
    )
    yaw = (lm[1].x - lm[234].x) / (lm[454].x - lm[234].x)
    pitch = (lm[1].y - lm[10].y) / (lm[152].y - lm[10].y)
    d = _pt(lm, 263, w, h) - _pt(lm, 33, w, h)
    roll = np.degrees(np.arctan2(d[1], d[0]))
    return np.array([ear_l, ear_r, (ear_l + ear_r) / 2, mar, yaw, pitch, roll])


def calib_ref(arr):
    """Nilai referensi 'duduk normal' = median tiap fitur. arr: (N, 7)"""
    return np.median(np.asarray(arr), axis=0)


def normalize(arr, ref):
    """EAR dibagi EAR normal; MAR/yaw/pitch/roll dikurangi nilai normal. arr: (N, 7)"""
    out = np.array(arr, dtype=float)
    out[:, :3] = out[:, :3] / ref[:3]
    out[:, 3:] = out[:, 3:] - ref[3:]
    return out


def _longest_run(mask):
    best = cur = 0
    for v in mask:
        cur = cur + 1 if v else 0
        best = max(best, cur)
    return best / len(mask)


def eye_features(arr):
    """Fitur mengantuk (scikit-learn): hanya mata dan mulut. arr (T, 7) ternormalisasi."""
    e = arr[:, [0, 1, 2, 3]]
    closed = arr[:, 2] < CLOSED_TH
    stats = np.concatenate([e.mean(0), e.std(0), e.min(0), e.max(0)])
    extra = [
        closed.mean(),
        _longest_run(closed),
        np.mean(np.diff(closed.astype(int)) == 1),
    ]
    return np.concatenate([stats, extra])


def pose_features(arr):
    """Fitur distraksi (scikit-learn): hanya yaw dan pitch."""
    p = arr[:, [4, 5]]
    stats = np.concatenate([p.mean(0), p.std(0), p.min(0), p.max(0)])
    extra = [np.abs(p[:, 0]).mean(), np.abs(p[:, 1]).mean()]
    return np.concatenate([stats, extra])


def combine(sleepy, distract):
    """sleepy, distract: array boolean. Mengantuk diprioritaskan."""
    out = np.full(len(sleepy), "normal", dtype=object)
    out[np.asarray(distract)] = "distraksi"
    out[np.asarray(sleepy)] = "mengantuk"
    return out

def valid_frame(f):
    """True jika 7 fitur mentah satu frame masuk akal. Batas ini perkiraan longgar; sesuaikan dengan data Anda."""
    f = np.asarray(f, dtype=float)
    if f.shape != (7,) or not np.all(np.isfinite(f)):
        return False
    ear_ok = np.all((f[:3] >= 0.05) & (f[:3] <= 0.60))
    return bool(ear_ok and 0.0 <= f[3] <= 2.0 and -0.5 <= f[4] <= 1.5
                and -0.5 <= f[5] <= 1.5 and abs(f[6]) <= 60)


def clean_df(d):
    """Urutkan menurut waktu, buang duplikat dan frame tidak valid. Kembalikan (df bersih, jumlah dibuang)."""
    n0 = len(d)
    d = d.sort_values("t").drop_duplicates("t").reset_index(drop=True)
    ok = np.array([valid_frame(v) for v in d[BASE].to_numpy(dtype=float)])
    return d[ok].reset_index(drop=True), n0 - int(ok.sum())