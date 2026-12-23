#!/usr/bin/env bash
# Local review render for the Linux cloud workspace. Use a separate checkout to preserve hand edits.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${BLENDER_PYTHON:?Set BLENDER_PYTHON to the scratch Python 3.13 interpreter with bpy 5.3.0}"
export OPENBLAS_NUM_THREADS=1
mkdir -p render/tmp out
(
  cd ../..
  node tools/manifest.mjs validate films/estate
  node tools/plot_lint.mjs films/estate --gate
  node tools/fountain_check.mjs films/estate
  node tools/dialogue_coverage.mjs films/estate
  node tools/preproduction_check.mjs films/estate
  node tools/validate_shots_ext.mjs films/estate/direction/shots.json --manifest films/estate/production-manifest.json
  node tools/scene_continuity.mjs films/estate
)
node production/review.mjs
g++ -std=c++17 -O3 -ffast-math -shared -fPIC production/ink.cpp -o render/tmp/ink.so
"$BLENDER_PYTHON" production/shoot.py
node production/review.mjs --prepare
"$BLENDER_PYTHON" production/render.py
python3 production/sound.py
python3 production/mix.py
python3 production/edit.py
node production/review.mjs --record
