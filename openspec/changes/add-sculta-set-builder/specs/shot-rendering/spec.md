## ADDED Requirements

### Requirement: Cameras and lights from the shot plan
When a set glb has no camera for a shot, the player SHALL build the camera from the shot's camera block in `shots.json` (position, target, lens and moves keyed at film time), and SHALL add the lights and animated pieces listed for the set in `sets.json`. A camera present in the glb SHALL take precedence.

#### Scenario: Camera built in three.js
- **WHEN** a Sculta-built set glb has no `CAM_S02` node
- **THEN** shot S02 renders with the camera from its shots.json block and the render log says `camera: shots.json`
