# Game Brief: Tactics (working title)

## In your words

An online player-vs-player tactics game whose combat plays like the classic
handheld isometric tactics games: charge-time turns, facing, height, jobs and
abilities learned from equipment. Build a collection of units at home, bring a
band of 10 into matchmaking, blind-draft 4–6 after seeing the opponent's band and
the map, deploy blind, and fight until one side is eliminated. Ranked play uses Elo.
Hobby project now, Steam release later. All names, races, characters, story and
art are original.

**Pitch:** Draft-and-outthink tactics: you see your opponent's whole band, then
both of you pick and place in secret.

## Look and references

2D pixel-art isometric sprites, 4 facings (2 drawn + mirrored), colored
placeholder shapes until real art. Systems reference: charge-time isometric
tactics RPGs of the GBA era *(the systems, not the names or art)*.

## First minute

Queue with a saved band → see the map and both bands → 90 s blind draft →
60 s blind deployment → first turn.

## Challenge

Reading the opponent's band and the map, then out-drafting and out-positioning
them; using facing, height and turn order to win trades.

## Core loop

Fight a match → earn gold, AP and job EXP → learn abilities, rank up jobs, buy
gear and units → tune bands → queue again.

## Goal & fail state

Win: last side standing. Turn limit (30 rounds, data-driven) → higher remaining
HP% wins; equal → draw. Leaving or a disconnect past 2 minutes is a loss.

## Features

- FFTA-style combat: charge-time turn order shown on screen; Move + Act in either
  order, then facing; facing affects hit and damage; height, Jump, terrain;
  range, area, vertical tolerance, cast time, MP; statuses; elements; crits.
- Units have one Primary set, one Secondary set, one Reaction, one Support.
- KO'd units are removed after 3 of their own turns without a revive.
- **Progression (decided):** units have **no levels**. Stats = race base + job
  modifiers + equipment. **Job EXP** raises job rank (1–5); ranks unlock advanced
  jobs and give **no stat boost**. **AP** earned while wearing an item teaches its
  abilities permanently. A new roster has fewer options, never worse numbers.
- 5 races (Balanced, Strong, Agile/ranged, Scholarly/magic, Small/support), 6–9 jobs each.
- Modes: Skirmish 4v4 (casual), Standard 5v5 (casual + ranked), Grand 6v6
  (ranked), Edict Mode 4/5/6 (casual only; 1–2 random rules).
- **One shared Elo** across ranked modes. Start 1000, K 40 for 20 games then 20.
  Tiers Bronze → Master.
- Custom lobbies (create, browse, password), spectating (nothing shown during
  draft/deploy; battle on a delay), vs-AI.
- Server-authoritative from the start: seeded RNG per match, clients send intents.

## Your systems

Combat rules · data loading · progression (job EXP, AP) · roster/shop/bands ·
accounts · matchmaking · lobbies/spectate · draft/deploy · rating · Edicts · AI.

## Keep

Hidden-information draft and deployment. Facing and height mattering.
No real-money power.

## Avoid

Any Square Enix names, terms or assets (e.g. use "Edicts", not the original
term for match rules). Stat growth that makes ranked pay-to-grind.

## Out of scope

Until Phase 7: Steam integration, seasons, placement matches, replays UI,
anti-cheat beyond server authority, scaling.

## Build order

0 Foundations · 1 Offline combat (1 map, 2 races, 4 jobs, hot-seat) ·
2 Content + progression + basic AI · 3 Home screen · 4 Online (accounts,
matchmaking, lobbies, draft/deploy, spectate) · 5 Ranked + Edicts ·
6 Polish + smarter AI · 7 Release prep.
