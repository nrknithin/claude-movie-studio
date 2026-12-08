## Context

Fountain has no markup for beats or props. Pulling props out of action prose automatically is unreliable, and the spec scenario ("keeper picks up a letter" → prop `letter`) needs a deterministic source.

## Decisions

1. **Scene notes as the contract.** Right after each slugline the writer adds one Fountain note, `[[beats: 3,4; props: letter, oil lamp]]`. Fountain renderers ignore notes, so the screenplay still reads normally. `fountain_check` and `fountain_breakdown` parse the note. Props are lowercase names, matched with the same normalisation used for `PROP_<NAME>`. Alternative rejected: capitalised props in action lines (an inconsistent industry convention that is hard to parse).
2. **Beat coverage source.** The beat numbers come from the `#` column of `plot/beat-table.md`, which plot-doctor writes. When the table is missing, the coverage check reports `beat-table missing` as a finding only with `--final`.
3. **Sequence naming.** Files must match `^seq-(\d{2})-[a-z0-9-]+\.fountain$`. Numbers must run from 01 with no gaps. Any other `seq-*` file is a finding.
4. **Heading detection.** A line after a blank line that is all caps and ends in ` - <TIME>` is a scene heading. A heading must start with `INT. `, `EXT. ` or `INT./EXT. `. Anything else (`EST.`, `I/E`, `INT ` without a dot, or no prefix) gives a `bad-prefix` finding. Forced headings (`.HEADING`) are still checked for the prefix.
5. **plot_lint.** The registry ids are kebab-case slugs of the `who` and `where` cells (split on `,`/`&`). The eight categories are causality, motivation, knowledge, setups-payoffs, timeline, world-rules, agency and budget; the heading text maps to these keys case-insensitively. Exit 0 clean, 1 findings, 2 usage.

## Risks / Trade-offs

- [Writers forget the note] → `fountain_check` reports `missing-scene-note` for every scene without one, so the stage cannot pass.
- [The stricter heading check breaks existing scratch screenplays] → None are tracked in `films/`; `_smoke` has no screenplay.
