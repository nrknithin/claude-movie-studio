## ADDED Requirements

### Requirement: Shot events for sound timing
A shot MAY have `events`, an object of lowercase slug names to integer global frames inside the shot. `validate_shots_ext.mjs` SHALL refuse an event outside the shot, the reserved name `start`, and a `sound` object that names an event the shot does not have. `events` SHALL NOT change a shot's `inputs_hash`.

#### Scenario: Event outside the shot
- **WHEN** a shot of frames 0-48 has `events: {"hit": 9999}`
- **THEN** `validate_shots_ext.mjs` exits 1 naming the shot and the event
