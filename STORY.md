# Story canon

Ask the **story** skill to draft or revise a scene for standalone writing. Use `/film` in Claude Code or ask the **studio** skill to produce a film in Codex. Both use the same shared skill files under `.agents/skills/` and `.claude/skills/`. The commands below run from the repository root after `npm ci`. Use a real film directory directly under `films/`.

## First review

For an older project, run the first command alone. It reads character role, look and voice fields and lists shot evidence and conflicts. Read the prose, screenplay and other registries too. Inferred locks are suggestions. Reconcile conflicting sources with the author before adoption.

```sh
node tools/story.mjs baseline films/harbor
node tools/story.mjs init films/harbor
node tools/story.mjs propose films/harbor original original.json
```

Initialize only once. Leave the repository's software OpenSpec workspace alone. A film's OpenSpec directory holds domain specs, creative proposals and archived decisions. Its active.json stores the approved snapshot. Keep these files with the project. A standalone story needs no manifest. For production, use the usual manifest init at plot time.

An example original.json follows.

```json
{
  "reason": "Keep Arjun clean-shaven",
  "rules": [
    {"id":"face","domain":"characters","subject":"CHAR-001","name":"Arjun","property":"beard","level":"locked","value":false,"source":"Character brief"}
  ]
}
```

## Change and reverse a rule

Review the proposal and its token with the user. Only after explicit approval run `node tools/story.mjs approve films/harbor original TOKEN REVIEWER` with the returned token and the actual approving user. This command records the operator's attestation. It cannot authenticate a person. Never infer consent from a plot gate or `--auto`. Decline with `node tools/story.mjs reject films/harbor original`. If the base or scope changes, reject the stale draft and propose again.

To give Arjun a beard from scene 12, save this as beard.json.

```json
{
  "reason": "Arjun grows a beard during the voyage",
  "times":{"flashback":5},
  "rules":[
    {"id":"face","domain":"characters","subject":"CHAR-001","name":"Arjun","property":"beard","level":"locked","value":false,"until":12,"source":"Original brief"},
    {"id":"voyage","domain":"characters","subject":"CHAR-001","name":"Arjun","property":"beard","level":"locked","value":true,"from":12,"source":"Voyage brief"}
  ]
}
```

Run `node tools/story.mjs propose films/harbor beard beard.json`. Review the preview, including affected shots and references. Approve with its own token. Check the archive under `films/harbor/openspec/changes/archive/`. Each decision records before and after values, edits, time and reviewer. To reverse, prepare a new proposal from the previous snapshot, including its time map, events and restored working files. Review it again. Earlier approvals remain in the archive.

## Writing rules

- Supply the **complete** rules array. Omissions remove rules. Use stable IDs and property names. Set name to the cast or prop label when different from the subject ID. Use source for provenance and ref for a required film-relative asset. Version references with new paths so previous versions remain reproducible.
- Use level locked for one value, flexible for a list of allowed values, or conditional with an initial value, trigger and then value. For example, a knowledge rule can change from false to true on reading a letter. Record the event as `{"rule":"secret","trigger":"read","at":7,"evidence":"Scene 7, letter opened"}` in events. Verify evidence with the author. Omitted events and times carry forward. Use an empty list or map to clear them explicitly.
- Scope rules with scene, shot, language or story-time bounds. The start is inclusive and end exclusive. The times map resolves shot ID first, then scene number, defaulting to numeric scene order. Use explicit times for flashbacks and simultaneous action.
- Domains cover story, characters, roles, relationships, worldbuilding, timeline, locations, props, costumes, visual-style, cinematography, shots, voices, sound and continuity. Shot and cinematography properties use paths like camera.move.type. Voice identity uses voice or voice_id and the manifest cast for the language.
- To change a cast voice, pair the new locked voice rule with a casting entry such as `"casting":[{"language":"ml","cue":"Arjun","voice":"Kore"}]`. Use primary for a film without a language list. The approval covers both the previous and proposed casting.
- Optional edits map film-relative working paths to complete UTF-8 replacements. Supported files include story.md, character, worldbuilding, plot and screenplay Markdown or Fountain files and direction/{shots,sets,look}.json. Review replacements before approval. Do not hand-edit generated specs.

## Check and resume

Use `node tools/story.mjs check films/harbor shot.json en` or the equivalent state command. For the example try `{"id":"flashback","scene":14,"characters":["Arjun"],"facts":{"face":false}}`. Compare returned requirements with the actual draft. Supply observed facts by rule ID or state by subject and property. Missing observations still need review. Automated checks cannot infer every fact from prose, images or recordings.

Run manifest sync then status after revisions. Inspect affected assets and update models, direction or performance before regenerating. A changed clip reopens downstream stages while reusable work stays cached. Use `node tools/story.mjs pending films/harbor` to list clips and dialogue requiring comparison with their references. Only after human review use `node tools/story.mjs confirm films/harbor PATH FINGERPRINT REVIEWER`. Replacing bytes invalidates the review. The review list also includes generated stills, mixes and exports with applicable rules. Check those at their respective review steps before accepting them. If generation is interrupted after a revision, frame caches are separated by shot input hash.

If interrupted during publication run `node tools/story.mjs recover films/harbor` to replay the verified journal, then sync. A live writer blocks recovery. On reference drift restore the approved version before proposing a new path. To roll back adoption, restore a matching pre-adoption backup of the film and manifest together and retain its archived decisions separately.

Run `npm run test:canon` for isolated checks and `npm run e2e` for the production fixture.

## Serial fiction and replay

Use **story-rehook** alongside **story-loops** for short, episodic and suspense material. Keep the audience prediction, visible clue, reveal boundary and next question in the private `plot/reveal-map.md`. The [Estate case study](films/estate/README.md) has five parts, a Malayalam script and a shared Blender camera timeline.

Write every deliberate replay into the screenplay in the scene in which it is heard. The dialogue check consumes one matching shot line per occurrence. A second performance of a line in the wrong scene still fails. Keep the original speaker for off-screen or remembered lines. A voices rule with subject `cast` and property `lines` binds a shared dialogue reference to speaking shots in its language. Individual performer assignments use `voice` or `voice_id`.
