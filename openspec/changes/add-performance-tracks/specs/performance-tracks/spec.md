## ADDED Requirements

### Requirement: Frame based performances
The studio SHALL evaluate directed camera and expression tracks by shot-local frame, supporting GSAP keys and Theatre project exports. Untracked shots SHALL retain the previous rendering behavior.

#### Scenario: Seek and resume
- **WHEN** the renderer revisits a sampled frame after a later frame
- **THEN** the same frame receives identical offsets and expression weights

#### Scenario: Invalid or obsolete motion
- **WHEN** keys are invalid, obsolete or no longer match a declared target
- **THEN** the studio refuses the affected render with an actionable error

### Requirement: Private rehearsal interchange
The studio SHALL export per-part frame ranges and timed captions in SRT and Remotion JSON. It SHALL protect the crew's existing review rules.

#### Scenario: Early narration
- **WHEN** a narrator line precedes a protected reveal
- **THEN** the interchange export refuses the timing and names the part and reveal

#### Scenario: Valid rehearsal
- **WHEN** the authored cues fit their parts and include all expected dialogue
- **THEN** the export preserves the original language, uses local timestamps and leaves the release state unchanged
