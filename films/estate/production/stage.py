"""Run from films/estate with the cloud bpy environment. Dimensions in metres."""

import random
from math import cos, pi, sin

import bpy
from mathutils import Vector

random.seed(17)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.resolution_x, S.render.resolution_y = 1080, 1920
S.render.fps = 24
S.render.resolution_percentage = 100
S.frame_end = 276 * 24
M = {}


def obj(name, p, par=None, data=None):
    o = bpy.data.objects.new(name, data)
    S.collection.objects.link(o)
    o.parent = par
    o.location = p
    return o


def mesh(par, p, c, v, f, name="Detail", smooth=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata(v, [], f)
    m.update()
    if smooth:
        m.polygons.foreach_set("use_smooth", [True] * len(f))
    if c not in M:
        mat = bpy.data.materials.new(c)
        mat.diffuse_color = [(int(c[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)] + [1]
        M[c] = mat
    m.materials.append(M[c])
    return obj(name, p, par, m)


def box(par, p, d, c, name="Joinery", a=0):
    x, y, z = [i / 2 for i in d]
    o = mesh(
        par,
        p,
        c,
        [(i * x, j * y, k * z) for k in (-1, 1) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]],
        [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)],
        name,
        False,
    )
    o.rotation_euler.z = a
    return o


def lathe(par, p, rows, c, name="Form", n=16):
    v = []
    f = []
    for j, (z, x, y, *off) in enumerate(rows):
        for i in range(n):
            t = i * 2 * pi / n
            v.append((x * sin(t), -y * cos(t) + (off or [0])[0], z))
            k = j * n + i
            l = j * n + (i + 1) % n
            if j:
                f.append((k - n, l - n, l, k))
    f += [tuple(reversed(range(n))), tuple(range(len(v) - n, len(v)))]
    return mesh(par, p, c, v, f, name)


def ball(par, p, d, c, name="Oval", n=12):
    x, y, z = d
    return lathe(
        par,
        p,
        [(z * sin(t), x * cos(t), y * cos(t)) for t in [(i / 8 - 0.5) * 3.13 for i in range(9)]],
        c,
        name,
        n,
    )


def line(par, pts, r, c, name="Ink", n=6):
    v = []
    f = []
    a = None
    for i, p in enumerate(pts):
        t = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(0, i - 1)])).normalized()
        a = t.orthogonal().normalized() if a is None else (a - t * t.dot(a)).normalized()
        b = t.cross(a)
        w = r[i] if type(r) == list else r
        for j in range(n):
            q = j * 2 * pi / n
            v.append(Vector(p) + w * (a * cos(q) + b * sin(q)))
            k = i * n + j
            l = i * n + (j + 1) % n
            if i:
                f.append((k - n, l - n, l, k))
    return mesh(par, (0, 0, 0), c, v, f, name)


def rod(par, a, b, r, c):
    return line(par, [a, b], r, c)


gold = "ffbf58"
ink = "130f1c"
hair = "201923"
wood = "633029"
dark = "371d24"
cream = "ffedc9"
blue = "346fa3"
cast = {}


def actor(k):
    who, skin, coat, pants = {
        "A": ("Anagha", "ec985d", "a53535", "322a36"),
        "X": ("Anagha • later", "ec985d", "a53535", "322a36"),
        "R": ("Riya", "dd8658", "302535", "496482"),
        "S": ("Sreelakshmi", "f4a768", "73703e", "563125"),
        "F": ("Fathima", "e5935a", "ffdc98", "db9238"),
    }[k]
    root = obj(who, (0, 0, 0))
    hips = obj("Pelvis", (0, 0, 0.88), root)
    torso = obj("Spine", (0, 0, 0), hips)
    head = obj("Head", (0, 0, 0.55), torso)
    long = k in "AXF"
    lathe(
        torso,
        (0, 0, 0),
        [
            (-0.14, 0.17, 0.105),
            (0, 0.152, 0.10),
            (0.16, 0.128, 0.088),
            (0.32, 0.173, 0.128, -0.018),
            (0.43, 0.18, 0.096),
            (0.465, 0.12, 0.073),
            (0.47, 0.075, 0.07),
        ],
        coat,
        "Bodice",
    )
    if long:
        lathe(
            torso,
            (0, 0, 0),
            [(-0.44, 0.214, 0.158), (-0.42, 0.215, 0.158), (-0.15, 0.179, 0.115), (0.02, 0.15, 0.103)],
            coat,
            "Kurta",
        )
        lathe(torso, (0, 0, 0), [(-0.427, 0.217, 0.16), (-0.416, 0.217, 0.16)], gold)
        for i in range(6):
            for side in (-1, 1):
                ball(
                    torso,
                    (side * 0.045, -[0.087, 0.11, 0.14, 0.144, 0.139, 0.126][i], 0.44 - i * 0.028),
                    (0.009, 0.006, 0.011),
                    gold if k != "F" else "ab593c",
                    n=6,
                )
    if k == "S":
        mesh(
            torso,
            (0, 0, 0),
            cream,
            [
                (-0.07, -0.092, 0.46),
                (-0.04, -0.155, 0.32),
                (-0.04, -0.1, 0.06),
                (0.04, -0.1, 0.06),
                (0.04, -0.155, 0.32),
                (0.07, -0.092, 0.46),
            ],
            [(0, 1, 4, 5), (1, 2, 3, 4)],
        )
    rod(torso, (0, 0, 0.4), (0, 0, 0.59), 0.059, skin)
    lathe(
        head,
        (0, 0, 0),
        [
            (-0.065, 0.027, 0.037, -0.075),
            (-0.046, 0.063, 0.071, -0.04),
            (-0.012, 0.094, 0.101, -0.018),
            (0.044, 0.119, 0.116, -0.006),
            (0.114, 0.124, 0.12),
            (0.176, 0.11, 0.11),
            (0.21, 0.06, 0.07),
        ],
        skin,
        "Jaw",
        28,
    )
    ball(head, (0, 0.035, 0.128), (0.14, 0.14, 0.146), hair, "Crown", 24)
    if k == "R":
        ball(head, (0, 0.16, 0.202), (0.089, 0.10, 0.09), hair)
        line(
            head,
            [
                (0, 0.17, 0.22),
                (0, 0.247, 0.131),
                (0.06, 0.215, -0.056),
                (0.052, 0.21, -0.16),
                (0.112, 0.2, -0.208),
            ],
            [0.045, 0.075, 0.073, 0.042, 0.002],
            hair,
        )
    elif k == "F":
        for i in range(10):
            ball(
                torso,
                (0.133 + 0.013 * (-1) ** i, -0.095 - 0.018 * sin(i * 0.4), 0.53 - i * 0.052),
                (0.044, 0.038, 0.063),
                hair,
            )
    elif k != "S":
        ball(head, (0, 0.1, -0.06), (0.141, 0.083, 0.259), hair)
    eyes = obj("Blink", (0, 0, 0.055), head)
    for s in (-1, 1):
        ball(head, (s * 0.112, 0.001, 0.014), (0.023, 0.019, 0.037), skin)
        ball(head, (s * 0.124, -0.014, -0.014), (0.011, 0.009, 0.015), gold)
        if k in "RS":
            line(
                head,
                [
                    (s * 0.123 + 0.017 * cos(t * pi / 8), -0.014, -0.031 + 0.021 * sin(t * pi / 8))
                    for t in range(17)
                ],
                0.002,
                gold,
            )
        for i in range(7):
            t = i / 6
            line(
                head,
                [
                    (s * 0.006, -0.082, 0.212),
                    (s * 0.054, -0.119 + 0.03 * t, 0.204 - 0.041 * t),
                    (s * 0.10, -0.09, 0.167 - 0.052 * t),
                    (s * (0.12 + 0.01 * t), -0.042, 0.102 - 0.075 * t),
                    (s * 0.112, -0.044, 0.054 - 0.094 * t),
                ],
                [0.012, 0.039, 0.032, 0.018, 0.001],
                hair if i % 3 else "35202b",
            )
        if k == "S":
            for i in range(8):
                ball(
                    head,
                    (0.119 * s, 0.025 + 0.055 * cos(i * 2), 0.208 - i * 0.035),
                    (0.053, 0.066, 0.064),
                    hair,
                )
        if k in "AXF":
            line(
                head,
                [
                    (s * 0.1, -0.074, 0.154),
                    (s * 0.118, -0.069, 0.073),
                    (s * 0.105, -0.089, 0.01),
                    (s * 0.126, -0.066, -0.057),
                    (s * 0.114, -0.08, -0.102),
                ],
                [0.009, 0.007, 0.005, 0.004, 0.001],
                hair,
            )
        e = obj("Eye", (s * 0.05, -0.11, 0), eyes)
        e.rotation_euler.z = s * 0.39
        ball(e, (0, 0, 0), (0.039, 0.009, 0.019), "fff3df")
        ball(e, (0, -0.008, 0.001), (0.016, 0.006, 0.018), ink)
        ball(e, (0, -0.012, -0.003), (0.012, 0.004, 0.012), "753b24")
        ball(e, (0, -0.015, 0.001), (0.009, 0.003, 0.012), ink)
        ball(e, (-0.006, -0.019, 0.007), (0.004, 0.002, 0.004), "fff8e7!", n=8)
        line(
            e,
            [
                (-s * 0.038, -0.004, 0),
                (-s * 0.023, -0.008, 0.015),
                (s * 0.002, -0.011, 0.02),
                (s * 0.03, -0.008, 0.014),
                (s * 0.048, -0.005, 0.021),
            ],
            [0.001, 0.003, 0.004, 0.004, 0.0001],
            ink,
        )
        line(
            e,
            [
                (-s * 0.031, -0.002, 0.044),
                (-s * 0.006, -0.004, 0.041),
                (s * 0.021, 0.001, 0.042),
                (s * 0.039, 0.006, 0.035),
            ],
            [0.003, 0.005, 0.004, 0.0006],
            hair,
        )
        if k == "S":
            line(
                head,
                [
                    (s * 0.053 + 0.047 * cos(i * pi / 16), -0.143, 0.053 + 0.042 * sin(i * pi / 16))
                    for i in range(33)
                ],
                0.003,
                ink,
            )
        if k == "X":
            line(
                head,
                [
                    (s * 0.054, -0.12, 0.04),
                    (s * 0.055, -0.116, 0.025),
                    (s * 0.053, -0.112, 0.006),
                    (s * 0.05, -0.104, -0.016),
                ],
                0.0027,
                "c5e7fa!",
            )
            ball(head, (s * 0.05, -0.104, -0.016), (0.004, 0.004, 0.007), "d1edff!")
    if k == "S":
        rod(head, (-0.01, -0.143, 0.06), (0.01, -0.143, 0.06), 0.003, ink)
    if k == "X":
        line(
            head,
            [
                (-0.035, -0.117, 0.186),
                (-0.047, -0.132, 0.117),
                (-0.02, -0.137, 0.035),
                (-0.027, -0.133, 0.009),
            ],
            [0.009, 0.007, 0.004, 0.0002],
            hair,
        )
    if k in "AX":
        ball(head, (0, -0.122, 0.1), (0.004, 0.003, 0.005), "a9172a")
    ball(head, (0, -0.12, 0.015), (0.011, 0.009, 0.011), skin)
    line(head, [(-0.006, -0.129, 0.011), (0.004, -0.13, 0.009), (0.009, -0.125, 0.012)], 0.0015, "97442c")
    mouth = ball(head, (0, -0.116, -0.021), (0.024, 0.006, 0.004), "651e2d", "Lips")
    arm = []
    legs = []
    for s in (-1, 1):
        shoulder = obj("Shoulder", (0.17 * s, 0, 0.405), torso)
        elbow = obj("Elbow", (0, 0, -0.28), shoulder)
        hand = obj("Wrist", (0, 0, -0.235), elbow)
        rod(shoulder, (0, 0, 0), (0, 0, -0.28), [0.055, 0.04], skin)
        lathe(
            shoulder,
            (0, 0, 0),
            [
                (-(0.14 if k == "R" else 0.293), 0.062, 0.062),
                (-0.03, 0.07, 0.073),
                (0.02, 0.062, 0.059),
                (0.047, 0.023, 0.024),
            ],
            coat,
        )
        ball(elbow, (0, 0, 0), (0.041, 0.04, 0.043), skin)
        rod(elbow, (0, 0, 0), (0, 0, -0.244), [0.044, 0.026], skin)
        rod(elbow, (0, 0, -0.215), (0, 0, -0.226), 0.032, gold)
        ball(hand, (0, 0, -0.045), (0.03, 0.041, 0.058), skin)
        for j in range(4):
            rod(
                hand,
                (0, (j - 1.5) * 0.017, -0.065),
                (0, (j - 1.5) * 0.017, -0.134 + abs(j - 1) * 0.008),
                [0.011, 0.007],
                skin,
            )
        ball(hand, (-s * 0.016, -0.035, -0.043), (0.017, 0.018, 0.04), skin)
        arm.append((shoulder, elbow, hand))
        leg = obj("Thigh", (s * 0.088, 0, -0.045), hips)
        knee = obj("Knee", (0, 0, -0.4), leg)
        rod(leg, (0, 0, 0), (0, 0, -0.4), [0.086, 0.068], pants)
        ball(knee, (0, 0, 0), (0.069, 0.069, 0.072), pants)
        rod(knee, (0, 0, 0), (0, 0, -0.365), [0.069, 0.05], pants)
        ball(knee, (0, -0.052, -0.39), (0.064, 0.129, 0.044), dark)
        legs.append((leg, knee))
    cast[k] = (root, hips, torso, head, eyes, mouth, arm, legs)


for k in "ARSFX":
    actor(k)
house = obj("Estate • revision 08", (0, 0, 0))


def block(x, y, z, w, d, h, c=wood, name="Joinery"):
    return box(house, (x, -y, z), (w, d, h), c, name)


block(8, 5, -0.23, 16, 10, 0.46, "913c2a", "Red oxide")
block(8, 5, 3.15, 16.6, 10.7, 0.25, dark, "Eaves")
block(8, -5, -0.49, 90, 45, 0.08, "233442", "Road")
for j in range(60):
    x = random.uniform(-8, 24)
    y = random.uniform(-13, -9)
    block(x, y, 2, 0.28, 0.27, 8, "142033")
    ball(house, (x, -y, random.uniform(2.4, 5)), (1.8, 1.7, 2), "102536")
for side in (-1, 1):
    roof = block(8, 5 + side * 2.74, 4, 17, 5.9, 0.18, "202035")
    roof.rotation_euler.x = side * 0.29
    for j in range(17):
        block(8, 5 + side * j * 0.34, 4.9 - j * 0.10, 17, 0.12, 0.09, "404054")


def wall(x, y, length, across, holes):
    def slab(a, b, z, h, c):
        if b > a:
            block(
                x + (a + b) / 2 * across,
                y + (a + b) / 2 * (1 - across),
                z,
                (b - a) if across else 0.12,
                0.12 if across else (b - a),
                h,
                c,
            )

    end = 0
    for a, b, label in holes + [(length, length, "")]:
        slab(end, a, 1.52, 3.04, "bf885d")
        slab(end, a, 0.094, 0.19, dark)
        slab(end, a, 2.93, 0.14, wood)
        if label:
            window = label.startswith("W")
            slab(a, b, 2.69, 0.72, "bf885d")
            slab(a, b, 2.31, 0.1, dark)
            for t in [a, b]:
                slab(t - 0.05, t + 0.05, 1.15, 2.3, dark)
            if window:
                slab(a, b, 0.45, 0.9, "bf885d")
                slab(a, b, 0.93, 0.085, dark)
                for i in [1, 2, 4, 5]:
                    t = a + i * (b - a) / 6
                    slab(t - 0.014, t + 0.014, 1.62, 1.35, wood)
                slab(a, b, 2.04, 0.045, wood)
            elif label not in ["D10", "D2", "D3", "D8"]:
                slab(a, b, 1.16, 2.32, "69312a")
        end = b


wall(
    0,
    0,
    16,
    1,
    [(0.9, 2.5, "W7"), (5.45, 7.25, "W8"), (9.15, 10.95, "W9"), (12.45, 13.45, "D9"), (13.85, 15.25, "W10")],
)
wall(0, 4, 16, 1, [(2.88, 3.78, "D4"), (5.25, 6.55, "D10"), (13.35, 14.5, "D7")])
wall(0, 10, 16, 1, [(5.3, 6.55, "D1"), (8, 10.4, "W3"), (13.2, 15.1, "W4")])
wall(0, 0, 10, 0, [(1.25, 2.65, "W1"), (5.85, 6.95, "W2")])
wall(16, 0, 10, 0, [(1.45, 2.85, "W5"), (5.5, 7.3, "W6")])
wall(4.2, 0, 10, 0, [(0.9, 1.85, "D5"), (4.32, 5.25, "D2")])
wall(12.2, 0, 10, 0, [(2.75, 3.75, "D6"), (8.25, 9.4, "D8")])
wall(0, 7.2, 4.2, 1, [(1.72, 2.6, "D3")])
door = obj("D10 • right hinge", (6.55, -4, 0))
box(door, (-0.65, 0, 1.13), (1.25, 0.073, 2.26), wood)
for t in [-1, 1]:
    for i in range(2):
        for j in range(3):
            box(door, (-0.36 - i * 0.58, 0.04 * t, 0.401 + j * 0.732), (0.48, 0.033, 0.61), dark)
    ball(door, (-1.128, 0.095 * t, 1.05), (0.052, 0.058, 0.052), gold)
# Cabinet and dining
block(7.83, 3.56, 1.1, 2.15, 0.69, 2.2, dark, "Almirah")
for i in range(3):
    block(7.13 + i * 0.7, 3.2, 1, 0.63, 0.05, 1.91, wood)
    block(7.37 + i * 0.7, 3.145, 1, 0.03, 0.05, 0.18, gold)
block(7.83, 3.54, 2.18, 2.26, 0.82, 0.13, wood)


def table(x, y, z, w, d):
    block(x, y, z, w, d, 0.09, wood)
    for i in (-1, 1):
        for j in (-1, 1):
            block(x + i * (w / 2 - 0.1), y + j * (d / 2 - 0.1), z / 2, 0.115, 0.115, z, dark)


table(6.37, 1.63, 0.79, 2, 1.12)
coffee = obj("Coffee table", (7.45, -7.12, 0))
box(coffee, (0, 0, 0.48), (1.45, 0.75, 0.09), wood)
for i in [-1, 1]:
    for j in [-1, 1]:
        box(coffee, (i * 0.62, j * 0.27, 0.235), (0.11, 0.11, 0.47), dark)
for i in range(3):
    table(5.65 + i * 0.71, 2.48, 0.42, 0.48, 0.48)
    block(5.65 + i * 0.71, 2.71, 0.74, 0.45, 0.06, 0.59)
block(7.5, 8.64, 0.20, 3, 0.86, 0.37, dark)
block(7.5, 9.01, 0.68, 3, 0.2, 1.05, "6e4237")
for i in range(3):
    block(6.55 + i * 0.95, 8.55, 0.426, 0.92, 0.73, 0.125, "b36a42")
    block(6.55 + i * 0.95, 8.855, 0.835, 0.91, 0.25, 0.68, "99623f")
for x in (6, 9):
    block(x, 8.59, 0.51, 0.16, 0.85, 0.56)
table(9.46, 4.54, 0.61, 2.9, 0.77)
block(9.51, 4.47, 1.09, 1.14, 0.58, 0.89, "211821", "CRT")
block(9.51, 4.78, 1.09, 0.93, 0.035, 0.697, "3b3740")
lathe(house, (10.54, -4.61, 0.65), [(0, 0.09, 0.09), (0.3, 0.16, 0.16)], "bf5f35")
for i in range(16):
    p = (10.54 + random.uniform(-0.4, 0.4), -4.7 + random.random() * 0.31, random.uniform(1.12, 1.61))
    rod(house, (10.54, -4.61, 0.85), p, 0.007, "6f4b20")
    ball(house, p, (0.035, 0.013, 0.093), "835323").rotation_euler.y = i
block(2.25, 4.13, 1.48, 1.04, 0.1, 1.76, dark)
block(2.25, 4.195, 1.48, 0.9, 0.04, 1.6, "567285", "Antique mirror")
fan = obj("Fan", (7.41, -6.8, 2.65))
rod(fan, (0, 0, 0), (0, 0, 0.4), 0.05, dark)
for i in range(3):
    a = 2 * pi * i / 3
    box(fan, (0.49 * cos(a), 0.49 * sin(a), 0), (0.97, 0.16, 0.04), dark, a=a)
for x in [5, 9, 11.7]:
    block(x, 4.15, 2.32, 0.22, 0.24, 0.36, "ffcd77!", "Lamp")
    for z in [2.14, 2.5]:
        block(x, 4.15, z, 0.3, 0.28, 0.056, dark)
for j in range(90):
    ball(
        house,
        (random.uniform(4.5, 11), random.uniform(-9, -4.2), random.uniform(0.5, 2.7)),
        (0.004,) * 3,
        "ffc56a!",
        n=4,
    )
phone = obj("Phone", (0, 0, 0))
box(phone, (0, 0, 0), (0.079, 0.014, 0.156), ink)
box(phone, (0, -0.008, 0), (0.071, 0.003, 0.144), "15253d")
charge = obj("Charge", (0, 0, 0), phone)
box(charge, (0, -0.011, 0.012), (0.048, 0.002, 0.023), "f1efe8!")
box(charge, (0, -0.013, 0.012), (0.043, 0.002, 0.018), ink)
box(charge, (-0.019, -0.015, 0.012), (0.004, 0.002, 0.018), "ff4233!")


def glass(name, broken):
    o = obj(name, (0, 0, 0))
    if not broken:
        lathe(
            o,
            (0, 0, 0),
            [(0, 0.05, 0.05), (0.02, 0.055, 0.055), (0.211, 0.055, 0.055), (0.25, 0.021, 0.021)],
            "aecfdb",
        )
        lathe(o, (0, 0, 0), [(0.043, 0.056, 0.056), (0.172, 0.056, 0.056)], cream)
        for z in [0.054, 0.09, 0.111, 0.12, 0.135, 0.16]:
            lathe(o, (0, 0, 0), [(z, 0.0565, 0.0565), (z + 0.004, 0.0565, 0.0565)], blue)
    else:
        for i in range(8):
            a = i * pi / 4
            line(
                o,
                [
                    (0.02 * cos(a), 0.02 * sin(a), 0.26),
                    (0.04 * cos(a), 0.04 * sin(a), 0.212),
                    (0.055 * cos(a), 0.055 * sin(a), 0.125 + (i % 3) * 0.032),
                ],
                [0.012, 0.02, 0.0002],
                "b3d9ed",
            )
    lathe(
        o,
        (0, 0, 0),
        [(0.237, 0.024, 0.024), (0.337, 0.021, 0.021), (0.34, 0.025, 0.025), (0.355, 0.025, 0.025)],
        blue,
    )
    for z in [0.245, 0.312, 0.34]:
        lathe(o, (0, 0, 0), [(z, 0.025, 0.025), (z + 0.006, 0.025, 0.025)], "84cced")
    return o


bottle = glass("Intact", False)
old = glass("Old neck", True)
new = glass("New neck", True)
rides = []
for j in range(2):
    bike = obj("Scooter " + str(j + 1), (0, 0, 0))
    rides.append(bike)
    for y in [-0.66, 0.66]:
        ball(bike, (0, y, 0.266), (0.076, 0.254, 0.254), ink)
        ball(bike, (0, y, 0.266), (0.08, 0.146, 0.146), "8d8783")
    ball(bike, (0, 0.29, 0.53), (0.23, 0.58, 0.25), ["644e50", "316376"][j])
    ball(bike, (0, 0.21, 0.754), (0.212, 0.53, 0.08), ink)
    box(bike, (0, -0.29, 0.32), (0.39, 0.63, 0.07), dark)
    box(bike, (0, -0.617, 0.69), (0.352, 0.175, 0.5), "386579")
    rod(bike, (-0.39, -0.62, 1.068), (0.39, -0.62, 1.068), 0.034, ink)
    ball(bike, (0, -0.62, 1.06), (0.224, 0.164, 0.133), "587887")
    ball(bike, (0, -0.743, 1.06), (0.131, 0.061, 0.09), "ffefa6!")
bag = obj("Bag", (0, 0, 0))
box(bag, (0, 0, 0), (0.45, 0.244, 0.345), "8a5034")
line(bag, [(-0.183, 0, 0.159), (-0.148, 0, 0.32), (0.148, 0, 0.32), (0.183, 0, 0.159)], 0.02, dark)
key = obj("Key", (0, 0, 0))
rod(key, (0, 0, 0), (0, 0, -0.109), 0.009, gold)
box(key, (0.016, 0, -0.102), (0.036, 0.012, 0.02), gold)
camera = obj("Estate Camera", (0, 0, 0), None, bpy.data.cameras.new("Portrait 36 mm"))
camera.data.lens = 36
camera.data.sensor_fit = "VERTICAL"
camera.data.sensor_height = 36
S.camera = camera
