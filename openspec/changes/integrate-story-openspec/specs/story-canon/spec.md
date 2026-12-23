# Story canon

## Purpose

Preserve each film's approved facts across revisions and sessions while allowing characters and scenes to evolve within agreed limits.

## ADDED Requirements

### Requirement: Independent film history
Each film SHALL keep its approved rules, proposed changes and archives under `films/<title>/openspec/`. Creative operations MUST stop on a missing or mismatched film root. Initialization SHALL create only the selected film's workspace.

#### Scenario: Identical names in two films
- **WHEN** two films have a character CHAR-001 and one changes that character's role
- **THEN** the other film and repository software specs and changes remain untouched

### Requirement: Rules with explicit scope
The canon SHALL identify each rule by stable ID, subject, property, value or bounds, level, effective scope, revision and source reference. It SHALL cover story, characters, roles, relationships, world, timeline, locations, props, costumes, style, cinematography, shots, voices, sound and continuity. Locked facts MUST hold throughout their scope. More specific rules MUST respect all applicable locks.

#### Scenario: Shot exception contradicts a lock
- **WHEN** a shot specifies a handheld camera under a locked tripod rule
- **THEN** the conflict identifies the shot, rule ID, expected and proposed values and blocks the shot

### Requirement: Explicit approval of locked changes
Creating, replacing, weakening, deleting or narrowing a lock SHALL require explicit user approval of the exact proposed values, scope, affected work and base revision. A request to explore a change, ordinary stage approval, silence or automatic mode MUST NOT authorize it. Rejection or stale approval SHALL leave the active version intact.

#### Scenario: Unapproved role change
- **WHEN** a draft recasts the locked protagonist as the antagonist during automatic production
- **THEN** the system blocks the rewrite and presents its impact for review

#### Scenario: Scope changes after review
- **WHEN** approval covers scene 12 onward but the proposed edit now starts at scene 10
- **THEN** the system requires a new approval before applying it

### Requirement: Conditional and flexible choices
A conditional rule SHALL permit a transition only on evidence of its specified trigger. Flexible choices SHALL stay inside declared bounds without requiring a canon amendment. Unresolved conditions or incompatible constraints MUST block affected work and identify the missing evidence or conflict.

#### Scenario: Injury persists
- **WHEN** a costume change hides an injury but no healing event has occurred
- **THEN** the injury remains in the character state

#### Scenario: Performance choice
- **WHEN** a restrained smile is within the permitted expression range
- **THEN** the performer can smile without changing the locked voice or requiring approval

### Requirement: Time and state
The system SHALL resolve rules and recorded events in story chronology with explicit scene and shot scopes, independent of generation order. State SHALL include appearance, costume, injuries, knowledge, relationships, possession and location. Only validated events SHALL advance persistent state.

#### Scenario: Arjun grows a beard
- **WHEN** the user approves a beard from the start of scene 12 in story time
- **THEN** scenes 1–11 and a later flashback to scene 5 retain the clean-shaven appearance while scenes in the new interval use the beard

### Requirement: Reviewable creative revisions
Each proposed revision SHALL preview before and after values, effective boundaries, rationale, conflicts and impacted scenes, shots and assets. The system SHALL validate approved edits before publication, archive successful revisions with change ID, approving user, time and source revision, and retain prior versions. Reversals SHALL use the same review process.

#### Scenario: Failed revision
- **WHEN** changing a relationship produces a contradiction in a later scene
- **THEN** the draft remains available for correction and the previous approved canon and working files remain current
