## ADDED Requirements

### Requirement: Private Instagram delivery
The studio SHALL keep generated deliveries out of GitHub and use the public title in My Drive under `instagram/<handle>/<filmname>/part<number>/`. Each part SHALL contain `real.mp4`, `cover.jpg` and `description.txt`. A review delivery SHALL preserve pending review status. The studio SHALL verify uploaded files and preserve existing sharing.

#### Scenario: Five portrait parts
- **WHEN** the creator asks for a Drive handoff of five parts using a Manglish title
- **THEN** the receiving folder uses that title, contains part1 through part5 and has fifteen verified files without any social post

#### Scenario: Tracked outputs
- **WHEN** a generated output is already in the Git index
- **THEN** packaging stops and reports the tracked output instead of committing or pushing media
