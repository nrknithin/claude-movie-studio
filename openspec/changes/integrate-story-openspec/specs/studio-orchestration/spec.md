# Studio orchestration

## ADDED Requirements

### Requirement: Shared story workflow
The studio SHALL expose story planning and revision independently and through the existing film stages. Both paths SHALL use the same canon and registries. The studio SHALL present proposed baseline locks for explicit review alongside the plot. Existing films without canon SHALL remain readable and support previewing a baseline without changing approved work.

#### Scenario: Standalone revision
- **WHEN** a writer proposes an alternate ending
- **THEN** they can inspect its consequences without starting production or replacing the approved ending

#### Scenario: Adopt an older project
- **WHEN** a writer previews canon from an existing story and shot plan
- **THEN** conflicting evidence is listed and no inferred fact becomes locked automatically

### Requirement: Check creative work before and after generation
For a film with canon, the studio SHALL resolve applicable rules and state before drafting or generating scenes, shots, images, audio or video, including on resume. It MUST block affected work on conflicts, missing required references or unapproved changes. It SHALL validate results before acceptance, flag unverified visual or audio properties for human review and retain existing stage gates and paid-use controls.

#### Scenario: Matching metadata with a visible mismatch
- **WHEN** a render names the correct character but the locked scar cannot be verified from metadata
- **THEN** the studio presents the reference and render for review and keeps the result pending until confirmed or corrected

#### Scenario: A new session detects drift
- **WHEN** a resumed shot references a voice that differs from the approved voice for its language
- **THEN** the studio reports the discrepancy before synthesis and preserves the last verified output
