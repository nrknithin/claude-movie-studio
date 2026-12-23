# relationships

## Purpose

Preserve the approved relationships constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved relationships constraints

Every scene SHALL satisfy the applicable approved rules for relationships.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "friends-party",
    "domain": "relationships",
    "subject": "friends",
    "property": "party",
    "value": "Four friends. Arjun supplies the key off screen.",
    "source": "01-Writing/Story.txt",
    "level": "locked"
  }
]
```
