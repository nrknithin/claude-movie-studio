# visual-style

## Purpose

Preserve the approved visual-style constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved visual-style constraints

Every scene SHALL satisfy the applicable approved rules for visual-style.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "house-palette",
    "domain": "visual-style",
    "subject": "house",
    "property": "palette",
    "value": "Red oxide, dust, amber hall, indigo dining.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  }
]
```
