import cv2, os, time, csv
import mediapipe as mp
from features import BASE, frame_features

CALIB_SEC = 10    # fase kalibrasi otomatis di awal
TRIM_SEC = 1.5    # detik setelah ganti label yang tidak direkam

SESSION = input("Nama sesi (contoh: sesi7_malam_kacamata): ").strip()
os.makedirs("data", exist_ok=True)
path = f"data/{SESSION}.csv"

KEYS = {ord("n"): "normal", ord("d"): "distraksi", ord("s"): "mengantuk",
        ord("m"): "miring", ord("p"): None}
label = "kalibrasi"
label_start = time.time()
rows = []
counts = {"kalibrasi": 0, "normal": 0, "miring": 0, "distraksi": 0, "mengantuk": 0}

fm = mp.solutions.face_mesh.FaceMesh(
    max_num_faces=1, refine_landmarks=True,
    min_detection_confidence=0.5, min_tracking_confidence=0.5,
)
cap = cv2.VideoCapture(0)
t0 = time.time()

try:
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        now = time.time()
        h, w = frame.shape[:2]
        res = fm.process(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        face = bool(res.multi_face_landmarks)

        if label == "kalibrasi" and now - label_start > CALIB_SEC:
            label, label_start = None, now          # kalibrasi selesai -> jeda

        ready = label is not None and (label == "kalibrasi" or now - label_start > TRIM_SEC)

        if face and ready:
            f = frame_features(res.multi_face_landmarks[0].landmark, w, h)
            rows.append([now - t0, *f, label])
            counts[label] += 1

        if label == "kalibrasi":
            info = f"KALIBRASI {CALIB_SEC - (now - label_start):.0f}s: duduk normal, lihat layar"
        elif label is None:
            info = "JEDA"
        elif not ready:
            info = f"BERSIAP ({label})..."
        else:
            info = f"MEREKAM: {label}"
        cv2.putText(frame, f"{info} | wajah: {'ya' if face else 'TIDAK'}", (10, 30), 0, 0.65, (0, 255, 0), 2)
        cv2.putText(frame, str(counts), (10, 60), 0, 0.5, (0, 200, 255), 2)
        cv2.putText(frame, "n=normal m=miring d=distraksi s=mengantuk p=jeda q=selesai",
                    (10, h - 15), 0, 0.5, (255, 255, 255), 1)
        cv2.imshow("collect", frame)

        k = cv2.waitKey(1) & 0xFF
        if k == ord("q"):
            break
        if k in KEYS and label != "kalibrasi":
            label, label_start = KEYS[k], now
finally:
    cap.release()
    cv2.destroyAllWindows()
    with open(path, "w", newline="") as fh:
        wr = csv.writer(fh)
        wr.writerow(["t", *BASE, "label"])
        wr.writerows(rows)
    print(f"Tersimpan: {path} | frame per label: {counts}")