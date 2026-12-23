## Context

Shots already carry deterministic frame bounds and contribute to render hashes. The crew knows the audio timestamps and the order of protected reveals.

## Goals / Non-Goals

Preserve live Blender and glTF staging, the existing cut renderer and FFmpeg. Support animated performances on assets that have the necessary facial targets. No automatic rig creation, creative sign-off, hosted editor, publication or vendor-specific video generation.

## Decisions

Use local integer frames, GSAP ease functions and an optional Theatre project export sampled on the same clock. Store the sampled result under each affected shot after an explicit bake. Fail on stale inputs. Apply offsets relative to a fresh camera pose and clear expression overrides between shots. Preserve lip sync. Generate private timing outputs only for rehearsals with valid reveal order. Use the Remotion caption interchange shape without a React rendering dependency.

## Risks / Trade-offs

Generated tracks increase shot JSON size. Keep curves short and limited to directed shots. Raw Theatre editor code and Remotion skill content stay out of the public repository. A timing check verifies ordering, never subjective acting quality.
