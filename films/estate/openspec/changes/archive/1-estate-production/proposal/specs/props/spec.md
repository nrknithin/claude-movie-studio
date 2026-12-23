# props

## Purpose

Preserve the approved props constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved props constraints

Every scene SHALL satisfy the applicable approved rules for props.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "phone-path",
    "domain": "props",
    "subject": "phone",
    "property": "path",
    "value": "Dead → charge → 2% → washroom → W9 flash once → dead",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  },
  {
    "id": "glass-path",
    "domain": "props",
    "subject": "glass",
    "property": "path",
    "value": "Old neck stays with Fathima. Intact bottle breaks on Sreelakshmi. New neck falls, kills Riya, changes hands, kills attacker, returns through W9 and D10 as old piece.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  }
]
```
