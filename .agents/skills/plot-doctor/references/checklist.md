# Plot-doctor checklist

Run every item over the beat table. Record a finding (severity blocker|warning|note, beat #, quote, fix) or "ok". File each finding under the report section of its category: causality, motivation, knowledge, setups-payoffs, timeline, world-rules, agency, budget (stakes, loose threads and tone: the closest one).

## 1. Causality chain
- Each key beat after the inciting incident has a cause in a PRIOR beat ("because", "therefore" - not "and then"). Test: join consecutive beats with "but/therefore"; "and then" = finding (warning).
- Coincidence audit: list every beat caused by luck, chance meeting, overheard info, found object, convenient arrival. Chance that CREATES trouble: ok. Chance that RESOLVES the central conflict or rescues the protagonist: **blocker**. Chance in the middle that helps: warning unless set up earlier.
- Every obstacle is overcome by something the story established (skill, ally, object, rule), not by a new ability.
- "Why didn't they just...?" - for each protagonist problem, name the simplest sensible solution; the plot must make it unavailable or tried.

## 2. Character motivation, want / need
- Each main character has a stated want (external goal) and need (internal lack) (character-management arc fields). Every choice they make serves a want, a fear, or a need.
- The turning point at the midpoint/crisis is a CHOICE that costs something, consistent with the established want/need.
- No out-of-character action just to move the plot. Antagonist has a coherent goal and acts on it, not only reacts.
- Change: the need is resolved (or tragically refused) by the ending.

## 3. Knowledge (who knows what when)
- For each character per beat: what do they know, how did they learn it (beat #, fact id from `continuity/state.md` knowledge-state or `continuity/clues`)? Nobody acts on information not yet learned; nobody forgets information without cause.
- Dramatic irony is intentional: the audience knows more than a character only if the story uses it.
- Disguise/secrets: who can recognise whom; why a witness does not talk.
- Reuse fact ids: F-<nn> for each fact; list facts introduced without a source.

## 4. Setups and payoffs (Chekhov list)
Table: setup beat | object/fact | payoff beat | status.
- Every prominent setup (object lingered on, promise, threat, skill shown, rule stated, a line of dialogue that "means something") is paid off. Unpaid essential setup: **blocker** if it promises the climax; else warning. Unpaid trivial: note (cut it or pay it).
- Every payoff (key tool, secret, rescue, reversal) was set up BEFORE it is used, ideally twice, visibly but unemphatically. Unset-up payoff: blocker if at climax, else warning.
- Cross-check against `continuity/promises`, `clues`, `questions`: each record has planted + payoff; open questions are answered by the end.

## 5. Timeline and geography
- Order of events is clear; elapsed time between beats is enough for travel, healing, preparation, deadlines.
- Day/night, season, ticking clock consistent with the scenes.
- Distances: any character at two places inside impossible time; how do they get there (vehicle, route, cost)?
- For film: time-of-day per scene fixed (feeds scene continuity later).

## 6. Rules of the world (worldbuilding)
- Rules of tech/magic/institutions/law/physics are stated before they matter; no rule is bent when convenient; limits and costs are paid.
- Setting facts (who holds power, what exists in this era) agree with `worldbuilding/` files and the setting-era.
- Characters use the world's means (phones, police, etc.) or the plot says why not.

## 7. Stakes and escalation
- Stakes are stated and personal by the first third; each act raises cost, danger, or intimacy; the low point is lower than anything before.
- Obstacles escalate in difficulty (no flat repeats); the climax is the hardest test of the want/need.
- Consequences of failure are visible, not just told.

## 8. Protagonist agency at the climax
- The protagonist's decision and action (not rescue, luck, a third party, or exposition) resolves the central conflict. The climax uses what they learned/changed. **Blocker** if passive.

## 9. Loose threads
- Every subplot, side character, mystery, injury, object introduced is resolved, used, or deliberately left open (record in `continuity/exemptions.md` intent). Characters who vanish without exit: warning.
- The ending answers the dramatic question posed by the logline.

## 10. Tonal consistency
- Tone of beats matches genre/tone in story.md (no comic beat undercutting the climax by accident). Ending shape (up/down/bittersweet) matches the Q&A decision and the theme.

## 11. Runtime and production budget (screenplay form)
- Count distinct locations (= Blender sets) and speaking characters. Short: a short over **3 sets** or **4 speaking characters** is a **warning** with a proposed cut (merge locations, drop or merge characters); feature/tv: a **note** with the budget, do not block.
- Estimate runtime: 1 page = 60 s = about 1 scene of 1-2 min for a short; sum of beats must fit `target-pages` / `runtime-target-min` (+/-20%). Over: propose cuts (merge locations, drop characters, combine beats).
- Beats that need effects the studio cannot stage (crowds, vehicles, big stunts, animals) - flag as warning with a staging alternative.

- Time jumps/locations visited once only for exposition: candidates to merge.

## 12. Cold-reader merge
- Every confusion raised by the blind reader maps to a finding or a justified "intended mystery".

## 13. Story loops
- Run the `story-loops` skill: stakes (character, at risk, clock), big question, head fake (A → B), rehook, and the cascade of open questions. File its findings under a `## Story-loops` section (warning/note only; plot_lint ignores this extra section). For reels or a story split into 30-60 s parts, it also writes `plot/reel-split.md`.
