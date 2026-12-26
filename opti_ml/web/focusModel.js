// Inference ROOTINE di browser. Tanpa dependensi, tanpa kirim video ke server.
// Rumus HARUS identik dengan rootine_ml/features.py (dijaga oleh tests/test_parity.py).
const CLOSED = 0.7;
const Q = [0.1, 0.25, 0.5, 0.75, 0.9];
const R_EYE = [33, 160, 158, 133, 153, 144], L_EYE = [362, 385, 387, 263, 373, 380];

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const std = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))); };
const frac = (a, f) => a.filter(f).length / a.length;
function quantile(sorted, q) {
  const p = (sorted.length - 1) * q, i = Math.floor(p), j = Math.min(i + 1, sorted.length - 1);
  return sorted[i] + (sorted[j] - sorted[i]) * (p - i);
}
const sortNum = a => [...a].sort((x, y) => x - y);
const median = a => quantile(sortNum(a), 0.5);
const motion = a => { let s = 0; for (let i = 1; i < a.length; i++) s += Math.abs(a[i] - a[i - 1]); return s / (a.length - 1); };

/** 7 fitur satu frame dari landmark MediaPipe. w, h = ukuran video dalam piksel. */
export function frameFeatures(lm, w, h) {
  const d = (i, j) => Math.hypot((lm[i].x - lm[j].x) * w, (lm[i].y - lm[j].y) * h);
  const ear = p => (d(p[1], p[5]) + d(p[2], p[4])) / (2 * d(p[0], p[3]));
  const er = ear(R_EYE), el = ear(L_EYE);
  return [el, er, (el + er) / 2, d(13, 14) / d(78, 308),
    (lm[1].x - lm[234].x) / (lm[454].x - lm[234].x),
    (lm[1].y - lm[10].y) / (lm[152].y - lm[10].y),
    Math.atan2((lm[263].y - lm[33].y) * h, (lm[263].x - lm[33].x) * w) * 180 / Math.PI];
}

const normalize = (f, ref) => f.map((v, i) => i < 3 ? v / ref[i] : v - ref[i]);

function windowFeatures(w) {
  const col = i => w.map(r => r[i]);
  const ear = col(2), mar = col(3), yaw = col(4), pitch = col(5);
  const emin = w.map(r => Math.min(r[0], r[1])), emax = w.map(r => Math.max(r[0], r[1]));
  const ay = yaw.map(Math.abs), ap = pitch.map(Math.abs), f = [];
  for (const s of [ear, emin, emax, yaw, ay, pitch, ap]) {
    const o = sortNum(s);
    f.push(mean(s), std(s), ...Q.map(q => quantile(o, q)));
  }
  const frontal = ear.filter((_, i) => ay[i] < 0.12);
  f.push(median(frontal.length >= 5 ? frontal : ear));
  for (const k of [0.5, 0.65, 0.8]) f.push(frac(ear, v => v < k));
  for (const k of [0.6, 0.8]) f.push(frac(emax, v => v < k));
  for (const k of [0.1, 0.2, 0.35]) f.push(frac(ay, v => v > k));
  let run = 0, best = 0, blinks = 0;
  ear.forEach((v, i) => {
    const c = v < CLOSED;
    run = c ? run + 1 : 0; best = Math.max(best, run);
    if (i && c && !(ear[i - 1] < CLOSED)) blinks++;
  });
  f.push(best / ear.length, blinks / (ear.length - 1), motion(yaw), motion(ear), motion(pitch), median(mar));
  return f;
}

/** frames: array 7-fitur selama ~10 detik duduk normal. */
export function calibrate(frames) {
  if (frames.length < 30) return { ref: null, ok: false, message: "wajah kurang terdeteksi" };
  const col = i => frames.map(f => f[i]);
  const ref = Array.from({ length: 7 }, (_, i) => median(col(i)));
  if (ref.slice(0, 3).some(v => !(v > 0))) return { ref: null, ok: false, message: "mata tidak terbaca" };
  const earCv = std(col(2)) / ref[2], yawSd = std(col(4));
  return { ref, ok: earCv <= 0.20 && yawSd <= 0.05, message: `ear_cv=${earCv.toFixed(2)} yaw_sd=${yawSd.toFixed(3)}` };
}

/** Sama dengan rootine_ml.inference.predict. t dalam detik. */
export function predict(model, t, frames, ref) {
  if (!t.length) return { status: "wajah_tidak_terdeteksi", probabilities: null };
  const last = t[t.length - 1], tt = [], ww = [];
  let prev = null;
  for (let i = 0; i < t.length; i++) {
    if (t[i] <= last - model.window_sec) continue;
    const tick = Math.floor(t[i] / model.tick + 1e-9);
    if (tick === prev) continue;
    prev = tick; tt.push(t[i]); ww.push(normalize(frames[i], ref));
  }
  if (tt[tt.length - 1] - tt[0] < model.min_sec - 0.2 || tt.length < model.min_frames)
    return { status: "mengumpulkan_data", probabilities: null };
  const z = windowFeatures(ww).map((v, i) => (v - model.mean[i]) / model.scale[i]);
  const s = model.coef.map((c, k) => c.reduce((a, b, i) => a + b * z[i], model.intercept[k]));
  const m = Math.max(...s), e = s.map(v => Math.exp(v - m)), sum = e.reduce((a, b) => a + b, 0);
  const p = e.map(v => v / sum);
  return {
    status: model.labels[p.indexOf(Math.max(...p))],
    probabilities: Object.fromEntries(model.labels.map((k, i) => [k, +p[i].toFixed(4)])),
  };
}

/** Satu sesi belajar: panggil addFrame tiap frame, status() sekitar 1-2x per detik. */
export class FocusSession {
  constructor(model, { calibSec = 10, faceTimeout = 1 } = {}) {
    Object.assign(this, { model, calibSec, faceTimeout });
    this.recalibrate();
  }
  recalibrate() { this.ref = null; this.calib = []; this.calibStart = null; this.calibration = null; this.clear(); }
  clear() { this.t = []; this.f = []; this.lastFace = null; }
  /** t: detik (performance.now()/1000). features: hasil frameFeatures, atau null jika tidak ada wajah. */
  addFrame(t, features) {
    if (!features || !features.every(Number.isFinite)) {
      if (this.lastFace === null || t - this.lastFace > this.faceTimeout) this.clear();
      return;
    }
    this.lastFace = t;
    if (!this.ref) {
      this.calibStart ??= t;
      this.calib.push(features);
      if (t - this.calibStart >= this.calibSec) {
        this.calibration = calibrate(this.calib);
        if (this.calibration.ok) this.ref = this.calibration.ref;
        else { this.calib = []; this.calibStart = null; }   // ulangi otomatis
      }
      return;
    }
    if (this.t.length && Math.floor(t / this.model.tick + 1e-9) === Math.floor(this.t.at(-1) / this.model.tick + 1e-9)) return;
    this.t.push(t); this.f.push(features);
    while (this.t[0] <= t - this.model.window_sec) { this.t.shift(); this.f.shift(); }
  }
  status() {
    if (this.lastFace === null) return { status: "wajah_tidak_terdeteksi", probabilities: null };
    if (!this.ref) return { status: "kalibrasi", probabilities: null };
    return predict(this.model, this.t, this.f, this.ref);
  }
}
