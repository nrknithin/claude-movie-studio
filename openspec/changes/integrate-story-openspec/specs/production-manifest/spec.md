# Production manifest

## ADDED Requirements

### Requirement: Canon-aware resume
For films with canon, the production manifest SHALL record the active revision, validated state references and relevant rule and asset dependencies for each tracked output. Sync SHALL detect drift before reuse and preserve pending reviews. A missing or inconsistent revision MUST block affected work until reconciled.

#### Scenario: Interrupted publication
- **WHEN** the active canon and production manifest disagree after an interruption
- **THEN** resume reports the revision mismatch and prevents reuse of unverified work

### Requirement: Selective invalidation
An applied canon revision SHALL flag outputs whose effective inputs changed and their downstream dependents, identify the reason and reopen affected stages and reviews. It MUST preserve verified work with equivalent inputs. Previewing or rejecting a proposal SHALL leave production status unchanged.

#### Scenario: Scoped visual revision
- **WHEN** Arjun gains a beard from scene 12 onward
- **THEN** affected character variants, visible shots and dependent edits require updates while earlier clips, unrelated shots and unchanged dialogue stay reusable

#### Scenario: Repeated sync
- **WHEN** the same reconciled revision is synced again without input changes
- **THEN** no additional work becomes stale
