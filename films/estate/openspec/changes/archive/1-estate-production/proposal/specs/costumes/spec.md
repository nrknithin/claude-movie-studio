# costumes

## Purpose

Preserve the approved costumes constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved costumes constraints

Every scene SHALL satisfy the applicable approved rules for costumes.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "Anagha-look",
    "domain": "costumes",
    "subject": "Anagha",
    "property": "look",
    "value": "Maroon kurta with gold embroidery, charcoal pants, loose dark tied waves, small earrings",
    "source": "02-Cast/Anagha.png",
    "level": "locked",
    "ref": "02-Cast/Anagha.png"
  },
  {
    "id": "Riya-look",
    "domain": "costumes",
    "subject": "Riya",
    "property": "look",
    "value": "Black T-shirt, blue jeans, high ponytail, hoop earrings",
    "source": "02-Cast/Riya.png",
    "level": "locked",
    "ref": "02-Cast/Riya.png"
  },
  {
    "id": "Fathima-look",
    "domain": "costumes",
    "subject": "Fathima",
    "property": "look",
    "value": "Cream printed kurta, mustard trousers, long braid",
    "source": "02-Cast/Fathima.png",
    "level": "locked",
    "ref": "02-Cast/Fathima.png"
  },
  {
    "id": "Sreelakshmi-look",
    "domain": "costumes",
    "subject": "Sreelakshmi",
    "property": "look",
    "value": "Olive overshirt, pale top, brown pants, round glasses, curly bob",
    "source": "02-Cast/Sreelakshmi.png",
    "level": "locked",
    "ref": "02-Cast/Sreelakshmi.png"
  }
]
```
