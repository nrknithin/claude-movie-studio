# Design

## Context

The story registries describe characters and locations. Fountain and shot checks catch structural and local continuity errors. Manifest sync already reuses clips by input hash. None of these alone records who authorized a change to a fact or when it takes effect.

## Goals / Non-Goals

Keep a reviewable history for each title and make repeated checks deterministic across sessions. Leave narrative prose in its current files. Keep all eight production stages and four gates. Exclude renderer replacement, automatic face matching and any requirement to render while writing.

## Decisions

### Separate creative and software changes

Run the pinned CLI from the selected film directory, with telemetry disabled. Resolve real paths within the film and require the reported root to match before writing. Only explicit initialization creates a film workspace. A missing root could otherwise route a creative change into repository governance.

Use `openspec/config.yaml`, `specs/<domain>/spec.md`, `changes/<id>/` and `changes/archive/` relative to that film. Store structured rules in fenced JSON within domain requirements, with scenarios for review. A schema checker validates the records alongside strict OpenSpec validation. Index rules by stable IDs. Reference registry and asset paths with version fingerprints so editing a reference cannot silently replace an approved fact.

### Coordinate existing skills

| Skill | Responsibility |
| --- | --- |
| story | Route exploration, planning and writing to existing story skills and stop before production on standalone requests |
| story-canon | Resolve active constraints and present baseline locks |
| story-change | Prepare film-local OpenSpec proposals, deltas, tasks, approvals and archives |
| story-state | Replay accepted events to a scene or shot boundary |
| story-continuity | Combine rule checks, existing validators and evidence for human review |

Use shared skills under `.agents/skills/` and declare their stage associations, tools and outputs in `tools/workflow.json`. Keep the OpenSpec skills reusable. Studio invokes the same checks across writing, direction, voice, sound and edit.

### Resolve by story time

Bind scene and shot IDs to explicit story-time anchors. Use inclusive starts and exclusive ends. Intersect applicable constraints and reject incompatible locks, ambiguous ordering or missing triggers. Evaluate conditions against accepted events only. Rebuild derived snapshots after an earlier event changes.

For example, revision 4 locks CHAR-001's facial hair to clean-shaven. Revision 5 keeps that value up to the start of scene 12 and locks a beard from that point forward. A shot set in scene 5 still uses the original reference, even if edited into scene 14. Store a separate appearance variant so earlier renders remain reproducible.

### Publish only reviewed changes

Draft the proposed edits in isolation. Show a before/after table with rule IDs, timeline, dependent work and conflicts. Bind explicit user approval to film, base revision, proposed diff and impact fingerprint. Record the decision and time. Recheck these inputs under a per-film write lock. A changed preview requires fresh approval. Ordinary stage consent cannot substitute for this decision.

Run applicable story, screenplay, shot and OpenSpec checks on the candidate. Save a recovery journal and previous versions before publishing related files, merging and archiving the film change and updating the manifest. Commit the active revision last. On interruption, block readers until recovery restores the previous consistent snapshot or completes the verified transaction. Preserve failed drafts for correction.

### Reuse by effective inputs

Keep the revision for audit. Hash each output's resolved values, state and referenced assets separately. A single global revision hash would invalidate every clip. Traverse dependencies through language and reel variants, mixes and final edits. Preserve equivalent inputs. Report uncertain dependencies for review. Reference evidence and review status travel with the output so a fresh session cannot silently accept an unverified result.

## Risks / Trade-offs

- Manual edits can bypass the workflow → compare approved fingerprints on load and report drift.
- Visual or vocal identity can disagree with metadata → compare actual output with the approved reference before acceptance.
- Nested roots can confuse CLI discovery → test missing roots, escaping symlinks and two films with matching IDs.

## Migration Plan

Introduce optional manifest fields and a read-only baseline preview for older titles. Resolve conflicts with the author before activation. New titles review initial locks during plot review. On rollback, restore the matching pre-adoption files and manifest together, retain creative history and suspend production for any title whose locks cannot be enforced.
