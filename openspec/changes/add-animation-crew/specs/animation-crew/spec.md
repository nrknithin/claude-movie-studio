## ADDED Requirements

### Requirement: Shared handoffs
The studio SHALL route eight named roles through /film and derive their handoffs from the film plan, shot list, active canon when present and cut map. It SHALL preserve authored notes on rebuild.

#### Scenario: Resume a directed film
- **WHEN** an operator rebuilds the crew packet
- **THEN** each role receives its Markdown view with current shot IDs and the original direction remains intact

### Requirement: Performance and continuity
The crew SHALL require an opening, turn, payoff and ending for each part, motivated blocking and cuts for each shot, asset continuity, and blocking evidence for hazardous sightlines or complex action.

#### Scenario: Unresolved staging
- **WHEN** a marked shot lacks reviewed blocking
- **THEN** the report names the shot and blocks release

### Requirement: Reviewed delivery
An opted-in film SHALL require recorded decisions on current picture takes, voice performances and musical continuity before final composition and packaging. Drafts SHALL remain available.

#### Scenario: Changed input
- **WHEN** a selected clip changes after approval or a spoken line has no matching recording
- **THEN** final output is refused and the crew report identifies the affected review

#### Scenario: Regular film
- **WHEN** a film has no crew plan
- **THEN** its existing approval and delivery behavior continues
