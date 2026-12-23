"""Block the shared timeline. Place the start of every camera take on a Blender marker."""

import json
import math
from math import cos, pi, sin
from math import radians as rad
from pathlib import Path

import bpy
from mathutils import Vector
from stage import (
    S,
    bag,
    ball,
    lathe,
    line,
    bottle,
    camera,
    cast,
    charge,
    coffee,
    door,
    fan,
    key,
    new,
    obj,
    old,
    phone,
    rides,
)

# Head-local helmets shared by the opening ride and the return to W9.
helmets = {}
for rider, paint in zip("RASF", ("222533", "eee0c8", "525d56", "905442")):
    shell = helmets[rider] = obj("Helmet-" + rider, (0, 0, 0), cast[rider][3])
    lathe(shell, (0, 0, 0), [
        (0.117, 0.17, 0.205, 0.027), (0.185, 0.167, 0.198, 0.03),
        (0.258, 0.133, 0.16, 0.037), (0.303, 0.08, 0.10, 0.037),
        (0.32, 0.012, 0.018, 0.037),
    ], paint, "Shell", 32)
    for side in (-1, 1):
        ball(shell, (side * 0.138, 0.034, 0.075), (0.033, 0.102, 0.115), paint)
        line(shell, [(side * 0.148, -0.047, 0.04), (side * 0.094, -0.066, -0.049),
                     (side * 0.039, -0.076, -0.077), (0, -0.076, -0.077)], 0.012, "171722")
    ball(shell, (0, -0.08, -0.078), (0.021, 0.014, 0.014), "90352b")


dur = [52, 55, 54, 56, 59]
paths = json.loads(Path("direction/beats.json").read_text())
takes = []
props = [bottle, new, old, phone, bag, key, *rides]


def put(o, p, a=0):
    o.location = p
    o.rotation_euler = (0, 0, rad(a)) if isinstance(a, (int, float)) else [rad(x) for x in a]


def ease(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def reach_to(k, point, side=0):
    # Two rigid links meeting at the elbow. Solve in the torso's local space.
    root, hips, torso, _, _, _, arms, _ = cast[k]
    sh, el, hand = arms[side]
    goal = (root.matrix_basis @ hips.matrix_basis @ torso.matrix_basis).inverted() @ Vector(point)
    v = goal - sh.location
    length = min(0.577, max(0.025, v.length))
    aimdir = v.normalized()
    pole = Vector((0.62 if side else -0.62, 0, -1))
    bend = (pole - aimdir * aimdir.dot(pole)).normalized()
    along = (0.28**2 - 0.298**2 + length**2) / (2 * length)
    upper = aimdir * along + bend * math.sqrt(max(0, 0.28**2 - along**2))
    sh.rotation_euler = Vector((0, 0, -1)).rotation_difference(upper).to_euler()
    fore = sh.rotation_euler.to_matrix().inverted() @ (aimdir * length - upper)
    el.rotation_euler = Vector((0, 0, -1)).rotation_difference(fore).to_euler()


def hold(k, o, side=0):
    reach_to(k, o.matrix_basis @ Vector((0, 0, 0.286 if o in (new, old, bottle) else -0.038)), side)


def person(k, x, y, a=0, pose="stand", turn=0, tilt=0, raise_arm=0, z=0, lean=0):
    r, h, t, b, e, m, arms, legs = cast[k]
    put(r, (x, y, z), a)
    seat = pose in ["sit", "ride"]
    down = pose == "down"
    kneel = pose == "kneel"
    h.location.z = (
        0.56 if pose == "sit" else 0.88 if pose == "ride" else 0.47 if kneel else 0.137 if down else 0.88
    )
    h.rotation_euler.x = rad(-89 if down else 0)
    t.rotation_euler.x = rad(lean + (16 if kneel else -7 if pose == "ride" else 0) + 1.6 * sin(clock * 3))
    b.rotation_euler = (
        rad(3 * sin(clock * 2) + (-9 if k == "X" else 0)),
        rad(tilt + 2 * sin(clock * 1.4)),
        rad(turn),
    )
    e.scale.z = 0.06 if down or clock % 3.7 < 0.092 else 1
    m.scale.z = 1 if down else 1 + 0.78 * (1 + sin(clock * 19)) if k == talk else 1.25
    for i, (sh, el, w) in enumerate(arms):
        side = 2 * i - 1
        reach = raise_arm if i == 0 else 0
        if pose == "ride":
            reach = 55
        sh.rotation_euler = (
            rad(-reach if reach else -8 if seat else 4 * side * sin(clock * 4)),
            rad(-side * 10),
            0,
        )
        el.rotation_euler = (rad(-40 if reach else -68 if seat else -14), 0, 0)
        thigh, knee = legs[i]
        thigh.rotation_euler.x = rad(
            -86 if seat else -31 if kneel else 17 * side * sin(clock * 8) if pose == "walk" else 0
        )
        knee.rotation_euler.x = rad(
            88 if seat else 122 if kneel else 17 * side * sin(clock * 8) if pose == "walk" else 0
        )


def aim(p, q):
    camera.location = p
    camera.rotation_euler = (Vector(q) - Vector(p)).to_track_quat("-Z", "Y").to_euler()


def close(k, d=0.65, side=0, height=0, offset=0):
    r, h, t, b, *_ = cast[k]
    q = r.matrix_basis @ h.matrix_basis @ t.matrix_basis @ b.matrix_basis @ Vector((0, 0, 0.035 + offset))
    a = r.rotation_euler.z + rad(side)
    aim(q + Vector((sin(a) * d, -cos(a) * d, height)), q)


def grip(k, o):
    r, h, t, b, e, m, arms, _ = cast[k]
    q = r.matrix_basis @ h.matrix_basis @ t.matrix_basis
    for bone in arms[0]:
        q = q @ bone.matrix_basis
    p = q @ Vector((0, 0, -0.063))
    put(o, p if o in [phone, key] else p - Vector((0, 0, 0.286)), 0)


def table_scene():
    person("S", 7.95, -8.34, 177, "sit", -17)
    person("F", 6.94, -8.34, 184, "sit", 12)
    put(bottle, (7.45, -7.14, 0.531))


def doorway(v):
    door.rotation_euler.z = -rad(54 * min(1, v * 2))
    person("X", 5.8, -3.66 - v * 0.59, 0, "walk", tilt=17 * v, raise_arm=8)
    grip("X", old)
    aim((6.83, -8.12, 1.17), (5.91, -4, 1.23))


def ride(t):
    for j in range(2):
        x = 10.1 + t * 2.4 + j * 1.98
        y = 3.35 + j * 0.97
        put(rides[j], (x, y, -0.45), 90)
        for k, dx in zip(["RA", "SF"][j], [0.05, -0.43]):
            person(
                k,
                x + dx,
                y,
                90,
                "ride" if dx > 0 else "ride",
                turn=(64 if dx < 0 else 22) * min(1, max(0, t + 0.76)),
                z=-0.45 if dx > 0 else -0.45,
            )


def hidden():
    person("X", 9.22, -3.46, 90, "kneel", -32, 22, lean=44)
    cast["X"][4].scale.z = 0.04
    grip("X", old)


def blockshot(r, t, code, u):
    global clock, talk
    for shell in helmets.values():
        shell.scale = (1.0 if code in {"road", "turn"} else 0.0,) * 3
    clock = t
    talk = code[0] if code[0] in cast else ""
    for k in cast:
        person(k, 40, 0)
    for o in props:
        put(o, (50, 0, 0))
    coffee.location.x = 7.45 + (1.9 if r == 4 else 1.9 * min(1, max(0, (t - 18.4) * 1.67)) if r == 3 else 0)
    door.rotation_euler.z = 0
    fan.rotation_euler.z = t * 2
    charge.scale = (1,) * 3 if r == 2 else (0.001,) * 3
    if code == "flash":
        person("X", 10.07, -0.41, 171, raise_arm=79)
        put(phone, (10.06, -0.19, 1.45), 180)
        aim((10.08, 4.94 - u * 2.2, 1.04), (10.05, 0, 1.48))
    elif code == "road":
        ride(u * 1.8 - 1)
        aim((10.5, 7.94, 1.49), (7.44 + u * 4.32, 3.35, 0.73))
    elif code == "turn":
        ride(u * 1.8 - 1)
        close("A", 0.64, 57, 0.03)
    elif code == "front":
        for j in range(2):
            x = 5.72 + 1.16 * j
            put(rides[j], (x, -11.2, -0.45), -53)
        for i, k in enumerate("FSRA"):
            person(k, 5 + i * 0.69, -10.6, 8, turn=15 * sin(i + u))
        aim((6.42, -17 + u, 0.91), (6, -10.7, 1.12))
    elif code == "hall":
        aim((5.9, -9.68, 1.6), (7.3 + u * 1.73, -4.57, 1.36))
    elif code == "phone":
        put(phone, (8.42, -4.65, 1.1))
        aim((8.42, -5.02 + u * 0.095, 1.12), (8.42, -4.65, 1.10))
    elif code in ["check", "reverse"]:
        v = (
            (min(1, u * 2) if t < 35 else min(1, (1 - u) * 2))
            if code == "check"
            else min(1, u * 4, (1 - u) * 5)
        )
        door.rotation_euler.z = -rad(v * 89)
        person("R", 5.84, -4.68, 180, turn=33 * sin(u * 6), raise_arm=45 * v)
        hidden()
        if code == "check":
            aim((5.19, -5.71 + u * 0.64, 1.57), (6.02 + u * 0.2, -3.51, 1.32))
        else:
            aim((6.08, -1.98, 1.31), (5.78, -4.22, 1.53))
    elif code == "empty":
        aim((5.87, -3.83, 1.49), (6.26 + u * 3.11, -1.12, 1.26))
    elif code == "four":
        table_scene()
        person("R", 8.06, -6.43, -24)
        person("A", 6.82, -6.43, 29)
        aim((7.44, -4.14, 2.67), (7.41, -7.51, 0.96))
    elif code == "unpack":
        table_scene()
        person("F", 7.18, -7.79, 169, lean=27)
        put(bottle, (7.45, -7.14, 0.531 + 0.32 * (1 - ease(u * 1.25))))
        hold("F", bottle)
        aim((7.42, -6.19 - u * 0.18, 0.91), (7.45, -7.14, 0.768))
    elif code == "exit":
        person("A", 5.67 - u * 2.26, -4.83, -90, "walk", turn=17 * sin(u * 6))
        person("R", 6.35 - u * 2.17, -4.72, -90, "walk")
        aim((6.01, -7.34, 1.46), (4.27, -4.83, 1.24))
    elif code == "mirror":
        aim((2.24, -6.42 + u * 0.48, 1.55), (2.25, -4.2, 1.41))
    elif code == "appear":
        doorway(u)
    elif code == "tilt":
        doorway(0.78 + 0.22 * u)
    elif code == "rush":
        person("X", 6.03 + u * 0.22, -4.37 - u * 3.34, 3, "walk", lean=17, raise_arm=45)
        grip("X", old)
        aim((6.38, -8.47, 1.08), (6.14 + u * 0.2, -4.36 - u * 3.34, 0.78))
    elif code == "grip":
        person("X", 6.83, -7.71, 10, raise_arm=33)
        grip("X", old)
        q = old.location + Vector((0, 0, 0.215))
        aim(q + Vector((0.33, -0.35 + u * 0.1, 0.03)), q)
    elif code == "still":
        person("F", 6.73, -7.73, -99, "down")
        put(old, (6.93, -7.94, -0.13), (81, 0, -30))
        aim((7.39, -8.17 + u * 0.12, 0.76), (7.28, -7.81, 0.146))
    elif code == "bottle":
        person("X", 7.18, -7.68, 165, lean=36 - 25 * u)
        put(bottle, (7.45, -7.14, 0.53 + ease(u) * 0.425))
        hold("X", bottle)
        aim((7.47, -6.47, 1.0), (7.45, -7.15, 0.72 + u * 0.4))
    elif code == "hit":
        person("S", 8.05, -7.91, 104, "kneel", tilt=16 * u)
        person("X", 8.04, -7.34, 0)
        put(bottle, (8.03, -7.92, 1.52 - ease(2.3 * u - 1.3) * 0.48), (0, -92, 0))
        hold("X", bottle)
        aim((8.92, -7.59, 1.25), (8, -7.9, 1.18))
    elif code == "wash":
        person("A", 2.19, -7.79, 173, turn=20 * u)
        close("A", 0.75, 10)
    elif code == "run":
        person("R", 2.91 + u * 2.96, -4.88, 90, "walk", lean=14)
        aim((6.3, -6.56, 1.7), (3.17 + u * 2.51, -4.89, 1.21))
    elif code == "bag":
        person("R", 6.32, -6.05, 52, raise_arm=64 + 36 * u)
        person("X", 7.15, -6.33, -138, lean=-24 * u)
        put(bag, (6.52 + u * 0.59, -6.26, 1.22 + 0.22 * sin(pi * u)), (0, 23, 121 * u))
        aim((6.71, -4.36, 1.32), (6.75, -6.21, 1.27))
    elif code == "neck":
        put(
            new,
            (6.78 + 0.56 * ease(u), -6.22, 0.057 + 0.033 * abs(sin(3 * pi * u)) * (1 - u)),
            (90, 190 * u, 19),
        )
        aim((6.87 + 0.56 * ease(u), -7.11, 0.39), (6.87 + 0.56 * ease(u), -6.46, 0.068))
    elif code == "tear":
        person("X", 7, -6, 0, tilt=12)
        close("X", 0.241 - u * 0.04, 16, 0, -0.049)
    elif code == "reach":
        person("X", 7, -6.45, 0, "kneel", raise_arm=8, lean=45 + 13 * u)
        put(new, (6.83, -6.88, 0.058), (90, 0, 0))
        reach_to("X", (6.83, -7.16, 0.32 - 0.23 * ease(u)))
        aim((6.42, -7.72, 0.51), (6.81, -7.13, 0.195))
    elif code in ["find", "pov", "breath"]:
        person("F", 6.52, -7.75, -104, "down")
        person("S", 8.29, -7.4, 100, "down")
        person("A", 7.18, -6.96, 23 if code == "find" else 118, "kneel", lean=19 + 14 * u, raise_arm=15)
        if code == "find":
            aim((7.22, -8.15, 1.54), (7.06, -7.36, 0.55))
        if code == "pov":
            close("A", 0.66 - u * 0.15, 4, -0.47)
        if code == "breath":
            cast["S"][4].scale.z = (0.9 + 0.1 * sin(t * 12)) * (1 - ease((t - 21) * 1.3)) + 0.04
            cast["S"][5].scale.z = 1.4 + abs(sin(6 * t))
            aim((7.79, -7.51, 0.67), (7.77, -7.49, 0.14))
    elif code in ["fight", "twins", "strike"]:
        # Riya faces north. X blocks part of the sightline to A, whose gaze is down.
        strike = code == "strike"
        person("A", 7.48, -6.53 if strike else -5.81, 0, lean=17 if strike else 32)
        person("X", 7.10, -6.92, 0, lean=64 * ease(u) if strike else 0)
        if strike:
            put(new, (7.24, -6.90, 1.27), (84, 0, 0))
            hold("A", new)
            aim((8.76, -5.49, 1.54), (7.23, -6.76, 1.24))
        else:
            fall = ease((t - 39.2) * .68)
            person("R", 7.19, -7.47, 180, turn=-8, z=-.7 * fall, lean=-25 * fall)
            if fall < .2:
                for i in (0, 1):
                    reach_to("R", (7.26-i*.32, -6.96, 1.24), i)
            put(new, (6.96, -7.08 - .25 * ease((t-38.7)*2), 1.12), (-84, 0, 0))
            hold("X", new)
            if code == "twins":
                # Eye-level reverse from just in front of Riya, never the double's POV.
                aim((7.20, -7.30, 1.54), (7.17, -6.60, 1.49))
            else:
                aim((5.63, -7.62, 1.51), (7.19, -6.94, 1.29))
    elif code == "loss":
        person("R", 7.3, -6.34, -88, "down")
        person("A", 7.78, -6.98, 165, "kneel", lean=25)
        aim((7.31, -5.08, 1.19), (7.68, -6.71, 0.59))
    elif code == "dark":
        aim((9.11, -3.83, 1.42), (10.1, 0, 1.42))
    elif code == "collapse":
        person("X", 9.22, -3.46, 90, "kneel", -32, 22, lean=44*u)
        grip("X", old)
        cast["X"][4].scale.z = 0.04
        aim((10.45, -3.21, 1.05), (9.26, -3.51, .86))
    elif code == "window":
        person("X", 10.07, -0.59, 173, turn=-14 * u, tilt=-15, raise_arm=65 + 37 * u)
        put(old, (10.27, -0.413, 0.556))
        hold("X", old)
        put(phone, (9.98, -0.29, 1.45 - 0.19 * u), 180)
        hold("X", phone, 1)
        if r == 5:
            cast["X"][4].scale.z = 0.04
        if r == 5 and t < 5:
            aim((9.66, -0.085, 1.59), (10.02, -0.421, 1.42))
        else:
            close("X", 0.78 - 0.2 * u, -28, 0.045)
    elif code == "hide":
        hidden()
        if t >= 40:
            cast["X"][4].scale.z = 0.04 + 0.96 * ease((t - 41.16) * 1.26)
            close("X", 0.53, -28, 0.04)
        else:
            aim((10.45, -3.21, 1.05), (9.26, -3.51, 0.86))
    elif code == "alive":
        table_scene()
        door.rotation_euler.z = rad(-82)
        aim((5.83, -4.1 - u * 0.59, 1.52), (7.45, -8.16, 0.991))
    elif code == "proof":
        table_scene()
        person("X", 7.14, -6.1, 0, lean=23)
        put(old, (7.32, -6.63, 0.46), (0, 10, 0))
        hold("X", old, 1)
        aim((7.52, -6.19, 0.92 - u * 0.13), (7.39, -6.98, 0.682))
    else:
        k = code[0]
        seat = r == 2 and k in "SF" or (r == 3 and k == "F")
        if seat:
            table_scene()
        person(
            k,
            7.4,
            -8.34 if seat else -6.34,
            180 if seat else 0,
            "sit" if seat else "stand",
            turn=12 * sin(u * 4),
            tilt=6 * cos(u * 3),
            raise_arm=81 if code == "Skey" else 0,
        )
        if code == "Skey":
            grip(k, key)
            key.location.x += 0.05
        close(
            k,
            (1.68 if code == "Skey" else 0.86 if "wide" in code else 0.55) - u * 0.135,
            (-1 if k in "AX" or code == "Skey" else 1) * 17,
            0.042,
        )


edits = [
    "0 road 1 flash 3 turn 4 Awide 9 R 12 front 14 Skey 18 Rwide 21 hall 26 phone 29 R 31 check 35 empty 38 check 42 Rwide 47 Awide 49 A",
    "0 S 3 A 5 four 7 unpack 10 Swide 13 F 15 S 20 Awide 22 S 25 R 27 A 30 phone 34 Awide 36 R 38 exit 40 mirror 43 F 47 appear 50 F 53 tilt",
    "0 F 2 rush 4 F 7 grip 10 still 13 Swide 16 bottle 19 hit 21 wash 25 Rwide 27 run 30 R 33 still 36 S 40 bag 43 neck 45 R 48 tear",
    "0 R 3 reach 6 find 11 A 16 pov 19 breath 22 pov 24 fight 31 twins 38 fight 41 strike 44 loss 49 window 53 dark",
    "0 window 5 flash 8 collapse 12 hide 15 road 19 turn 23 hide 27 hide 32 hide 34 reverse 40 hide 41 hide 44 grip 47 F 49 alive 53 proof 56 F 57 tilt",
]
animated = [*helmets.values(), coffee, camera, door, fan, charge, *props]
for root, h, t, b, e, m, arms, legs in cast.values():
    animated.extend([root, h, t, b, e, m, *[o for a in arms for o in a[:2]], *[o for a in legs for o in a]])
last = {}


def record(f):
    for o in animated:
        for prop in (
            ["scale"]
            if o in helmets.values() or o == charge or o.name.startswith(("Blink", "Lips"))
            else ["location", "rotation_euler"]
        ):
            value = tuple(getattr(o, prop))
            key = (o, prop)
            if key in last:
                prev, at = last[key]
                if prev == value:
                    continue
                if at < f - 4:
                    setattr(o, prop, prev)
                    o.keyframe_insert(data_path=prop, frame=f - 4)
                    setattr(o, prop, value)
            o.keyframe_insert(data_path=prop, frame=f)
            last[key] = (value, f)


for i, s in enumerate(edits):
    items = s.split() + [str(dur[i])]
    for j in range(0, len(items) - 1, 2):
        a, code, b = int(items[j]), items[j + 1], int(items[j + 2])
        start = sum(dur[:i]) + a
        label = next(p["id"] for p in paths if p["reel"] == i + 1 and p["start"] <= a < p["end"])
        S.timeline_markers.new(label + " " + code, frame=1 + start * 24)
        takes.append(dict(reel=i + 1, beat=label, start=a, end=b, camera=code))
        for k in range((b - a) * 6):
            u = k / ((b - a) * 6 - 1)
            blockshot(i + 1, a + k / 6, code, u)
            record(1 + start * 24 + k * 4)
for act in bpy.data.actions:
    for layer in act.layers:
        for strip in layer.strips:
            for bagdata in strip.channelbags:
                for curve in bagdata.fcurves:
                    for kp in curve.keyframe_points:
                        kp.interpolation = "CONSTANT"
S.frame_set(1)
S.world = bpy.data.worlds.new("Blue hour")
S.world.color = (0.29, 0.24, 0.26)
for p, color in [((7, -6, 2.68), (1, 0.59, 0.29)), ((10, 1, 3), (0.26, 0.51, 1))]:
    data = bpy.data.lights.new("Practical", "POINT")
    data.energy = 185
    data.color = color
    obj("Practical", p, None, data)
Path("direction/cameras.json").write_text(json.dumps(takes, indent=2) + "\n")
Path("blender").mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(Path("blender/estate.blend").resolve()), compress=True)
