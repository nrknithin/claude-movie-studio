## 1. Spike (stop here on FAIL)

- [x] 1.1 Read Sculta's repository, licence and install steps; install into the scratchpad only.
- [x] 1.2 Build one Estate House room via its CLI or MCP; export glb.
- [x] 1.3 `glb_inspect` + one draft render; record pass criteria, build time and size in `verification.md`; MEMORY.md `sculta-spike: PASS|FAIL`. (PASS, see `feasibility.md`.)

## 2. Builder choice (only after PASS)

- [ ] 2.1 `sets.json` `builder`, `lights[]`, `animations[]`; preproduction_check validates them.
- [ ] 2.2 Player: cameras from `shots.json` when the glb has none; lights and animations from `sets.json`.
- [ ] 2.3 Set-build skill: Sculta path with the object-naming contract; `.mcp.json` optional entry; NOTICE.md.

## 3. Verify

- [ ] 3.1 The same set built with Blender and with Sculta renders the same shot with the same framing (camera from shots.json in both).
- [ ] 3.2 `workflow_check` and `npm run e2e` exit 0 with the e2e set built by Sculta.
