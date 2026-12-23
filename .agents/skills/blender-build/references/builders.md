# Builder picks (escapement) for a set

Signatures and line numbers: `vendor/escapement/CATALOGUE.md`. Import after the shim, inside
`with S.in_set(SET) as (sc, coll):`. Cost = build time in the live window; render cost matters only for hero shots.
"glTF" = what survives into the player after `S.bake_for_gltf()`.

| Set need | Builder (module) | Makes | Build cost | glTF |
|---|---|---|---|---|
| any room / street block-out | `C.prim`, `C.mesh_obj`, `C.bevel`, `C.mat_principled` / `C.mat_concrete` / `C.mat_metal` (common) | walls, floors, furniture boxes | < 1 s | full (bake for procedural mats) |
| bespoke architecture | `tgeo.lathe/sweep/box/instances/along` + `tgeo.MB` + `geo_mesh` | columns, arches, rails, repeated details in one mesh | 1-5 s | full |
| workshop / desk / study | `desk.make_watch`, `make_lamp`, `make_loupe`, `make_pencil`, `make_calipers`, `make_tweezers`; `desk_more.make_books`, `make_pencil_cup`, `make_parts_tray`; `desk.mat_walnut`, `mat_plaster` | real-scale bench props (watch is ~5 cm) | 1-10 s | full; glass/crystal reads as plain glossy |
| clockwork / machinery | `act1_kit.materials()` + `gear`, `arbor`, `bridge_plate`, `hairspring`, `gear_wall`; `C.make_gear` + `C.spin_gear` | gear trains with meshing spin keys | 1-10 s | full, incl. spin animation (object rotation) |
| studio / warehouse interior | `act2lib.build_studio(coll)` + `studio_props(coll)` | dark wet-concrete hall, LED strips, cables, tyres | 5-20 s | geometry yes; LED strips are emissive (baked emission), strip lights export as lights |
| white cyclorama | none in escapement: bend a plane inline (`C.mesh_obj` quarter-circle cove) + `C.mat_principled` | infinite backdrop | < 1 s | full |
| vehicle | `car.build_car(coll, "Car")`; drive with `canyon.Road()` + `speed_curve` + `drive(car, road, s_fn, f0, f1)`; `car.spin_wheels` | hero hypercar with suspension/steer animation | 5-30 s | geometry + animation; paint flakes lost in bake |
| desert road / canyon | `canyon.Road()` + `canyon.build_environment(road, s_a, s_b, coll)` + `canyon.mat_sky_world`; or `act2lib.build_canyon2(coll, act2lib.sun_vector())` + `world_dusk2` (vista) | terrain, cliffs, scatter, mesas | 30 s - minutes, very large meshes | geometry yes but heavy (decimate or shorten `s_a..s_b`); aerial haze is shader-only |
| slot canyon | `canyon_slot.build_slot(road, s_a, s_b, coll)` | narrow walls along a road | 20-60 s | geometry; fog lost |
| temple / palace / gardens | `temple.make_materials()` + `temple.build_complex(coll, M)` (+ `plateau`, `far_peaks`) | clockwork temple complex | minutes | geometry yes (large); rotating rings animate |
| clouds / sky | `tmat.world_sky_clouds(...)`, `temple.cloud_sea`, `tclouds.cloud_field/towers` (surfaces); NOT `tbillow` unless asked | sky + cloud surfaces | 10 s - minutes | surfaces only; world sky is not in glTF (player sets its own sky) |
| atmosphere | `act1_kit.haze/haze_glow`, `C.volume_box`, `C.add_world_fog`, `canyon.dust_trail` | volumes | 1-10 s | NONE (EEVEE hero only) |
| FX | `act2lib.spark_burst`, `flash`, `impulse`; `tclouds.birds` | keyed sparks, light flash, camera kick, flock | 1-10 s | sparks/birds yes (objects + keys); flash light yes |

Budget: keep a set under ~1-2 M triangles and ~40 baked objects for a responsive player; prefer one merged mesh
(`tgeo.MB`, `act2lib.inst_mesh`) over thousands of objects. Build what the shots see: check every CAM_ before
dressing the back of the set.
