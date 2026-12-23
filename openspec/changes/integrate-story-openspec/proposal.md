# Proposal

## Why

A shot can pass local continuity checks while giving a character the wrong role, voice or appearance after a rewrite. Authors need a durable record of what must stay true, when it changes and which work needs another look.

## What Changes

- Give each film an independent OpenSpec workspace for creative decisions. Keep the existing story bible, registries, screenplay and shot plan as the working material.
- Let authors lock facts, specify conditions for change and leave room for creative choices. Require explicit approval for every change to a lock, even in automatic mode.
- Preview revisions against the story timeline and production dependencies. Preserve earlier versions, record approvals and flag affected outputs for review or regeneration.
- Connect five coordinating skills to the existing story tools. Support writing on its own and through the eight stages of `/film`.

## Capabilities

### New Capabilities

- `story-canon` — per-film rules, state, creative change review and history.

### Modified Capabilities

- `studio-orchestration` — resolve and check canon during writing, generation, review and resume.
- `production-manifest` — track canon revisions and invalidate dependent work selectively.

## Impact

Touches shared skills, workflow declarations, manifest schema and tools, continuity checks, documentation and tests. Existing film folders can adopt a reviewed baseline. The repository's software specs and each film's creative history remain separate. Uses the pinned OpenSpec CLI. Requires no new rendering service.
