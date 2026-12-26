import { readFileSync } from "node:fs";
import { calibrate, frameFeatures, predict, FocusSession } from "../web/focusModel.js";
const { model, cases, landmarks } = JSON.parse(readFileSync(0, "utf8"));
const c = cases[0], s = new FocusSession(model);
s.ref = c.ref; c.t.forEach((t, i) => s.addFrame(t, c.frames[i]));
const live = s.status();
s.addFrame(c.t.at(-1) + 5, null);
console.log(JSON.stringify({
  preds: cases.map(c => predict(model, c.t, c.frames, c.ref)),
  calib: calibrate(c.frames).ref, live, gone: s.status().status,
  frame: frameFeatures(landmarks, 640, 480),
}));
