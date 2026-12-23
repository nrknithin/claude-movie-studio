# roles

## Purpose

Preserve the approved roles constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved roles constraints

Every scene SHALL satisfy the applicable approved rules for roles.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "Anagha-role",
    "domain": "roles",
    "subject": "Anagha",
    "property": "role",
    "value": "Riya’s passenger and the crying woman. The figure is the same person later in her experience.",
    "source": "01-Writing/Story.txt",
    "level": "locked"
  },
  {
    "id": "Riya-role",
    "domain": "roles",
    "subject": "Riya",
    "property": "role",
    "value": "Driver with Anagha. Checks D10 and waits outside the washroom.",
    "source": "01-Writing/Story.txt",
    "level": "locked"
  },
  {
    "id": "Fathima-role",
    "domain": "roles",
    "subject": "Fathima",
    "property": "role",
    "value": "Passenger with Sreelakshmi. Unpacks the bottle and notices the other door.",
    "source": "01-Writing/Story.txt",
    "level": "locked"
  },
  {
    "id": "Sreelakshmi-role",
    "domain": "roles",
    "subject": "Sreelakshmi",
    "property": "role",
    "value": "Driver with Arjun’s key. Tells the mimic story. Dies without speaking.",
    "source": "01-Writing/Story.txt",
    "level": "locked"
  }
]
```
