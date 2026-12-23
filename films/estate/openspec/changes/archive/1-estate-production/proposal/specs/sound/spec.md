# sound

## Purpose

Preserve the approved sound constraints across all scenes and production revisions.

## ADDED Requirements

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
    "value": "Same engines, call, room check, laugh and scrape. R4 16–24 only breathing and Anagha. End on scrape.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  }
]
```
