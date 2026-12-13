## ADDED Requirements

### Requirement: Delivered-file check
After every file it writes, `compose.mjs` SHALL check the delivered file with `tools/qc_final.mjs`, write `out/qc/<file>.json` and record the result in the manifest `qc`. Each finding SHALL be an `error`, a `warn` or a `note`. Compose SHALL exit 1, after writing the file and the manifest, only when there is an error.

#### Scenario: What is checked
- **WHEN** a file is checked
- **THEN** the check covers streams, size, fps, duration, `start_pts` of both streams, the first-second gate, black, frozen and silent stretches, loudness and true peak after encoding, and caption placement

#### Scenario: Black opening on a reel part
- **WHEN** a reel part's frames in the first 0.5 s are all black
- **THEN** the check reports an `error` `first_second` and compose exits 1 naming the part

#### Scenario: Same opening on the full film
- **WHEN** the full film opens on black (a title card)
- **THEN** the check reports a `warn`, not an error

#### Scenario: Stretches and loudness
- **WHEN** a file has a 3 s frozen picture, a 3 s silence or a true peak above -1 dBTP
- **THEN** each is reported as a `warn` (a true peak above 0 dBTP is an `error`)

### Requirement: First-second gate
The first-second gate SHALL look at the frames at 0, 0.5, 1, 1.5 and 2 s and fail a black opening, a still opening and a first timeline item with transition `fade_black`. It SHALL be a function other tools can import (`firstSecondGate` in `tools/lib/qc.mjs`).

#### Scenario: Still opening
- **WHEN** the five frames differ by less than 1.5 on average gray
- **THEN** the gate fails with reason `still_open`

### Requirement: Caption placement is reported, not changed
For reel parts with captions the check SHALL report where the captions sit against the reference line (must-read text above y 1248 of 1920) as a `note`, and no tool SHALL move the captions because of it.

#### Scenario: Reference line
- **WHEN** a 1080x1920 reel part has captions
- **THEN** the note gives the caption bottom edge y 1498 and the reference y 1248
