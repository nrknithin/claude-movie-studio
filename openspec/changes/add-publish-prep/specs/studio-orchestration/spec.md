## ADDED Requirements

### Requirement: Publish prep step
After the final stage the studio SHALL offer publish prep (`tools/publish_prep.mjs`), ask before running it, report the `publish/` folder and cover timestamps, and SHALL NOT post, upload or schedule anything. The tool SHALL be declared in the final stage of `tools/workflow.json` and exercised by `npm run e2e`.

#### Scenario: Offered, not posted
- **WHEN** a film finishes the final stage
- **THEN** the studio offers publish prep, and after approval the `publish/` files exist and no network call was made
