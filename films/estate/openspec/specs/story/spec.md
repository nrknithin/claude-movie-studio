# story

## Purpose

Preserve the approved story constraints across all scenes and production revisions.

## Requirements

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
  },
  {
    "id": "motive",
    "domain": "story",
    "subject": "Anagha",
    "property": "first attack",
    "level": "locked",
    "source": "Owner correction",
    "value": "Anagha believes Fathima and Sree are mimics because she remembers seeing them dead. The story confirms her belief as motive only."
  },
  {
    "id": "sightlines",
    "domain": "story",
    "subject": "Anagha",
    "property": "knowledge",
    "level": "locked",
    "source": "Owner correction",
    "value": "Only Riya sees both faces. Neither Anagha sees her double. Older Anagha never sees arriving riders."
  }
]
```
