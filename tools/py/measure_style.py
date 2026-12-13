#!/usr/bin/env python3
"""Finer style measures for tools/capture_style.mjs (numpy + opencv). Reference videos are read, never written.

Usage: measure_style.py --video <file> --cuts '[1.5,3.0]' --params '{"SAMPLE_FPS":6,...}' [--seconds 240]
Prints one JSON object on stdout:
  motion   one record per shot {start,end,dur,energy,dx,dy,consistency,jitter,zoom,pairs} measured with Farneback optical
           flow (dx/dy: frame widths/heights per second of the median flow; zoom: scale change per second from the radial
           part of the flow). tools/lib/style.mjs classifies the records with the same function as the core path.
  grain    median std of the high-pass residual in flat areas, 0..1 (maps to the look block's grain)
  palette  five dominant colours (k-means on small frames), hex, with their share
The thresholds are not decided here: the caller passes its constants in --params (K in tools/lib/style.mjs).
"""
import argparse, json, sys

try:
    import cv2
    import numpy as np
except Exception as e:  # reported by the caller as "opencv path not available"
    print(json.dumps({"error": f"import failed: {e}"}))
    sys.exit(3)


def frames(path, seconds, fps, long_side):
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        raise SystemExit(json.dumps({"error": f"cannot open {path}"}))
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    out, i, nxt = [], 0, 0.0
    while True:
        ok = cap.grab()
        if not ok:
            break
        t = i / src_fps
        i += 1
        if t > seconds:
            break
        if t + 1e-6 < nxt:
            continue
        ok, f = cap.retrieve()
        if not ok:
            break
        h, w = f.shape[:2]
        s = long_side / max(h, w)
        f = cv2.resize(f, (max(8, round(w * s)), max(8, round(h * s))), interpolation=cv2.INTER_AREA)
        out.append((nxt, f))
        nxt += 1.0 / fps
    cap.release()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--cuts", default="[]")
    ap.add_argument("--params", default="{}")
    ap.add_argument("--seconds", type=float, default=240)
    a = ap.parse_args()
    P = json.loads(a.params)
    fps = P.get("SAMPLE_FPS", 6)
    lag = max(1, round(P.get("LAG_S", 0.5) * fps))
    cuts = json.loads(a.cuts)
    fr = frames(a.video, a.seconds, fps, 160)
    if len(fr) < 2:
        print(json.dumps({"error": "fewer than two frames"}))
        return
    dur = (fr[-1][0] + 1.0 / fps)
    edges = [0.0] + cuts + [max(dur, cuts[-1] if cuts else 0)]
    gray = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for _, f in fr]
    h, w = gray[0].shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rx, ry = xx - (w - 1) / 2, yy - (h - 1) / 2
    rr = float((rx * rx + ry * ry).sum()) or 1.0
    motion = []
    for s, e in zip(edges[:-1], edges[1:]):
        idx = [i for i, (t, _) in enumerate(fr) if s + 0.05 <= t < e - 0.02]
        pairs = [(idx[k], idx[k + lag]) for k in range(len(idx) - lag)]
        rec = {"start": round(s, 3), "end": round(e, 3), "dur": round(e - s, 3), "pairs": len(pairs)}
        if len(pairs) < P.get("MIN_PAIRS", 2):
            rec["short"] = True
            motion.append(rec)
            continue
        en, vx, vy, mag, zs = [], [], [], [], []
        for i, j in pairs:
            fl = cv2.calcOpticalFlowFarneback(gray[i], gray[j], None, 0.5, 3, 15, 3, 5, 1.2, 0)
            mx, my = float(np.median(fl[..., 0])), float(np.median(fl[..., 1]))
            res_x, res_y = fl[..., 0] - mx, fl[..., 1] - my
            zs.append(float((res_x * rx + res_y * ry).sum() / rr))
            vx.append(mx / w)
            vy.append(my / h)
            mag.append(float(np.hypot(mx / w, my / h)))
            en.append(float(np.abs(gray[j].astype(np.float32) - gray[i]).mean() / 255))
        per = fps / lag
        n = len(pairs)
        jit = sum(mag) / n
        mean_v = float(np.hypot(sum(vx) / n, sum(vy) / n))
        rec.update({"energy": sum(en) / n, "dx": sum(vx) / n * per, "dy": sum(vy) / n * per,
                    "consistency": mean_v / jit if jit > 1e-9 else 0.0, "jitter": jit, "zoom": sum(zs) / n * per})
        motion.append(rec)
    # grain: high-pass residual in the flattest 30 % of 8x8 blocks, per frame, median over frames
    gs = []
    for g in gray[:: max(1, len(gray) // 40)]:
        gf = g.astype(np.float32)
        hp = gf - cv2.GaussianBlur(gf, (0, 0), 1.5)
        gx, gy = cv2.Sobel(gf, cv2.CV_32F, 1, 0), cv2.Sobel(gf, cv2.CV_32F, 0, 1)
        grad = cv2.GaussianBlur(np.hypot(gx, gy), (0, 0), 3)
        flat = grad <= np.percentile(grad, 30)
        if flat.sum() > 50 and gf[flat].mean() > 8:
            gs.append(float(hp[flat].std() / 255))
    grain = float(np.median(gs)) if gs else None
    # palette
    px = []
    for _, f in fr[:: max(1, len(fr) // 20)]:
        px.append(cv2.resize(f, (32, 32), interpolation=cv2.INTER_AREA).reshape(-1, 3))
    data = np.concatenate(px).astype(np.float32)
    k = 5
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    cv2.setRNGSeed(1)
    _, lab, cen = cv2.kmeans(data, k, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(lab.ravel(), minlength=k)
    order = np.argsort(-counts)
    palette = [{"hex": "#%02x%02x%02x" % tuple(int(round(c)) for c in cen[o][::-1]), "share": round(float(counts[o] / counts.sum()), 3)} for o in order]
    print(json.dumps({"engine": {"numpy": np.__version__, "opencv": cv2.__version__}, "motion": motion,
                      "grain": grain, "palette": palette}))


main()
