## ADDED Requirements

### Requirement: Language versions
For every language other than the primary, the film SHALL have `screenplay/<id>.<lang>.fountain` with the same scenes and the same dialogue line ids as the primary screenplay, and `fountain_check --lang <lang>` SHALL exit 1 when a line id is missing, extra or out of order.

#### Scenario: Missing translated line
- **WHEN** the Malayalam screenplay lacks line S03_02
- **THEN** `fountain_check films/<title> --lang ml` exits 1 naming S03_02
