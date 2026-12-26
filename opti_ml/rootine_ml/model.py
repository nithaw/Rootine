"""Regresi logistik 3 kelas; disimpan sebagai JSON agar bisa dipakai Python maupun browser."""
import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from . import features as F


def make_model():
    return make_pipeline(StandardScaler(), LogisticRegression(C=0.05, max_iter=3000))


def to_dict(pipe, version, metrics):
    sc, lr = pipe[0], pipe[1]
    return {
        "version": version, "labels": F.LABELS, "base": F.BASE, "features": F.FEATURE_NAMES,
        "window_sec": F.WINDOW_SEC, "min_sec": F.MIN_SEC, "tick": F.TICK, "min_frames": F.MIN_FRAMES,
        "mean": sc.mean_.tolist(), "scale": sc.scale_.tolist(),
        "coef": lr.coef_.tolist(), "intercept": lr.intercept_.tolist(), "metrics": metrics,
    }


def predict_proba(model, X):
    """model: isi JSON. X: (N, fitur)."""
    z = (np.atleast_2d(X) - np.array(model["mean"])) / np.array(model["scale"])
    s = z @ np.array(model["coef"]).T + np.array(model["intercept"])
    e = np.exp(s - s.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)


def load(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)
