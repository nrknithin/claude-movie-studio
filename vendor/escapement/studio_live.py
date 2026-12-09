"""studio_live: the ONE shim between the claude-movie-studio Blender stage and the vendored escapement lib.

IMPORT IT ONLY INSIDE THE USER'S LIVE BLENDER, through the Blender MCP (execute_blender_code):

    import sys, importlib
    ESC = r"D:\\claude-movie-studio\\vendor\\escapement"
    if ESC not in sys.path: sys.path.insert(0, ESC)
    import studio_live as S; importlib.reload(S)
    C = S.C                      # escapement lib/common.py (prim, light, camera, NB, mat_* ...)

Never run this file from a shell, py_compile it, or load it in headless Blender (`blender -b`).
Never call common.reset() / finish() / arg(), desk_more.install_lock_fix(), or import reference-shots/.

Public API (see .claude/skills/blender-build/SKILL.md):
    open_set_file(blend_path)            open or create films/<title>/blender/<set>.blend (refuses if unsaved work)
    save_set_file(blend_path=None)
    new_set(name, fps, res)              create/clear Scene SET_<name> + collection SET_<name>; other scenes untouched
    in_set(name)                         context manager: run builders with SET_<name> as the context scene
    safe_engine(scene, want)             assign EEVEE/Cycles defensively (reads valid ids from the TypeError)
    setup_render_safe(**kw)              common.setup_render with a 5.3-safe fallback (hero renders only)
    load_shots(path, set_name)           shots.json -> (film, [shots of that set])
    add_shot_camera(shot, ...)           CAM_<id> keyed over the shot's frames from size/angle/lens/move
    cameras_for_set(shots_path, set_name, ...)
    use_shot_camera(shot_or_id, at)      make CAM_<id> the scene camera and jump to a frame (for `look`)
    placeholder_character(name, height)  CHR_<NAME> capsule + head + nose (faces -Y)
    placeholder_prop(name, size)         PROP_<NAME> bevelled box, base on the ground
    bake_for_gltf(target, size, out_dir) Cycles-bake procedural materials -> image-textured Principled (non-destructive)
    export_set_glb(set_name, path)       glTF binary of the set collection: cameras + their actions + lights
    glb_summary(path)                    read back cameras / animations / nodes from a .glb (stdlib only)
    hero_render(shot_or_id, out_dir)     EEVEE PNG sequence of one shot in the live window (BLOCKS Blender)
"""
import os, sys, math, re, json, struct
from contextlib import contextmanager

import bpy
import bmesh
from mathutils import Vector, Matrix, Quaternion

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, "lib")
TESTED_ON = (5, 2)          # escapement was written for 5.2; this machine runs 5.3 (API drift expected)

if bpy.app.version < (4, 2, 0):
    raise RuntimeError(f"studio_live needs Blender >= 4.2 (escapement targets 5.2); this is {bpy.app.version_string}")
if bpy.app.version[:2] != TESTED_ON:
    print(f"[studio_live] NOTE: Blender {bpy.app.version_string}; escapement was written for "
          f"{TESTED_ON[0]}.{TESTED_ON[1]}. Watch for renamed enums/props (see vendor/escapement/UPSTREAM.md).")


def _setup_env():
    """common.py reads $BLENDER at import to locate the bundled studio-light HDRIs (hard-coded E:\\ path
    otherwise). Point it at THIS Blender before `import common`, then patch common.HDRI_DIR after import
    (common builds it with a hard-coded '5.2' folder name)."""
    os.environ["BLENDER"] = bpy.app.binary_path
    try:
        hdri = bpy.utils.system_resource('DATAFILES', path="studiolights/world")
    except Exception:
        hdri = ""
    os.environ["HDRI_DIR"] = hdri or ""
    if LIB not in sys.path:
        sys.path.insert(0, LIB)
    return hdri


HDRI_DIR = _setup_env()
import common as C                                               # noqa: E402  (vendored, unchanged)
C.BLENDER_DIR = os.path.dirname(bpy.app.binary_path)
if HDRI_DIR and os.path.isdir(HDRI_DIR):
    C.HDRI_DIR = HDRI_DIR                                        # world_hdri() reads the module global at call time
else:
    print("[studio_live] WARNING: bundled HDRI folder not found; C.world_hdri() will fail (use world_color/world_sky)")


# ============================================================================ small helpers

def obj_key(name):
    """'Mara Lin' -> 'MARA_LIN' (used for CHR_/PROP_ names; shots.json names map through this)."""
    k = re.sub(r"[^A-Za-z0-9]+", "_", str(name)).strip("_").upper()
    if not k:
        raise ValueError(f"cannot make an object name from {name!r}")
    return k


def _enum_ids_from_error(err):
    msg = str(err)
    tail = msg.split("not found in", 1)[-1] if "not found in" in msg else msg
    return re.findall(r"'([^']+)'", tail)


def _set_enum(owner, attr, candidates):
    """Assign the first candidate the property accepts; return it (or None). Never hard-fails."""
    valid = None
    for c in candidates:
        try:
            setattr(owner, attr, c)
            return c
        except TypeError as e:
            valid = _enum_ids_from_error(e)
        except Exception:
            pass
    print(f"[studio_live] could not set {attr} to any of {list(candidates)}; valid: {valid}")
    return None


def _window():
    win = bpy.context.window
    if win is None:
        wm = bpy.context.window_manager
        win = wm.windows[0] if wm and len(wm.windows) else None
    return win


def _find_layer_coll(lc, coll):
    if lc.collection == coll:
        return lc
    for ch in lc.children:
        r = _find_layer_coll(ch, coll)
        if r:
            return r
    return None


def _set_scene(name):
    sc = bpy.data.scenes.get("SET_" + name)
    if sc is None:
        raise RuntimeError(f"no scene SET_{name}: call S.new_set({name!r}) first")
    coll = next((c for c in sc.collection.children if c.get("studio_set") == name), None)
    if coll is None:
        raise RuntimeError(f"scene SET_{name} has no set collection: call S.new_set({name!r}) again")
    return sc, coll


def _active_set():
    sc = bpy.context.scene
    name = sc.get("studio_set")
    if not name:
        raise RuntimeError(f"the context scene '{sc.name}' is not a studio set: wrap the code in "
                           "`with S.in_set('<set>'):` (or call S.new_set first)")
    return _set_scene(name)


@contextmanager
def in_set(name):
    """Make SET_<name> the window scene AND the context scene for escapement builders (common.py uses
    bpy.context.scene everywhere). Yields (scene, set_collection)."""
    sc, coll = _set_scene(name)
    win = _window()
    if win is not None and win.scene != sc:
        win.scene = sc
    vl = sc.view_layers[0]
    lc = _find_layer_coll(vl.layer_collection, coll)
    if lc:
        vl.active_layer_collection = lc
    kw = {"scene": sc, "view_layer": vl}
    if win is not None:
        kw["window"] = win
    with bpy.context.temp_override(**kw):
        if bpy.context.scene != sc:
            raise RuntimeError("context override for the set scene did not take effect on this Blender build")
        yield sc, coll


# ============================================================================ files

def open_set_file(blend_path, create=True):
    """Open films/<title>/blender/<set>.blend, or create it as an EMPTY file and save it there.
    Refuses (changes nothing) when the open file has unsaved changes: ask the user first.
    After this returns, re-run the import snippet (loading a file invalidates old ID references)."""
    blend_path = os.path.abspath(blend_path)
    cur = os.path.abspath(bpy.data.filepath) if bpy.data.filepath else ""
    if cur and os.path.normcase(cur) == os.path.normcase(blend_path):
        return "already-open"
    if bpy.data.is_dirty:
        raise RuntimeError(f"the open file ({cur or 'unsaved new file'}) has unsaved changes. Nothing was changed. "
                           "Ask the user to save it (or to confirm discarding it) before switching to a set file.")
    if os.path.exists(blend_path):
        bpy.ops.wm.open_mainfile(filepath=blend_path)
        return "opened"
    if not create:
        raise FileNotFoundError(blend_path)
    os.makedirs(os.path.dirname(blend_path), exist_ok=True)
    bpy.ops.wm.read_homefile(use_empty=True)     # safe: the previous file was clean (checked above)
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    return "created"


def save_set_file(blend_path=None):
    if blend_path:
        os.makedirs(os.path.dirname(os.path.abspath(blend_path)), exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(blend_path))
    elif bpy.data.filepath:
        bpy.ops.wm.save_mainfile()
    else:
        raise RuntimeError("file was never saved: pass blend_path")
    return bpy.data.filepath


# ============================================================================ sets

def _scene_tree_collections(sc):
    out, stack = set(), [sc.collection]
    while stack:
        c = stack.pop()
        for ch in c.children:
            out.add(ch.name)
            stack.append(ch)
    return out


def _clear_scene(sc):
    """Delete what only this scene uses; unlink (never delete) anything another scene also uses."""
    used_elsewhere = set()
    for s in bpy.data.scenes:
        if s != sc:
            used_elsewhere |= _scene_tree_collections(s)
    mine = _scene_tree_collections(sc) - used_elsewhere
    for o in list(sc.objects):
        others = [s for s in o.users_scene if s != sc]
        if others:                                   # shared object: only drop this scene's own links
            for c in list(o.users_collection):
                if c.name in mine or c == sc.collection:
                    c.objects.unlink(o)
        else:
            bpy.data.objects.remove(o, do_unlink=True)
    for name in _scene_tree_collections(sc):
        c = bpy.data.collections.get(name)
        if c is None:
            continue
        if name in used_elsewhere:
            for parent in [sc.collection] + [bpy.data.collections[n] for n in _scene_tree_collections(sc)
                                             if n in bpy.data.collections]:
                if c.name in parent.children:
                    parent.children.unlink(c)
        else:
            bpy.data.collections.remove(c)
    sc.timeline_markers.clear()


def new_set(name, fps=24, res=(1920, 1080), frame_range=None, clear=True):
    """Create (or clear and reuse) Scene 'SET_<name>' with a root collection 'SET_<name>' and make it the
    window scene. Replaces common.reset(): no other scene, object or collection is touched."""
    if not re.match(r"^[a-z0-9][a-z0-9_-]*$", name):
        raise ValueError(f"set name must be the lowercase slug from sets.json, got {name!r}")
    sname = "SET_" + name
    sc = bpy.data.scenes.get(sname)
    if sc is None:
        sc = bpy.data.scenes.new(sname)
    elif clear:
        _clear_scene(sc)
    sc["studio_set"] = name
    coll = next((c for c in sc.collection.children if c.get("studio_set") == name), None)
    if coll is None:
        coll = bpy.data.collections.new(sname)       # Blender appends .001 if the name is taken elsewhere
        coll["studio_set"] = name
        sc.collection.children.link(coll)
    sc.render.fps = int(fps)
    sc.render.resolution_x, sc.render.resolution_y = int(res[0]), int(res[1])
    sc.render.resolution_percentage = 100
    if frame_range:
        sc.frame_start, sc.frame_end = int(frame_range[0]), int(frame_range[1])
    win = _window()
    if win is not None:
        win.scene = sc
    vl = sc.view_layers[0]
    lc = _find_layer_coll(vl.layer_collection, coll)
    if lc:
        vl.active_layer_collection = lc
    print(f"[studio_live] set {sname}: collection {coll.name}, {res[0]}x{res[1]} @ {fps} fps")
    return coll


# ============================================================================ render engine

def safe_engine(scene=None, want="EEVEE"):
    """Assign an engine by family ('EEVEE', 'CYCLES', 'WORKBENCH'). scene.render.engine under-reports, so we
    try known ids and fall back to the valid ids listed in the TypeError. Returns the id set."""
    sc = scene or bpy.context.scene
    fam = want.upper()
    if fam in sc.render.engine:
        return sc.render.engine
    tries = {"EEVEE": ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"), "CYCLES": ("CYCLES",),
             "WORKBENCH": ("BLENDER_WORKBENCH",)}.get(fam, (want,))
    valid = []
    for eid in tries:
        try:
            sc.render.engine = eid
            return eid
        except TypeError as e:
            valid = _enum_ids_from_error(e)
    pick = next((v for v in valid if fam in v), None)
    if pick:
        sc.render.engine = pick
        return pick
    raise RuntimeError(f"no {fam} render engine on this Blender; valid engines: {valid}")


def setup_render_safe(**kw):
    """common.setup_render() for hero renders, keeping the set's fps/frames unless given. On 5.3 API drift
    (renamed engine id, eevee props, AgX look names) it falls back to a safe subset instead of failing."""
    sc = bpy.context.scene
    fps = sc.render.fps
    kw.setdefault("start", sc.frame_start)
    kw.setdefault("end", sc.frame_end)
    kw.setdefault("res", (sc.render.resolution_x, sc.render.resolution_y))
    try:
        C.setup_render(**kw)
    except (TypeError, AttributeError, KeyError, ValueError) as e:
        print(f"[studio_live] common.setup_render failed on {bpy.app.version_string} ({e}); applying safe subset")
        safe_engine(sc, "EEVEE")
        sc.frame_start, sc.frame_end = kw["start"], kw["end"]
        sc.render.resolution_x, sc.render.resolution_y = kw["res"]
        sc.render.resolution_percentage = 100
        try:
            sc.eevee.taa_render_samples = kw.get("samples", 48)
        except Exception:
            pass
        _set_enum(sc.view_settings, "view_transform", ["AgX", "Filmic", "Standard"])
        look = kw.get("look", "AgX - Medium High Contrast")
        _set_enum(sc.view_settings, "look", [look, look.replace("AgX - ", ""), "None"])
        sc.view_settings.exposure = kw.get("exposure", 0.0)
    sc.render.fps = fps                       # common forces 24 fps
    return sc


# ============================================================================ shots -> cameras

# vertical slice of the subject visible in frame, as a fraction of subject height (1.0 = head to toe)
SIZE_FRAME = {"ECU": 0.07, "BCU": 0.11, "CU": 0.2, "MCU": 0.34, "MS": 0.52, "MLS": 0.75, "FS": 1.15,
              "LS": 1.35, "MWS": 1.7, "WS": 2.4, "VWS": 4.0, "EWS": 6.5}
# aim height as a fraction of subject height
SIZE_AIM = {"ECU": 0.93, "BCU": 0.92, "CU": 0.9, "MCU": 0.86, "MS": 0.76, "MLS": 0.65, "FS": 0.52,
            "LS": 0.5, "MWS": 0.48, "WS": 0.45, "VWS": 0.42, "EWS": 0.4}
SIZE_ALIAS = {"XCU": "ECU", "EXTREMECLOSEUP": "ECU", "INSERT": "ECU", "DETAIL": "ECU", "BIGCLOSEUP": "BCU",
              "CLOSEUP": "CU", "CLOSE": "CU", "MEDIUMCLOSEUP": "MCU", "MEDIUMCLOSE": "MCU", "MEDIUM": "MS",
              "MID": "MS", "OTS": "MS", "OVERTHESHOULDER": "MS", "TWOSHOT": "MLS", "COWBOY": "MLS",
              "TWO": "MLS", "MEDIUMLONG": "MLS", "MEDIUMFULL": "MLS", "FULL": "FS", "LONG": "LS", "MEDIUMWIDE": "MWS",
              "WIDE": "WS", "VERYWIDE": "VWS", "EXTREMEWIDE": "EWS", "ELS": "EWS", "EXTREMELONG": "EWS",
              "ESTABLISHING": "EWS", "POV": "MS"}
ANGLE_EL = [("overhead", 85.0), ("top", 85.0), ("bird", 70.0), ("worm", -40.0), ("high", 25.0),
            ("low", -18.0), ("eye", 0.0), ("dutch", 0.0)]
SPEED = {"slow": 0.6, "medium": 1.0, "fast": 1.5}


def _norm_size(size):
    k = re.sub(r"[^A-Z]", "", str(size or "MS").upper()).replace("SHOT", "")
    k = SIZE_ALIAS.get(k, k)
    if k not in SIZE_FRAME:
        print(f"[studio_live] unknown shot size {size!r}; using MS")
        k = "MS"
    return k


def _angle(angle):
    a = str(angle or "eye").lower()
    el = next((v for key, v in ANGLE_EL if key in a), 0.0)
    roll = 12.0 if ("dutch" in a or "canted" in a) else 0.0
    return el, roll


def _move(shot):
    """-> (kind, sign, magnitude, handheld, easing, aim_follow, text) from shot.camera.move (object or line)."""
    cam = shot.get("camera") or {}
    if isinstance(cam, str):
        cam = {"move": cam}
    mv = cam.get("move") or {}
    if isinstance(mv, str):
        mv = {"line": mv, "type": mv}
    text = f"{mv.get('type') or ''} {mv.get('line') or ''}".lower().replace("-", " ").replace("_", " ")
    has = lambda *ws: any(re.search(r"\b" + re.escape(w) + r"\b", text) for w in ws)
    if has("dolly zoom", "vertigo"):
        kind = "dolly_zoom"
    elif has("zoom in"):
        kind = "zoom_in"
    elif has("zoom out"):
        kind = "zoom_out"
    elif has("whip"):
        kind = "whip"
    elif has("orbit", "arc", "circle"):
        kind = "orbit"
    elif has("crane", "pedestal", "boom", "jib"):
        kind = "crane_down" if has("down", "descend", "lower") else "crane_up"
    elif has("push", "dolly in", "track in", "creep in", "move in"):
        kind = "push_in"
    elif has("pull", "dolly out", "track out", "back out", "reveal"):
        kind = "pull_out"
    elif has("tracking", "track", "truck", "crab", "follow", "lateral"):
        kind = "track"
    elif has("pan"):
        kind = "pan"
    elif has("tilt"):
        kind = "tilt_down" if has("down") else "tilt_up"
    elif has("dolly"):
        kind = "push_in"
    else:
        kind = "locked"                      # locked, static, handheld-only, unknown
    sign = -1.0 if has("left", "counterclockwise", "ccw") else 1.0
    if kind == "dolly_zoom":                 # default: dolly out + zoom in; "dolly in"/"zoom out" reverses
        sign = -1.0 if has("dolly in", "push in", "zoom out") else 1.0
    mag = SPEED.get(str(mv.get("speed") or "").lower(), next((v for k, v in SPEED.items() if has(k)), 1.0))
    handheld = has("handheld", "hand held", "shaky", "documentary")
    if has("ease in out", "inertia"):
        easing = "inout"
    elif has("ease out"):
        easing = "out"
    elif has("ease in"):
        easing = "in"
    elif has("linear", "constant"):
        easing = "linear"
    else:
        easing = "out" if mv.get("moving_at_start") else "inout"
    return kind, sign, mag, handheld, easing, has("pedestal"), text.strip()


def _ease(t, easing):
    if easing == "linear":
        return t
    if easing == "in":
        return t * t
    if easing == "out":
        return 1.0 - (1.0 - t) ** 2
    return t * t * (3.0 - 2.0 * t)


def _lerp(a, b, t):
    return a + (b - a) * t


def _bbox_world(o):
    pts = []
    for ob in [o] + list(o.children_recursive):
        if ob.type in {"MESH", "CURVE", "SURFACE", "META", "FONT"}:
            pts += [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    return pts


def _subject_of(o):
    """(base point on the ground under the subject, subject height)."""
    pts = _bbox_world(o)
    if not pts:
        return o.matrix_world.translation.copy(), float(o.get("studio_height", 1.7))
    zs = [p.z for p in pts]
    base = Vector((sum(p.x for p in pts) / len(pts), sum(p.y for p in pts) / len(pts), min(zs)))
    return base, float(o.get("studio_height", max(zs) - min(zs)) or 1.7)


def _resolve_targets(shot, target, coll):
    names = set(coll.all_objects.keys())
    if target is not None:
        if isinstance(target, str):
            o = bpy.data.objects.get(target)
            if o is None:
                raise KeyError(f"target object {target!r} not found")
            return [o]
        if hasattr(target, "matrix_world"):
            return [target]
        if isinstance(target, (list, tuple)) and target and all(isinstance(t, str) or hasattr(t, "matrix_world")
                                                                for t in target):
            objs = [bpy.data.objects.get(t) if isinstance(t, str) else t for t in target]
            if None in objs:
                raise KeyError(f"target objects not found in {target!r}")
            return objs
        return [tuple(float(x) for x in target)]
    found = []
    for nm in shot.get("characters") or []:
        o = bpy.data.objects.get("CHR_" + obj_key(nm))
        if o is not None and o.name in names:
            found.append(o)
    if not found:
        for nm in shot.get("props") or []:
            o = bpy.data.objects.get("PROP_" + obj_key(nm))
            if o is not None and o.name in names:
                found.append(o)
    return found or [(0.0, 0.0, 0.0)]


def _vfov(lens, sensor, aspect):
    half = (sensor / 2.0) / lens
    return 2.0 * math.atan(half / aspect if aspect >= 1.0 else half)


def add_shot_camera(shot, target=None, subject_height=None, azimuth_deg=None, distance_scale=1.0,
                    step=2, end_inclusive=False, sensor=36.0):
    """Create CAM_<shot.id> in the context set (use inside `with S.in_set(...)`), keyed over the shot's frames.

    shots.json frames are [start, end): keys run start .. end-1 (end_inclusive=True keys through `end`).
    camera.size -> distance (subject fills the size's share of frame height at camera.lens_mm),
    camera.angle -> elevation/roll, camera.move.type/line -> keyframes (sampled every `step` frames,
    linear interpolation, easing from the line), handheld -> common.shake noise over the shot range.
    Target: `target` (object, name or xyz) else the shot's CHR_<character>s, else PROP_<prop>s, else origin.
    Optional shot.camera keys honoured: azimuth_deg (0 = camera on -Y looking +Y), distance_m, fstop.
    Re-running replaces the camera (idempotent)."""
    sc, coll = _active_set()
    sid = str(shot.get("id", ""))
    if not re.match(r"^[A-Za-z0-9_]+$", sid):
        raise ValueError(f"shot id {sid!r} must be letters/digits/underscore (it becomes CAM_<id>)")
    cname = "CAM_" + sid
    old = bpy.data.objects.get(cname)
    if old is not None and any(s != sc for s in old.users_scene):
        raise RuntimeError(f"{cname} already exists in another scene {[s.name for s in old.users_scene]}: "
                           "each shot belongs to exactly one set")
    cam_spec = shot.get("camera") or {}
    if isinstance(cam_spec, str):
        cam_spec = {"move": cam_spec}
    lens = float(cam_spec.get("lens_mm") or 35.0)
    size = _norm_size(cam_spec.get("size"))
    el, roll = _angle(cam_spec.get("angle"))
    az = float(azimuth_deg if azimuth_deg is not None else cam_spec.get("azimuth_deg", 0.0))
    kind, sign, mag, handheld, easing, aim_follow, text = _move(shot)

    start, end = int(shot["start"]), int(shot["end"])
    f0, f1 = start, (end if end_inclusive else end - 1)
    f1 = max(f0, f1)

    bpy.context.view_layer.update()
    tg = _resolve_targets(shot, target, coll)
    bases, heights = [], []
    for t in tg:
        if isinstance(t, tuple):
            bases.append(Vector(t)); heights.append(float(subject_height or 1.7))
        else:
            b, h = _subject_of(t)
            bases.append(b); heights.append(float(subject_height or h))
    base = sum(bases, Vector()) / len(bases)
    H = max(heights)
    aspect = sc.render.resolution_x / max(1, sc.render.resolution_y)
    frame_h = SIZE_FRAME[size] * H
    if len(bases) > 1:                                         # two-shot: fit the spread across the frame
        span = max((a - b).length for a in bases for b in bases)
        frame_h = max(frame_h, (span + 0.6) * 1.2 / aspect)
    d = float(cam_spec.get("distance_m") or frame_h / (2.0 * math.tan(_vfov(lens, sensor, aspect) / 2.0)))
    d *= distance_scale
    P = base + Vector((0.0, 0.0, H * SIZE_AIM[size]))
    ground = base.z

    def pose(t):
        e = _ease(t, easing)
        L, dist, A, aim = lens, d, az, P.copy()
        if kind == "push_in":
            dist = d * _lerp(1 + 0.2 * mag, 1 - 0.2 * mag, e)
        elif kind == "pull_out":
            dist = d * _lerp(1 - 0.2 * mag, 1 + 0.3 * mag, e)
        elif kind == "zoom_in":
            L = lens * _lerp(1 / (1 + 0.25 * mag), 1 + 0.25 * mag, e)
        elif kind == "zoom_out":
            L = lens * _lerp(1 + 0.25 * mag, 1 / (1 + 0.25 * mag), e)
        elif kind == "dolly_zoom":
            k = _lerp(0.75, 1.35, e) if sign > 0 else _lerp(1.35, 0.75, e)
            dist, L = d * k, lens * k
        elif kind == "orbit":
            A = az + sign * _lerp(-15.0 * mag, 15.0 * mag, e)
        a, ev = math.radians(A), math.radians(el)
        cam = P + Vector((math.sin(a) * math.cos(ev), -math.cos(a) * math.cos(ev), math.sin(ev))) * max(dist, 0.05)
        if kind == "track":
            right = Vector((math.cos(math.radians(az)), math.sin(math.radians(az)), 0.0))
            off = right * sign * _lerp(-0.18, 0.18, e) * d * mag
            cam += off; aim += off
        elif kind in ("crane_up", "crane_down"):
            dz = (1 if kind == "crane_up" else -1) * _lerp(-0.25, 0.25, e) * d * mag
            cam.z += dz
            if aim_follow:
                aim.z += dz
        elif kind in ("pan", "whip"):
            span = (90.0 if kind == "whip" else 30.0 * mag)
            yaw = math.radians(sign * _lerp(span / 2, -span / 2, e))
            aim = cam + Matrix.Rotation(yaw, 3, "Z") @ (aim - cam)
        elif kind in ("tilt_up", "tilt_down"):
            ang = math.radians((1 if kind == "tilt_up" else -1) * _lerp(-12.0 * mag, 12.0 * mag, e))
            fwd = aim - cam
            axis = fwd.cross(Vector((0, 0, 1)))
            if axis.length > 1e-6:
                aim = cam + Matrix.Rotation(ang, 3, axis.normalized()) @ fwd
        cam.z = max(cam.z, ground + 0.08)
        return cam, aim, L

    frames = [f0] if f1 == f0 else list(range(f0, f1 + 1, max(1, int(step))))
    if frames[-1] != f1:
        frames.append(f1)
    if kind == "locked":
        frames = sorted({f0, f1})
    loc0, aim0, L0 = pose(0.0)
    if old is not None:                      # replace only now that the shot validated (idempotent re-run)
        data = old.data
        bpy.data.objects.remove(old, do_unlink=True)
        if data is not None and data.users == 0:
            bpy.data.cameras.remove(data)
    cam = C.camera(cname, loc=tuple(loc0), target=tuple(aim0), lens=L0, sensor=sensor,
                   clip=(0.05, max(500.0, d * 80.0)), coll=coll)
    cam.data.sensor_fit = "AUTO"
    fstop = cam_spec.get("fstop")
    if fstop:
        cam.data.dof.use_dof = True
        cam.data.dof.aperture_fstop = float(fstop)
        if not isinstance(tg[0], tuple):
            cam.data.dof.focus_object = tg[0]
        else:
            cam.data.dof.focus_distance = d
    prev = None
    animate_lens = kind in ("zoom_in", "zoom_out", "dolly_zoom")
    for f in frames:
        t = 0.0 if f1 == f0 else (f - f0) / (f1 - f0)
        loc, aim, L = pose(t)
        q = (aim - loc).to_track_quat("-Z", "Y")
        if roll:
            q = q @ Quaternion((0.0, 0.0, 1.0), math.radians(roll))
        eul = q.to_euler("XYZ", prev) if prev is not None else q.to_euler("XYZ")
        prev = eul
        cam.location = loc
        cam.rotation_euler = eul
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
        if animate_lens:
            cam.data.lens = L
            cam.data.keyframe_insert("lens", frame=f)
    C.set_interp(cam, "LINEAR")
    if animate_lens:
        C.set_interp(cam.data, "LINEAR")
    if handheld:
        C.shake(cam, amp=0.008 * mag, rot_amp=0.0035 * mag, scale=14.0,
                seed=sum(map(ord, sid)) % 997, start=f0, end=f1)
    obj_action = cam.animation_data.action if cam.animation_data else None
    if obj_action is not None:
        obj_action.name = cname + "_action"                      # glTF animation name
    dad = cam.data.animation_data
    if dad and dad.action and dad.action != obj_action:          # 5.x may share one slotted action
        dad.action.name = cname + "_lens_action"
    # extras for the three.js player (exported with export_extras)
    cam["shot_id"] = sid
    cam["frame_start"], cam["frame_end"], cam["frame_last"] = start, end, f1
    cam["lens_mm"], cam["lens_mm_start"], cam["lens_mm_end"] = lens, pose(0.0)[2], pose(1.0)[2]
    cam["size"], cam["move"], cam["focus_distance_m"] = size, kind + ("+handheld" if handheld else ""), round(d, 3)
    for m in [m for m in sc.timeline_markers if m.name == sid]:
        sc.timeline_markers.remove(m)
    mk = sc.timeline_markers.new(sid, frame=start)
    mk.camera = cam
    cams = [o for o in coll.all_objects if o.type == "CAMERA" and "frame_start" in o]
    sc.frame_start = min(int(o["frame_start"]) for o in cams)
    sc.frame_end = max(int(o.get("frame_last", int(o["frame_end"]) - 1)) for o in cams)
    sc.camera = cam
    print(f"[studio_live] {cname}: {size} {lens:g}mm el {el:g} az {az:g} d {d:.2f} m, move {kind}"
          f"{'+handheld' if handheld else ''} ({easing}), frames {f0}-{f1}, {len(frames)} keys, "
          f"target {[getattr(t, 'name', t) for t in tg]}")
    return cam


def load_shots(shots_path, set_name=None):
    with open(shots_path, encoding="utf-8") as fh:
        film = json.load(fh)
    shots = film.get("shots", [])
    if set_name is not None:
        shots = [s for s in shots if s.get("set") == set_name]
    return film, shots


def cameras_for_set(shots_path, set_name, **kw):
    """add_shot_camera for every shot of `set_name` in shots.json (call inside `with S.in_set(set_name):`)."""
    _, shots = load_shots(shots_path, set_name)
    if not shots:
        raise RuntimeError(f"no shots with set == {set_name!r} in {shots_path}")
    return [add_shot_camera(s, **kw) for s in shots]


def use_shot_camera(shot_or_id, at="mid"):
    """Scene camera := CAM_<id>, current frame := start | mid | end | <int>. Then call the MCP `look` tool
    with mode='camera'. Returns the frame."""
    sid = shot_or_id.get("id") if isinstance(shot_or_id, dict) else str(shot_or_id)
    cam = bpy.data.objects.get("CAM_" + sid)
    if cam is None:
        raise KeyError(f"CAM_{sid} not found")
    sc = bpy.context.scene
    f0 = int(cam.get("frame_start", sc.frame_start))
    f1 = int(cam.get("frame_last", max(f0, int(cam.get("frame_end", sc.frame_end + 1)) - 1)))
    f = {"start": f0, "end": f1, "mid": (f0 + f1) // 2}.get(at, at)
    sc.camera = cam
    sc.frame_set(int(f))
    return int(f)


# ============================================================================ placeholders

def _remove_tree(name):
    o = bpy.data.objects.get(name)
    if o is None:
        return
    for ob in list(o.children_recursive) + [o]:
        bpy.data.objects.remove(ob, do_unlink=True)


def placeholder_character(name, height=1.75, loc=(0.0, 0.0, 0.0), yaw_deg=0.0, color=(0.55, 0.5, 0.46),
                          coll=None):
    """Rig-less stand-in: empty CHR_<NAME> at the feet + capsule body + head + nose pointing -Y (its facing).
    Plain Principled material (no bake needed). Animate the root (location/rotation) for blocking."""
    key = obj_key(name)
    root_name = "CHR_" + key
    coll = coll or _active_set()[1]
    _remove_tree(root_name)
    H = float(height)
    hr, br = 0.065 * H, 0.11 * H
    body_top = H - 2.0 * hr - 0.01 * H
    mat = bpy.data.materials.get("CHRMAT_" + key) or C.mat_principled("CHRMAT_" + key, tuple(color), rough=0.6)
    root = C.empty(root_name, tuple(loc), coll, "PLAIN_AXES")
    root.rotation_euler = (0.0, 0.0, math.radians(yaw_deg))
    root["studio_height"], root["studio_kind"] = H, "character"
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=br)
    lc = max(0.0, body_top - 2.0 * br)
    for v in bm.verts:
        v.co.z += (lc / 2.0 if v.co.z >= 0 else -lc / 2.0) + br + lc / 2.0
    body = C.from_bmesh(root_name + "_body", bm, coll)
    head = C.prim("sphere", root_name + "_head", loc=(0.0, 0.0, H - hr), coll=coll, r=hr, u=24, v=12)
    nose = C.prim("cone", root_name + "_nose", loc=(0.0, -hr * 0.95, H - hr), rot=(math.radians(90), 0.0, 0.0),
                  coll=coll, r1=hr * 0.25, r2=0.0, depth=hr * 0.5, segments=12)
    for ob in (body, head, nose):
        C.set_mat(ob, mat)
        ob.parent = root                     # local placement, no inverse: children follow the root
    return root


def placeholder_prop(name, size=(0.3, 0.3, 0.3), loc=(0.0, 0.0, 0.0), yaw_deg=0.0, color=(0.42, 0.4, 0.38),
                     coll=None):
    """PROP_<NAME>: bevelled box with its base at loc (z = ground). Plain material."""
    key = obj_key(name)
    pname = "PROP_" + key
    coll = coll or _active_set()[1]
    _remove_tree(pname)
    sx, sy, sz = (size, size, size) if isinstance(size, (int, float)) else size
    o = C.prim("cube", pname, loc=(loc[0], loc[1], loc[2] + sz / 2.0), rot=(0.0, 0.0, math.radians(yaw_deg)),
               scale=(sx, sy, sz), coll=coll, smooth=False)
    C.bevel(o, width=min(sx, sy, sz) * 0.06, segments=2)
    mat = bpy.data.materials.get("PROPMAT_" + key) or C.mat_principled("PROPMAT_" + key, tuple(color), rough=0.55)
    C.set_mat(o, mat)
    o["studio_height"], o["studio_kind"] = sz, "prop"
    return o


# ============================================================================ bake procedural -> textures

PLAIN_NODES = {"BSDF_PRINCIPLED", "OUTPUT_MATERIAL", "TEX_IMAGE", "UVMAP", "NORMAL_MAP", "MAPPING",
               "TEX_COORD", "SEPARATE_COLOR", "SEPRGB", "REROUTE", "FRAME"}


def _is_plain(mat):
    if mat is None or mat.node_tree is None:
        return True
    return all(n.type in PLAIN_NODES for n in mat.node_tree.nodes)


def _active_output(nt):
    outs = [n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"]
    return next((n for n in outs if n.is_active_output), outs[0] if outs else None)


def _sock(node, name):
    return next((s for s in node.inputs if s.name == name or s.identifier == name), None)


def _has_surface(mat):
    if mat.node_tree is None:
        return True
    out = _active_output(mat.node_tree)
    s = _sock(out, "Surface") if out is not None else None
    return bool(s is not None and s.is_linked)


def _main_principled(nt, out):
    surf = _sock(out, "Surface")
    if surf is None or not surf.is_linked:
        return None
    stack, seen = [surf.links[0].from_node], set()
    while stack:
        n = stack.pop(0)
        if n.name in seen:
            continue
        seen.add(n.name)
        if n.type == "BSDF_PRINCIPLED":
            return n
        stack += [i.links[0].from_node for i in n.inputs if i.is_linked]
    return None


def _swap_in(mat, sock_name, img):
    """Temporarily route one Principled input (or nothing, for NORMAL) to the output via Emission, and make an
    image node holding `img` active (the bake target). Returns an undo record."""
    nt = mat.node_tree
    out = _active_output(nt)
    rec = {"mat": mat, "nodes": [], "prev": None, "out": out}
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.nodes.active = tex
    tex.select = True
    rec["nodes"].append(tex)
    if sock_name is None or out is None:
        return rec
    surf = _sock(out, "Surface")
    rec["prev"] = surf.links[0].from_socket if surf.is_linked else None
    em = nt.nodes.new("ShaderNodeEmission")
    rec["nodes"].append(em)
    _sock(em, "Strength").default_value = 1.0
    bsdf = _main_principled(nt, out)
    src = _sock(bsdf, sock_name) if bsdf else None
    col = _sock(em, "Color")
    if src is not None and src.is_linked:
        nt.links.new(src.links[0].from_socket, col)
    else:
        if src is not None:
            v = src.default_value
        else:                                   # no Principled: fall back to viewport values
            v = {"Base Color": mat.diffuse_color, "Roughness": mat.roughness, "Metallic": mat.metallic}.get(sock_name, 0.0)
        col.default_value = (float(v), float(v), float(v), 1.0) if isinstance(v, (int, float)) else \
            (v[0], v[1], v[2], 1.0)
    nt.links.new(em.outputs[0], surf)
    return rec


def _swap_out(rec):
    nt = rec["mat"].node_tree
    for n in rec["nodes"]:
        nt.nodes.remove(n)
    if rec["prev"] is not None and rec["out"] is not None:
        nt.links.new(rec["prev"], _sock(rec["out"], "Surface"))


def _ctx_for(o):
    win = _window()
    kw = {"active_object": o, "object": o, "selected_objects": [o], "selected_editable_objects": [o]}
    if win is not None:
        kw["window"] = win
        area = next((a for a in win.screen.areas if a.type == "VIEW_3D"), None)
        if area is not None:
            kw["area"] = area
            reg = next((r for r in area.regions if r.type == "WINDOW"), None)
            if reg is not None:
                kw["region"] = reg
    return kw


def _emission_used(mat):
    nt = mat.node_tree
    b = _main_principled(nt, _active_output(nt)) if nt else None
    if b is None:
        return False, 0.0
    st, ec = _sock(b, "Emission Strength"), _sock(b, "Emission Color")
    s = 1.0 if st.is_linked else float(st.default_value)
    lit = ec.is_linked or max(ec.default_value[:3]) > 0.0
    return (s > 0.0 and lit), s


def _bake_mesh_object(o, size, out_dir, margin, normal):
    me = o.data
    vl = bpy.context.view_layer
    for ob in vl.objects:
        ob.select_set(False)
    o.select_set(True)
    vl.objects.active = o
    prev_uv = me.uv_layers.active.name if me.uv_layers.active else None
    uv = me.uv_layers.get("GLTF_BAKE") or me.uv_layers.new(name="GLTF_BAKE")
    if uv is None:
        raise RuntimeError(f"{o.name}: no free UV slot for GLTF_BAKE (8 UV maps max)")
    me.uv_layers.active = uv                  # smart_project writes the ACTIVE map; render-active map untouched
    try:
        with bpy.context.temp_override(**_ctx_for(o)):
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02)
    finally:
        if o.mode != "OBJECT":
            with bpy.context.temp_override(**_ctx_for(o)):
                bpy.ops.object.mode_set(mode="OBJECT")
    try:
        return _bake_passes(o, me, size, out_dir, margin, normal)
    finally:
        if prev_uv and prev_uv in me.uv_layers:
            me.uv_layers.active = me.uv_layers[prev_uv]


def _bake_passes(o, me, size, out_dir, margin, normal):
    bake_kw = {"margin": margin, "use_clear": True, "target": "IMAGE_TEXTURES"}
    if "uv_layer" in bpy.ops.object.bake.get_rna_type().properties:
        bake_kw["uv_layer"] = "GLTF_BAKE"     # bake into GLTF_BAKE while procedural 'UV' lookups keep their map
    mats = list(dict.fromkeys(s.material for s in o.material_slots if s.material))   # each material once
    emit = [_emission_used(m) for m in mats]
    passes = [("base", "Base Color", False), ("rough", "Roughness", True), ("metal", "Metallic", True)]
    if any(e for e, _ in emit):
        passes.append(("emit", "Emission Color", False))
    if normal:
        passes.append(("normal", None, True))
    imgs = {}
    for kind, sock, is_data in passes:
        nm = f"BAKE_{o.name}_{kind}"
        old = bpy.data.images.get(nm)
        if old is not None:
            bpy.data.images.remove(old)
        img = bpy.data.images.new(nm, size, size, alpha=False, float_buffer=False, is_data=is_data)
        if is_data:
            img.colorspace_settings.is_data = True
        recs = []
        try:
            for m in mats:
                recs.append(_swap_in(m, sock, img))
            with bpy.context.temp_override(**_ctx_for(o)):
                if kind == "normal":
                    bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT", **bake_kw)
                else:
                    bpy.ops.object.bake(type="EMIT", **bake_kw)
        finally:
            for r in reversed(recs):
                _swap_out(r)
        img.filepath_raw = os.path.join(out_dir, nm + ".png")
        img.file_format = "PNG"
        img.save()
        imgs[kind] = img
    strength = max([s for e, s in emit if e] or [0.0])
    return imgs, strength


def _baked_material(o, imgs, emit_strength):
    nm = "GLTF_" + o.name
    old = bpy.data.materials.get(nm)
    if old is not None:
        bpy.data.materials.remove(old)
    b = C.NB(nm)
    b.mat.name = nm
    uvn = b.n("ShaderNodeUVMap")
    uvn.uv_map = "GLTF_BAKE"

    def tex(img):
        t = b.n("ShaderNodeTexImage")
        t.image = img
        b.link(uvn.outputs[0], t.inputs["Vector"])
        return t
    def red(img):                       # grey data map -> scalar through Separate Color (glTF exporter pattern)
        sep = b.n("ShaderNodeSeparateColor")
        b.link(tex(img).outputs["Color"], sep.inputs[0])
        return sep.outputs[0]
    b.set("Base Color", tex(imgs["base"]).outputs["Color"])
    b.set("Roughness", red(imgs["rough"]))
    b.set("Metallic", red(imgs["metal"]))
    if "normal" in imgs:
        nmap = b.n("ShaderNodeNormalMap")
        nmap.uv_map = "GLTF_BAKE"
        b.link(tex(imgs["normal"]).outputs["Color"], nmap.inputs["Color"])
        b.set("Normal", nmap.outputs["Normal"])
    if "emit" in imgs:
        b.set("Emission Color", tex(imgs["emit"]).outputs["Color"])
        b.set("Emission Strength", float(emit_strength))
    return b.mat


def _flat_material(o):
    m0 = next((s.material for s in o.material_slots if s.material), None)
    col = tuple(m0.diffuse_color[:3]) if m0 else (0.5, 0.5, 0.5)
    old = bpy.data.materials.get("GLTF_" + o.name)
    if old is not None:
        bpy.data.materials.remove(old)
    return C.mat_principled("GLTF_" + o.name, col, rough=getattr(m0, "roughness", 0.5),
                            metal=getattr(m0, "metallic", 0.0))


def bake_for_gltf(target=None, size=1024, out_dir=None, margin=8, normal=True, flat_fallback=True):
    """Bake procedural (node-built) materials of mesh objects to PNGs and build one plain image-textured
    Principled material per object ('GLTF_<obj>'), recorded in obj['studio_baked_mat'].
    NON-DESTRUCTIVE: the original procedural materials stay assigned (EEVEE hero renders keep the look);
    export_set_glb() swaps the baked materials in only for the export.
    Skips objects whose materials are already plain (Principled/image/UV/normal-map nodes only) and
    objects without polygons; linked duplicates sharing a mesh+materials are baked once.
    target: object | name | collection | list | None (= the context set's collection). Cost: ~5 Cycles bakes
    per object (base, roughness, metallic, [emission], normal) - seconds each on small meshes; huge merged
    meshes (canyon terrain, temple) can take minutes and a 1024 atlas will look soft on them."""
    sc, coll = _active_set()
    if isinstance(target, str):
        target = bpy.data.objects.get(target) or bpy.data.collections.get(target)
    if target is None:
        objs = list(coll.all_objects)
    elif isinstance(target, bpy.types.Collection):
        objs = list(target.all_objects)
    elif isinstance(target, (list, tuple)):
        objs = [bpy.data.objects[t] if isinstance(t, str) else t for t in target]
    else:
        objs = [target]
    if out_dir is None:
        if not bpy.data.filepath:
            raise RuntimeError("save the set .blend first or pass out_dir")
        out_dir = os.path.join(os.path.dirname(bpy.data.filepath), "bake", sc.get("studio_set", sc.name))
    os.makedirs(out_dir, exist_ok=True)
    report = {"baked": [], "reused": [], "skipped": [], "failed": [], "out_dir": out_dir}
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    prev_engine = sc.render.engine
    prev_samples = getattr(getattr(sc, "cycles", None), "samples", None)
    cache = {}
    try:
        safe_engine(sc, "CYCLES")             # raises with the valid ids if Cycles is disabled
        sc.cycles.samples = 1                 # emission-swap and normal bakes need one sample
        for o in objs:
            if o.type != "MESH" or not len(o.data.polygons):
                report["skipped"].append((o.name, "not a mesh with faces"))
                continue
            mats = [s.material for s in o.material_slots if s.material]
            if not mats:
                report["skipped"].append((o.name, "no material"))
                continue
            if all(_is_plain(m) for m in mats):
                report["skipped"].append((o.name, "already plain"))
                continue
            if not all(_has_surface(m) for m in mats):
                report["skipped"].append((o.name, "volume-only/no surface material (glTF cannot carry volumes)"))
                continue
            key = (o.data.name, tuple(m.name for m in mats))
            if key in cache:
                o["studio_baked_mat"] = cache[key]
                report["reused"].append(o.name)
                continue
            try:
                imgs, strength = _bake_mesh_object(o, int(size), out_dir, int(margin), normal)
                m = _baked_material(o, imgs, strength)
                report["baked"].append(o.name)
            except Exception as e:
                report["failed"].append((o.name, str(e)[:200]))
                if not flat_fallback:
                    continue
                m = _flat_material(o)
            o["studio_baked_mat"] = m.name
            cache[key] = m.name
    finally:
        if bpy.context.object and bpy.context.object.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
        if prev_samples is not None:
            sc.cycles.samples = prev_samples
        try:
            sc.render.engine = prev_engine
        except TypeError:
            safe_engine(sc, "EEVEE")
    print(f"[studio_live] bake: {len(report['baked'])} baked, {len(report['reused'])} reused, "
          f"{len(report['skipped'])} skipped, {len(report['failed'])} failed -> {out_dir}")
    for name, why in report["failed"]:
        print(f"  FAILED {name}: {why}")
    return report


# ============================================================================ glTF export

# preferred value, or a list of acceptable enum values in order of preference
GLTF_WANT = {
    "export_format": ["GLB"],
    "use_active_scene": True,
    "use_active_collection": True,
    "use_active_collection_with_nested": True,
    "use_selection": False,
    "use_visible": False,
    "export_yup": True,
    "export_apply": True,
    "export_extras": True,
    "export_cameras": True,
    "export_lights": True,
    "export_materials": ["EXPORT"],
    "export_image_format": ["AUTO"],
    "export_animations": True,
    "export_animation_mode": ["ACTIONS", "ACTIVE_ACTIONS", "SCENE"],   # one glTF animation per CAM_ action
    "export_merge_animation": ["ACTION", "NONE"],
    "export_frame_range": False,
    "export_anim_slide_to_zero": False,
    "export_force_sampling": True,           # bakes common.shake() F-curve noise modifiers into the keys
    "export_optimize_animation_keep_anim_object": True,   # locked cameras keep their (constant) animation
    "export_bake_animation": False,
    # No KHR_animation_pointer: three.js GLTFLoader skips channels without a node target, so camera moves
    # would be lost. Lens zoom travels as node extras lens_mm_start/lens_mm_end instead (live test 2026-12-09).
    "export_pointer_animation": False,
    "export_convert_animation_pointer": False,
}


def gltf_export_kwargs(path, **overrides):
    """Build exporter kwargs from GLTF_WANT, keeping only properties/enum values this Blender's
    export_scene.gltf operator actually has (read from its RNA). Returns (kwargs, dropped)."""
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    kw, dropped = {"filepath": path}, []
    want = dict(GLTF_WANT)
    want.update(overrides)
    for k, v in want.items():
        if k not in props:
            dropped.append(k)
            continue
        p = props[k]
        if p.type == "ENUM":
            ids = [i.identifier for i in p.enum_items]
            cands = v if isinstance(v, (list, tuple)) else [v]
            if not ids:                         # dynamic enum (items from a callback, e.g. export_format on 5.3)
                kw[k] = cands[0]
                continue
            pick = next((c for c in cands if c in ids), None)
            if pick is None:
                dropped.append(f"{k}={cands} (valid {ids})")
                continue
            kw[k] = pick
        else:
            kw[k] = v
    return kw, dropped


def glb_summary(path):
    """Read a .glb's JSON chunk (stdlib only): cameras, camera node names, animations, lights."""
    with open(path, "rb") as fh:
        magic, _ver, _len = struct.unpack("<III", fh.read(12))
        if magic != 0x46546C67:
            raise ValueError(f"{path} is not a GLB")
        clen, ctype = struct.unpack("<II", fh.read(8))
        doc = json.loads(fh.read(clen).decode("utf-8"))
    nodes, acc = doc.get("nodes", []), doc.get("accessors", [])
    anims = []
    for a in doc.get("animations", []):
        tgt = sorted({nodes[c["target"]["node"]].get("name", "?") for c in a.get("channels", [])
                      if "node" in c.get("target", {})})
        ins = [acc[s["input"]] for s in a.get("samplers", []) if s.get("input") is not None]
        t0 = min((x.get("min", [None])[0] for x in ins if x.get("min")), default=None)
        t1 = max((x.get("max", [None])[0] for x in ins if x.get("max")), default=None)
        anims.append({"name": a.get("name"), "targets": tgt, "t": [t0, t1]})   # seconds (time base check)
    return {"cameras": len(doc.get("cameras", [])),
            "camera_nodes": [n.get("name") for n in nodes if "camera" in n],
            "animations": anims,
            "lights": len(doc.get("extensions", {}).get("KHR_lights_punctual", {}).get("lights", [])),
            "meshes": len(doc.get("meshes", [])), "materials": len(doc.get("materials", [])),
            "extensionsUsed": doc.get("extensionsUsed", [])}


def export_set_glb(set_name, path, expect_shots=None, **overrides):
    """Export the SET_<set_name> collection (nested) of scene SET_<set_name> to `path` (.glb): meshes
    (modifiers applied), lights, every CAM_<id> with its own action, Y-up. Baked materials recorded by
    bake_for_gltf() are swapped in for the export and the originals restored afterwards.
    expect_shots: shot ids that must have a CAM_ in the set (raises before exporting if any is missing)."""
    path = os.path.abspath(path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with in_set(set_name) as (sc, coll):
        cams = sorted(o.name for o in coll.all_objects if o.type == "CAMERA" and o.name.startswith("CAM_"))
        if expect_shots:
            missing = [s for s in expect_shots if "CAM_" + str(s) not in cams]
            if missing:
                raise RuntimeError(f"set {set_name}: no camera for shots {missing}; run add_shot_camera first")
        if not cams:
            print(f"[studio_live] WARNING: set {set_name} has no CAM_ cameras")
        kw, dropped = gltf_export_kwargs(path, **overrides)
        saved = []
        for o in coll.all_objects:
            m = bpy.data.materials.get(o.get("studio_baked_mat", "")) if o.type == "MESH" else None
            if m is None:
                continue
            saved.append((o, [s.material for s in o.material_slots]))
        try:
            for o, _ in saved:
                m = bpy.data.materials[o["studio_baked_mat"]]
                for s in o.material_slots:
                    s.material = m
            res = bpy.ops.export_scene.gltf(**kw)
        finally:
            for o, mats in reversed(saved):
                for s, m in zip(o.material_slots, mats):
                    s.material = m
    if "FINISHED" not in res or not os.path.exists(path):
        raise RuntimeError(f"glTF export did not finish ({res}) -> {path}")
    info = glb_summary(path)
    print(f"[studio_live] exported {path} ({os.path.getsize(path) / 1e6:.2f} MB): "
          f"mode {kw.get('export_animation_mode')}, {info['cameras']} cameras, "
          f"{len(info['animations'])} animations, {info['lights']} lights; swapped {len(saved)} baked materials")
    if dropped:
        print(f"[studio_live] exporter options not on this Blender (skipped): {dropped}")
    return {"path": path, "cameras_in_set": cams, "kwargs": kw, "dropped": dropped, **info}


# ============================================================================ hero render (EEVEE, live window)

def hero_render(shot_or_id, out_dir, samples=32, pct=100):
    """Render ONE shot as a PNG sequence with EEVEE in the live window: out_dir/######.png (absolute frames).
    BLOCKS the Blender UI (and the MCP) until done. Restores frame range, camera and output path after."""
    sid = shot_or_id.get("id") if isinstance(shot_or_id, dict) else str(shot_or_id)
    cam = bpy.data.objects.get("CAM_" + sid)
    if cam is None:
        raise KeyError(f"CAM_{sid} not found")
    sc = bpy.context.scene
    keep = (sc.frame_start, sc.frame_end, sc.camera, sc.render.filepath, sc.render.engine,
            sc.render.resolution_percentage)
    os.makedirs(out_dir, exist_ok=True)
    try:
        safe_engine(sc, "EEVEE")
        try:
            sc.eevee.taa_render_samples = int(samples)
        except Exception:
            pass
        sc.render.resolution_percentage = int(pct)
        f0 = int(cam["frame_start"])
        sc.frame_start = f0
        sc.frame_end = int(cam.get("frame_last", max(f0, int(cam["frame_end"]) - 1)))
        sc.camera = cam
        sc.render.image_settings.file_format = "PNG"
        sc.render.filepath = os.path.join(os.path.abspath(out_dir), "######")  # 000048.png: absolute frame, 6 digits
        win = _window()
        with bpy.context.temp_override(**({"window": win} if win is not None else {})):
            bpy.ops.render.render(animation=True)
    finally:
        (sc.frame_start, sc.frame_end, sc.camera, sc.render.filepath, eng, sc.render.resolution_percentage) = keep
        try:
            sc.render.engine = eng
        except TypeError:
            pass
    return out_dir
