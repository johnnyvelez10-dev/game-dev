# Game Brief: Tactics Clash

## In your words
make me a new veriosn of the game using my github game dev

Concept docs: tactics-clash-handoff-prompt.md and tactics-clash-pvp-design.md (fields pulled from them).

Changes: i want it to be 1v1, 1,1,1 options
needs to be playable online,

instead of a pool of 10 each person can make a roster of 10 units and can change each unit to onr of 3 races and one of the jobs, it has access to 3 different items , clothes, accessory and wepon per class to chosoe form each affecting its stats or having bonusses.
 no snake draftg just see the enemys team and blind picks form their roster the units they want to take in combat.

no round limit

Team size: player a vs player b and a gmae  mdoe of player 1 vs player b vs player c

After play: i wnat each map to be 30% larger, i want a new art style closer to hand drawn charactors like ff tactics or even some steam games with outslines.
After play: feel free to make it looks less round and shiny like chibi and more realistic
After play: make a second gmae mdoe for 6v6 and slightly larger maps
After play: l` of a more huminoid style and mroe of a not round shiny toy but detailed life like `
After play: give me 2 options relistic non huminoid animals with detail and one of humans and huminoid  races
After play: the beast is my favorite art style
After play: now make 5 maps
After play: ahve each portiot of the unit next on the status card during combat
After play: can you make it a more clsoe up like a head shot but make it look very detailed even another art style to show more detail
After play: can we get a more indepth hadn drawn aret style for the modles  and portiats ? also make all maps. are we able to amke it so maps randomy generate but have a set rule system based on them ie mtn will always have vertiacal and look cold, dessert will be mostly flat but the exect layout is random?
After play: im still not in love with the art desings, give me some options to choose from to find a direction
After play: stay wiht ink and wash but make the models better it currently looks like someone cut out the parts from amagazine adn gluded them together i want a mroe coherant art like in project triangle stratagy
After play: give me examples of a b and d
After play: do both and what tool should i add and or please add the tool so u can

**Pitch:** An FFT-style isometric tactics battle where players build their own 10-unit rosters, see each other's teams, blind-pick who fights, and the better planner wins a fight with no dice.

**Genre:** tactical RPG + competitive multiplayer

**Controls:** mouse: click a unit or tile to select, move and target; buttons for Move / Act / Wait. Right-drag or Q/E rotates the camera, scroll zooms. Esc cancels or undoes a move.

**Question:** Does reading the enemy roster and blind-picking a counter make the fight that follows feel like *your* win?

**Hooks:** own-built 10-unit rosters with per-job gear choices → open team reveal → blind pick → hidden deploy with facing → deterministic CT battle where facing and elevation decide damage.

**Intent:** needs 2 players (you said) · needs 3 players for free-for-all (you said)

## Look and references
- Look: hand-drawn tactics style. Units are **hand-painted sprites** (front and back, 3/4 view, ink outlines, painted fur/feathers/cloth, paper grain) standing on a cel-shaded, ink-outlined 3D board, the way classic tactics games put 2D characters on 3D maps; each beast is one designed silhouette with its gear fitted to the body (drapes over the back, plates following the shell, helmets on the skull). A Models: Pixel option shows the same figures as HD-2D pixel art (crisp pixels, warm light shafts, vignette, deep tilt-shift); the earlier 3D models stay as a Models: 3D option. Two unit looks, switched by each player: **Beasts** (realistic rabbit, armadillo and rooster in job headgear and barding, weapon strapped on; the favourite) and **Folk** (humans and humanoid races). Portraits are painted headshots with cross-hatched shadows, rim light, brush-wash backdrops and paper grain. Parchment backdrop, FFT-style parchment buttons and navy panels with gold borders, serif headings. Every figure drawn, no emoji, no plain circles.
- References: Final Fantasy Tactics (grid, CT, jobs, facing), Clash-style mobile 3D (glossy chunky look), Pokémon VGC (open team sheet, then pick).
- View: 3D · Camera: isometric angle, rotate in 90° snaps, zoom *(inferred (strong))*

## First minute
Title: Hotseat or Online (host / join with a room code), mode 1v1 or 1v1v1, team size. Each player opens the team builder with a starter roster of 10 they can change: race, job, weapon, clothes, accessory, stats updating live. Both rosters are revealed. Each player secretly picks N units, then both picks flip at once. Hidden deploy with facing on Frostpeak Fortress. Battle: the CT bar shows who acts next; the first unit lights its reach, and the damage preview shows a back hit from high ground doing far more — the first readable, decisive hit.

## Challenge
The opponent is a person. Trouble comes when the lines meet around the third turn: thin ice slows heavy units, the frozen lake doubles knockback, towers give height. A loss ends the match; rematch is one click away. No round limit.

## Core loop
- Build roster → see enemy roster(s) → blind pick a counter → deploy with facing
- Each CT turn: move (elevation-aware reach), act (attack / job ability), choose facing
- Damage is deterministic from stats, gear, facing and height; statuses Haste, Slow, Hamstring
- Last team standing wins → rematch

## Goal & fail state
- Win: be the last team with units standing (1v1 or 1v1v1). Surrender always available. No round limit.

## Features
- [x] 3 races × 15 jobs, stat grades and race mods from the design doc, race job-locks
- [x] Team builder: 10 units each; per job 3 weapons, 3 clothes, 3 accessories, each changing stats or giving a bonus; saved in the browser
- [x] Full team reveal, then simultaneous blind pick of N units
- [x] Hidden deploy with facing
- [x] CT initiative with turn-order forecast, Haste / Slow / Hamstring
- [x] Deterministic damage with preview (facing + elevation), one signature ability per job
- [x] Frostpeak Fortress 10x10 (1v1), Frostpeak Crossing 13x13 (1v1v1): towers h3, ledges h1, frozen lake (2× knockback), thin ice (cracks heavy units)
- [x] Painted headshot portraits (a second, illustrated art style: painted fur/feathers/skin, detailed eyes, ink lines, job headgear, armour at the shoulders, team backdrop) on the battle status cards, the hover card, the turn order and every roster list
- [x] Reach shown, damage preview, undo move before acting, goal always on screen
- [x] Random maps with biome rules (default): a new seeded layout every match, mirrored for fairness and checked so every spawn reaches every other at Jump 1; mountains always steep and cold (cliffs up to 4), desert mostly flat with a few mesas and quicksand, volcano with lava rivers and basalt ledges, forest ruins with tree clusters, walls and moss, swamp with deep channels and bog fords; Classic hand-made layouts still selectable; 'New map' after a match
- [x] Hand-painted sprite models (front and back views) with a Models: Painted / Pixel / 3D switch
- [x] 5 maps, any map in any mode: Frostpeak (snow, thin ice, frozen lake), Ashveil Caldera (lava burns, basalt island), Mosswall Ruins (trees and ruin walls block, moss heals), Sunscar Dunes (quicksand Slows, dunes and mesas), Saltmarsh Delta (deep channels block, bog costs double move, mud banks)
- [x] Two unit looks, Folk and Beasts, switchable by each player
- [x] Modes: 1v1, 1v1v1 free-for-all, and Warfront 6v6 on the 13x13 Frostpeak Warfront
- [ ] Online by room code (peer-to-peer, intents only) and same-screen hotseat

## Your systems
- team builder (roster of 10, race, job, 3 item slots) · in the slice
- team reveal · in the slice
- blind pick · in the slice
- deploy with facing · in the slice
- CT battle with deterministic damage · in the slice
- online play · in the slice
- 1v1v1 mode · in the slice
- 6v6 Warfront mode · in the slice
- 5 maps with their own terrain rules · in the slice
- random map generation by biome rules · in the slice
- matchmaking / ranked ladder · later

## Keep
- ink & wash direction (chosen from five style options) · pins: model_render 1
- both redrawn beasts (one designed silhouette per animal, gear fitted to it) and a Pixel (HD-2D) model mode beside Painted *(you said: do both)* · pins: model_render 1 default, 2 Pixel
- the beast is my favorite art style *(you said)* · pins: unit_style 0

## Avoid
- round, shiny chibi look
- toy-like figures: keep them detailed and lifelike
- collage look (parts that read as cut out and glued on): figures must read as one painted piece
- snake draft
- round limit
- preset roster pool (each player makes their own)
- RNG on hits; hidden information except simultaneous choices
- Square Enix names, art or assets
- stat purchases or permanent leveling

## Out of scope
- Matchmaking, Elo / ranked ladder, seasons: needs a server
- Siege mode (hold the centre): add it as a feature
- Bans phase: add it as a feature
- Godot port: /setup-engine after you've played it

## Build order
1. The slice: build rosters → reveal → blind pick → deploy → battle → results → rematch, on Frostpeak, 1v1 and 1v1v1, hotseat and online.
2. Second map + Siege control point
3. Bans, matchmaking

---
**Kill condition:** if the blind pick never feels like an answer to the enemy roster after one tuning pass.

**Who it's for / what they feel:** tactics fans who want chess-like PvP: "I read you and I won."

**Games you love / don't:** Love Final Fantasy Tactics (the battle engine).
