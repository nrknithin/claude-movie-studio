# story

## Purpose

Preserve the approved story constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved story constraints

Every scene SHALL satisfy the applicable approved rules for story.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "estate-structure",
    "domain": "story",
    "subject": "estate",
    "property": "structure",
    "value": "Five reels in screenplay order. Timings are targets.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "ref": "01-Writing/Screenplay.txt"
  }
]
```
