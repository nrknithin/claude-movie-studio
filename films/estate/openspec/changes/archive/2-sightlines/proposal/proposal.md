# sightlines

Correct Riya’s sightline and Anagha’s knowledge and motive. Direct each part separately and replace the ambience with a score.

```json
{
  "film": "0bdb2d32-1121-4545-a937-871a946d4551",
  "casting": [],
  "oldCast": {
    "Anagha": {
      "voice": "Leda",
      "reason": "Light and vulnerable"
    },
    "Riya": {
      "voice": "Kore",
      "reason": "Firm with dry humour"
    },
    "Sreelakshmi": {
      "voice": "Aoede",
      "reason": "Confident and breezy"
    },
    "Fathima": {
      "voice": "Achernar",
      "reason": "Soft and warm"
    },
    "Sreelakshmi (V.O.)": {
      "voice": "Aoede",
      "reason": "Confident and breezy"
    },
    "Fathima (O.S.)": {
      "voice": "Achernar",
      "reason": "Soft and warm"
    }
  },
  "base": 1,
  "reason": "Correct Riya’s sightline and Anagha’s knowledge and motive. Direct each part separately and replace the ambience with a score.",
  "previous": {
    "film": "0bdb2d32-1121-4545-a937-871a946d4551",
    "revision": 1,
    "rules": [
      {
        "id": "Anagha-role",
        "domain": "roles",
        "subject": "Anagha",
        "property": "role",
        "value": "Riya’s passenger and the crying woman. The figure is the same person later in her experience.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Anagha-look",
        "domain": "costumes",
        "subject": "Anagha",
        "property": "look",
        "value": "Maroon kurta with gold embroidery, charcoal pants, loose dark tied waves, small earrings",
        "source": "02-Cast/Anagha.png",
        "level": "locked",
        "ref": "02-Cast/Anagha.png"
      },
      {
        "id": "Riya-role",
        "domain": "roles",
        "subject": "Riya",
        "property": "role",
        "value": "Driver with Anagha. Checks D10 and waits outside the washroom.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Riya-look",
        "domain": "costumes",
        "subject": "Riya",
        "property": "look",
        "value": "Black T-shirt, blue jeans, high ponytail, hoop earrings",
        "source": "02-Cast/Riya.png",
        "level": "locked",
        "ref": "02-Cast/Riya.png"
      },
      {
        "id": "Fathima-role",
        "domain": "roles",
        "subject": "Fathima",
        "property": "role",
        "value": "Passenger with Sreelakshmi. Unpacks the bottle and notices the other door.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Fathima-look",
        "domain": "costumes",
        "subject": "Fathima",
        "property": "look",
        "value": "Cream printed kurta, mustard trousers, long braid",
        "source": "02-Cast/Fathima.png",
        "level": "locked",
        "ref": "02-Cast/Fathima.png"
      },
      {
        "id": "Sreelakshmi-role",
        "domain": "roles",
        "subject": "Sreelakshmi",
        "property": "role",
        "value": "Driver with Arjun’s key. Tells the mimic story. Dies without speaking.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Sreelakshmi-look",
        "domain": "costumes",
        "subject": "Sreelakshmi",
        "property": "look",
        "value": "Olive overshirt, pale top, brown pants, round glasses, curly bob",
        "source": "02-Cast/Sreelakshmi.png",
        "level": "locked",
        "ref": "02-Cast/Sreelakshmi.png"
      },
      {
        "id": "Anagha-after",
        "domain": "characters",
        "subject": "Anagha",
        "property": "after",
        "value": "Same face and clothes, dishevelled and tearful",
        "source": "02-Cast/Anagha-post-loop.png",
        "level": "locked",
        "ref": "02-Cast/Anagha-post-loop.png"
      },
      {
        "id": "friends-party",
        "domain": "relationships",
        "subject": "friends",
        "property": "party",
        "value": "Four friends. Arjun supplies the key off screen.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "estate-structure",
        "domain": "story",
        "subject": "estate",
        "property": "structure",
        "value": "Five reels in screenplay order. Timings are targets.",
        "source": "01-Writing/Screenplay.txt",
        "level": "locked",
        "ref": "01-Writing/Screenplay.txt"
      },
      {
        "id": "mimic-status",
        "domain": "worldbuilding",
        "subject": "mimic",
        "property": "status",
        "value": "Folklore told by friends. No supernatural proof.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "replay-order",
        "domain": "timeline",
        "subject": "replay",
        "property": "order",
        "value": "Arrival, empty room check, table. One flash seen twice.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "house-geometry",
        "domain": "locations",
        "subject": "house",
        "property": "geometry",
        "value": "Revision 08. W9 rear, table by W8. Hide to right of almirah facing D6. D10 right hinge opens into dining.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked",
        "ref": "04-Plans/Estate-Dining-Plan.pdf"
      },
      {
        "id": "house-palette",
        "domain": "visual-style",
        "subject": "house",
        "property": "palette",
        "value": "Red oxide, dust, amber hall, indigo dining.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "camera-axis",
        "domain": "cinematography",
        "subject": "camera",
        "property": "axis",
        "value": "CAM 02 sofa toward D2 and D10. CAM 03 reverse. CAM 04 D8 toward dressing.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "cast-lines",
        "domain": "voices",
        "subject": "cast",
        "property": "lines",
        "value": "Preserve supplied Malayalam lines. Figure shares Anagha’s voice.",
        "source": "01-Writing/Dialogue-ML.csv",
        "level": "locked",
        "ref": "01-Writing/Dialogue-ML.csv",
        "language": "ml"
      },
      {
        "id": "match-cues",
        "domain": "sound",
        "subject": "match",
        "property": "cues",
        "value": "Same engines, call, room check, laugh and scrape. R4 16–24 only breathing and Anagha. End on scrape.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "phone-path",
        "domain": "props",
        "subject": "phone",
        "property": "path",
        "value": "Dead → charge → 2% → washroom → W9 flash once → dead",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "glass-path",
        "domain": "props",
        "subject": "glass",
        "property": "path",
        "value": "Old neck stays with Fathima. Intact bottle breaks on Sreelakshmi. New neck falls, kills Riya, changes hands, kills attacker, returns through W9 and D10 as old piece.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "hall-arrival",
        "domain": "continuity",
        "subject": "hall",
        "property": "arrival",
        "value": "Bare table. D10 closed after inspection. Bottle only after unpacking until taken.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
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
    ],
    "events": [],
    "times": {},
    "refs": {
      "02-Cast/Anagha.png": "076fdb3f6309a438553134f14873f012658fceaab7c0c041b5e0c55b71112e57",
      "02-Cast/Riya.png": "852e0ee8b2ad7f4503c7cc979865fcaef5949c7c67f63fd372dfdebdad615ecd",
      "02-Cast/Fathima.png": "c6f0e25e44ffcbc16f32fbf1c82c2e8ec7d168139fb67ec3455cb1bd62397871",
      "02-Cast/Sreelakshmi.png": "cf31211785058d915129ba24d2230cf532f170fed5242c22b891434fc59aeca7",
      "02-Cast/Anagha-post-loop.png": "3df4509eb094c2f16f57f381472acd5d40aaf85ca5633753b09c9a7568e61be2",
      "01-Writing/Screenplay.txt": "f74a57efea768c5e9fe40bf4fc462789f70d4a5612c187ceffd7f9770b84c675",
      "04-Plans/Estate-Dining-Plan.pdf": "496423bd0de48fd6b472559ca15c286dc5ce46e5c46ee156ee2427e47d59f58e",
      "01-Writing/Dialogue-ML.csv": "e5291a238f722d605abc728ec382c04ccb2a0048bbaa3e5193b31827e79bcd11"
    },
    "archive": "openspec/changes/archive/1-estate-production",
    "specs": {
      "openspec/specs/story/spec.md": "3ca5fdd9cc37375d8785eb2b75b39f8648c5b02d2a8cebe50ecc0fdd7e1758ec",
      "openspec/specs/characters/spec.md": "9911372283d7127435d3f9549b4501d32221304d43ec2b76985fa7c172387296",
      "openspec/specs/roles/spec.md": "46df2e19620e62fd9c2639b9f48317e4bc537fe6816064b1bc81b04fa121792b",
      "openspec/specs/relationships/spec.md": "4bae39a0b66aec3189db9d1e31a8f4c4e9bc87c3fa5c2e4dc82010e0a0dddd73",
      "openspec/specs/worldbuilding/spec.md": "230daacce74d6ddbc172fe0922956d76b18167b82eaecb795f62e5ffbea0dd71",
      "openspec/specs/timeline/spec.md": "d3223c782106cbe0df5d7131e2936124547a118d26bdf7d9dd6285650d44ad42",
      "openspec/specs/locations/spec.md": "4678391cd3856db88a8020c32a1022c630391e08b78caa932c1c5c497a505061",
      "openspec/specs/props/spec.md": "71308162c6488ddc8fd7d17f11a68401d4adc64472a6a5fc3a96d9a377eb7a91",
      "openspec/specs/costumes/spec.md": "5ff198f7d99ca9dff59fb3223462c3a3b6b9a3efd966f79f19e2644daa8ddf93",
      "openspec/specs/visual-style/spec.md": "648b8d3507cbaf709f7dbd98d5f2bce4c8b98817ccf30f2868e28b10f0f73a1d",
      "openspec/specs/cinematography/spec.md": "20d0f01bf06b5d78c9c0ed5866ca720ae384602a6b9a42bad325773a267c3435",
      "openspec/specs/shots/spec.md": "697306e63d3eea590623576c1f71ea7803efbb1c60ee3135d55f56eb6d9b516f",
      "openspec/specs/voices/spec.md": "810e240858f673ab23f4ff261d49d3bffb71f92d5c3138fc8974a392333c1dab",
      "openspec/specs/sound/spec.md": "f35e794805c18555a9b9ed80c78dde51f9a3a53aac595b3d23bd445367e4ef70",
      "openspec/specs/continuity/spec.md": "63c01b228a264a630ef3ef4f5dc25c9eb40a4c64605213bbf93aff25b9175524"
    },
    "digest": "df0ec752483a91b3add3c04af66127d7ce61f40969ad74c30454e2765a19e07c"
  },
  "candidate": {
    "film": "0bdb2d32-1121-4545-a937-871a946d4551",
    "revision": 2,
    "rules": [
      {
        "id": "Anagha-role",
        "domain": "roles",
        "subject": "Anagha",
        "property": "role",
        "value": "Riya’s passenger and the crying woman. The figure is the same person later in her experience.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Anagha-look",
        "domain": "costumes",
        "subject": "Anagha",
        "property": "look",
        "value": "Maroon kurta with gold embroidery, charcoal pants, loose dark tied waves, small earrings",
        "source": "02-Cast/Anagha.png",
        "level": "locked",
        "ref": "02-Cast/Anagha.png"
      },
      {
        "id": "Riya-role",
        "domain": "roles",
        "subject": "Riya",
        "property": "role",
        "value": "Driver with Anagha. Checks D10 and waits outside the washroom.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Riya-look",
        "domain": "costumes",
        "subject": "Riya",
        "property": "look",
        "value": "Black T-shirt, blue jeans, high ponytail, hoop earrings",
        "source": "02-Cast/Riya.png",
        "level": "locked",
        "ref": "02-Cast/Riya.png"
      },
      {
        "id": "Fathima-role",
        "domain": "roles",
        "subject": "Fathima",
        "property": "role",
        "value": "Passenger with Sreelakshmi. Unpacks the bottle and notices the other door.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Fathima-look",
        "domain": "costumes",
        "subject": "Fathima",
        "property": "look",
        "value": "Cream printed kurta, mustard trousers, long braid",
        "source": "02-Cast/Fathima.png",
        "level": "locked",
        "ref": "02-Cast/Fathima.png"
      },
      {
        "id": "Sreelakshmi-role",
        "domain": "roles",
        "subject": "Sreelakshmi",
        "property": "role",
        "value": "Driver with Arjun’s key. Tells the mimic story. Dies without speaking.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "Sreelakshmi-look",
        "domain": "costumes",
        "subject": "Sreelakshmi",
        "property": "look",
        "value": "Olive overshirt, pale top, brown pants, round glasses, curly bob",
        "source": "02-Cast/Sreelakshmi.png",
        "level": "locked",
        "ref": "02-Cast/Sreelakshmi.png"
      },
      {
        "id": "Anagha-after",
        "domain": "characters",
        "subject": "Anagha",
        "property": "after",
        "value": "Same face and clothes, dishevelled and tearful",
        "source": "02-Cast/Anagha-post-loop.png",
        "level": "locked",
        "ref": "02-Cast/Anagha-post-loop.png"
      },
      {
        "id": "friends-party",
        "domain": "relationships",
        "subject": "friends",
        "property": "party",
        "value": "Four friends. Arjun supplies the key off screen.",
        "source": "01-Writing/Story.txt",
        "level": "locked"
      },
      {
        "id": "estate-structure",
        "domain": "story",
        "subject": "estate",
        "property": "structure",
        "value": "Five reels in screenplay order. Timings are targets.",
        "source": "01-Writing/Screenplay.txt",
        "level": "locked",
        "ref": "01-Writing/Screenplay.txt"
      },
      {
        "id": "mimic-status",
        "domain": "worldbuilding",
        "subject": "mimic",
        "property": "status",
        "value": "Folklore told by friends. No supernatural proof.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "replay-order",
        "domain": "timeline",
        "subject": "replay",
        "property": "order",
        "value": "Audience alone links the W9 flash and the arrival. Older Anagha never sees the riders. She is unconscious behind the almirah throughout the room check. Hall voices wake her.",
        "source": "Owner correction on sightlines, collapse, motive and sound",
        "level": "locked"
      },
      {
        "id": "house-geometry",
        "domain": "locations",
        "subject": "house",
        "property": "geometry",
        "value": "Revision 08. W9 rear, table by W8. Hide to right of almirah facing D6. D10 right hinge opens into dining.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked",
        "ref": "04-Plans/Estate-Dining-Plan.pdf"
      },
      {
        "id": "house-palette",
        "domain": "visual-style",
        "subject": "house",
        "property": "palette",
        "value": "Red oxide, dust, amber hall, indigo dining.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "camera-axis",
        "domain": "cinematography",
        "subject": "camera",
        "property": "axis",
        "value": "CAM 02 sofa toward D2 and D10. CAM 03 reverse. CAM 04 D8 toward dressing.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "cast-lines",
        "domain": "voices",
        "subject": "cast",
        "property": "lines",
        "value": "Preserve supplied Malayalam lines. Figure shares Anagha’s voice.",
        "source": "01-Writing/Dialogue-ML.csv",
        "level": "locked",
        "ref": "01-Writing/Dialogue-ML.csv",
        "language": "ml"
      },
      {
        "id": "match-cues",
        "domain": "sound",
        "subject": "match",
        "property": "cues",
        "value": "Replay the passenger call, room check, hall voices and scrape. Remove cricket and door effects. Score each reel around its own question. Briefly pull back for Sree’s breathing. End on the scrape.",
        "source": "Owner correction on sightlines, collapse, motive and sound",
        "level": "locked"
      },
      {
        "id": "phone-path",
        "domain": "props",
        "subject": "phone",
        "property": "path",
        "value": "Dead → charge → 2% → washroom → W9 flash once → dead",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "glass-path",
        "domain": "props",
        "subject": "glass",
        "property": "path",
        "value": "Old neck stays with Fathima. Intact bottle breaks on Sreelakshmi. New neck falls, kills Riya, changes hands, kills attacker, returns through W9 and D10 as old piece.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
      {
        "id": "hall-arrival",
        "domain": "continuity",
        "subject": "hall",
        "property": "arrival",
        "value": "Bare table. D10 closed after inspection. Bottle only after unpacking until taken.",
        "source": "01-Writing/Continuity.txt",
        "level": "locked"
      },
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
      },
      {
        "id": "motive",
        "domain": "story",
        "subject": "Anagha",
        "property": "first attack",
        "level": "locked",
        "source": "Owner correction",
        "value": "Anagha believes Fathima and Sree are mimics because she remembers seeing them dead. The story confirms her belief as motive only."
      },
      {
        "id": "sightlines",
        "domain": "story",
        "subject": "Anagha",
        "property": "knowledge",
        "level": "locked",
        "source": "Owner correction",
        "value": "Only Riya sees both faces. Neither Anagha sees her double. Older Anagha never sees arriving riders."
      }
    ],
    "events": [],
    "times": {},
    "refs": {
      "02-Cast/Anagha.png": "076fdb3f6309a438553134f14873f012658fceaab7c0c041b5e0c55b71112e57",
      "02-Cast/Riya.png": "852e0ee8b2ad7f4503c7cc979865fcaef5949c7c67f63fd372dfdebdad615ecd",
      "02-Cast/Fathima.png": "c6f0e25e44ffcbc16f32fbf1c82c2e8ec7d168139fb67ec3455cb1bd62397871",
      "02-Cast/Sreelakshmi.png": "cf31211785058d915129ba24d2230cf532f170fed5242c22b891434fc59aeca7",
      "02-Cast/Anagha-post-loop.png": "3df4509eb094c2f16f57f381472acd5d40aaf85ca5633753b09c9a7568e61be2",
      "01-Writing/Screenplay.txt": "f74a57efea768c5e9fe40bf4fc462789f70d4a5612c187ceffd7f9770b84c675",
      "04-Plans/Estate-Dining-Plan.pdf": "496423bd0de48fd6b472559ca15c286dc5ce46e5c46ee156ee2427e47d59f58e",
      "01-Writing/Dialogue-ML.csv": "e5291a238f722d605abc728ec382c04ccb2a0048bbaa3e5193b31827e79bcd11"
    }
  },
  "before": {
    "story.md": "---\ntitle: ആരാ അവിടെ?\nmedium: screenplay\nscreenplay-format: short\ntarget-pages: 5\nruntime-target-min: 4.6\nlogline: A frightened passenger sees a woman crying in the window of a house her friends insist is empty.\n---\n\n# ആരാ അവിടെ?  /  Who’s There?\nWorking title • Malayalam • Five short reels • 4 min 36 sec\nProduction copy • Contains the ending\n\nFour friends spend a night in an unused Kerala estate house. They tell a story about something that can borrow a face. Before the night ends, one of them sees her own.\n\nTHE ARRIVAL\nSreelakshmi rides with Fathima. Riya carries Anagha. As the scooters pass the rear of Arjun’s house, a flash illuminates a crying figure behind the dining room glass. Sreelakshmi has Arjun’s key. There should be nobody inside. Anagha plugs in her dead phone while Riya checks the dining room. Riya sees nobody.\n\nTHE STORY AT THE TABLE\nFathima unpacks a bottle. Sreelakshmi jokes about a mimic that could look like a friend, even like you. At two percent, Anagha takes her phone and asks Riya to accompany her to the washroom. They leave through the dressing room. A familiar figure appears at the other door.\n\nTHE ATTACK\nThe figure kills Fathima with a broken bottle already in her hand. She leaves that piece with Fathima, grabs the untouched bottle and breaks it on Sreelakshmi’s head. Riya leaves Anagha in the washroom and fights the attacker. For an instant the terrified woman pleads with her to look at her.\n\nTHE FACE\nAnagha finds Fathima still. Sreelakshmi recognises the face above her and struggles for breath. She dies without speaking. Riya sees two identical faces as the attacker strikes her once. Anagha takes the newly broken neck from her double and kills her. An engine outside sounds like help.\n\nTHE WINDOW\nAt W9, Anagha’s phone flashes once and dies. Outside, she sees herself arriving. She was the crying figure. She collapses beside the almirah, hidden from Riya’s earlier inspection. When she wakes, she hears friends she has just seen die. She opens the dining room door. The intact bottle stands on the table while its broken neck rests in her hand. Fathima asks how she came through a different door. We have already seen what follows.\n\nThe figure and the passenger are the same Anagha at different points in her experience. The motive for her first attack remains open in this draft.\n\n",
    "screenplay/seq-05-estate.fountain": "# Reel 05   /   ആരാ അവിടെ?   /   Who’s there?   /   59s\n\nINT. DINING - NIGHT\n[[beats: 28; props: phone, glass]]\n\nDark. Anagha is crying at W9. The engine grows louder. She attempts to switch on the phone torch. One white flash. The phone dies.\n\nINT. DINING - NIGHT\n[[beats: 29; props: scooters]]\n\nHeadlights sweep across the room. She shields her eyes. Two scooters pass in a blur. She backs away. Familiar engines.\n\nINT. DINING - NIGHT\n[[beats: 30; props: scooters]]\n\nA distant voice stops her. She goes back to the glass. She sees all four friends arriving, including herself. No score. Only breath.\n\nANAGHA\n(outside, replay)\nറിയേ… വണ്ടി നിർത്ത്!\n\nINT. DINING - NIGHT\n[[beats: 31; props: phone, scooters]]\n\nMatch the headlights, W9 angle, white flash and frightened turn on the scooter. Replay the same instant from both sides of the glass. The crying figure was Anagha.\n\nINT. DINING - NIGHT\n[[beats: 32; props: glass]]\n\nShe collapses to the right of the almirah facing D6. Later D10 opens. Replay Riya’s check from the hiding place. The door closes. Anagha loses consciousness.\n\nRIYA\n(replay)\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. DINING - NIGHT\n[[beats: 33; props: glass]]\n\nHer eyes open. Lights on. Laughter. Broken neck still in hand. Fathima’s voice from the hall brings her to the door.\n\nFATHIMA\n(replay)\nനീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\n\nINT. DINING - NIGHT\n[[beats: 34; props: glass]]\n\nD10 opens. CAM 03. Fathima and Sreelakshmi sit alive on the sofa. The intact bottle on the coffee table. Anagha looks down at the broken version in her hand, then back at them.\n\nINT. DINING - NIGHT\n[[beats: 35; props: glass]]\n\nCAM 02. Repeat the sofa composition, Fathima’s question, the same head tilt and glass scrape. Cut to black. No explanation or end card.\n\nFATHIMA\n(replay)\nനീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\n",
    "screenplay/seq-01-estate.fountain": "# Reel 01   /   ഇവിടെ നമ്മൾ മാത്രമാണോ?   /   Are we alone here?   /   52s\n\nEXT. REAR ROAD - NIGHT\n[[beats: 1; props: scooters]]\n\nBlack. Wind, crickets, two scooter engines. Anagha calls out. A white flash behind W9 catches a human outline. She turns. Darkness.\n\nANAGHA\nറിയേ… വണ്ടി നിർത്ത്!\n\nEXT. REAR ROAD - NIGHT\n[[beats: 2; props: scooters]]\n\nThe scooters slow as they round the house. Riya looks back. Nothing.\n\nANAGHA\nഎടീ, ആ ജനലിന്റെ അവിടെ ആരോ ഉണ്ടായിരുന്നു.\n\nRIYA\nഎവിടെ?\n\nEXT. SIT OUT - NIGHT\n[[beats: 3; props: key]]\n\nThey park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\n\nSREELAKSHMI\nഅവിടെ ആരും ഉണ്ടാവില്ലെടീ. അർജുൻ തന്നതാ താക്കോല്.\n\nRIYA\nഇവിടെയുള്ള ഒരേയൊരു പ്രേതം ഇവളാ.\n\nINT. HALL - NIGHT\n[[beats: 4; props: phone]]\n\nLights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\n\nINT. DINING - NIGHT\n[[beats: 5; props: ]]\n\nFollow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\n\nRIYA\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. HALL - NIGHT\n[[beats: 6; props: ]]\n\nBack beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\n\nRIYA\nഎന്തായാലും നീ കണ്ട പ്രേതത്തിന് മനുഷ്യന്റെ രൂപമായിരുന്നോ?\n\nANAGHA\nഎനിക്കറിയില്ല…\n\nANAGHA\nപക്ഷേ… അത് കരയുവായിരുന്നു.\n",
    "screenplay/estate.fountain": "Title: ആരാ അവിടെ?\nCredit: Written by\nAuthor:\nDraft date: 2026-12-19\n\n# Reel 01   /   ഇവിടെ നമ്മൾ മാത്രമാണോ?   /   Are we alone here?   /   52s\n\nEXT. REAR ROAD - NIGHT\n[[beats: 1; props: scooters]]\n\nBlack. Wind, crickets, two scooter engines. Anagha calls out. A white flash behind W9 catches a human outline. She turns. Darkness.\n\nANAGHA\nറിയേ… വണ്ടി നിർത്ത്!\n\nEXT. REAR ROAD - NIGHT\n[[beats: 2; props: scooters]]\n\nThe scooters slow as they round the house. Riya looks back. Nothing.\n\nANAGHA\nഎടീ, ആ ജനലിന്റെ അവിടെ ആരോ ഉണ്ടായിരുന്നു.\n\nRIYA\nഎവിടെ?\n\nEXT. SIT OUT - NIGHT\n[[beats: 3; props: key]]\n\nThey park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\n\nSREELAKSHMI\nഅവിടെ ആരും ഉണ്ടാവില്ലെടീ. അർജുൻ തന്നതാ താക്കോല്.\n\nRIYA\nഇവിടെയുള്ള ഒരേയൊരു പ്രേതം ഇവളാ.\n\nINT. HALL - NIGHT\n[[beats: 4; props: phone]]\n\nLights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\n\nINT. DINING - NIGHT\n[[beats: 5; props: ]]\n\nFollow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\n\nRIYA\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. HALL - NIGHT\n[[beats: 6; props: ]]\n\nBack beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\n\nRIYA\nഎന്തായാലും നീ കണ്ട പ്രേതത്തിന് മനുഷ്യന്റെ രൂപമായിരുന്നോ?\n\nANAGHA\nഎനിക്കറിയില്ല…\n\nANAGHA\nപക്ഷേ… അത് കരയുവായിരുന്നു.\n\n# Reel 02   /   അതിന് നിന്റെ മുഖമായിരിക്കും   /   It will have your face.   /   55s\n\nINT. HALL - NIGHT\n[[beats: 7; props: ]]\n\nClose on Sreelakshmi. Cut to Anagha as her smile disappears.\n\nSREELAKSHMI\nനിന്റെ മുന്നിൽ നിന്നെ തന്നെ കണ്ടാൽ നീ എന്ത് ചെയ്യും?\n\nINT. HALL - NIGHT\n[[beats: 8; props: glass]]\n\nFour friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood.\n\nANAGHA\nഒന്ന് പോടീ.\n\nSREELAKSHMI\nമിമിക്കിനെപ്പറ്റി കേട്ടിട്ടുണ്ടോ?\n\nFATHIMA\nതുടങ്ങി ഇവള്…\n\nINT. HALL - NIGHT\n[[beats: 9; props: glass]]\n\nSreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat.\n\nSREELAKSHMI\nഅതിന് സ്വന്തമായിട്ട് ഒരു രൂപമില്ലെന്നാ പറയുന്നത്. നമ്മളെപ്പോലെ ഇരിക്കും. നമ്മളെപ്പോലെ സംസാരിക്കും.\n\nSREELAKSHMI\nചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\n\nSREELAKSHMI\nചിലപ്പോ നിന്റെ തന്നെ.\n\nINT. HALL - NIGHT\n[[beats: 10; props: phone]]\n\nRiya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it.\n\nINT. DRESSING - NIGHT\n[[beats: 11; props: phone]]\n\nRiya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes.\n\nANAGHA\nറിയേ, ഒന്ന് കൂടെ വാടീ.\n\nRIYA\nഎന്തിനാ?\n\nANAGHA\nബാത്റൂമിൽ പോണം.\n\nINT. HALL - NIGHT\n[[beats: 12; props: glass]]\n\nSreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands.\n\nFATHIMA\nനീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\n\nINT. HALL - NIGHT\n[[beats: 13; props: glass]]\n\nThe figure tilts her head. Glass scrapes faintly against wood. Cut to black.\n\nFATHIMA\nനീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\n\n# Reel 03   /   എന്നെ നോക്ക്   /   Look at me.   /   54s\n\nINT. HALL - NIGHT\n[[beats: 14; props: glass]]\n\nContinue without recap. The figure rushes Fathima. Sound drops out.\n\nFATHIMA\nഅനഘേ…?\n\nINT. HALL - NIGHT\n[[beats: 15; props: glass]]\n\nFathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured.\n\nINT. HALL - NIGHT\n[[beats: 16; props: glass]]\n\nSreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom.\n\nSREELAKSHMI\nവേണ്ട… അനഘേ…\n\nINT. WASHROOM - NIGHT\n[[beats: 17; props: phone]]\n\nAnagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2.\n\nRIYA\nനീ ഇവിടെ തന്നെ നിക്ക്.\n\nINT. HALL - NIGHT\n[[beats: 18; props: glass]]\n\nRiya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory.\n\nRIYA\nഅനഘേ…?\n\nSREELAKSHMI\n(memory)\nചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\n\nINT. HALL - NIGHT\n[[beats: 19; props: bag, glass]]\n\nRiya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear.\n\nRIYA\nനീ ആരാടീ?!\n\nINT. HALL - NIGHT\n[[beats: 20; props: glass]]\n\nTight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black.\n\nANAGHA\n(figure)\nറിയേ… എന്നെ നോക്ക്…\n\n# Reel 04   /   കഴിഞ്ഞു   /   It’s over.   /   56s\n\nINT. HALL - NIGHT\n[[beats: 21; props: phone, glass]]\n\nRiya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\n\nRIYA\nഅനഘ…?\n\nINT. HALL - NIGHT\n[[beats: 22; props: phone]]\n\nAnagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\n\nANAGHA\nഫാത്തിമേ…?\n\nINT. HALL - NIGHT\n[[beats: 23; props: ]]\n\nNo score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\n\nANAGHA\nശ്രീ… എന്താ പറ്റിയേ?\n\n[Heavy, rapid, shallow breaths. One final strained breath. Silence.]\n\nANAGHA\nശ്രീ…?\n\nINT. HALL - NIGHT\n[[beats: 24; props: glass]]\n\nA woman in Anagha’s dress fights Riya, back to camera. Riya sees Anagha behind the attacker. The attacker stabs Riya once with the broken neck. Riya collapses.\n\nRIYA\nഅനഘേ…\n\nINT. HALL - NIGHT\n[[beats: 25; props: glass]]\n\nThe attacker turns. First clean view of the same face, hair and clothes. Tear-stained, exhausted, afraid. Both freeze. Replay the warning.\n\nSREELAKSHMI\n(memory)\nചിലപ്പോ നിന്റെ തന്നെ…\n\nINT. HALL - NIGHT\n[[beats: 26; props: glass]]\n\nAnagha snatches the neck and kills the figure. Silence. She crawls to Riya. No response.\n\nANAGHA\nഎടീ… കണ്ണ് തുറക്ക്…\n\nINT. DINING - NIGHT\n[[beats: 27; props: phone, glass]]\n\nAnagha staggers into dining with the glass and phone. Lights flicker out. An engine approaches. A glow touches the window. Cut before we see its source.\n\nANAGHA\nആരേലും ഉണ്ടോ…?\n\n# Reel 05   /   ആരാ അവിടെ?   /   Who’s there?   /   59s\n\nINT. DINING - NIGHT\n[[beats: 28; props: phone, glass]]\n\nDark. Anagha is crying at W9. The engine grows louder. She attempts to switch on the phone torch. One white flash. The phone dies.\n\nINT. DINING - NIGHT\n[[beats: 29; props: scooters]]\n\nHeadlights sweep across the room. She shields her eyes. Two scooters pass in a blur. She backs away. Familiar engines.\n\nINT. DINING - NIGHT\n[[beats: 30; props: scooters]]\n\nA distant voice stops her. She goes back to the glass. She sees all four friends arriving, including herself. No score. Only breath.\n\nANAGHA\n(outside, replay)\nറിയേ… വണ്ടി നിർത്ത്!\n\nINT. DINING - NIGHT\n[[beats: 31; props: phone, scooters]]\n\nMatch the headlights, W9 angle, white flash and frightened turn on the scooter. Replay the same instant from both sides of the glass. The crying figure was Anagha.\n\nINT. DINING - NIGHT\n[[beats: 32; props: glass]]\n\nShe collapses to the right of the almirah facing D6. Later D10 opens. Replay Riya’s check from the hiding place. The door closes. Anagha loses consciousness.\n\nRIYA\n(replay)\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. DINING - NIGHT\n[[beats: 33; props: glass]]\n\nHer eyes open. Lights on. Laughter. Broken neck still in hand. Fathima’s voice from the hall brings her to the door.\n\nFATHIMA\n(replay)\nനീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\n\nINT. DINING - NIGHT\n[[beats: 34; props: glass]]\n\nD10 opens. CAM 03. Fathima and Sreelakshmi sit alive on the sofa. The intact bottle on the coffee table. Anagha looks down at the broken version in her hand, then back at them.\n\nINT. DINING - NIGHT\n[[beats: 35; props: glass]]\n\nCAM 02. Repeat the sofa composition, Fathima’s question, the same head tilt and glass scrape. Cut to black. No explanation or end card.\n\nFATHIMA\n(replay)\nനീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\n",
    "screenplay/seq-04-estate.fountain": "# Reel 04   /   കഴിഞ്ഞു   /   It’s over.   /   56s\n\nINT. HALL - NIGHT\n[[beats: 21; props: phone, glass]]\n\nRiya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\n\nRIYA\nഅനഘ…?\n\nINT. HALL - NIGHT\n[[beats: 22; props: phone]]\n\nAnagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\n\nANAGHA\nഫാത്തിമേ…?\n\nINT. HALL - NIGHT\n[[beats: 23; props: ]]\n\nNo score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\n\nANAGHA\nശ്രീ… എന്താ പറ്റിയേ?\n\n[Heavy, rapid, shallow breaths. One final strained breath. Silence.]\n\nANAGHA\nശ്രീ…?\n\nINT. HALL - NIGHT\n[[beats: 24; props: glass]]\n\nA woman in Anagha’s dress fights Riya, back to camera. Riya sees Anagha behind the attacker. The attacker stabs Riya once with the broken neck. Riya collapses.\n\nRIYA\nഅനഘേ…\n\nINT. HALL - NIGHT\n[[beats: 25; props: glass]]\n\nThe attacker turns. First clean view of the same face, hair and clothes. Tear-stained, exhausted, afraid. Both freeze. Replay the warning.\n\nSREELAKSHMI\n(memory)\nചിലപ്പോ നിന്റെ തന്നെ…\n\nINT. HALL - NIGHT\n[[beats: 26; props: glass]]\n\nAnagha snatches the neck and kills the figure. Silence. She crawls to Riya. No response.\n\nANAGHA\nഎടീ… കണ്ണ് തുറക്ക്…\n\nINT. DINING - NIGHT\n[[beats: 27; props: phone, glass]]\n\nAnagha staggers into dining with the glass and phone. Lights flicker out. An engine approaches. A glow touches the window. Cut before we see its source.\n\nANAGHA\nആരേലും ഉണ്ടോ…?\n",
    "plot/reel-split.md": "# Estate • private part map\n\n## Part 1 · beats 1-6 · ~52 s\n\n- Stakes: Four friends have the only key.\n- Big question: Who is inside the locked house?\n- Head fake: Riya finds an empty room, yet Anagha remembers tears.\n- Rehook: Why was the stranger crying?\n- Cut point: Why was the stranger crying?\n- Shots: R01B01, R01B02, R01B03, R01B04, R01B05, R01B06\n\n## Part 2 · beats 7-13 · ~55 s\n\n- Stakes: Two friends just left the room.\n- Big question: What if the mimic borrows your face?\n- Head fake: The mirror stays quiet. The other door opens.\n- Rehook: Who just walked in?\n- Cut point: Who just walked in?\n- Shots: R02B01, R02B02, R02B03, R02B04, R02B05, R02B06, R02B07\n\n## Part 3 · beats 14-20 · ~54 s\n\n- Stakes: Fathima goes still and Riya is next.\n- Big question: Why does the stranger sound like Anagha?\n- Head fake: The voice sounds stolen until the stranger begs to be recognised.\n- Rehook: Will Riya hesitate?\n- Cut point: Will Riya hesitate?\n- Shots: R03B01, R03B02, R03B03, R03B04, R03B05, R03B06, R03B07\n\n## Part 4 · beats 21-27 · ~56 s\n\n- Stakes: A moment of hesitation could cost Riya her life.\n- Big question: Can killing the double save anyone?\n- Head fake: The apparent mimic dies. Approaching engines seem to offer rescue.\n- Rehook: Who is coming?\n- Cut point: Who is coming?\n- Shots: R04B01, R04B02, R04B03, R04B04, R04B05, R04B06, R04B07\n\n## Part 5 · beats 28-35 · ~59 s\n\n- Stakes: The survivor needs help and the phone has died.\n- Big question: Who was crying behind the window?\n- Head fake: The riders pass. The passenger sees herself behind the glass.\n- Rehook: The glass scrapes once more. What happens next is already known.\n- Cut point: The glass scrapes once more. What happens next is already known.\n- Shots: R05B01, R05B02, R05B03, R05B04, R05B05, R05B06, R05B07, R05B08\n",
    "plot/beat-table.md": "# Estate • private beat table\n\n| # | beat | who | where | when |\n|---|---|---|---|---|\n| 1 | Black. Wind, crickets, two scooter engines. Anagha calls out. A white flash behind W9 catches a human outline. She turns. Darkness. | Anagha, Riya, Fathima, Sreelakshmi | Rear Road | R01B01 · 0–4 s |\n| 2 | The scooters slow as they round the house. Riya looks back. Nothing. | Anagha, Riya, Fathima, Sreelakshmi | Rear Road | R01B02 · 4–12 s |\n| 3 | They park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha. | Anagha, Riya, Fathima, Sreelakshmi | Sit Out | R01B03 · 12–21 s |\n| 4 | Lights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R01B04 · 21–31 s |\n| 5 | Follow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door. | Riya | Dining | R01B05 · 31–42 s |\n| 6 | Back beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black. | Anagha, Riya | Hall | R01B06 · 42–52 s |\n| 7 | Close on Sreelakshmi. Cut to Anagha as her smile disappears. | Sreelakshmi, Anagha | Hall | R02B01 · 0–5 s |\n| 8 | Four friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R02B02 · 5–15 s |\n| 9 | Sreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R02B03 · 15–25 s |\n| 10 | Riya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R02B04 · 25–34 s |\n| 11 | Riya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes. | Anagha, Riya | Dressing | R02B05 · 34–43 s |\n| 12 | Sreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands. | Fathima, Sreelakshmi, Anagha | Hall | R02B06 · 43–50 s |\n| 13 | The figure tilts her head. Glass scrapes faintly against wood. Cut to black. | Fathima, Anagha | Hall | R02B07 · 50–55 s |\n| 14 | Continue without recap. The figure rushes Fathima. Sound drops out. | Fathima, Anagha | Hall | R03B01 · 0–4 s |\n| 15 | Fathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured. | Fathima, Anagha, Sreelakshmi | Hall | R03B02 · 4–13 s |\n| 16 | Sreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom. | Anagha, Sreelakshmi | Hall | R03B03 · 13–21 s |\n| 17 | Anagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2. | Anagha, Riya | Washroom | R03B04 · 21–30 s |\n| 18 | Riya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory. | Riya, Anagha, Sreelakshmi, Fathima | Hall | R03B05 · 30–40 s |\n| 19 | Riya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear. | Anagha, Riya | Hall | R03B06 · 40–48 s |\n| 20 | Tight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black. | Anagha | Hall | R03B07 · 48–54 s |\n| 21 | Riya hesitates. The attacker reaches for the fallen neck. The washroom door opens. | Anagha, Riya | Hall | R04B01 · 0–6 s |\n| 22 | Anagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes. | Anagha, Fathima | Hall | R04B02 · 6–16 s |\n| 23 | No score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion. | Anagha, Sreelakshmi | Hall | R04B03 · 16–24 s |\n| 24 | A woman in Anagha’s dress fights Riya, back to camera. Riya sees Anagha behind the attacker. The attacker stabs Riya once with the broken neck. Riya collapses. | Anagha, Riya | Hall | R04B04 · 24–34 s |\n| 25 | The attacker turns. First clean view of the same face, hair and clothes. Tear-stained, exhausted, afraid. Both freeze. Replay the warning. | Anagha | Hall | R04B05 · 34–41 s |\n| 26 | Anagha snatches the neck and kills the figure. Silence. She crawls to Riya. No response. | Anagha, Riya | Hall | R04B06 · 41–49 s |\n| 27 | Anagha staggers into dining with the glass and phone. Lights flicker out. An engine approaches. A glow touches the window. Cut before we see its source. | Anagha | Dining | R04B07 · 49–56 s |\n| 28 | Dark. Anagha is crying at W9. The engine grows louder. She attempts to switch on the phone torch. One white flash. The phone dies. | Anagha | Dining | R05B01 · 0–8 s |\n| 29 | Headlights sweep across the room. She shields her eyes. Two scooters pass in a blur. She backs away. Familiar engines. | Anagha | Dining | R05B02 · 8–15 s |\n| 30 | A distant voice stops her. She goes back to the glass. She sees all four friends arriving, including herself. No score. Only breath. | Anagha, Riya, Fathima, Sreelakshmi | Dining | R05B03 · 15–23 s |\n| 31 | Match the headlights, W9 angle, white flash and frightened turn on the scooter. Replay the same instant from both sides of the glass. The crying figure was Anagha. | Anagha, Riya, Fathima, Sreelakshmi | Dining | R05B04 · 23–32 s |\n| 32 | She collapses to the right of the almirah facing D6. Later D10 opens. Replay Riya’s check from the hiding place. The door closes. Anagha loses consciousness. | Anagha, Riya | Dining | R05B05 · 32–41 s |\n| 33 | Her eyes open. Lights on. Laughter. Broken neck still in hand. Fathima’s voice from the hall brings her to the door. | Anagha | Dining | R05B06 · 41–49 s |\n| 34 | D10 opens. CAM 03. Fathima and Sreelakshmi sit alive on the sofa. The intact bottle on the coffee table. Anagha looks down at the broken version in her hand, then back at them. | Anagha, Sreelakshmi, Fathima | Dining | R05B07 · 49–56 s |\n| 35 | CAM 02. Repeat the sofa composition, Fathima’s question, the same head tilt and glass scrape. Cut to black. No explanation or end card. | Anagha, Fathima | Dining | R05B08 · 56–59 s |\n\n",
    "plot/reveal-map.md": "# Private reveal map\n\n\nThe working title and the motive for the first attack remain open. Do not add a line to explain it.\n\n|Reel|Prediction|Evidence|Payoff and next question|\n|---|---|---|\n|1|Empty house|Key and room check|The figure cried. Who was she?|\n|2|Mirror threat|Two leave through D2|Identical sleeve at D10. Who stayed behind?|\n|3|Voice imitation|The warning plays back|Real terror in her plea. Will Riya hesitate?|\n|4|Killing the mimic ends it|Two faces, then engines|Help passes the house. Who is riding?|\n|5|Another arrival|Same flash and words|The passenger is the watcher. The scrape closes the loop.|\n",
    "plot/loop-check.md": "# Private match review\n\n| Incident | First view | Return | What the viewer learns |\n|---|---|---|---|\n| W9 | Part 1, 0–4 s | Part 5, 0–32 s | A single dead phone and a repeated flash connect the passenger to the person behind glass. |\n| D10 | Part 1, 31–42 s | Part 5, 32–41 s | The almirah hid the witness. Riya’s words remain true from her position. |\n| Mimic story | Part 2, 15–25 s | Part 3, 30–40 s and part 4, 34–41 s | A borrowed explanation makes the attack look supernatural. |\n| Other door | Part 2, 43–55 s | Part 5, 41–59 s | The alive friends, intact bottle and broken neck meet in one moment. The scrape ends the story. |\n\nKeep replayed words identical when recording. Check that the reaction under the engines reads as hope and that viewers cannot name the watcher until the reveal. An independent blind viewing remains outstanding.\n",
    "plot/plot-check.md": "# Estate • private plot review\n\n## Causality\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 16 | note | The new bottle neck passes through W9 and re-enters through D10 as the old piece. Keep the fracture identical. |\n\n## Motivation\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 14 | warning | The reason for attacking Fathima remains open. Leave out an explanation until the writer resolves it. |\n\n## Knowledge\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 27 | note | Keep the woman’s identity off screen in the first three parts. The rider is only recognisable from the window in part five. |\n\n## Setups-payoffs\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 35 | note | Match the call, Riya’s check, Fathima’s line and the scrape. |\n\n## Timeline\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 31 | note | The 276 seconds include a replay of a single event. Do not stage a second physical flash. |\n\n## World-rules\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 9 | note | Keep the mimic in dialogue. No visual proof of a supernatural rule. |\n\n## Agency\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 26 | note | Riya actively challenges the threat. Anagha takes the new neck only after Riya falls. |\n\n## Budget\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 16 | note | Use one shared Blender house. Review contact poses and collision before finishing. |\n\n## Cold-reader\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 27 | warning | A blind audience review is outstanding. Ask what they believe when the engines return. |\n\n## Story-loops\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 35 | note | The opening question resolves at W9. End on sound and withhold a closing explanation. |\n",
    "direction/shots.json": "{\n  \"title\": \"ആരാ അവിടെ?\",\n  \"version\": 1,\n  \"fps\": 24,\n  \"width\": 1080,\n  \"height\": 1920,\n  \"duration_frames\": 6624,\n  \"seed\": 17,\n  \"look\": \"Estate\",\n  \"shots\": [\n    {\n      \"id\": \"R01B01\",\n      \"start\": 0,\n      \"end\": 96,\n      \"scene\": {\n        \"number\": 1,\n        \"slugline\": \"EXT. REAR ROAD - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B01\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ… വണ്ടി നിർത്ത്!\",\n          \"start\": 8,\n          \"end\": 92\n        }\n      ],\n      \"location\": \"Rear Road\",\n      \"description\": \"Black. Wind, crickets, two scooter engines. Anagha calls out. A white flash behind W9 catches a human outline. She turns. Darkness.\",\n      \"action\": \"Black. Wind, crickets, two scooter engines. Anagha calls out. A white flash behind W9 catches a human outline. She turns. Darkness.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            1\n          ],\n          \"read\": \"road\"\n        },\n        {\n          \"t\": [\n            1,\n            3\n          ],\n          \"read\": \"flash\"\n        },\n        {\n          \"t\": [\n            3,\n            4\n          ],\n          \"read\": \"turn\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B02\",\n      \"start\": 96,\n      \"end\": 288,\n      \"scene\": {\n        \"number\": 2,\n        \"slugline\": \"EXT. REAR ROAD - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B02\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"എടീ, ആ ജനലിന്റെ അവിടെ ആരോ ഉണ്ടായിരുന്നു.\",\n          \"start\": 100,\n          \"end\": 211\n        },\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"എവിടെ?\",\n          \"start\": 223,\n          \"end\": 271\n        }\n      ],\n      \"location\": \"Rear Road\",\n      \"description\": \"The scooters slow as they round the house. Riya looks back. Nothing.\",\n      \"action\": \"The scooters slow as they round the house. Riya looks back. Nothing.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"R\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B03\",\n      \"start\": 288,\n      \"end\": 504,\n      \"scene\": {\n        \"number\": 3,\n        \"slugline\": \"EXT. SIT OUT - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"key\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"അവിടെ ആരും ഉണ്ടാവില്ലെടീ. അർജുൻ തന്നതാ താക്കോല്.\",\n          \"start\": 310,\n          \"end\": 425\n        },\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"ഇവിടെയുള്ള ഒരേയൊരു പ്രേതം ഇവളാ.\",\n          \"start\": 432,\n          \"end\": 502\n        }\n      ],\n      \"location\": \"Sit Out\",\n      \"description\": \"They park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\",\n      \"action\": \"They park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"front\"\n        },\n        {\n          \"t\": [\n            2,\n            6\n          ],\n          \"read\": \"Skey\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"Rwide\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B04\",\n      \"start\": 504,\n      \"end\": 744,\n      \"scene\": {\n        \"number\": 4,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Hall\",\n      \"description\": \"Lights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\",\n      \"action\": \"Lights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"hall\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"phone\"\n        },\n        {\n          \"t\": [\n            8,\n            10\n          ],\n          \"read\": \"R\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B05\",\n      \"start\": 744,\n      \"end\": 1008,\n      \"scene\": {\n        \"number\": 5,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B05\",\n      \"characters\": [\n        \"Riya\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"ദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\",\n          \"start\": 912,\n          \"end\": 998\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Follow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\",\n      \"action\": \"Follow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"check\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"empty\"\n        },\n        {\n          \"t\": [\n            7,\n            11\n          ],\n          \"read\": \"check\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 912\n      }\n    },\n    {\n      \"id\": \"R01B06\",\n      \"start\": 1008,\n      \"end\": 1248,\n      \"scene\": {\n        \"number\": 6,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B06\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"എന്തായാലും നീ കണ്ട പ്രേതത്തിന് മനുഷ്യന്റെ രൂപമായിരുന്നോ?\",\n          \"start\": 1008,\n          \"end\": 1123\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"എനിക്കറിയില്ല…\",\n          \"start\": 1128,\n          \"end\": 1171\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"പക്ഷേ… അത് കരയുവായിരുന്നു.\",\n          \"start\": 1176,\n          \"end\": 1244\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Back beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\",\n      \"action\": \"Back beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"Rwide\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            7,\n            10\n          ],\n          \"read\": \"A\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 1224\n      }\n    },\n    {\n      \"id\": \"R02B01\",\n      \"start\": 1248,\n      \"end\": 1368,\n      \"scene\": {\n        \"number\": 7,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B01\",\n      \"characters\": [\n        \"Sreelakshmi\",\n        \"Anagha\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"നിന്റെ മുന്നിൽ നിന്നെ തന്നെ കണ്ടാൽ നീ എന്ത് ചെയ്യും?\",\n          \"start\": 1252,\n          \"end\": 1363\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Close on Sreelakshmi. Cut to Anagha as her smile disappears.\",\n      \"action\": \"Close on Sreelakshmi. Cut to Anagha as her smile disappears.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"S\"\n        },\n        {\n          \"t\": [\n            3,\n            5\n          ],\n          \"read\": \"A\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B02\",\n      \"start\": 1368,\n      \"end\": 1608,\n      \"scene\": {\n        \"number\": 8,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B02\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ഒന്ന് പോടീ.\",\n          \"start\": 1368,\n          \"end\": 1411\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"മിമിക്കിനെപ്പറ്റി കേട്ടിട്ടുണ്ടോ?\",\n          \"start\": 1452,\n          \"end\": 1553\n        },\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"തുടങ്ങി ഇവള്…\",\n          \"start\": 1560,\n          \"end\": 1606\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Four friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood.\",\n      \"action\": \"Four friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"four\"\n        },\n        {\n          \"t\": [\n            2,\n            5\n          ],\n          \"read\": \"unpack\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"Swide\"\n        },\n        {\n          \"t\": [\n            8,\n            10\n          ],\n          \"read\": \"F\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B03\",\n      \"start\": 1608,\n      \"end\": 1848,\n      \"scene\": {\n        \"number\": 9,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"അതിന് സ്വന്തമായിട്ട് ഒരു രൂപമില്ലെന്നാ പറയുന്നത്. നമ്മളെപ്പോലെ ഇരിക്കും. നമ്മളെപ്പോലെ സംസാരിക്കും.\",\n          \"start\": 1608,\n          \"end\": 1733\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"ചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\",\n          \"start\": 1733,\n          \"end\": 1810\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"ചിലപ്പോ നിന്റെ തന്നെ.\",\n          \"start\": 1810,\n          \"end\": 1848\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Sreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat.\",\n      \"action\": \"Sreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"S\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            7,\n            10\n          ],\n          \"read\": \"S\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B04\",\n      \"start\": 1848,\n      \"end\": 2064,\n      \"scene\": {\n        \"number\": 10,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Hall\",\n      \"description\": \"Riya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it.\",\n      \"action\": \"Riya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            2,\n            5\n          ],\n          \"read\": \"A\"\n        },\n        {\n          \"t\": [\n            5,\n            9\n          ],\n          \"read\": \"phone\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B05\",\n      \"start\": 2064,\n      \"end\": 2280,\n      \"scene\": {\n        \"number\": 11,\n        \"slugline\": \"INT. DRESSING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B05\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ, ഒന്ന് കൂടെ വാടീ.\",\n          \"start\": 2064,\n          \"end\": 2112\n        },\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"എന്തിനാ?\",\n          \"start\": 2112,\n          \"end\": 2155\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ബാത്റൂമിൽ പോണം.\",\n          \"start\": 2160,\n          \"end\": 2220\n        }\n      ],\n      \"location\": \"Dressing\",\n      \"description\": \"Riya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes.\",\n      \"action\": \"Riya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            2,\n            4\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            4,\n            6\n          ],\n          \"read\": \"exit\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"mirror\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 2208\n      }\n    },\n    {\n      \"id\": \"R02B06\",\n      \"start\": 2280,\n      \"end\": 2448,\n      \"scene\": {\n        \"number\": 12,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B06\",\n      \"characters\": [\n        \"Fathima\",\n        \"Sreelakshmi\",\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"നീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\",\n          \"start\": 2280,\n          \"end\": 2390\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Sreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands.\",\n      \"action\": \"Sreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"appear\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B07\",\n      \"start\": 2448,\n      \"end\": 2568,\n      \"scene\": {\n        \"number\": 13,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B07\",\n      \"characters\": [\n        \"Fathima\",\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"നീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\",\n          \"start\": 2448,\n          \"end\": 2539\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"The figure tilts her head. Glass scrapes faintly against wood. Cut to black.\",\n      \"action\": \"The figure tilts her head. Glass scrapes faintly against wood. Cut to black.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            3,\n            5\n          ],\n          \"read\": \"tilt\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 2544\n      }\n    },\n    {\n      \"id\": \"R03B01\",\n      \"start\": 2568,\n      \"end\": 2664,\n      \"scene\": {\n        \"number\": 14,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B01\",\n      \"characters\": [\n        \"Fathima\",\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"അനഘേ…?\",\n          \"start\": 2572,\n          \"end\": 2630\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Continue without recap. The figure rushes Fathima. Sound drops out.\",\n      \"action\": \"Continue without recap. The figure rushes Fathima. Sound drops out.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            2,\n            4\n          ],\n          \"read\": \"rush\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B02\",\n      \"start\": 2664,\n      \"end\": 2880,\n      \"scene\": {\n        \"number\": 15,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B02\",\n      \"characters\": [\n        \"Fathima\",\n        \"Anagha\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Hall\",\n      \"description\": \"Fathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured.\",\n      \"action\": \"Fathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"grip\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"still\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B03\",\n      \"start\": 2880,\n      \"end\": 3072,\n      \"scene\": {\n        \"number\": 16,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"വേണ്ട… അനഘേ…\",\n          \"start\": 2880,\n          \"end\": 2952\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Sreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom.\",\n      \"action\": \"Sreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"Swide\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"bottle\"\n        },\n        {\n          \"t\": [\n            6,\n            8\n          ],\n          \"read\": \"hit\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B04\",\n      \"start\": 3072,\n      \"end\": 3288,\n      \"scene\": {\n        \"number\": 17,\n        \"slugline\": \"INT. WASHROOM - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"നീ ഇവിടെ തന്നെ നിക്ക്.\",\n          \"start\": 3168,\n          \"end\": 3235\n        }\n      ],\n      \"location\": \"Washroom\",\n      \"description\": \"Anagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2.\",\n      \"action\": \"Anagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"wash\"\n        },\n        {\n          \"t\": [\n            4,\n            6\n          ],\n          \"read\": \"Rwide\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"run\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B05\",\n      \"start\": 3288,\n      \"end\": 3528,\n      \"scene\": {\n        \"number\": 18,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B05\",\n      \"characters\": [\n        \"Riya\",\n        \"Anagha\",\n        \"Sreelakshmi\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"അനഘേ…?\",\n          \"start\": 3288,\n          \"end\": 3350\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"ചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\",\n          \"start\": 3422,\n          \"end\": 3523\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Riya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory.\",\n      \"action\": \"Riya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"still\"\n        },\n        {\n          \"t\": [\n            6,\n            10\n          ],\n          \"read\": \"S\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 3432\n      }\n    },\n    {\n      \"id\": \"R03B06\",\n      \"start\": 3528,\n      \"end\": 3720,\n      \"scene\": {\n        \"number\": 19,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B06\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"bag\",\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"നീ ആരാടീ?!\",\n          \"start\": 3648,\n          \"end\": 3714\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Riya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear.\",\n      \"action\": \"Riya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"bag\"\n        },\n        {\n          \"t\": [\n            3,\n            5\n          ],\n          \"read\": \"neck\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"R\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B07\",\n      \"start\": 3720,\n      \"end\": 3864,\n      \"scene\": {\n        \"number\": 20,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B07\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ… എന്നെ നോക്ക്…\",\n          \"start\": 3728,\n          \"end\": 3856\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Tight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black.\",\n      \"action\": \"Tight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            6\n          ],\n          \"read\": \"tear\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 3840\n      }\n    },\n    {\n      \"id\": \"R04B01\",\n      \"start\": 3864,\n      \"end\": 4008,\n      \"scene\": {\n        \"number\": 21,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B01\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"അനഘ…?\",\n          \"start\": 3872,\n          \"end\": 3934\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Riya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\",\n      \"action\": \"Riya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"reach\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B02\",\n      \"start\": 4008,\n      \"end\": 4248,\n      \"scene\": {\n        \"number\": 22,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B02\",\n      \"characters\": [\n        \"Anagha\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ഫാത്തിമേ…?\",\n          \"start\": 4121,\n          \"end\": 4192\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Anagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\",\n      \"action\": \"Anagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"find\"\n        },\n        {\n          \"t\": [\n            5,\n            10\n          ],\n          \"read\": \"A\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B03\",\n      \"start\": 4248,\n      \"end\": 4440,\n      \"scene\": {\n        \"number\": 23,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ശ്രീ… എന്താ പറ്റിയേ?\",\n          \"start\": 4255,\n          \"end\": 4320\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ശ്രീ…?\",\n          \"start\": 4392,\n          \"end\": 4436\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"No score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\",\n      \"action\": \"No score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"pov\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"breath\"\n        },\n        {\n          \"t\": [\n            6,\n            8\n          ],\n          \"read\": \"pov\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B04\",\n      \"start\": 4440,\n      \"end\": 4680,\n      \"scene\": {\n        \"number\": 24,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"അനഘേ…\",\n          \"start\": 4560,\n          \"end\": 4624\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"A woman in Anagha’s dress fights Riya, back to camera. Riya sees Anagha behind the attacker. The attacker stabs Riya once with the broken neck. Riya collapses.\",\n      \"action\": \"A woman in Anagha’s dress fights Riya, back to camera. Riya sees Anagha behind the attacker. The attacker stabs Riya once with the broken neck. Riya collapses.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"fight\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            7,\n            10\n          ],\n          \"read\": \"fight\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B05\",\n      \"start\": 4680,\n      \"end\": 4848,\n      \"scene\": {\n        \"number\": 25,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B05\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi (V.O.)\",\n          \"line\": \"ചിലപ്പോ നിന്റെ തന്നെ…\",\n          \"start\": 4756,\n          \"end\": 4828\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"The attacker turns. First clean view of the same face, hair and clothes. Tear-stained, exhausted, afraid. Both freeze. Replay the warning.\",\n      \"action\": \"The attacker turns. First clean view of the same face, hair and clothes. Tear-stained, exhausted, afraid. Both freeze. Replay the warning.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"X\"\n        },\n        {\n          \"t\": [\n            3,\n            7\n          ],\n          \"read\": \"twins\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B06\",\n      \"start\": 4848,\n      \"end\": 5040,\n      \"scene\": {\n        \"number\": 26,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B06\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"എടീ… കണ്ണ് തുറക്ക്…\",\n          \"start\": 4920,\n          \"end\": 5028\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Anagha snatches the neck and kills the figure. Silence. She crawls to Riya. No response.\",\n      \"action\": \"Anagha snatches the neck and kills the figure. Silence. She crawls to Riya. No response.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"strike\"\n        },\n        {\n          \"t\": [\n            3,\n            8\n          ],\n          \"read\": \"loss\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 4848\n      }\n    },\n    {\n      \"id\": \"R04B07\",\n      \"start\": 5040,\n      \"end\": 5208,\n      \"scene\": {\n        \"number\": 27,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B07\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ആരേലും ഉണ്ടോ…?\",\n          \"start\": 5045,\n          \"end\": 5129\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Anagha staggers into dining with the glass and phone. Lights flicker out. An engine approaches. A glow touches the window. Cut before we see its source.\",\n      \"action\": \"Anagha staggers into dining with the glass and phone. Lights flicker out. An engine approaches. A glow touches the window. Cut before we see its source.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"window\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"dark\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 5184\n      }\n    },\n    {\n      \"id\": \"R05B01\",\n      \"start\": 5208,\n      \"end\": 5400,\n      \"scene\": {\n        \"number\": 28,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B01\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"glass\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"Dark. Anagha is crying at W9. The engine grows louder. She attempts to switch on the phone torch. One white flash. The phone dies.\",\n      \"action\": \"Dark. Anagha is crying at W9. The engine grows louder. She attempts to switch on the phone torch. One white flash. The phone dies.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"window\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"flash\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B02\",\n      \"start\": 5400,\n      \"end\": 5568,\n      \"scene\": {\n        \"number\": 29,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B02\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"Headlights sweep across the room. She shields her eyes. Two scooters pass in a blur. She backs away. Familiar engines.\",\n      \"action\": \"Headlights sweep across the room. She shields her eyes. Two scooters pass in a blur. She backs away. Familiar engines.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"shield\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"shield\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 5496\n      }\n    },\n    {\n      \"id\": \"R05B03\",\n      \"start\": 5568,\n      \"end\": 5760,\n      \"scene\": {\n        \"number\": 30,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ… വണ്ടി നിർത്ത്!\",\n          \"start\": 5568,\n          \"end\": 5652\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"A distant voice stops her. She goes back to the glass. She sees all four friends arriving, including herself. No score. Only breath.\",\n      \"action\": \"A distant voice stops her. She goes back to the glass. She sees all four friends arriving, including herself. No score. Only breath.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"window\"\n        },\n        {\n          \"t\": [\n            3,\n            8\n          ],\n          \"read\": \"riders\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B04\",\n      \"start\": 5760,\n      \"end\": 5976,\n      \"scene\": {\n        \"number\": 31,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"scooters\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"Match the headlights, W9 angle, white flash and frightened turn on the scooter. Replay the same instant from both sides of the glass. The crying figure was Anagha.\",\n      \"action\": \"Match the headlights, W9 angle, white flash and frightened turn on the scooter. Replay the same instant from both sides of the glass. The crying figure was Anagha.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"road\"\n        },\n        {\n          \"t\": [\n            2,\n            5\n          ],\n          \"read\": \"flash\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"turn\"\n        },\n        {\n          \"t\": [\n            7,\n            9\n          ],\n          \"read\": \"window\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B05\",\n      \"start\": 5976,\n      \"end\": 6192,\n      \"scene\": {\n        \"number\": 32,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B05\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"ദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\",\n          \"start\": 6072,\n          \"end\": 6158\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"She collapses to the right of the almirah facing D6. Later D10 opens. Replay Riya’s check from the hiding place. The door closes. Anagha loses consciousness.\",\n      \"action\": \"She collapses to the right of the almirah facing D6. Later D10 opens. Replay Riya’s check from the hiding place. The door closes. Anagha loses consciousness.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"hide\"\n        },\n        {\n          \"t\": [\n            2,\n            8\n          ],\n          \"read\": \"reverse\"\n        },\n        {\n          \"t\": [\n            8,\n            9\n          ],\n          \"read\": \"hide\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B06\",\n      \"start\": 6192,\n      \"end\": 6384,\n      \"scene\": {\n        \"number\": 33,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B06\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima (O.S.)\",\n          \"line\": \"നീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\",\n          \"start\": 6240,\n          \"end\": 6350\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Her eyes open. Lights on. Laughter. Broken neck still in hand. Fathima’s voice from the hall brings her to the door.\",\n      \"action\": \"Her eyes open. Lights on. Laughter. Broken neck still in hand. Fathima’s voice from the hall brings her to the door.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"hide\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"grip\"\n        },\n        {\n          \"t\": [\n            6,\n            8\n          ],\n          \"read\": \"F\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B07\",\n      \"start\": 6384,\n      \"end\": 6552,\n      \"scene\": {\n        \"number\": 34,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B07\",\n      \"characters\": [\n        \"Anagha\",\n        \"Sreelakshmi\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"D10 opens. CAM 03. Fathima and Sreelakshmi sit alive on the sofa. The intact bottle on the coffee table. Anagha looks down at the broken version in her hand, then back at them.\",\n      \"action\": \"D10 opens. CAM 03. Fathima and Sreelakshmi sit alive on the sofa. The intact bottle on the coffee table. Anagha looks down at the broken version in her hand, then back at them.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"alive\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"proof\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B08\",\n      \"start\": 6552,\n      \"end\": 6624,\n      \"scene\": {\n        \"number\": 35,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B08\",\n      \"characters\": [\n        \"Anagha\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"നീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\",\n          \"start\": 6552,\n          \"end\": 6620\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"CAM 02. Repeat the sofa composition, Fathima’s question, the same head tilt and glass scrape. Cut to black. No explanation or end card.\",\n      \"action\": \"CAM 02. Repeat the sofa composition, Fathima’s question, the same head tilt and glass scrape. Cut to black. No explanation or end card.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            1\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            1,\n            3\n          ],\n          \"read\": \"tilt\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 6600\n      }\n    }\n  ]\n}\n"
  },
  "edits": {
    "story.md": "---\ntitle: ആരാ അവിടെ?\nmedium: screenplay\nscreenplay-format: short\ntarget-pages: 5\nruntime-target-min: 4.6\nlogline: A frightened passenger sees a woman crying in the window of a house her friends insist is empty.\n---\n\n# ആരാ അവിടെ?  /  Who’s There?\nWorking title • Malayalam • Five short reels • 4 min 36 sec\nProduction copy • Contains the ending\n\nFour friends spend a night in an unused Kerala estate house. They tell a story about something that can borrow a face. Before the night ends, Riya sees two versions of her friend at once.\n\nTHE ARRIVAL\nSreelakshmi rides with Fathima. Riya carries Anagha. As the scooters pass the rear of Arjun’s house, a flash illuminates a crying figure behind the dining room glass. Sreelakshmi has Arjun’s key. There should be nobody inside. Anagha plugs in her dead phone while Riya checks the dining room. Riya sees nobody.\n\nTHE STORY AT THE TABLE\nFathima unpacks a bottle. Sreelakshmi jokes about a mimic that could look like a friend, even like you. At two percent, Anagha takes her phone and asks Riya to accompany her to the washroom. They leave through the dressing room. A familiar figure appears at the other door.\n\nTHE ATTACK\nThe figure kills Fathima with a broken bottle already in her hand. She leaves that piece with Fathima, grabs the untouched bottle and breaks it on Sreelakshmi’s head. Riya leaves Anagha in the washroom and fights the attacker. For an instant the terrified woman pleads with her to look at her.\n\nTHE FACE\nRiya holds the attacker upright. Beyond the attacker she sees Anagha kneeling beside her friends. Only Riya sees both faces. After Riya falls, Anagha strikes from behind, unaware she has killed herself.\n\nTHE WINDOW\nAnagha’s dying phone flashes once at W9. She never sees the approaching riders. She collapses behind the almirah and remains unconscious through Riya’s search. Voices wake her. She sees Fathima and Sree alive, remembers watching them die, and believes the two are mimics. She attacks. The audience can now identify her as the woman from the other door.\n",
    "screenplay/seq-05-estate.fountain": "# Reel 05   /   ആരാ അവിടെ?   /   Who’s there?   /   59s\n\nINT. DINING - NIGHT\n[[beats: 28; props: phone, glass]]\n\nCrying by W9, Anagha tries the phone torch. One flash and the phone dies. Her eyes are shut. No rider POV from inside.\n\nINT. DINING - NIGHT\n[[beats: 29; props: scooters]]\n\nShe turns away, staggers behind the right side of the almirah facing D6 and collapses unconscious with the broken neck.\n\nINT. DINING - NIGHT\n[[beats: 30; props: scooters]]\n\nOnly the audience hears the matching passenger call over the arrival. Older Anagha remains unconscious and never sees the riders.\n\nANAGHA\n(outside, replay)\nറിയേ… വണ്ടി നിർത്ത്!\n\nINT. DINING - NIGHT\n[[beats: 31; props: phone, scooters]]\n\nAn exterior replay connects the passenger’s frightened turn with the one flash. No return gaze through the glass.\n\nINT. DINING - NIGHT\n[[beats: 32; props: glass]]\n\nRiya checks the empty-looking room. A reverse angle shows Anagha unconscious behind the almirah. No response to Riya.\n\nRIYA\n(replay)\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. DINING - NIGHT\n[[beats: 33; props: glass]]\n\nHall voices wake Anagha. Her eyes open. Fathima’s voice draws her to D10 with the broken piece.\n\nFATHIMA\n(replay)\nനീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\n\nINT. DINING - NIGHT\n[[beats: 34; props: glass]]\n\nD10 opens. Match Fathima and Sree alive on the sofa to Anagha’s memories of their deaths. Compare the intact bottle and the broken neck. She believes these two are mimics and grips the glass to attack.\n\nINT. DINING - NIGHT\n[[beats: 35; props: glass]]\n\nReturn to the sofa angle. Fathima asks the same question. The same head tilt and scrape lead directly into the attack. Cut to black.\n\nFATHIMA\n(replay)\nനീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\n",
    "screenplay/seq-01-estate.fountain": "# Reel 01   /   ഇവിടെ നമ്മൾ മാത്രമാണോ?   /   Are we alone here?   /   52s\n\nEXT. REAR ROAD - NIGHT\n[[beats: 1; props: scooters]]\n\nBegin with the passenger’s warning and helmeted turn. Two scooters pass W9. One phone flash silhouettes the crying figure. Keep her identity obscured.\n\nANAGHA\nറിയേ… വണ്ടി നിർത്ത്!\n\nEXT. REAR ROAD - NIGHT\n[[beats: 2; props: scooters]]\n\nThe scooters slow as they round the house. Riya looks back. Nothing.\n\nANAGHA\nഎടീ, ആ ജനലിന്റെ അവിടെ ആരോ ഉണ്ടായിരുന്നു.\n\nRIYA\nഎവിടെ?\n\nEXT. SIT OUT - NIGHT\n[[beats: 3; props: key]]\n\nThey park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\n\nSREELAKSHMI\nഅവിടെ ആരും ഉണ്ടാവില്ലെടീ. അർജുൻ തന്നതാ താക്കോല്.\n\nRIYA\nഇവിടെയുള്ള ഒരേയൊരു പ്രേതം ഇവളാ.\n\nINT. HALL - NIGHT\n[[beats: 4; props: phone]]\n\nLights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\n\nINT. DINING - NIGHT\n[[beats: 5; props: ]]\n\nFollow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\n\nRIYA\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. HALL - NIGHT\n[[beats: 6; props: ]]\n\nBack beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\n\nRIYA\nഎന്തായാലും നീ കണ്ട പ്രേതത്തിന് മനുഷ്യന്റെ രൂപമായിരുന്നോ?\n\nANAGHA\nഎനിക്കറിയില്ല…\n\nANAGHA\nപക്ഷേ… അത് കരയുവായിരുന്നു.\n",
    "screenplay/estate.fountain": "Title: ആരാ അവിടെ?\nCredit: Written by\nAuthor:\nDraft date: 2026-12-19\n\n# Reel 01   /   ഇവിടെ നമ്മൾ മാത്രമാണോ?   /   Are we alone here?   /   52s\n\nEXT. REAR ROAD - NIGHT\n[[beats: 1; props: scooters]]\n\nBegin with the passenger’s warning and helmeted turn. Two scooters pass W9. One phone flash silhouettes the crying figure. Keep her identity obscured.\n\nANAGHA\nറിയേ… വണ്ടി നിർത്ത്!\n\nEXT. REAR ROAD - NIGHT\n[[beats: 2; props: scooters]]\n\nThe scooters slow as they round the house. Riya looks back. Nothing.\n\nANAGHA\nഎടീ, ആ ജനലിന്റെ അവിടെ ആരോ ഉണ്ടായിരുന്നു.\n\nRIYA\nഎവിടെ?\n\nEXT. SIT OUT - NIGHT\n[[beats: 3; props: key]]\n\nThey park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\n\nSREELAKSHMI\nഅവിടെ ആരും ഉണ്ടാവില്ലെടീ. അർജുൻ തന്നതാ താക്കോല്.\n\nRIYA\nഇവിടെയുള്ള ഒരേയൊരു പ്രേതം ഇവളാ.\n\nINT. HALL - NIGHT\n[[beats: 4; props: phone]]\n\nLights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\n\nINT. DINING - NIGHT\n[[beats: 5; props: ]]\n\nFollow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\n\nRIYA\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. HALL - NIGHT\n[[beats: 6; props: ]]\n\nBack beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\n\nRIYA\nഎന്തായാലും നീ കണ്ട പ്രേതത്തിന് മനുഷ്യന്റെ രൂപമായിരുന്നോ?\n\nANAGHA\nഎനിക്കറിയില്ല…\n\nANAGHA\nപക്ഷേ… അത് കരയുവായിരുന്നു.\n\n# Reel 02   /   അതിന് നിന്റെ മുഖമായിരിക്കും   /   It will have your face.   /   55s\n\nINT. HALL - NIGHT\n[[beats: 7; props: ]]\n\nClose on Sreelakshmi. Cut to Anagha as her smile disappears.\n\nSREELAKSHMI\nനിന്റെ മുന്നിൽ നിന്നെ തന്നെ കണ്ടാൽ നീ എന്ത് ചെയ്യും?\n\nINT. HALL - NIGHT\n[[beats: 8; props: glass]]\n\nFour friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood.\n\nANAGHA\nഒന്ന് പോടീ.\n\nSREELAKSHMI\nമിമിക്കിനെപ്പറ്റി കേട്ടിട്ടുണ്ടോ?\n\nFATHIMA\nതുടങ്ങി ഇവള്…\n\nINT. HALL - NIGHT\n[[beats: 9; props: glass]]\n\nSreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat.\n\nSREELAKSHMI\nഅതിന് സ്വന്തമായിട്ട് ഒരു രൂപമില്ലെന്നാ പറയുന്നത്. നമ്മളെപ്പോലെ ഇരിക്കും. നമ്മളെപ്പോലെ സംസാരിക്കും.\n\nSREELAKSHMI\nചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\n\nSREELAKSHMI\nചിലപ്പോ നിന്റെ തന്നെ.\n\nINT. HALL - NIGHT\n[[beats: 10; props: phone]]\n\nRiya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it.\n\nINT. DRESSING - NIGHT\n[[beats: 11; props: phone]]\n\nRiya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes.\n\nANAGHA\nറിയേ, ഒന്ന് കൂടെ വാടീ.\n\nRIYA\nഎന്തിനാ?\n\nANAGHA\nബാത്റൂമിൽ പോണം.\n\nINT. HALL - NIGHT\n[[beats: 12; props: glass]]\n\nSreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands.\n\nFATHIMA\nനീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\n\nINT. HALL - NIGHT\n[[beats: 13; props: glass]]\n\nThe figure tilts her head. Glass scrapes faintly against wood. Cut to black.\n\nFATHIMA\nനീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\n\n# Reel 03   /   എന്നെ നോക്ക്   /   Look at me.   /   54s\n\nINT. HALL - NIGHT\n[[beats: 14; props: glass]]\n\nContinue without recap. The figure rushes Fathima. Sound drops out.\n\nFATHIMA\nഅനഘേ…?\n\nINT. HALL - NIGHT\n[[beats: 15; props: glass]]\n\nFathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured.\n\nINT. HALL - NIGHT\n[[beats: 16; props: glass]]\n\nSreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom.\n\nSREELAKSHMI\nവേണ്ട… അനഘേ…\n\nINT. WASHROOM - NIGHT\n[[beats: 17; props: phone]]\n\nAnagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2.\n\nRIYA\nനീ ഇവിടെ തന്നെ നിക്ക്.\n\nINT. HALL - NIGHT\n[[beats: 18; props: glass]]\n\nRiya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory.\n\nRIYA\nഅനഘേ…?\n\nSREELAKSHMI\n(memory)\nചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\n\nINT. HALL - NIGHT\n[[beats: 19; props: bag, glass]]\n\nRiya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear.\n\nRIYA\nനീ ആരാടീ?!\n\nINT. HALL - NIGHT\n[[beats: 20; props: glass]]\n\nTight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black.\n\nANAGHA\n(figure)\nറിയേ… എന്നെ നോക്ക്…\n\n# Reel 04   /   കഴിഞ്ഞു   /   It’s over.   /   56s\n\nINT. HALL - NIGHT\n[[beats: 21; props: phone, glass]]\n\nRiya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\n\nRIYA\nഅനഘ…?\n\nINT. HALL - NIGHT\n[[beats: 22; props: phone]]\n\nAnagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\n\nANAGHA\nഫാത്തിമേ…?\n\nINT. HALL - NIGHT\n[[beats: 23; props: ]]\n\nNo score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\n\nANAGHA\nശ്രീ… എന്താ പറ്റിയേ?\n\n[Heavy, rapid, shallow breaths. One final strained breath. Silence.]\n\nANAGHA\nശ്രീ…?\n\nINT. HALL - NIGHT\n[[beats: 24; props: glass]]\n\nStanding, Riya restrains the attacker facing her. The returning Anagha is behind the attacker, looking down at her fallen friends. Riya alone has both faces in view. The attacker strikes Riya once with the broken neck.\n\nRIYA\nഅനഘേ…\n\nINT. HALL - NIGHT\n[[beats: 25; props: glass]]\n\nReveal both faces together from Riya’s sightline. Replay Sree’s warning. Neither Anagha sees the other’s face. Riya falls.\n\nSREELAKSHMI\n(memory)\nചിലപ്പോ നിന്റെ തന്നെ…\n\nINT. HALL - NIGHT\n[[beats: 26; props: glass]]\n\nAnagha takes the neck from behind and kills the attacker without seeing her face. The attacker falls face down. Anagha crawls to Riya. No response.\n\nANAGHA\nഎടീ… കണ്ണ് തുറക്ക്…\n\nINT. DINING - NIGHT\n[[beats: 27; props: phone, glass]]\n\nAnagha staggers into dining with the glass and phone and calls for help. The lights fail.\n\nANAGHA\nആരേലും ഉണ്ടോ…?\n\n# Reel 05   /   ആരാ അവിടെ?   /   Who’s there?   /   59s\n\nINT. DINING - NIGHT\n[[beats: 28; props: phone, glass]]\n\nCrying by W9, Anagha tries the phone torch. One flash and the phone dies. Her eyes are shut. No rider POV from inside.\n\nINT. DINING - NIGHT\n[[beats: 29; props: scooters]]\n\nShe turns away, staggers behind the right side of the almirah facing D6 and collapses unconscious with the broken neck.\n\nINT. DINING - NIGHT\n[[beats: 30; props: scooters]]\n\nOnly the audience hears the matching passenger call over the arrival. Older Anagha remains unconscious and never sees the riders.\n\nANAGHA\n(outside, replay)\nറിയേ… വണ്ടി നിർത്ത്!\n\nINT. DINING - NIGHT\n[[beats: 31; props: phone, scooters]]\n\nAn exterior replay connects the passenger’s frightened turn with the one flash. No return gaze through the glass.\n\nINT. DINING - NIGHT\n[[beats: 32; props: glass]]\n\nRiya checks the empty-looking room. A reverse angle shows Anagha unconscious behind the almirah. No response to Riya.\n\nRIYA\n(replay)\nദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\n\nINT. DINING - NIGHT\n[[beats: 33; props: glass]]\n\nHall voices wake Anagha. Her eyes open. Fathima’s voice draws her to D10 with the broken piece.\n\nFATHIMA\n(replay)\nനീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\n\nINT. DINING - NIGHT\n[[beats: 34; props: glass]]\n\nD10 opens. Match Fathima and Sree alive on the sofa to Anagha’s memories of their deaths. Compare the intact bottle and the broken neck. She believes these two are mimics and grips the glass to attack.\n\nINT. DINING - NIGHT\n[[beats: 35; props: glass]]\n\nReturn to the sofa angle. Fathima asks the same question. The same head tilt and scrape lead directly into the attack. Cut to black.\n\nFATHIMA\n(replay)\nനീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\n",
    "screenplay/seq-04-estate.fountain": "# Reel 04   /   കഴിഞ്ഞു   /   It’s over.   /   56s\n\nINT. HALL - NIGHT\n[[beats: 21; props: phone, glass]]\n\nRiya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\n\nRIYA\nഅനഘ…?\n\nINT. HALL - NIGHT\n[[beats: 22; props: phone]]\n\nAnagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\n\nANAGHA\nഫാത്തിമേ…?\n\nINT. HALL - NIGHT\n[[beats: 23; props: ]]\n\nNo score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\n\nANAGHA\nശ്രീ… എന്താ പറ്റിയേ?\n\n[Heavy, rapid, shallow breaths. One final strained breath. Silence.]\n\nANAGHA\nശ്രീ…?\n\nINT. HALL - NIGHT\n[[beats: 24; props: glass]]\n\nStanding, Riya restrains the attacker facing her. The returning Anagha is behind the attacker, looking down at her fallen friends. Riya alone has both faces in view. The attacker strikes Riya once with the broken neck.\n\nRIYA\nഅനഘേ…\n\nINT. HALL - NIGHT\n[[beats: 25; props: glass]]\n\nReveal both faces together from Riya’s sightline. Replay Sree’s warning. Neither Anagha sees the other’s face. Riya falls.\n\nSREELAKSHMI\n(memory)\nചിലപ്പോ നിന്റെ തന്നെ…\n\nINT. HALL - NIGHT\n[[beats: 26; props: glass]]\n\nAnagha takes the neck from behind and kills the attacker without seeing her face. The attacker falls face down. Anagha crawls to Riya. No response.\n\nANAGHA\nഎടീ… കണ്ണ് തുറക്ക്…\n\nINT. DINING - NIGHT\n[[beats: 27; props: phone, glass]]\n\nAnagha staggers into dining with the glass and phone and calls for help. The lights fail.\n\nANAGHA\nആരേലും ഉണ്ടോ…?\n",
    "plot/reel-split.md": "# Estate • private part map\n\n## Part 1 · beats 1-6 · ~52 s\n\n- Stakes: Four friends have the only key.\n- Big question: Who is inside the locked house?\n- Head fake: Riya finds an empty room, yet Anagha remembers tears.\n- Rehook: Why was the stranger crying?\n- Cut point: Why was the stranger crying?\n- Shots: R01B01, R01B02, R01B03, R01B04, R01B05, R01B06\n\n## Part 2 · beats 7-13 · ~55 s\n\n- Stakes: Two friends just left the room.\n- Big question: What if the mimic borrows your face?\n- Head fake: The mirror stays quiet. The other door opens.\n- Rehook: Who just walked in?\n- Cut point: Who just walked in?\n- Shots: R02B01, R02B02, R02B03, R02B04, R02B05, R02B06, R02B07\n\n## Part 3 · beats 14-20 · ~54 s\n\n- Stakes: Fathima goes still and Riya is next.\n- Big question: Why does the stranger sound like Anagha?\n- Head fake: The voice sounds stolen until the stranger begs to be recognised.\n- Rehook: Will Riya hesitate?\n- Cut point: Will Riya hesitate?\n- Shots: R03B01, R03B02, R03B03, R03B04, R03B05, R03B06, R03B07\n\n## Part 4 · beats 21-27 · ~56 s\n\n- Stakes: A moment of hesitation could cost Riya her life.\n- Big question: Can killing the double save anyone?\n- Head fake: The apparent mimic dies. The survivor calls for help.\n- Rehook: Who hears the call?\n- Cut point: Who hears the call?\n- Shots: R04B01, R04B02, R04B03, R04B04, R04B05, R04B06, R04B07\n\n## Part 5 · beats 28-35 · ~59 s\n\n- Stakes: Two people she saw die are laughing in the hall.\n- Big question: Who was crying behind the window?\n- Head fake: Anagha is unconscious. Only the audience connects the passenger and the woman behind the glass.\n- Rehook: The glass scrapes once more. What happens next is already known.\n- Cut point: The glass scrapes once more. What happens next is already known.\n- Shots: R05B01, R05B02, R05B03, R05B04, R05B05, R05B06, R05B07, R05B08\n",
    "plot/beat-table.md": "# Estate • private beat table\n\n| # | beat | who | where | when |\n|---|---|---|---|---|\n| 1 | Begin with the passenger’s warning and helmeted turn. Two scooters pass W9. One phone flash silhouettes the crying figure. Keep her identity obscured. | Anagha, Riya, Fathima, Sreelakshmi | Rear Road | R01B01 · 0–4 s |\n| 2 | The scooters slow as they round the house. Riya looks back. Nothing. | Anagha, Riya, Fathima, Sreelakshmi | Rear Road | R01B02 · 4–12 s |\n| 3 | They park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha. | Anagha, Riya, Fathima, Sreelakshmi | Sit Out | R01B03 · 12–21 s |\n| 4 | Lights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R01B04 · 21–31 s |\n| 5 | Follow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door. | Riya | Dining | R01B05 · 31–42 s |\n| 6 | Back beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black. | Anagha, Riya | Hall | R01B06 · 42–52 s |\n| 7 | Close on Sreelakshmi. Cut to Anagha as her smile disappears. | Sreelakshmi, Anagha | Hall | R02B01 · 0–5 s |\n| 8 | Four friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R02B02 · 5–15 s |\n| 9 | Sreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R02B03 · 15–25 s |\n| 10 | Riya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it. | Anagha, Riya, Fathima, Sreelakshmi | Hall | R02B04 · 25–34 s |\n| 11 | Riya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes. | Anagha, Riya | Dressing | R02B05 · 34–43 s |\n| 12 | Sreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands. | Fathima, Sreelakshmi, Anagha | Hall | R02B06 · 43–50 s |\n| 13 | The figure tilts her head. Glass scrapes faintly against wood. Cut to black. | Fathima, Anagha | Hall | R02B07 · 50–55 s |\n| 14 | Continue without recap. The figure rushes Fathima. Sound drops out. | Fathima, Anagha | Hall | R03B01 · 0–4 s |\n| 15 | Fathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured. | Fathima, Anagha, Sreelakshmi | Hall | R03B02 · 4–13 s |\n| 16 | Sreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom. | Anagha, Sreelakshmi | Hall | R03B03 · 13–21 s |\n| 17 | Anagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2. | Anagha, Riya | Washroom | R03B04 · 21–30 s |\n| 18 | Riya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory. | Riya, Anagha, Sreelakshmi, Fathima | Hall | R03B05 · 30–40 s |\n| 19 | Riya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear. | Anagha, Riya | Hall | R03B06 · 40–48 s |\n| 20 | Tight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black. | Anagha | Hall | R03B07 · 48–54 s |\n| 21 | Riya hesitates. The attacker reaches for the fallen neck. The washroom door opens. | Anagha, Riya | Hall | R04B01 · 0–6 s |\n| 22 | Anagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes. | Anagha, Fathima | Hall | R04B02 · 6–16 s |\n| 23 | No score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion. | Anagha, Sreelakshmi | Hall | R04B03 · 16–24 s |\n| 24 | Standing, Riya restrains the attacker facing her. The returning Anagha is behind the attacker, looking down at her fallen friends. Riya alone has both faces in view. The attacker strikes Riya once with the broken neck. | Anagha, Riya | Hall | R04B04 · 24–34 s |\n| 25 | Reveal both faces together from Riya’s sightline. Replay Sree’s warning. Neither Anagha sees the other’s face. Riya falls. | Anagha | Hall | R04B05 · 34–41 s |\n| 26 | Anagha takes the neck from behind and kills the attacker without seeing her face. The attacker falls face down. Anagha crawls to Riya. No response. | Anagha, Riya | Hall | R04B06 · 41–49 s |\n| 27 | Anagha staggers into dining with the glass and phone and calls for help. The lights fail. | Anagha | Dining | R04B07 · 49–56 s |\n| 28 | Crying by W9, Anagha tries the phone torch. One flash and the phone dies. Her eyes are shut. No rider POV from inside. | Anagha | Dining | R05B01 · 0–8 s |\n| 29 | She turns away, staggers behind the right side of the almirah facing D6 and collapses unconscious with the broken neck. | Anagha | Dining | R05B02 · 8–15 s |\n| 30 | Only the audience hears the matching passenger call over the arrival. Older Anagha remains unconscious and never sees the riders. | Anagha, Riya, Fathima, Sreelakshmi | Dining | R05B03 · 15–23 s |\n| 31 | An exterior replay connects the passenger’s frightened turn with the one flash. No return gaze through the glass. | Anagha, Riya, Fathima, Sreelakshmi | Dining | R05B04 · 23–32 s |\n| 32 | Riya checks the empty-looking room. A reverse angle shows Anagha unconscious behind the almirah. No response to Riya. | Anagha, Riya | Dining | R05B05 · 32–41 s |\n| 33 | Hall voices wake Anagha. Her eyes open. Fathima’s voice draws her to D10 with the broken piece. | Anagha | Dining | R05B06 · 41–49 s |\n| 34 | D10 opens. Match Fathima and Sree alive on the sofa to Anagha’s memories of their deaths. Compare the intact bottle and the broken neck. She believes these two are mimics and grips the glass to attack. | Anagha, Sreelakshmi, Fathima | Dining | R05B07 · 49–56 s |\n| 35 | Return to the sofa angle. Fathima asks the same question. The same head tilt and scrape lead directly into the attack. Cut to black. | Anagha, Fathima | Dining | R05B08 · 56–59 s |\n\n",
    "plot/reveal-map.md": "# Private reveal map\n\n\nThe title is provisional. Only Riya sees both faces. Anagha attacks because she believes her dead friends have been replaced.\n\n|Reel|Prediction|Evidence|Payoff and next question|\n|---|---|---|\n|1|Empty house|Key and room check|The figure cried. Who was she?|\n|2|Mirror threat|Two leave through D2|Identical sleeve at D10. Who stayed behind?|\n|3|Voice imitation|The warning plays back|Real terror in her plea. Will Riya hesitate?|\n|4|Killing the mimic ends it|Two faces visible to Riya alone|Who can hear the call for help?|\n|5|Another arrival|Same flash and words|The passenger was the crying woman. She mistakes her friends for mimics.|\n",
    "plot/loop-check.md": "# Private match review\n\n| Incident | First view | Return | What the viewer learns |\n|---|---|---|---|\n| W9 | Part 1, 0–4 s | Part 5, 0–32 s | A single dead phone and a repeated flash connect the passenger to the person behind glass. |\n| D10 | Part 1, 31–42 s | Part 5, 32–41 s | The almirah hid the unconscious woman. Riya’s words remain true from her position. |\n| Mimic story | Part 2, 15–25 s | Part 3, 30–40 s and part 4, 34–41 s | A borrowed explanation makes the attack look supernatural. |\n| Other door | Part 2, 43–55 s | Part 5, 41–59 s | The alive friends, intact bottle and broken neck meet in one moment. The scrape ends the story. |\n\nKeep replayed words identical when recording. Check that the older Anagha is unconscious throughout Riya’s search. An independent blind viewing remains outstanding.\n",
    "plot/plot-check.md": "# Estate • private plot review\n\n## Causality\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 16 | note | The new bottle neck passes through W9 and re-enters through D10 as the old piece. Keep the fracture identical. |\n\n## Motivation\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 14 | warning | Anagha remembers Fathima and Sree dead and believes the women on the sofa are mimics. |\n\n## Knowledge\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 27 | note | Keep the woman’s identity off screen in the first three parts. Never show a view of the riders through Anagha’s eyes. |\n\n## Setups-payoffs\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 35 | note | Match the call, Riya’s check, Fathima’s line and the scrape. |\n\n## Timeline\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 31 | note | The 276 seconds include a replay of a single event. Do not stage a second physical flash. |\n\n## World-rules\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 9 | note | Keep the mimic in dialogue. No visual proof of a supernatural rule. |\n\n## Agency\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 26 | note | Riya actively challenges the threat. Anagha takes the new neck only after Riya falls. |\n\n## Budget\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 16 | note | Use one shared Blender house. Review contact poses and collision before finishing. |\n\n## Cold-reader\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 27 | warning | A blind audience review is outstanding. Ask what they believe when the engines return. |\n\n## Story-loops\n\n| Beat | Severity | Finding |\n|---|---|---|\n| 35 | note | The opening question resolves at W9. End on sound and withhold a closing explanation. |\n",
    "direction/shots.json": "{\n  \"title\": \"ആരാ അവിടെ?\",\n  \"version\": 1,\n  \"fps\": 24,\n  \"width\": 1080,\n  \"height\": 1920,\n  \"duration_frames\": 6624,\n  \"seed\": 17,\n  \"look\": \"Estate\",\n  \"shots\": [\n    {\n      \"id\": \"R01B01\",\n      \"start\": 0,\n      \"end\": 96,\n      \"scene\": {\n        \"number\": 1,\n        \"slugline\": \"EXT. REAR ROAD - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B01\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ… വണ്ടി നിർത്ത്!\",\n          \"start\": 8,\n          \"end\": 92\n        }\n      ],\n      \"location\": \"Rear Road\",\n      \"description\": \"Begin with the passenger’s warning and helmeted turn. Two scooters pass W9. One phone flash silhouettes the crying figure. Keep her identity obscured.\",\n      \"action\": \"Begin with the passenger’s warning and helmeted turn. Two scooters pass W9. One phone flash silhouettes the crying figure. Keep her identity obscured.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            1\n          ],\n          \"read\": \"road\"\n        },\n        {\n          \"t\": [\n            1,\n            3\n          ],\n          \"read\": \"flash\"\n        },\n        {\n          \"t\": [\n            3,\n            4\n          ],\n          \"read\": \"turn\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B02\",\n      \"start\": 96,\n      \"end\": 288,\n      \"scene\": {\n        \"number\": 2,\n        \"slugline\": \"EXT. REAR ROAD - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B02\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"എടീ, ആ ജനലിന്റെ അവിടെ ആരോ ഉണ്ടായിരുന്നു.\",\n          \"start\": 100,\n          \"end\": 211\n        },\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"എവിടെ?\",\n          \"start\": 223,\n          \"end\": 271\n        }\n      ],\n      \"location\": \"Rear Road\",\n      \"description\": \"The scooters slow as they round the house. Riya looks back. Nothing.\",\n      \"action\": \"The scooters slow as they round the house. Riya looks back. Nothing.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"R\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B03\",\n      \"start\": 288,\n      \"end\": 504,\n      \"scene\": {\n        \"number\": 3,\n        \"slugline\": \"EXT. SIT OUT - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"key\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"അവിടെ ആരും ഉണ്ടാവില്ലെടീ. അർജുൻ തന്നതാ താക്കോല്.\",\n          \"start\": 310,\n          \"end\": 425\n        },\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"ഇവിടെയുള്ള ഒരേയൊരു പ്രേതം ഇവളാ.\",\n          \"start\": 432,\n          \"end\": 502\n        }\n      ],\n      \"location\": \"Sit Out\",\n      \"description\": \"They park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\",\n      \"action\": \"They park by the sit-out. Sreelakshmi has the key. Everyone laughs except Anagha.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"front\"\n        },\n        {\n          \"t\": [\n            2,\n            6\n          ],\n          \"read\": \"Skey\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"Rwide\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B04\",\n      \"start\": 504,\n      \"end\": 744,\n      \"scene\": {\n        \"number\": 4,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Hall\",\n      \"description\": \"Lights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\",\n      \"action\": \"Lights on. Dust in the air. The fan starts slowly. A dead plant beside the TV. Anagha tries her phone. Dead. She plugs it in. Riya notices the dining door.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"hall\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"phone\"\n        },\n        {\n          \"t\": [\n            8,\n            10\n          ],\n          \"read\": \"R\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R01B05\",\n      \"start\": 744,\n      \"end\": 1008,\n      \"scene\": {\n        \"number\": 5,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B05\",\n      \"characters\": [\n        \"Riya\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"ദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\",\n          \"start\": 912,\n          \"end\": 998\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Follow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\",\n      \"action\": \"Follow Riya as she opens D10. Table. Window. Almirah. Drift toward the dark space beside it. Hold. She sees nothing, speaks and closes the door.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"check\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"empty\"\n        },\n        {\n          \"t\": [\n            7,\n            11\n          ],\n          \"read\": \"check\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 912\n      }\n    },\n    {\n      \"id\": \"R01B06\",\n      \"start\": 1008,\n      \"end\": 1248,\n      \"scene\": {\n        \"number\": 6,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R01B06\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"എന്തായാലും നീ കണ്ട പ്രേതത്തിന് മനുഷ്യന്റെ രൂപമായിരുന്നോ?\",\n          \"start\": 1008,\n          \"end\": 1123\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"എനിക്കറിയില്ല…\",\n          \"start\": 1128,\n          \"end\": 1171\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"പക്ഷേ… അത് കരയുവായിരുന്നു.\",\n          \"start\": 1176,\n          \"end\": 1244\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Back beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\",\n      \"action\": \"Back beside Anagha, Riya teases her. Leave a beat before the last line. Cut to black.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"Rwide\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            7,\n            10\n          ],\n          \"read\": \"A\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 1224\n      }\n    },\n    {\n      \"id\": \"R02B01\",\n      \"start\": 1248,\n      \"end\": 1368,\n      \"scene\": {\n        \"number\": 7,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B01\",\n      \"characters\": [\n        \"Sreelakshmi\",\n        \"Anagha\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"നിന്റെ മുന്നിൽ നിന്നെ തന്നെ കണ്ടാൽ നീ എന്ത് ചെയ്യും?\",\n          \"start\": 1252,\n          \"end\": 1363\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Close on Sreelakshmi. Cut to Anagha as her smile disappears.\",\n      \"action\": \"Close on Sreelakshmi. Cut to Anagha as her smile disappears.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"S\"\n        },\n        {\n          \"t\": [\n            3,\n            5\n          ],\n          \"read\": \"A\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B02\",\n      \"start\": 1368,\n      \"end\": 1608,\n      \"scene\": {\n        \"number\": 8,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B02\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ഒന്ന് പോടീ.\",\n          \"start\": 1368,\n          \"end\": 1411\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"മിമിക്കിനെപ്പറ്റി കേട്ടിട്ടുണ്ടോ?\",\n          \"start\": 1452,\n          \"end\": 1553\n        },\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"തുടങ്ങി ഇവള്…\",\n          \"start\": 1560,\n          \"end\": 1606\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Four friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood.\",\n      \"action\": \"Four friends around the coffee table. Fathima takes the Magic Moments bottle from their bag and sets it on the bare wood.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"four\"\n        },\n        {\n          \"t\": [\n            2,\n            5\n          ],\n          \"read\": \"unpack\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"Swide\"\n        },\n        {\n          \"t\": [\n            8,\n            10\n          ],\n          \"read\": \"F\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B03\",\n      \"start\": 1608,\n      \"end\": 1848,\n      \"scene\": {\n        \"number\": 9,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"അതിന് സ്വന്തമായിട്ട് ഒരു രൂപമില്ലെന്നാ പറയുന്നത്. നമ്മളെപ്പോലെ ഇരിക്കും. നമ്മളെപ്പോലെ സംസാരിക്കും.\",\n          \"start\": 1608,\n          \"end\": 1733\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"ചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\",\n          \"start\": 1733,\n          \"end\": 1810\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"ചിലപ്പോ നിന്റെ തന്നെ.\",\n          \"start\": 1810,\n          \"end\": 1848\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Sreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat.\",\n      \"action\": \"Sreelakshmi leans closer. A pause before the last thought. Anagha shifts in her seat.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"S\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            7,\n            10\n          ],\n          \"read\": \"S\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B04\",\n      \"start\": 1848,\n      \"end\": 2064,\n      \"scene\": {\n        \"number\": 10,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Hall\",\n      \"description\": \"Riya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it.\",\n      \"action\": \"Riya grabs Anagha’s shoulder. A scream, then laughter. Insert the phone on charge at 2%. Anagha unplugs it.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            2,\n            5\n          ],\n          \"read\": \"A\"\n        },\n        {\n          \"t\": [\n            5,\n            9\n          ],\n          \"read\": \"phone\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B05\",\n      \"start\": 2064,\n      \"end\": 2280,\n      \"scene\": {\n        \"number\": 11,\n        \"slugline\": \"INT. DRESSING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B05\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ, ഒന്ന് കൂടെ വാടീ.\",\n          \"start\": 2064,\n          \"end\": 2112\n        },\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"എന്തിനാ?\",\n          \"start\": 2112,\n          \"end\": 2155\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ബാത്റൂമിൽ പോണം.\",\n          \"start\": 2160,\n          \"end\": 2220\n        }\n      ],\n      \"location\": \"Dressing\",\n      \"description\": \"Riya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes.\",\n      \"action\": \"Riya rolls her eyes. They pass through D2 into the dressing room. Hold on the antique mirror. Nothing changes.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"Awide\"\n        },\n        {\n          \"t\": [\n            2,\n            4\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            4,\n            6\n          ],\n          \"read\": \"exit\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"mirror\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 2208\n      }\n    },\n    {\n      \"id\": \"R02B06\",\n      \"start\": 2280,\n      \"end\": 2448,\n      \"scene\": {\n        \"number\": 12,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B06\",\n      \"characters\": [\n        \"Fathima\",\n        \"Sreelakshmi\",\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"നീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\",\n          \"start\": 2280,\n          \"end\": 2390\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Sreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands.\",\n      \"action\": \"Sreelakshmi smiles. Fathima looks up. CAM 02 from the sofa. D10 slowly opens. A figure in Anagha’s dress steps into shadow. Obscure face and hands.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"appear\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R02B07\",\n      \"start\": 2448,\n      \"end\": 2568,\n      \"scene\": {\n        \"number\": 13,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R02B07\",\n      \"characters\": [\n        \"Fathima\",\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"നീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\",\n          \"start\": 2448,\n          \"end\": 2539\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"The figure tilts her head. Glass scrapes faintly against wood. Cut to black.\",\n      \"action\": \"The figure tilts her head. Glass scrapes faintly against wood. Cut to black.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            3,\n            5\n          ],\n          \"read\": \"tilt\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 2544\n      }\n    },\n    {\n      \"id\": \"R03B01\",\n      \"start\": 2568,\n      \"end\": 2664,\n      \"scene\": {\n        \"number\": 14,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B01\",\n      \"characters\": [\n        \"Fathima\",\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"അനഘേ…?\",\n          \"start\": 2572,\n          \"end\": 2630\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Continue without recap. The figure rushes Fathima. Sound drops out.\",\n      \"action\": \"Continue without recap. The figure rushes Fathima. Sound drops out.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            2,\n            4\n          ],\n          \"read\": \"rush\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B02\",\n      \"start\": 2664,\n      \"end\": 2880,\n      \"scene\": {\n        \"number\": 15,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B02\",\n      \"characters\": [\n        \"Fathima\",\n        \"Anagha\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Hall\",\n      \"description\": \"Fathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured.\",\n      \"action\": \"Fathima’s expression. A hand grips broken glass. Sreelakshmi falls back. Fathima’s fingers go still. The attacker leaves the broken piece with her. Keep the face obscured.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"grip\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"still\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B03\",\n      \"start\": 2880,\n      \"end\": 3072,\n      \"scene\": {\n        \"number\": 16,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"വേണ്ട… അനഘേ…\",\n          \"start\": 2880,\n          \"end\": 2952\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Sreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom.\",\n      \"action\": \"Sreelakshmi crawls away. The attacker takes the intact bottle from the table. It breaks on Sreelakshmi’s head. Cut on the shatter to the washroom.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"Swide\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"bottle\"\n        },\n        {\n          \"t\": [\n            6,\n            8\n          ],\n          \"read\": \"hit\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B04\",\n      \"start\": 3072,\n      \"end\": 3288,\n      \"scene\": {\n        \"number\": 17,\n        \"slugline\": \"INT. WASHROOM - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"നീ ഇവിടെ തന്നെ നിക്ക്.\",\n          \"start\": 3168,\n          \"end\": 3235\n        }\n      ],\n      \"location\": \"Washroom\",\n      \"description\": \"Anagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2.\",\n      \"action\": \"Anagha is inside the washroom. Riya waits outside in the dressing room. A scream. Riya races back through D2.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"wash\"\n        },\n        {\n          \"t\": [\n            4,\n            6\n          ],\n          \"read\": \"Rwide\"\n        },\n        {\n          \"t\": [\n            6,\n            9\n          ],\n          \"read\": \"run\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B05\",\n      \"start\": 3288,\n      \"end\": 3528,\n      \"scene\": {\n        \"number\": 18,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B05\",\n      \"characters\": [\n        \"Riya\",\n        \"Anagha\",\n        \"Sreelakshmi\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"അനഘേ…?\",\n          \"start\": 3288,\n          \"end\": 3350\n        },\n        {\n          \"cue\": \"Sreelakshmi\",\n          \"line\": \"ചിലപ്പോ നിന്റെ കൂട്ടുകാരിയുടെ രൂപത്തിലായിരിക്കും വരുന്നത്.\",\n          \"start\": 3422,\n          \"end\": 3523\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Riya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory.\",\n      \"action\": \"Riya stops at the sight of her friends. A partial turn gives her a glimpse of familiar features. Replay the warning as a memory.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"still\"\n        },\n        {\n          \"t\": [\n            6,\n            10\n          ],\n          \"read\": \"S\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 3432\n      }\n    },\n    {\n      \"id\": \"R03B06\",\n      \"start\": 3528,\n      \"end\": 3720,\n      \"scene\": {\n        \"number\": 19,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B06\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"bag\",\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"നീ ആരാടീ?!\",\n          \"start\": 3648,\n          \"end\": 3714\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Riya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear.\",\n      \"action\": \"Riya swings the bag. The attacker hits the furniture. The newly broken neck rolls across the red oxide floor. Riya tries to restrain her. A flicker of real fear.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"bag\"\n        },\n        {\n          \"t\": [\n            3,\n            5\n          ],\n          \"read\": \"neck\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"R\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R03B07\",\n      \"start\": 3720,\n      \"end\": 3864,\n      \"scene\": {\n        \"number\": 20,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R03B07\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ… എന്നെ നോക്ക്…\",\n          \"start\": 3728,\n          \"end\": 3856\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Tight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black.\",\n      \"action\": \"Tight on trembling lips and a tear. The attacker sounds exactly like Anagha. Cut to black.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            6\n          ],\n          \"read\": \"tear\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 3840\n      }\n    },\n    {\n      \"id\": \"R04B01\",\n      \"start\": 3864,\n      \"end\": 4008,\n      \"scene\": {\n        \"number\": 21,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B01\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"അനഘ…?\",\n          \"start\": 3872,\n          \"end\": 3934\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Riya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\",\n      \"action\": \"Riya hesitates. The attacker reaches for the fallen neck. The washroom door opens.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"reach\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B02\",\n      \"start\": 4008,\n      \"end\": 4248,\n      \"scene\": {\n        \"number\": 22,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B02\",\n      \"characters\": [\n        \"Anagha\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"phone\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ഫാത്തിമേ…?\",\n          \"start\": 4121,\n          \"end\": 4192\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Anagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\",\n      \"action\": \"Anagha enters the hall with her phone. She kneels beside Fathima. Her hand comes away bloody. Her breathing changes.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"find\"\n        },\n        {\n          \"t\": [\n            5,\n            10\n          ],\n          \"read\": \"A\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B03\",\n      \"start\": 4248,\n      \"end\": 4440,\n      \"scene\": {\n        \"number\": 23,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ശ്രീ… എന്താ പറ്റിയേ?\",\n          \"start\": 4255,\n          \"end\": 4320\n        },\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ശ്രീ…?\",\n          \"start\": 4392,\n          \"end\": 4436\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"No score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\",\n      \"action\": \"No score. Anagha kneels beside Sreelakshmi. From Sreelakshmi’s POV the blurred face comes into focus. Eyes widen. She barely moves as Anagha reaches out. Fingers tense on the floor. Hold on Anagha’s confusion.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"pov\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"breath\"\n        },\n        {\n          \"t\": [\n            6,\n            8\n          ],\n          \"read\": \"pov\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B04\",\n      \"start\": 4440,\n      \"end\": 4680,\n      \"scene\": {\n        \"number\": 24,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"അനഘേ…\",\n          \"start\": 4560,\n          \"end\": 4624\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Standing, Riya restrains the attacker facing her. The returning Anagha is behind the attacker, looking down at her fallen friends. Riya alone has both faces in view. The attacker strikes Riya once with the broken neck.\",\n      \"action\": \"Standing, Riya restrains the attacker facing her. The returning Anagha is behind the attacker, looking down at her fallen friends. Riya alone has both faces in view. The attacker strikes Riya once with the broken neck.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"fight\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"R\"\n        },\n        {\n          \"t\": [\n            7,\n            10\n          ],\n          \"read\": \"fight\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B05\",\n      \"start\": 4680,\n      \"end\": 4848,\n      \"scene\": {\n        \"number\": 25,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B05\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Sreelakshmi (V.O.)\",\n          \"line\": \"ചിലപ്പോ നിന്റെ തന്നെ…\",\n          \"start\": 4756,\n          \"end\": 4828\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Reveal both faces together from Riya’s sightline. Replay Sree’s warning. Neither Anagha sees the other’s face. Riya falls.\",\n      \"action\": \"Reveal both faces together from Riya’s sightline. Replay Sree’s warning. Neither Anagha sees the other’s face. Riya falls.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"X\"\n        },\n        {\n          \"t\": [\n            3,\n            7\n          ],\n          \"read\": \"twins\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R04B06\",\n      \"start\": 4848,\n      \"end\": 5040,\n      \"scene\": {\n        \"number\": 26,\n        \"slugline\": \"INT. HALL - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B06\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"എടീ… കണ്ണ് തുറക്ക്…\",\n          \"start\": 4920,\n          \"end\": 5028\n        }\n      ],\n      \"location\": \"Hall\",\n      \"description\": \"Anagha takes the neck from behind and kills the attacker without seeing her face. The attacker falls face down. Anagha crawls to Riya. No response.\",\n      \"action\": \"Anagha takes the neck from behind and kills the attacker without seeing her face. The attacker falls face down. Anagha crawls to Riya. No response.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"strike\"\n        },\n        {\n          \"t\": [\n            3,\n            8\n          ],\n          \"read\": \"loss\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 4848\n      }\n    },\n    {\n      \"id\": \"R04B07\",\n      \"start\": 5040,\n      \"end\": 5208,\n      \"scene\": {\n        \"number\": 27,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R04B07\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"ആരേലും ഉണ്ടോ…?\",\n          \"start\": 5045,\n          \"end\": 5129\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Anagha staggers into dining with the glass and phone and calls for help. The lights fail.\",\n      \"action\": \"Anagha staggers into dining with the glass and phone and calls for help. The lights fail.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"window\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"dark\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 5184\n      }\n    },\n    {\n      \"id\": \"R05B01\",\n      \"start\": 5208,\n      \"end\": 5400,\n      \"scene\": {\n        \"number\": 28,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B01\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"glass\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"Crying by W9, Anagha tries the phone torch. One flash and the phone dies. Her eyes are shut. No rider POV from inside.\",\n      \"action\": \"Crying by W9, Anagha tries the phone torch. One flash and the phone dies. Her eyes are shut. No rider POV from inside.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            5\n          ],\n          \"read\": \"window\"\n        },\n        {\n          \"t\": [\n            5,\n            8\n          ],\n          \"read\": \"flash\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B02\",\n      \"start\": 5400,\n      \"end\": 5568,\n      \"scene\": {\n        \"number\": 29,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B02\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"She turns away, staggers behind the right side of the almirah facing D6 and collapses unconscious with the broken neck.\",\n      \"action\": \"She turns away, staggers behind the right side of the almirah facing D6 and collapses unconscious with the broken neck.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"shield\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"shield\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"head_fake\": 5496\n      }\n    },\n    {\n      \"id\": \"R05B03\",\n      \"start\": 5568,\n      \"end\": 5760,\n      \"scene\": {\n        \"number\": 30,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B03\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"scooters\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Anagha\",\n          \"line\": \"റിയേ… വണ്ടി നിർത്ത്!\",\n          \"start\": 5568,\n          \"end\": 5652\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Only the audience hears the matching passenger call over the arrival. Older Anagha remains unconscious and never sees the riders.\",\n      \"action\": \"Only the audience hears the matching passenger call over the arrival. Older Anagha remains unconscious and never sees the riders.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"window\"\n        },\n        {\n          \"t\": [\n            3,\n            8\n          ],\n          \"read\": \"riders\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B04\",\n      \"start\": 5760,\n      \"end\": 5976,\n      \"scene\": {\n        \"number\": 31,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B04\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\",\n        \"Fathima\",\n        \"Sreelakshmi\"\n      ],\n      \"props\": [\n        \"phone\",\n        \"scooters\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"An exterior replay connects the passenger’s frightened turn with the one flash. No return gaze through the glass.\",\n      \"action\": \"An exterior replay connects the passenger’s frightened turn with the one flash. No return gaze through the glass.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"road\"\n        },\n        {\n          \"t\": [\n            2,\n            5\n          ],\n          \"read\": \"flash\"\n        },\n        {\n          \"t\": [\n            5,\n            7\n          ],\n          \"read\": \"turn\"\n        },\n        {\n          \"t\": [\n            7,\n            9\n          ],\n          \"read\": \"window\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B05\",\n      \"start\": 5976,\n      \"end\": 6192,\n      \"scene\": {\n        \"number\": 32,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B05\",\n      \"characters\": [\n        \"Anagha\",\n        \"Riya\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Riya\",\n          \"line\": \"ദേ നോക്ക്. ഇവിടെ ആരുമില്ല.\",\n          \"start\": 6072,\n          \"end\": 6158\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Riya checks the empty-looking room. A reverse angle shows Anagha unconscious behind the almirah. No response to Riya.\",\n      \"action\": \"Riya checks the empty-looking room. A reverse angle shows Anagha unconscious behind the almirah. No response to Riya.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            2\n          ],\n          \"read\": \"hide\"\n        },\n        {\n          \"t\": [\n            2,\n            8\n          ],\n          \"read\": \"reverse\"\n        },\n        {\n          \"t\": [\n            8,\n            9\n          ],\n          \"read\": \"hide\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B06\",\n      \"start\": 6192,\n      \"end\": 6384,\n      \"scene\": {\n        \"number\": 33,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B06\",\n      \"characters\": [\n        \"Anagha\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima (O.S.)\",\n          \"line\": \"നീ എന്തിനാടീ പാവത്തിനെ ഇങ്ങനെ പേടിപ്പിക്കുന്നേ?\",\n          \"start\": 6240,\n          \"end\": 6350\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Hall voices wake Anagha. Her eyes open. Fathima’s voice draws her to D10 with the broken piece.\",\n      \"action\": \"Hall voices wake Anagha. Her eyes open. Fathima’s voice draws her to D10 with the broken piece.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            3\n          ],\n          \"read\": \"hide\"\n        },\n        {\n          \"t\": [\n            3,\n            6\n          ],\n          \"read\": \"grip\"\n        },\n        {\n          \"t\": [\n            6,\n            8\n          ],\n          \"read\": \"F\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B07\",\n      \"start\": 6384,\n      \"end\": 6552,\n      \"scene\": {\n        \"number\": 34,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B07\",\n      \"characters\": [\n        \"Anagha\",\n        \"Sreelakshmi\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [],\n      \"location\": \"Dining\",\n      \"description\": \"D10 opens. Match Fathima and Sree alive on the sofa to Anagha’s memories of their deaths. Compare the intact bottle and the broken neck. She believes these two are mimics and grips the glass to attack.\",\n      \"action\": \"D10 opens. Match Fathima and Sree alive on the sofa to Anagha’s memories of their deaths. Compare the intact bottle and the broken neck. She believes these two are mimics and grips the glass to attack.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            4\n          ],\n          \"read\": \"alive\"\n        },\n        {\n          \"t\": [\n            4,\n            7\n          ],\n          \"read\": \"proof\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ]\n    },\n    {\n      \"id\": \"R05B08\",\n      \"start\": 6552,\n      \"end\": 6624,\n      \"scene\": {\n        \"number\": 35,\n        \"slugline\": \"INT. DINING - NIGHT\"\n      },\n      \"set\": \"estate\",\n      \"camera_object\": \"CAM_R05B08\",\n      \"characters\": [\n        \"Anagha\",\n        \"Fathima\"\n      ],\n      \"props\": [\n        \"glass\"\n      ],\n      \"dialogue\": [\n        {\n          \"cue\": \"Fathima\",\n          \"line\": \"നീയല്ലേ ഇപ്പൊ അങ്ങോട്ട് പോയേ?\",\n          \"start\": 6552,\n          \"end\": 6620\n        }\n      ],\n      \"location\": \"Dining\",\n      \"description\": \"Return to the sofa angle. Fathima asks the same question. The same head tilt and scrape lead directly into the attack. Cut to black.\",\n      \"action\": \"Return to the sofa angle. Fathima asks the same question. The same head tilt and scrape lead directly into the attack. Cut to black.\",\n      \"reads\": [\n        {\n          \"t\": [\n            0,\n            1\n          ],\n          \"read\": \"F\"\n        },\n        {\n          \"t\": [\n            1,\n            3\n          ],\n          \"read\": \"tilt\"\n        }\n      ],\n      \"camera\": {\n        \"size\": \"MS\",\n        \"angle\": \"eye\",\n        \"lens_mm\": 36,\n        \"move\": {\n          \"line\": \"Blender camera markers in direction/cameras.json\",\n          \"type\": \"dolly-in\",\n          \"speed\": \"slow\",\n          \"moving_at_start\": true\n        }\n      },\n      \"action_from_frame_1\": true,\n      \"cuts\": [\n        \"full\",\n        \"reels\"\n      ],\n      \"loop\": {\n        \"rehook\": 6600\n      }\n    }\n  ]\n}\n"
  },
  "impact": [
    {
      "id": "R01B01",
      "scene": 1,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R01B02",
      "scene": 2,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R01B03",
      "scene": 3,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R01B04",
      "scene": 4,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R01B05",
      "scene": 5,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R01B06",
      "scene": 6,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R02B01",
      "scene": 7,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R02B02",
      "scene": 8,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R02B03",
      "scene": 9,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R02B04",
      "scene": 10,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R02B05",
      "scene": 11,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R02B06",
      "scene": 12,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R02B07",
      "scene": 13,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R03B01",
      "scene": 14,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R03B02",
      "scene": 15,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Sreelakshmi.png"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R03B03",
      "scene": 16,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R03B04",
      "scene": 17,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R03B05",
      "scene": 18,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R03B06",
      "scene": 19,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R03B07",
      "scene": 20,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R04B01",
      "scene": 21,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R04B02",
      "scene": 22,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R04B03",
      "scene": 23,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R04B04",
      "scene": 24,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R04B05",
      "scene": 25,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R04B06",
      "scene": 26,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R04B07",
      "scene": 27,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B01",
      "scene": 28,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B02",
      "scene": 29,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B03",
      "scene": 30,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B04",
      "scene": 31,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "02-Cast/Sreelakshmi.png"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B05",
      "scene": 32,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Riya.png",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B06",
      "scene": 33,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B07",
      "scene": 34,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "02-Cast/Sreelakshmi.png"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    },
    {
      "id": "R05B08",
      "scene": 35,
      "picture": true,
      "languages": [
        "ml"
      ],
      "assets": [
        "02-Cast/Anagha-post-loop.png",
        "02-Cast/Anagha.png",
        "01-Writing/Screenplay.txt",
        "02-Cast/Fathima.png",
        "04-Plans/Estate-Dining-Plan.pdf",
        "01-Writing/Dialogue-ML.csv"
      ],
      "outputs": [
        "audio/mix.wav"
      ]
    }
  ],
  "inputs": "14b688ce2efa3162dc0ff5d60ae45433de3e8d471b8b24bd05c364d9f6d86021"
}
```
