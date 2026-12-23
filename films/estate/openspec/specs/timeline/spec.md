# timeline

## Purpose

Preserve the approved timeline constraints across all scenes and production revisions.

## Requirements

### Requirement: Approved timeline constraints

Every scene SHALL satisfy the applicable approved rules for timeline.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "replay-order",
    "domain": "timeline",
    "subject": "replay",
    "property": "order",
    "value": "Audience alone links the W9 flash and the arrival. Older Anagha never sees the riders. She is unconscious behind the almirah throughout the room check. Hall voices wake her.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked"
  }
]
```
