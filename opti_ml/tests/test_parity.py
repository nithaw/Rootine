import json, shutil, subprocess, sys
from pathlib import Path
from types import SimpleNamespace
import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from rootine_ml.data import load_session
from rootine_ml.features import BASE
from rootine_ml.inference import calibrate, predict
from rootine_ml.model import load

MODEL = load(ROOT / "models/focus_model.json")


def cases(n=40):
    rng = np.random.default_rng(1)
    out = []
    for s in ("sesi_ujicoba", "sesi1_megan"):
        d, ref = load_session(s)
        for i in rng.integers(0, len(d) - 320, n):
            q = d.iloc[i:i + 310]
            out.append({"t": q.t.tolist(), "frames": q[BASE].to_numpy().tolist(), "ref": ref.tolist()})
    return out


@pytest.mark.skipif(not shutil.which("node"), reason="butuh Node.js")
def test_js_equals_python():
    cs = cases()
    lm = np.random.default_rng(2).uniform(0.1, 0.9, (478, 2))
    inp = {"model": MODEL, "cases": cs, "landmarks": [{"x": x, "y": y} for x, y in lm]}
    r = subprocess.run(["node", str(ROOT / "tests/parity.mjs")], input=json.dumps(inp),
                       capture_output=True, text=True, check=True)
    js = json.loads(r.stdout)
    assert len({p["status"] for p in js["preds"]}) == 3 + any(p["probabilities"] is None for p in js["preds"])
    for c, j in zip(cs, js["preds"]):
        p = predict(MODEL, c["t"], c["frames"], c["ref"])
        assert p["status"] == j["status"]
        if p["probabilities"]:
            for k, v in p["probabilities"].items():
                assert abs(v - j["probabilities"][k]) < 2e-4
    assert np.allclose(js["calib"], calibrate(cs[0]["frames"])[0])
    assert js["live"]["status"] == js["preds"][0]["status"]
    assert js["gone"] == "wajah_tidak_terdeteksi"
    # rumus per frame sama dengan features.py yang dipakai saat merekam
    import importlib.util
    legacy = next(p for p in (ROOT / "features.py", ROOT / "legacy/features.py") if p.exists())
    spec = importlib.util.spec_from_file_location("legacy_features", legacy)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    assert np.allclose(js["frame"], m.frame_features([SimpleNamespace(x=x, y=y) for x, y in lm], 640, 480))


def test_api():
    fastapi = pytest.importorskip("fastapi.testclient")
    from api.main import app
    c, api = cases(1)[0], fastapi.TestClient(app)
    assert api.get("/health").json()["ok"]
    assert api.post("/predict", json=c).json()["status"] == predict(MODEL, c["t"], c["frames"], c["ref"])["status"]
    assert api.post("/calibrate", json={"frames": c["frames"]}).status_code == 200
    assert api.post("/predict", json=c | {"t": c["t"][:-1]}).status_code == 422
    assert api.post("/predict", json=c | {"frames": [[1, 2]]}).status_code == 422
