## 1. Plot and screenplay

- [ ] 1.1 Studio and story-loops skills: `--cuts`; `reel-split.md` required when reels are on; plot gate shows the parts.
- [ ] 1.2 `plot_lint`: per-part block check (four steps, 30-60 s estimate).
- [ ] 1.3 Screenplay `[[reel: part N]]` notes; `fountain_check` accepts them.

## 2. Shots

- [ ] 2.1 `shots.json` optional `cuts` and `subject`; `validate_shots_ext` checks short-format timing for reel cuts.
- [ ] 2.2 `tools/cut_plan.mjs` → `direction/cuts.json` (design 2-3); director gate shows it.

## 3. Render, sound, edit

- [ ] 3.1 `render.mjs --cut`, inputs hash with cut and aspect (design 1).
- [ ] 3.2 `mix.mjs --cut`: one mix per part; optional `audio/beats.json` from librosa.
- [ ] 3.3 `compose.mjs --cut`: outputs per design 6; captions per design 4; final-cut gate lists every output.
- [ ] 3.4 Manifest schema, `manifest report`, `workflow.json` (`when: cuts:reels`).

## 4. Verify

- [ ] 4.1 `films/_e2e` with `--cuts full,reels`: `npm run e2e` produces the full MP4 and 2 reel MP4s of 30-60 s, 1080x1920, with captions.
- [ ] 4.2 Without `--cuts`, the e2e output is byte-identical in duration and shot list to before this change.
- [ ] 4.3 Interrupt a reel render, resume: full-cut clips untouched, finished reel clips skipped.
- [ ] 4.4 A reel part missing a rehook → `plot_lint --gate` exits 1 naming the part.
