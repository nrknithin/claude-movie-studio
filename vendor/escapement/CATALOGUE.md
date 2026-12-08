# escapement builder catalogue

Signatures read from `lib/*.py` at 02cf7a4 (file:line). Units are metres, Z up. `coll` = target collection
(pass the set collection from `S.in_set()`). Cost: **L** < 1 s, **M** seconds, **H** tens of seconds to minutes
or GPU-heavy to render. Import inside live Blender after the shim (`import studio_live as S; C = S.C`), then
e.g. `import car, act1_kit as K, act2lib as A, canyon as CY, desk as D, temple as T, tmat`.

Rule of thumb for the glTF path: everything below uses procedural node materials, so the three.js player
only sees them after `S.bake_for_gltf()`. Volumes (haze, fog, dust puffs, cloud volumes) and emission-only
light cards do not survive glTF at all; keep them for EEVEE hero shots.

## Core (`common.py`, also reachable as `S.C`)

| Builder | What | Cost |
|---|---|---|
| `prim(kind, name, loc, rot, scale, coll, **kw)` :294 | cube/cylinder/cone/sphere/ico/plane/torus via bmesh (kw: r, r1, r2, depth, segments, u, v, sub, R, xs, ys, smooth) | L |
| `mesh_obj(name, verts, faces, coll, smooth, sharp_angle)` :262 · `from_bmesh(name, bm, coll, ...)` :283 | bespoke geometry | L |
| `bevel(o, width, segments, angle, harden)` :332 · `subsurf(o, levels)` :343 · `apply_mods(o)` :350 | modifiers | L |
| `set_mat(o, mat, slot)` :361 · `parent(child, par, keep)` :372 · `empty(name, loc, coll, kind)` :380 · `collection(name)` :256 | scene plumbing | L |
| `make_gear(name, teeth, r, depth, thick, hole, rim, spokes, ..., windows='spokes'\|'holes'\|'solid')` :406 · `spin_gear(o, teeth, start, end, turns_per_sec, axis, phase, direction)` :469 | spur gear + meshing rotation | L |
| `fc_key(o, path, index, pairs, interp, easing, handle)` :476 · `key_vec(o, path, pairs, interp, easing)` :512 · `set_interp(o, interp, easing, path)` :524 · `fcurves(idblock)` :494 | keyframing (layered-action aware) | L |
| `shake(o, amp, rot_amp, scale, seed, start, end)` :533 | handheld noise (F-curve NOISE modifiers) | L |
| `look_at(o, target)` :560 · `track_to(o, target)` :566 | aim | L |
| `camera(name, loc, target, lens, fstop, focus, sensor, clip, coll)` :575 · `bind_cameras(cuts)` :598 | camera (sets scene.camera); marker camera cuts | L |
| `light(kind, name, loc, rot, energy, color, size, size_y, spot, blend, shadow_soft, coll, target, volume)` :607 | AREA/SPOT/POINT/SUN | L |
| `world_color(color, strength)` :160 · `world_sky(sun_elev_deg, sun_rot_deg, strength, ..., fog)` :209 · `world_hdri(name, strength, rot_z, tint, fog)` :178 · `add_world_fog(world, density, color, anisotropy)` :239 | world (HDRIs: city/courtyard/forest/interior/night/studio/sunrise/sunset .exr from Blender's bundled studio lights) | L (fog: H in EEVEE) |
| `setup_render(...)` :33 · `compositor(bloom, threshold, ..., shoulder, knee, cap)` :115 | EEVEE + highlight-shoulder compositor: hero renders only (use `S.setup_render_safe`) | L |
| `class NB(name)` :639 (`n, link, coord, noise, voronoi, ramp, mix, math, maprange, bump, set`) | node-material builder | L |
| `mat_principled(name, color, rough, metal, coat, emit, emit_strength)` :901 | plain material (no bake needed) | L |
| `mat_brass` :790 · `mat_metal` :811 · `mat_gold` :823 · `mat_carpaint` :827 · `mat_glass` :840 · `mat_rubber` :851 · `mat_concrete(wet)` :860 · `mat_rock` :876 · `mat_asphalt` :889 · `mat_emission` :783 · `mat_image(name, path, ...)` :911 | procedural materials | L (bake M) |
| `mat_volume(name, density, color, anisotropy, noise_scale, ...)` :925 · `volume_box(name, loc, size, mat, coll)` :963 | volumes (EEVEE only) | H render |
| NEVER: `reset()` :26, `finish(shot)` :985, `arg()` :975 | wipes the file / CLI rendering | - |

## Clockwork / horology (`act1_kit.py`)

| Builder | What | Cost |
|---|---|---|
| `materials()` :683 | dict: brass, brass_big, gold, gold_pol, chaton, rust, black_steel, steel_pol, steel, steel_dark, blued, ruby, geneve, geneve_rh, perlage, perlage_dark, mote, black | M |
| `gear(name, teeth, rp, thick, style='round'\|'pinion'\|'club'\|'trap', body='spokes', spokes, ..., mat, coll, bev, groove)` :83 · `gear_ring_teeth(...)` :158 · `phase_tooth_to/phase_gap_to(angle, teeth)` :163/:168 | horological wheels, meshing phase | L-M |
| `arbor(name, x, y, z0, z1, r, coll, M)` :293 · `bridge_plate(name, p0, p1, r0, r1, z, thick, coll, M, ...)` :350 · `ring_obj(...)` :364 · `castle_nut(...)` :1009 · `screw(loc, size, coll, mat, ...)` :261 · `jewel(loc, size, coll, M, ...)` :270 · `slab(name, outline, z0, z1, ...)` :341 · `band(...)` :317 | movement parts | L |
| `hairspring(name, r0, r1, coils, height, thick, coll, mat, ...)` :373 · `key_hairspring(o, shape_angles, frames_thetas)` :415 | balance spring with shape-key breathing | M |
| `gear_wall(name, M, f0, f1, center, size, count, ...)` :817 | dense background gear layer (linked duplicates) | M |
| `haze(...)` :709 · `haze_glow(...)` :720 · `haze_window(...)` :982 · `motes(...)` :856 · `sheen_card(...)` :792 | atmosphere / light rigs (EEVEE only) | H render |
| `orbit_pos(tgt, az_deg, elev_deg, dist)` :811 · `look_quat(...)` :921 · `key_cam_path(cam, frames, fn)` :929 · `catmull(pts, t)` :945 · `key_focus(cam, fv)` :1026 · `dof_settings(...)` :955 | camera path helpers | L |

## Vehicles (`car.py`, `canyon.py` driving)

| Builder | What | Cost |
|---|---|---|
| `car.build_car(coll=None, name='Car')` :785 | original mid-engine hypercar (~4.5 m), returns dict `root, wheels, wheel_radius, parts, mats, body, ...` | H (seconds to build, heavy materials) |
| `car.set_light(car, which, strength, frame, ...)` :1148 · `car.set_sweep(...)` :1171 · `car.spin_wheels(car, f0, f1, dist0, dist1)` :1180 | light keys, wheel roll | L |
| `canyon.get_car(coll)` :1687 · `canyon.proxy_car(coll)` :1646 | hero car with fallback proxy | M |
| `canyon.Road(s0, s1, ds, bumps)` :48 · `canyon.speed_curve(s_ref, f_ref, vkeys, f0, f1)` :1180 · `canyon.drive(car, road, s_fn, f0, f1, lane, ..., yaw_fn, lane_fn)` :1112 · `canyon.car_pose(road, s, lane)` :1204 | road centreline, speed profile, car dynamics (roll/pitch/steer/drift) | L-M |

## Environments

| Builder | What | Cost |
|---|---|---|
| `act2lib.build_studio(coll, voxel=False, cube=0.2)` :196 → dict (strips, strip_lights, panels, mats) · `act2lib.studio_props(coll, seed)` :437 · `act2lib.scatter_debris(coll, n, seed)` :524 | dark wet-concrete studio hall with LED strips (NOT a white cyclorama: for a cyc build a bent plane inline) | M |
| `act2lib.build_voxel_room(...)` :752 · `build_voxel_room2(...)` :979 · `voxel_surface(...)` :714 · `debris_surface(...)` :955 | geometry-nodes voxel disintegration | H |
| `act2lib.sun_vector(elev_deg, az_deg)` :1180 · `world_dusk2(sun, strength)` :1186 · `build_canyon2(coll, sun, seed)` :1409 · `build_canyon_plus(coll, sun, seed)` :1564 · `butte(...)` :1320 · `cliff_wall(...)` :1526 · `road_uv_plane(...)` :1509 | dusk desert vista with road, buttes, aerial haze in the shaders | H |
| `act2lib.spark_burst(coll, origin, frame, n, ...)` :1738 · `flash(...)` :1788 · `impulse(o, frame, amp, ...)` :1797 · `launch_dust(...)` :1679 | keyed FX, camera impulse | M |
| `canyon.build_environment(road, s_a, s_b, coll, res=1.6, left=90, right=230, seed, scatter_mult, mesas, cam_hint)` :794 | road + shoulders + cliff + terrain + scatter + mesas for a road section | H (large meshes) |
| `canyon.mat_sky_world(sun, strength, fog, ...)` :461 · `canyon.set_sun(azimuth_vec, elev_deg)` :31 · `canyon.sun_lamp(strength, color, angle)` :578 | canyon sky + sun | L |
| `canyon.dust_trail(...)` :1389 · `grit_spray(...)` :1495 · `motes(...)` :1538 · `lens_dust(...)` :1427 · `light_leak(...)` :1579 | dust / lens FX (volumes: EEVEE only) | H render |
| `canyon_slot.build_slot(road, s_a, s_b, coll, sun_side, fog, seed)` :71 | narrow slot canyon along a road | H |

## Temple and sky (`temple.py`, `tgeo.py`, `tmat.py`, `tclouds.py`, `tbillow.py`)

| Builder | What | Cost |
|---|---|---|
| `temple.make_materials()` :665 → dict · `temple.build_complex(coll, mats, hero=True)` :696 → `(Temple, objs)` | clockwork temple complex: gate, main hall, pavilions, towers, gardens, pool | H |
| `temple.Temple(coll, detail)` :152 + `wall_run` :796, `gate` :818, `main_hall` :875, `pavilion` :961, `tower` :977, `hero_tile_roof` :993 | parts of the complex | M-H |
| `temple.plateau(coll, mat, R, size, res, seed)` :1078 · `cloud_sea(coll, mat, z, ...)` :1103 · `cumulus_towers(coll, mat, specs)` :1132 · `far_peaks(coll, mat, n, ...)` :1156 | terrain + cloud surfaces | H |
| `tgeo.Geo` :13, `lathe` :89, `sweep` :131, `surface` :166, `box` :76, `ico` :187, `uvsphere` :197, `instances` :202, `along` :212, `class MB` :239, `geo_mesh(name, g, mats, coll, ...)` :310 | fast numpy mesh kernel for bespoke architecture | L |
| `tmat.m_gold, m_marble, m_enamel, m_lacquer, m_tiles, m_glazed, m_wood, m_water, m_foliage, m_grass, m_terrain, m_paving, m_emit_glass, m_dark, m_bronze` :31-:327 | temple materials | L (bake M) |
| `tmat.world_sky_clouds(sun_elev, sun_az, strength, cloud_cover, ...)` :555 · `m_cloud_surface/2` :345/:477 · `m_cloud_volume`/`m_cloud_vol2` :380/:425 | sky with procedural cumulus; cloud materials | M-H |
| `tclouds.cloud_field(...)` :22 · `towers(...)` :84 · `birds(coll, mat, n, ...)` :182 · `light_beams(...)` :270 · `pinnacles(...)` :288 | cloud sea, flock, god rays | H |
| `tbillow.billow_field(...)` :64 · `m_cloud_deck3(...)` :304 | billow cloud deck: **froze the upstream GPU; only if the user asks** | H+ |

## Desk / workshop props (`desk.py`, `desk_more.py`, `desk_tex.py`) — real scale, desk top z = 0

| Builder | What | Cost |
|---|---|---|
| `desk.box/cyl/revolve/extrude_poly/inst/place` :44/:51/:24/:58/:77/:71 | quick solids | L |
| `desk.make_watch(name, coll, M, rng, lid_angle, lid_mat)` :760 → `(root, gears, spec)` | open-face skeleton pocket watch; `M` needs keys gold, wheel or wbrass, perlage, wsteel, blued, ruby, enamel, crystal, dark (see reference-shots/act5_desk.py:46-65) | M |
| `desk.make_lamp(name, coll, enamel, steel, bulb_mat, inner)` :739 → `(root, head)` · `make_loupe(name, coll, brass, glass, black)` :692 · `make_pencil(name, color, length, coll, eraser, sharpen, mats)` :536 · `make_mech_pencil` :612 · `make_calipers` :631 · `make_tweezers` :658 · `make_screw` :686 · `make_chain` :968 · `make_shaving` :1017 · `make_sheet(name, img, w, h, loc, yaw, coll, ...)` :501 · `scatter_mesh(...)` :997 | bench props | L-M |
| `desk.mat_walnut` :91 · `mat_cedar` :241 · `mat_steel_brushed` :308 · `mat_caliper` :324 · `mat_wheel` :375 · `mat_cotes` :394 · `mat_guilloche` :419 · `mat_ceramic` :482 · `mat_plaster` :490 · `mat_crystal` :457 · `mat_sheet(name, img, ...)` :140 · `mat_photo(name, path)` :200 | materials (`mat_sheet/mat_photo/mat_cutmat` need image files) | L |
| `desk_more.make_books(name, coll, loc, yaw, specs, mats_cover, mat_pages_)` :143 · `make_pencil_cup(...)` :195 · `make_parts_tray(name, coll, loc, yaw, M, rng, nx, ny)` :287 · `fast_cubes(...)` :215 · `mat_pegboard` :97 · `mat_cloth` :114 · `mat_pages` :128 | set dressing | L-M |
| NEVER: `desk_more.install_lock_fix()` :11 | patches upstream gpu_guard render handlers | - |
| `desk_tex.save_png(path, arr)` :19 + `make_mat`, `make_bp_watch`, `make_bp_car`, `make_sk_gears`, `make_sk_car`, `make_photo_placeholder`, `make_pencil_foil` :358-:813 | numpy texture generators (blueprints, cutting mat): call with an explicit output path | M |

## Recipes

`reference-shots/` shows complete upstream builds: act1_gears (clockwork macro), act2_car (studio + car
assembly), act3_canyon (road drive), act4_temple (temple + clouds), act5_desk (desk + watch). Read, never import.
