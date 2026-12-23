"""Render stepped exposures from the saved Blender camera with the CPU ink pass."""

import ctypes as c
import json
import sys
import time
from pathlib import Path

import bpy
import numpy as np

bpy.ops.wm.open_mainfile(
    filepath=str(Path("blender/estate.blend").resolve()), load_ui=False, use_scripts=False
)
s = bpy.context.scene
ink = c.CDLL(str(Path("render/tmp/ink.so").resolve()))
pointer = c.c_void_p
ink.draw.argtypes = [pointer, pointer, c.c_int, pointer, c.c_int, c.c_int]
ink.start.argtypes = [c.c_int, c.c_int, pointer, c.c_float, c.c_float]
ink.finish.argtypes = [pointer, c.c_int]


def mat(m):
    return np.asarray(m, dtype="f")[:3].copy()


def group(o):
    while o.parent:
        o = o.parent
    return o


data = []
for o in s.objects:
    if o.type != "MESH":
        continue
    m = o.data
    rgb = m.materials[0].name
    v = np.array([(*p.co, *p.normal) for p in m.vertices], dtype="f")
    f = np.array([tuple(t.vertices) for t in m.loop_triangles], dtype="i")
    if not m.polygons[0].use_smooth:
        v = v[f.flatten()]
        v[:, 3:] = np.repeat([tuple(t.normal) for t in m.loop_triangles], 3, axis=0)
        f = np.arange(len(v), dtype="i").reshape(-1, 3)
    root = group(o)
    data.append(
        (
            o,
            root,
            v,
            f,
            int(rgb[:6], 16) + (1 << 24 if "!" in rgb else 0),
            mat(o.matrix_world) if root.name.startswith("Estate •") else None,
        )
    )
takes = json.loads(Path("direction/cameras.json").read_text())
preview = "preview" in sys.argv
w, h = (180, 320) if preview else (540, 960)
pixels = np.empty((h, w, 3), "uint8")
out = Path("render/tmp")
out.mkdir(parents=True, exist_ok=True)
start = time.time()
for i, t in enumerate(takes):
    r = t["reel"]
    a = t["start"]
    b = t["end"]
    offset = [0, 52, 107, 161, 217][r - 1]
    if not preview and len(sys.argv) > 1 and str(r) not in sys.argv:
        continue
    for j in [(a + b) * 3] if preview else range(a * 6, b * 6):
        target = out / (f"prev{i:03}.rgb" if preview else f"{r}-{j:04}.rgb")
        s.frame_set(1 + (offset * 6 + j) * 4)
        cam = mat(s.camera.matrix_world.inverted())
        ink.start(w, h, cam.ctypes.data, h, 1.0)
        for o, root, v, f, color, fixed in data:
            if root.location.x > 35:
                continue
            m = fixed if fixed is not None else mat(o.matrix_world)
            if root.name.startswith("Anagha •") and (
                r <= 2
                or r == 3
                and t["camera"] in ["rush", "bag"]
                or t["camera"] == "tilt"
                or r == 4
                and t["camera"] == "fight"
            ):
                if o.matrix_world.translation.z > 1.29 or t["camera"] == "flash":
                    color = 0x130F20
                else:
                    color = (color & 0xFEFEFE) >> 1
            if root.name == "Old neck" and r == 2:
                continue
            ink.draw(m.ctypes.data, v.ctypes.data, len(v), f.ctypes.data, len(f), color)
        ink.finish(pixels.ctypes.data, j)
        pixels.tofile(target)
    print(i, t["camera"], round(time.time() - start, 1), flush=True)
