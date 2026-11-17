import cv2, time
import numpy as np
import torch
import mediapipe as mp
from collections import deque, Counter
from features import frame_features, calib_ref, normalize
from net import Net

CALIB_SEC = 10
ck = torch.load("model_torch.pt", weights_only=True)
net = Net(); net.load_state_dict(ck["state"]); net.eval()
mean = np.array(ck["mean"], dtype=np.float32)
std = np.array(ck["std"], dtype=np.float32)
th_a, th_b, SEQ_LEN = ck["th_a"], ck["th_b"], ck["seq_len"]

buf = deque(maxlen=SEQ_LEN)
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
                if len(buf) == SEQ_LEN:
                    x = torch.tensor(((np.array(buf) - mean) / std)[None], dtype=torch.float32)
                    with torch.no_grad():
                        pa, pb = torch.sigmoid(net(x))[0].numpy()
                    cur = "mengantuk" if pa >= th_a else ("distraksi" if pb >= th_b else "normal")
                    votes.append(cur)
                    status = Counter(votes).most_common(1)[0][0]
        else:
            buf.clear(); votes.clear()

        cv2.putText(frame, status.upper(), (10, 40), 0, 0.9, COLORS.get(status, (255, 255, 255)), 3)
        cv2.putText(frame, f"P(mengantuk)={pa:.2f} (th {th_a})  P(distraksi)={pb:.2f}",
                    (10, 75), 0, 0.55, (255, 255, 0), 1)
        cv2.putText(frame, "r=kalibrasi ulang  q=keluar", (10, h - 15), 0, 0.55, (255, 255, 255), 1)
        cv2.imshow("Opti PyTorch", frame)

        k = cv2.waitKey(1) & 0xFF
        if k == ord("q"):
            break
        if k == ord("r"):
            ref, calib_frames, t_start = None, [], None
            buf.clear(); votes.clear()
finally:
    cap.release()
    cv2.destroyAllWindows()