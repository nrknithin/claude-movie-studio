# locations

## Purpose

Preserve the approved locations constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved locations constraints

Every scene SHALL satisfy the applicable approved rules for locations.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "house-geometry",
    "domain": "locations",
    "subject": "house",
    "property": "geometry",
    "value": "Revision 08. W9 rear, table by W8. Hide to right of almirah facing D6. D10 right hinge opens into dining.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked",
    "ref": "04-Plans/Estate-Dining-Plan.pdf"
  }
]
```
