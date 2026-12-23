# worldbuilding

## Purpose

Preserve the approved worldbuilding constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved worldbuilding constraints

Every scene SHALL satisfy the applicable approved rules for worldbuilding.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "mimic-status",
    "domain": "worldbuilding",
    "subject": "mimic",
    "property": "status",
    "value": "Folklore told by friends. No supernatural proof.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  }
]
```
