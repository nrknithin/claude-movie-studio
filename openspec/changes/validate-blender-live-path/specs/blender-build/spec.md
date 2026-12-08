## MODIFIED Requirements

### Requirement: Director review loop and exposure discipline
For every shot, a still SHALL be taken through `look` from the shot camera at start (and end for moving shots), reviewed against the director card and the exposure criteria in `references/director-review.md` (subject readable, no clipped key highlights or crushed faces, moderate light energies), and fixed within the review round cap; each round SHALL be logged in `films/<title>/blender/build-log.md` as one line per shot with the problem and the fix.

#### Scenario: Underexposed still
- **WHEN** a still shows the subject's face unreadable in shadow
- **THEN** lighting is changed and a new still is reviewed before export
- **AND** build-log.md records the shot, the problem and the fix

## ADDED Requirements

### Requirement: Review round cap
The director review SHALL run at most 2 fix rounds per shot; a shot whose still still fails after round 2 SHALL NOT get a third round: the set SHALL be exported as a draft, the open items SHALL be listed in build-log.md, and the user SHALL be asked to decide.

#### Scenario: Still failing after two rounds
- **WHEN** a shot's still still fails after the second fix round
- **THEN** no third round runs, the set is exported as a draft, build-log.md lists the open item for that shot, and the user is asked to decide
