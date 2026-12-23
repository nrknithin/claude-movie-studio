# sound

## Purpose

Preserve the approved sound constraints across all scenes and production revisions.

## Requirements

### Requirement: Approved sound constraints

Every scene SHALL satisfy the applicable approved rules for sound.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "match-cues",
    "domain": "sound",
    "subject": "match",
    "property": "cues",
    "value": "Replay the passenger call, room check, hall voices and scrape. Remove cricket and door effects. Score each reel around its own question. Briefly pull back for Sree’s breathing. End on the scrape.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked"
  }
]
```
