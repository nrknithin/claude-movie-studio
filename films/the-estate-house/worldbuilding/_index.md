---
type: world-registry
story: the-estate-house
---

# Worldbuilding

## World Overview

One place, one night: an old estate house in a rubber estate in Kerala, empty for months, power off, far enough from anyone that nobody ever finds a body. Present day. The only rule that is not ordinary is the loop (`systems/the-loop.md`).

### House layout (from the scene plan, fixed)

- **Hall**: the centre of the house. The sofa, the table with the bottle, the speaker.
- **Hall south door**: leads to the bathroom hallway, which leads to the bathroom.
- **Bedroom**: west of the bathroom (never entered, never shown). **Dining room**: north of the bedroom.
- **Dining room east door**: opens onto the hall. The old plate almirah stands against the east wall right beside this door. The gap behind it is where old Anagha lies.
- **Dining room north door**: leads to the kitchen.
- **Work area**: right of the hall, between the hall and the kitchen.

Plan derived from those statements (north up; "right of the hall" is read as east). Not to scale.

```
                         NORTH
  +----------------------------------------------+
  |                   KITCHEN                    |
  +------[north door]------+ - - - - - +--[open]-+
  |                        |           |         |
  |      DINING ROOM   [east door]     |  WORK   |
  |   table, chairs    almirah + gap   |  AREA   |
  |                        |   HALL    |         |
  |                        | sofa,table[entrance]|
  +------------------------+-[south door]--------+
  |                        | BATHROOM  |
  |       BEDROOM          | HALLWAY   |
  |     (not shown)        +-----------+
  |                        | BATHROOM  |
  +------------------------+-----------+
```

Where the four die: Fathima on the hall sofa; Sreelakshmi at the entrance to the work area; Riya between the work area and the kitchen; old Anagha on the kitchen floor.

Not fixed by the scene plan (to settle at preproduction): which side the porch and front door are on; which wall of the dining room has the window the headlights cross; whether the almirah stands north or south of the east door; where the mains switch and the phone socket are.

### Locations and Blender sets

Seven registry locations (one per slugline the screenplay will need), built as **three Blender sets**:

| Blender set | Locations | Scenes | Light |
|---|---|---|---|
| `estate-house-front` | Estate House Front (road and porch) | S1 | night exterior, scooter headlights |
| `estate-house-interior` | Hall, Bathroom Hallway, Bathroom, Work Area, Kitchen | S2-S5, S7-S13 | tube lights (power on from S2) |
| `dining-room` | Dining Room | S6, S14, S15 | dark: door spill, phone torch, headlights |

Why three: every scene uses one set, and S5, S9 and S12 each run through two rooms, so the lit rooms have to be one set. The dining room could be part of the same build, which would make two sets, but it is the only room that is dark in every scene and it exists in the earlier night with the power off (S14, S15), so it keeps its own set and its own light. Three sets is the limit the studio suggests for a short. The interior set needs a dressed view through the dining room's east door for S2 (table, chairs, the almirah's edge; never the gap).

## Locations

| Name | Type | Region | File |
|------|------|--------|------|
| Bathroom Hallway | Corridor | Estate house, rubber estate, Kerala | [bathroom-hallway](locations/bathroom-hallway.md) |
| Bathroom | Room | Estate house, rubber estate, Kerala | [bathroom](locations/bathroom.md) |
| Dining Room | Room | Estate house, rubber estate, Kerala | [dining-room](locations/dining-room.md) |
| Estate House Front | Exterior Yard | Estate house, rubber estate, Kerala | [estate-house-front](locations/estate-house-front.md) |
| Hall | Room | Estate house, rubber estate, Kerala | [hall](locations/hall.md) |
| Kitchen | Room | Estate house, rubber estate, Kerala | [kitchen](locations/kitchen.md) |
| Work Area | Room | Estate house, rubber estate, Kerala | [work-area](locations/work-area.md) |

## Systems

| Name | Type | File |
|------|------|------|
| The Loop | Other | [the-loop](systems/the-loop.md) |

## Factions

| Name | Type | Status | File |
|------|------|--------|------|
| *No factions yet* | | | |

## Artifacts

| Name | Type | Status | File |
|------|------|--------|------|
| Anagha Phone | Technology | active | [anagha-phone](artifacts/anagha-phone.md) |
| Broken Bottle | Weapon | active | [broken-bottle](artifacts/broken-bottle.md) |
| Party Bottle | Object | active | [party-bottle](artifacts/party-bottle.md) |
| Plate Almirah | Object | active | [plate-almirah](artifacts/plate-almirah.md) |
