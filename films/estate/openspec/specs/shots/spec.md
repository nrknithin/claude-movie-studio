# shots

## Purpose

Preserve the approved shots constraints across all scenes and production revisions.

## Requirements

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
    "value": "Begin with the passenger’s warning and helmeted turn. Two scooters pass W9. One phone flash silhouettes the crying figure. Keep her identity obscured.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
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
    "value": "Standing, Riya restrains the attacker facing her. The returning Anagha is behind the attacker, looking down at her fallen friends. Riya alone has both faces in view. The attacker strikes Riya once with the broken neck.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R04B04"
  },
  {
    "id": "R04B05-action",
    "domain": "shots",
    "subject": "R04B05",
    "property": "action",
    "value": "Reveal both faces together from Riya’s sightline. Replay Sree’s warning. Neither Anagha sees the other’s face. Riya falls.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R04B05"
  },
  {
    "id": "R04B06-action",
    "domain": "shots",
    "subject": "R04B06",
    "property": "action",
    "value": "Anagha takes the neck from behind and kills the attacker without seeing her face. The attacker falls face down. Anagha crawls to Riya. No response.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R04B06"
  },
  {
    "id": "R04B07-action",
    "domain": "shots",
    "subject": "R04B07",
    "property": "action",
    "value": "Anagha staggers into dining with the glass and phone and calls for help. The lights fail.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R04B07"
  },
  {
    "id": "R05B01-action",
    "domain": "shots",
    "subject": "R05B01",
    "property": "action",
    "value": "Crying by W9, Anagha tries the phone torch. One flash and the phone dies. Her eyes are shut. No rider POV from inside.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B01"
  },
  {
    "id": "R05B02-action",
    "domain": "shots",
    "subject": "R05B02",
    "property": "action",
    "value": "She turns away, staggers behind the right side of the almirah facing D6 and collapses unconscious with the broken neck.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B02"
  },
  {
    "id": "R05B03-action",
    "domain": "shots",
    "subject": "R05B03",
    "property": "action",
    "value": "Only the audience hears the matching passenger call over the arrival. Older Anagha remains unconscious and never sees the riders.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B03"
  },
  {
    "id": "R05B04-action",
    "domain": "shots",
    "subject": "R05B04",
    "property": "action",
    "value": "An exterior replay connects the passenger’s frightened turn with the one flash. No return gaze through the glass.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B04"
  },
  {
    "id": "R05B05-action",
    "domain": "shots",
    "subject": "R05B05",
    "property": "action",
    "value": "Riya checks the empty-looking room. A reverse angle shows Anagha unconscious behind the almirah. No response to Riya.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B05"
  },
  {
    "id": "R05B06-action",
    "domain": "shots",
    "subject": "R05B06",
    "property": "action",
    "value": "Hall voices wake Anagha. Her eyes open. Fathima’s voice draws her to D10 with the broken piece.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B06"
  },
  {
    "id": "R05B07-action",
    "domain": "shots",
    "subject": "R05B07",
    "property": "action",
    "value": "D10 opens. Match Fathima and Sree alive on the sofa to Anagha’s memories of their deaths. Compare the intact bottle and the broken neck. She believes these two are mimics and grips the glass to attack.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B07"
  },
  {
    "id": "R05B08-action",
    "domain": "shots",
    "subject": "R05B08",
    "property": "action",
    "value": "Return to the sofa angle. Fathima asks the same question. The same head tilt and scrape lead directly into the attack. Cut to black.",
    "source": "Owner correction on sightlines, collapse, motive and sound",
    "level": "locked",
    "shot": "R05B08"
  }
]
```
