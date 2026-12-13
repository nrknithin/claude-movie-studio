---
name: Anagha
role: protagonist
status: alive
aliases:
  - "Old Anagha"
relationships:
  - character: riya
    type: friend
  - character: fathima
    type: friend
  - character: sreelakshmi
    type: friend
locations:
  - estate-house-front
  - hall
  - bathroom-hallway
  - bathroom
  - dining-room
  - work-area
  - kitchen
tags:
  - speaking
  - two-instances
  - one-model
arc: "the frightened one becomes the thing she is frightened of"
arc-type: change-negative
lie: "Something that wears a friend's face has to be killed before it kills you."
truth: "The other face is your own, and it is as frightened of the story as you are."
ghost-wound: "Sreelakshmi's face-taker story, told on a night she was already scared of the house."
---

# Anagha

Fountain cue: `ANAGHA`. Malayalam: അനഘ.

## One character, two instances

There is one Anagha. She is on screen twice at the same time because the night repeats: the survivor of one night becomes the attacker of the next. This is ONE registry entry, one character model and one voice. Only the costume state differs.

| Instance | Name in the beat table | Fountain cue | Scenes | Costume state | Model node (shots stage) |
|---|---|---|---|---|---|
| The Anagha the audience follows ("new Anagha" in the scene plan) | Anagha | `ANAGHA` | S1-S5, S8 (voice from inside), S10-S15 | A, then B from S13 | `CHR_ANAGHA` |
| The survivor of the previous night ("old Anagha") | Old Anagha | none: she has no lines. If the screenplay ever needs a sound from her, the cue is `OLD ANAGHA`, which resolves to this file through the alias | S6, S7, S9, S12, S13 | C | `CHR_OLD_ANAGHA` (the same model, costume state C) |

How later stages tell them apart:

- **Screenplay**: the present one is always `ANAGHA`; the other is always written `OLD ANAGHA` in action lines (capitals on first appearance in a scene), never "the ghost", "the double" or "the other girl". The scene plan's "new Anagha" is simply `ANAGHA`.
- **Shots**: two nodes, `CHR_ANAGHA` and `CHR_OLD_ANAGHA`, built from one model. They share a frame only in S12 and S13. Each shot's `wardrobe` field names the costume state (A, B or C).
- **Voices**: one cast voice. Old Anagha has no dialogue; if a breath or cry is recorded for her it uses Anagha's voice.
- **After S13** there is again only one Anagha on screen. In S14 and S15 she is `ANAGHA` in state B; when she is next seen (S6 of the following night, which the film shows as S6) she is "Old Anagha" in state C. State C is state B a little over an hour later.

## Costume states

The garments themselves are chosen at preproduction (director card); what is fixed here is the condition of the costume in each scene.

| State | Condition | Scenes |
|---|---|---|
| A (clean) | Everyday clothes, neat hair, clean hands. Phone in hand or on the charger. | Anagha in S1-S5, S8, S10, S11, S12 |
| B (after the fight, fresh) | The same clothes torn in the kitchen fight, fresh blood on both hands, tear-streaked face, hair loose. The broken party bottle in her fist. Phone in the other hand in S14. | Anagha at the end of S13, S14, S15 |
| C (the same, an hour older) | Exactly state B, but the blood on her hands has dried and darkened. The same tears in the same places, the same bottle in the same fist. | Old Anagha in S6, S7, S9, S12, S13 |

Rules:

- State C must be state B aged, not a new design: the scene plan shoots S14, then S6 and S15 "without changing new Anagha's costume or makeup".
- Which hand holds the bottle is chosen once (at preproduction) and kept in S6, S7, S12, S13, S14, S15.
- In S11 Anagha runs to Fathima and "only then does she see the blood": whether blood gets on her hands there is a staging choice; if it does, it stays through S12 and S13.
- Old Anagha loses the first broken bottle in S7 (left in Fathima) and from then on holds the smashed party bottle (`worldbuilding/artifacts/broken-bottle.md`, `party-bottle.md`).

## Appearance

A woman in her twenties, an office worker, the smallest and quietest of the four. She holds on to things when she is nervous: Riya's jacket on the scooter, her phone in the house.

## Personality & Traits

Easily frightened and aware of it; she asks for company rather than pretend to be brave. Takes what she is told seriously, including a ghost story. Careful with small things (she plugs her phone in before anything else).

## Backstory

One of four colleagues from the same office and hostel. She agreed to the night away, told her family she was staying with a friend, and regretted it at the first sight of the house.

## Motivations & Goals

- **Want:** to get through the night feeling safe: light, company, a working phone.
- **Need:** to doubt the frightening story instead of acting on it.
- **Conflict:** every time she is frightened she reaches for the story's explanation, and the story's explanation is "kill it".

## Location References

Every location of the film. She is the only character who enters the dining room.

## Voice & Speech Patterns

Short, tentative questions; she asks rather than states. Malayalam with everyday English words ("safe", "bathroom"). Fixed lines:

> "ഈ സ്ഥലം സേഫ് ആണെന്ന് തോന്നുന്നുണ്ടോ? അകത്ത് എന്തോ അനങ്ങുന്നത് ഞാൻ കണ്ടു."
> "എനിക്കതൊന്ന് വേണം."
> "റിയ?"

## Character Arc

- **Starting state:** frightened of an empty house, teased for it, safe among friends.
- **Key turning points:** the flash nobody else takes seriously (S1); the face-taker story (S3); finding her friends hurt and Sreelakshmi crawling away from her (S11); her own face coming at her with a bottle (S13).
- **Ending state:** she has killed "the face-taker", who was herself, and lies unconscious behind the almirah at the start of the same night, about to wake and do what was done to her friends. The lie wins.

## Timeline

| When | Event | Relevance |
|------|-------|-----------|
| That afternoon | Agrees to the night at Arjun's family house | Nobody knows where the four are |
| S1 | Sees the flash in the dining room | Opens the main question |
| S13 | Kills the other Anagha (eight stabs) | Her decisive act, and her mistake |
| S14 | Walks through the dining room's north door | The loop takes her back |
