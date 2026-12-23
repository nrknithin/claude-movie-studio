# timeline

## Purpose

Preserve the approved timeline constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved timeline constraints

Every scene SHALL satisfy the applicable approved rules for timeline.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "replay-order",
    "domain": "timeline",
    "subject": "replay",
    "property": "order",
    "value": "Arrival, empty room check, table. One flash seen twice.",
    "source": "01-Writing/Continuity.txt",
    "level": "locked"
  }
]
```
