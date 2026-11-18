import cv2, time, joblib
import numpy as np
import mediapipe as mp
from collections import deque, Counter
from features import (WINDOW, frame_features, calib_ref, normalize,
                      eye_features, pose_features)

CALIB_SEC = 10
bundle = joblib.load("model.pkl")
model_a, model_b = bundle["model_a"], bundle["model_b"]
th_a, th_b = bundle["th_a"], bundle["th_b"]

buf = deque(maxlen=WINDOW)
votes = deque(maxlen=5)
COLORS = {"normal": (0, 200, 0), "distraksi": (0, 165, 255), "mengantuk": (0, 0, 255)}

fm = mp.solutions.face_mesh.FaceMesh(
    max_num_faces=1, refine_landmarks=True,
    min_detection_confidence=0.5, min_tracking_confidence=0.5,
)
cap = cv2.VideoCapture(0)
ref, calib_frames, t_start = None, [], None
pa = pb = 0.0

try:
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        res = fm.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))

        status = "tidak ada wajah"
        if res.multi_face_landmarks:
            f = frame_features(res.multi_face_landmarks[0].landmark, w, h)
            if ref is None:                                   # fase kalibrasi
                t_start = t_start or time.time()
                calib_frames.append(f)
                sisa = CALIB_SEC - (time.time() - t_start)
                status = f"kalibrasi {max(sisa, 0):.0f}s - duduk normal"
                if sisa <= 0:
                    ref = calib_ref(np.array(calib_frames))
            else:                                             # fase prediksi
                buf.append(normalize(f.reshape(1, -1), ref)[0])
                status = "mengumpulkan data..."
                if len(buf) == WINDOW:
                    arr = np.array(buf)
                    pa = model_a.predict_proba(eye_features(arr).reshape(1, -1))[0, 1]
                    pb = model_b.predict_proba(pose_features(arr).reshape(1, -1))[0, 1]
                    cur = "mengantuk" if pa >= th_a else ("distraksi" if pb >= th_b else "normal")
                    votes.append(cur)
                    status = Counter(votes).most_common(1)[0][0]
        else:
            buf.clear(); votes.clear()

        cv2.putText(frame, status.upper(), (10, 40), 0, 0.9, COLORS.get(status, (255, 255, 255)), 3)
        cv2.putText(frame, f"P(mengantuk)={pa:.2f} (th {th_a})  P(distraksi)={pb:.2f}",
                    (10, 75), 0, 0.55, (255, 255, 0), 1)
        cv2.putText(frame, "r=kalibrasi ulang  q=keluar", (10, h - 15), 0, 0.55, (255, 255, 255), 1)
        cv2.imshow("Opti ML", frame)

        k = cv2.waitKey(1) & 0xFF
        if k == ord("q"):
            break
        if k == ord("r"):
            ref, calib_frames, t_start = None, [], None
            buf.clear(); votes.clear()
finally:
    cap.release()
    cv2.destroyAllWindows()