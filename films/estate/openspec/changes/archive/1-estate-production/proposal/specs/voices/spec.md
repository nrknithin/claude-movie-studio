# voices

## Purpose

Preserve the approved voices constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved voices constraints

Every scene SHALL satisfy the applicable approved rules for voices.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "cast-lines",
    "domain": "voices",
    "subject": "cast",
    "property": "lines",
    "value": "Preserve supplied Malayalam lines. Figure shares Anagha’s voice.",
    "source": "01-Writing/Dialogue-ML.csv",
    "level": "locked",
    "ref": "01-Writing/Dialogue-ML.csv",
    "language": "ml"
  }
]
```
