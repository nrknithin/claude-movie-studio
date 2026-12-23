# cinematography

## Purpose

Preserve the approved cinematography constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved cinematography constraints

Every scene SHALL satisfy the applicable approved rules for cinematography.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "camera-axis",
    "domain": "cinematography",
    "subject": "camera",
    "property": "axis",
    "value": "CAM 02 sofa toward D2 and D10. CAM 03 reverse. CAM 04 D8 toward dressing.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  }
]
```
