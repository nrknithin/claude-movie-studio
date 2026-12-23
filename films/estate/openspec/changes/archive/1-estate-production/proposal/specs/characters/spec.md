# characters

## Purpose

Preserve the approved characters constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved characters constraints

Every scene SHALL satisfy the applicable approved rules for characters.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "Anagha-after",
    "domain": "characters",
    "subject": "Anagha",
    "property": "after",
    "value": "Same face and clothes, dishevelled and tearful",
    "source": "02-Cast/Anagha-post-loop.png",
    "level": "locked",
    "ref": "02-Cast/Anagha-post-loop.png"
  }
]
```
