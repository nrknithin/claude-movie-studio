# shots

## Purpose

Preserve the approved shots constraints across all scenes and production revisions.

## ADDED Requirements

### Requirement: Approved shots constraints

Every scene SHALL satisfy the applicable approved rules for shots.

#### Scenario: Check a proposed scene

- **WHEN** a scene is reviewed
- **THEN** all applicable rules below are checked

```json
[
  {
    "id": "R01B01-action",
    "domain": "shots",
    "subject": "R01B01",
    "property": "action",
    "value": "Black. Wind, crickets, two scooter engines. Anagha calls out. A white flash behind W9 catches a human outline. She turns. Darkness.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R01B01"
  },
  {
    "id": "R01B02-action",
    "domain": "shots",
    "subject": "R01B02",
    "property": "action",
    "value": "The scooters slow as they round the house. Riya looks back. Nothing.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R01B02"
  },
  {
    "id": "R01B03-action",
    "domain": "shots",
    "subject": "R01B03",
    "property": "action",
    "value": "They park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R01B03"
  },
  {
    "id": "R01B04-action",
    "domain": "shots",
    "subject": "R01B04",
    "property": "action",
    "value": "Lights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R01B04"
  },
  {
    "id": "R01B05-action",
    "domain": "shots",
    "subject": "R01B05",
    "property": "action",
    "value": "Follow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R01B05"
  },
  {
    "id": "R01B06-action",
    "domain": "shots",
    "subject": "R01B06",
    "property": "action",
    "value": "Back beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R01B06"
  },
  {
    "id": "R02B01-action",
    "domain": "shots",
    "subject": "R02B01",
    "property": "action",
    "value": "Close on Sreelakshmi. Cut to Anagha as her smile disappears.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R02B01"
  },
  {
    "id": "R02B02-action",
    "domain": "shots",
    "subject": "R02B02",
    "property": "action",
    "value": "Four friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R02B02"
  },
  {
    "id": "R02B03-action",
    "domain": "shots",
    "subject": "R02B03",
    "property": "action",
    "value": "Sreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R02B03"
  },
  {
    "id": "R02B04-action",
    "domain": "shots",
    "subject": "R02B04",
    "property": "action",
    "value": "Riya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R02B04"
  },
  {
    "id": "R02B05-action",
    "domain": "shots",
    "subject": "R02B05",
    "property": "action",
    "value": "Riya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R02B05"
  },
  {
    "id": "R02B06-action",
    "domain": "shots",
    "subject": "R02B06",
    "property": "action",
    "value": "Sreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R02B06"
  },
  {
    "id": "R02B07-action",
    "domain": "shots",
    "subject": "R02B07",
    "property": "action",
    "value": "The figure tilts her head. Glass scrapes faintly against wood. Cut to black.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R02B07"
  },
  {
    "id": "R03B01-action",
    "domain": "shots",
    "subject": "R03B01",
    "property": "action",
    "value": "Continue without recap. The figure rushes Fathima. Sound drops out.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R03B01"
  },
  {
    "id": "R03B02-action",
    "domain": "shots",
    "subject": "R03B02",
    "property": "action",
    "value": "Fathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R03B02"
  },
  {
    "id": "R03B03-action",
    "domain": "shots",
    "subject": "R03B03",
    "property": "action",
    "value": "Sreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R03B03"
  },
  {
    "id": "R03B04-action",
    "domain": "shots",
    "subject": "R03B04",
    "property": "action",
    "value": "Anagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R03B04"
  },
  {
    "id": "R03B05-action",
    "domain": "shots",
    "subject": "R03B05",
    "property": "action",
    "value": "Riya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R03B05"
  },
  {
    "id": "R03B06-action",
    "domain": "shots",
    "subject": "R03B06",
    "property": "action",
    "value": "Riya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R03B06"
  },
  {
    "id": "R03B07-action",
    "domain": "shots",
    "subject": "R03B07",
    "property": "action",
    "value": "Tight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R03B07"
  },
  {
    "id": "R04B01-action",
    "domain": "shots",
    "subject": "R04B01",
    "property": "action",
    "value": "Riya hesitates. The attacker reaches for the fallen neck. The washroom door opens.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R04B01"
  },
  {
    "id": "R04B02-action",
    "domain": "shots",
    "subject": "R04B02",
    "property": "action",
    "value": "Anagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R04B02"
  },
  {
    "id": "R04B03-action",
    "domain": "shots",
    "subject": "R04B03",
    "property": "action",
    "value": "No score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R04B03"
  },
  {
    "id": "R04B04-action",
    "domain": "shots",
    "subject": "R04B04",
    "property": "action",
    "value": "A woman in Anagha’s dress fights Riya, back to camera. Riya sees Anagha behind the attacker. The attacker stabs Riya once with the broken neck. Riya collapses.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R04B04"
  },
  {
    "id": "R04B05-action",
    "domain": "shots",
    "subject": "R04B05",
    "property": "action",
    "value": "The attacker turns. First clean view of the same face, hair and clothes. Tear-stained, exhausted, afraid. Both freeze. Replay the warning.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R04B05"
  },
  {
    "id": "R04B06-action",
    "domain": "shots",
    "subject": "R04B06",
    "property": "action",
    "value": "Anagha snatches the neck and kills the figure. Silence. She crawls to Riya. No response.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R04B06"
  },
  {
    "id": "R04B07-action",
    "domain": "shots",
    "subject": "R04B07",
    "property": "action",
    "value": "Anagha staggers into dining with the glass and phone. Lights flicker out. An engine approaches. A glow touches the window. Cut before we see its source.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R04B07"
  },
  {
    "id": "R05B01-action",
    "domain": "shots",
    "subject": "R05B01",
    "property": "action",
    "value": "Dark. Anagha is crying at W9. The engine grows louder. She attempts to switch on the phone torch. One white flash. The phone dies.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B01"
  },
  {
    "id": "R05B02-action",
    "domain": "shots",
    "subject": "R05B02",
    "property": "action",
    "value": "Headlights sweep across the room. She shields her eyes. Two scooters pass in a blur. She backs away. Familiar engines.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B02"
  },
  {
    "id": "R05B03-action",
    "domain": "shots",
    "subject": "R05B03",
    "property": "action",
    "value": "A distant voice stops her. She goes back to the glass. She sees all four friends arriving, including herself. No score. Only breath.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B03"
  },
  {
    "id": "R05B04-action",
    "domain": "shots",
    "subject": "R05B04",
    "property": "action",
    "value": "Match the headlights, W9 angle, white flash and frightened turn on the scooter. Replay the same instant from both sides of the glass. The crying figure was Anagha.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B04"
  },
  {
    "id": "R05B05-action",
    "domain": "shots",
    "subject": "R05B05",
    "property": "action",
    "value": "She collapses to the right of the almirah facing D6. Later D10 opens. Replay Riya’s check from the hiding place. The door closes. Anagha loses consciousness.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B05"
  },
  {
    "id": "R05B06-action",
    "domain": "shots",
    "subject": "R05B06",
    "property": "action",
    "value": "Her eyes open. Lights on. Laughter. Broken neck still in hand. Fathima’s voice from the hall brings her to the door.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B06"
  },
  {
    "id": "R05B07-action",
    "domain": "shots",
    "subject": "R05B07",
    "property": "action",
    "value": "D10 opens. CAM 03. Fathima and Sreelakshmi sit alive on the sofa. The intact bottle on the coffee table. Anagha looks down at the broken version in her hand, then back at them.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B07"
  },
  {
    "id": "R05B08-action",
    "domain": "shots",
    "subject": "R05B08",
    "property": "action",
    "value": "CAM 02. Repeat the sofa composition, Fathima’s question, the same head tilt and glass scrape. Cut to black. No explanation or end card.",
    "source": "01-Writing/Screenplay.txt",
    "level": "locked",
    "shot": "R05B08"
  }
]
```
