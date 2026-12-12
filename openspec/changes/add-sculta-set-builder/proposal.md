## Why

Sets are built in Blender: on the laptop through the Blender MCP, in the cloud through the headless `bpy` module (about 1 GB). Sculta is a small (about 1.7 MB) headless 3D/CAD engine for AI agents, written in Rust, with a CLI, a WASM build and an MCP server. If it can build the Estate House rooms and export glb, sets could be built anywhere quickly, and Blender would become optional. The claims are from the project and reviews, not tested by us, so this change starts with a spike and only continues if it passes. The spike ran on 2026-12-11 and passed (`feasibility.md`).

## What Changes

- **Spike (gate for the rest):** install Sculta in the cloud scratchpad (read its source and install script first), build one Estate House room (walls, floor, door, window, two furniture pieces, materials), export glb, check it with `glb_inspect` and render it in the player. Pass criteria: valid glb that three.js loads, named nodes per the object-naming contract, materials with base colour and roughness, build time and file size recorded. Result in `verification.md` and MEMORY.md (`sculta-spike: PASS|FAIL <reason>`). On FAIL the change ends there and is archived as a spike.
- **If it passes:**
  - `sets.json` gains `builder: blender|sculta` per set (default `blender`).
  - A `sculta-build` path in the blender-build skill (renamed in docs to "set build"): the same set description, the same naming contract, the same output `export/<set>.glb`.
  - **Cameras from shots.json:** when a set glb has no camera for a shot, the player builds it from the shot's camera block (position, target, lens, moves keyed at film time). Blender-built sets keep their keyed cameras.
  - Lights and animated set pieces (doors, the torch) that Sculta can't express are added by the player from `sets.json` (`lights[]`, `animations[]`).
- **Licence:** Sculta is GPL-3.0. It is run as a separate program or MCP server and never copied into this MIT repo. NOTICE.md lists it as an optional external tool.
- The Blender rules stay as they are: Blender only through the MCP on the laptop, the cloud bpy exception unchanged.

## Capabilities

### Modified Capabilities

- `blender-build`: Selectable set builder.
- `shot-rendering`: Cameras and lights from the shot plan.

## Impact

- Spike only: scratchpad install, one test set, no repo code. Full change: `sets.json` schema, player camera builder, blender-build skill, `.mcp.json` optional `sculta` server entry, `workflow.json`, `films/_e2e` set built with Sculta.
- Depends on: `add-end-to-end-workflow-check`. Spike can run any time (no capability change); the rest after Milestone 1 (scope gate).
- Risk: medium. Unverified tool; GPL boundary.

Feasibility test runs: see `feasibility.md` in this change.
