## ADDED Requirements

### Requirement: Frame-synced sound effects
A sound effect with an `event` SHALL be placed so that its attack (struck sounds, default), its peak (swells) or its first sample lands on the first frame of that event, with the file starting on a whole frame of the film's fps. The event is `"start"` (the shot's first frame) or a name in the shot's `events` map in shots.json. Effects without `event` SHALL be placed by their `start` seconds as before, and a film without events SHALL keep its `mix_hash`.

#### Scenario: Struck sound
- **WHEN** an sfx file has its attack 0.30 s into the file and its event is frame 13 of a shot
- **THEN** `mix.mjs` starts the file on a whole frame and the attack in `audio/mix.wav` is within one frame of frame 13, and `audio.sfx[].placed` records the frames

#### Scenario: Swell
- **WHEN** an sfx has `align: "peak"`
- **THEN** the loudest point of the file lands on the event frame within one frame

#### Scenario: Unknown event
- **WHEN** an sfx names an event that the shot does not have
- **THEN** `node tools/manifest.mjs validate` exits 1 naming the sound and the shot

### Requirement: True-peak ceiling with synced effects
A mix that holds frame-synced effects SHALL be normalised to a true-peak ceiling of -2.5 dBTP, and the written mix SHALL be measured against it.

#### Scenario: Ceiling
- **WHEN** `mix.mjs` builds a mix with a synced effect
- **THEN** the measured true peak is at most -2.2 dBTP, else the run exits 1

### Requirement: Frame-synced sound cue planning
`sound_plan.mjs` SHALL, besides its existing derivation, treat a shots.json `sound` entry given as `{label, event, align}` as a request for a cue that carries `event` and `align`: it SHALL produce an sfx cue with `event` and `align`.

#### Scenario: Object sound entry
- **WHEN** a shot has `"sound": [{"label": "door slam", "event": "door_slam"}]`
- **THEN** the cue has `event: "door_slam"` and `align: "attack"`
