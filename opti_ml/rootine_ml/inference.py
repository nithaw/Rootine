"""Fungsi inference untuk server. Tanpa state: riwayat dikirim oleh klien."""
import numpy as np
from .features import MIN_FRAMES, MIN_SEC, WINDOW_SEC, normalize, thin, window_features
from .model import predict_proba

MIN_CALIB_FRAMES = 30


def calibrate(frames):
    """frames: (N, 7) saat pengguna duduk normal. Kembalikan (ref, ok, pesan)."""
    a = np.asarray(frames, dtype=float).reshape(-1, 7)
    if len(a) < MIN_CALIB_FRAMES:
        return None, False, "wajah kurang terdeteksi"
    ref = np.median(a, axis=0)
    if (ref[:3] <= 0).any():
        return None, False, "mata tidak terbaca"
    ear_cv, yaw_sd = a[:, 2].std() / ref[2], a[:, 4].std()
    ok = bool(ear_cv <= 0.20 and yaw_sd <= 0.05)
    return ref, ok, f"ear_cv={ear_cv:.2f} yaw_sd={yaw_sd:.3f}"


def predict(model, t, frames, ref):
    """t: detik (naik), frames: (N, 7) mentah, ref: hasil calibrate().

    status: normal | distraksi | mengantuk | mengumpulkan_data | wajah_tidak_terdeteksi
    """
    t = np.asarray(t, dtype=float)
    a = np.asarray(frames, dtype=float).reshape(-1, 7)
    if len(t) == 0:
        return {"status": "wajah_tidak_terdeteksi", "probabilities": None}
    keep = t > t[-1] - WINDOW_SEC
    t, a = thin(t[keep], a[keep])
    if t[-1] - t[0] < MIN_SEC - 0.2 or len(t) < MIN_FRAMES:
        return {"status": "mengumpulkan_data", "probabilities": None}
    p = predict_proba(model, window_features(normalize(a, np.asarray(ref, dtype=float))))[0]
    return {"status": model["labels"][int(p.argmax())],
            "probabilities": {k: round(float(v), 4) for k, v in zip(model["labels"], p)}}
