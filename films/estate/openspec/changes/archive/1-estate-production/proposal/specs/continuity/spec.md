# continuity

## Purpose

Preserve the approved continuity constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved continuity constraints

Every scene SHALL satisfy the applicable approved rules for continuity.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "hall-arrival",
    "domain": "continuity",
    "subject": "hall",
    "property": "arrival",
    "value": "Bare table. D10 closed after inspection. Bottle only after unpacking until taken.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  }
]
```
