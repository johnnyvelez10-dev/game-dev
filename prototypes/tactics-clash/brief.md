# Game Brief: Tactics Clash

## In your words
Make me a new version of the game using my GitHub game dev.

Concept docs: tactics-clash-handoff-prompt.md and tactics-clash-pvp-design.md (fields pulled from them).

Changes: I want it to be 1v1 and 1v1v1 options. It needs to be playable online.

Instead of a pool of 10, each person can make a roster of 10 units and can change each unit to one of 3 races and one of the jobs. It has access to 3 different items (clothes, accessory and weapon) per class to choose from, each affecting its stats or having bonuses.
No snake draft: just see the enemy's team and blind pick from your roster the units you want to take into combat.

No round limit.

Team size: player A vs player B, and a game mode of player 1 vs player 2 vs player 3.

After play: I want each map to be 30% larger. I want a new art style closer to hand-drawn characters like FF Tactics, or even some Steam games with outlines.
After play: Feel free to make it look less round and shiny like chibi, and more realistic.
After play: Make a second game mode for 6v6 and slightly larger maps.
After play: More of a humanoid style, and more of a not-round-shiny-toy but detailed, lifelike look.
After play: Give me 2 options: realistic non-humanoid animals with detail, and one of humans and humanoid races.
After play: The beast is my favorite art style.
After play: Now make 5 maps.
After play: Have each unit's portrait next to its status card during combat.
After play: Can you make it more close-up, like a headshot, but make it look very detailed, even another art style to show more detail?
After play: Can we get a more in-depth hand-drawn art style for the models and portraits? Also make all maps. Are we able to make maps randomly generate but with a set rule system based on them, i.e. mountain will always have vertical and look cold, desert will be mostly flat, but the exact layout is random?
After play: I'm still not in love with the art designs. Give me some options to choose from to find a direction.
After play: Stay with ink and wash but make the models better. It currently looks like someone cut out the parts from a magazine and glued them together. I want a more coherent art, like in Project Triangle Strategy.
After play: Give me examples of A, B and D.
After play: Do both. What tool should I add, or please add the tool so you can.
After play: Fix all spelling! I want 5 races and 15 jobs each, with 1-3 being class-specific. I want a shop you buy units from and a roster you can make, like Pokémon and PC boxes. It should have a main menu, and you can shop for units or equipment, and an armory where you can change your units' class and equipment. I want to follow the FF Tactics race, class and item style closely, with some small differences like crits. Then in the armory you can make your battle party, in which your 10 units live. Then when you play you get to choose from that group of 10 units. Custom games, Quick Play and Ranked play. It should be 4v4 units and 6v6 units, based on the map. We want matchmaking, Elo / ranked ladder and seasons (needs a server) at some point, but let's get the game live first.
After play: (crits) random chance. (hosting) I'll host it on a web server on my PC so I can play with friends by giving them a link.

**Pitch:** An FFT-style isometric tactics battle where you collect and outfit units, bring a battle party of 10, see the other player's party, blind-pick who fights, and out-plan them.

**Genre:** tactical RPG + competitive multiplayer

**Controls:** mouse: click a unit or tile to select, move and target; buttons for Move / Act / Wait. Right-drag or Q/E rotates the camera, scroll zooms. Esc cancels or undoes a move.

**Question:** Does reading the enemy party and blind-picking a counter make the fight that follows feel like *your* win?

**Hooks:** collect units in a shop and PC boxes → outfit them FFT-style in the armory → bring a battle party of 10 → open party reveal → blind pick → hidden deploy with facing → CT battle where facing, elevation and the odd critical hit decide damage.

**Intent:** needs 2 players (you said) · 3 players for free-for-all custom games (you said)

## Look and references
- Look: hand-drawn tactics style. Units are **hand-painted sprites** (front and back, 3/4 view, ink outlines, painted fur/feathers/cloth, paper grain) standing on a cel-shaded, ink-outlined 3D board, the way classic tactics games put 2D characters on 3D maps; each beast is one designed silhouette with its gear fitted to the body (drapes over the back, plates following the shell, helmets on the skull). A Models: Pixel option shows the same figures as HD-2D pixel art (crisp pixels, warm light shafts, vignette, deep tilt-shift); the earlier 3D models stay as a Models: 3D option (Owl and Badger borrow the nearest 3D body there). Two unit looks, switched by each player: **Beasts** (realistic rabbit, armadillo, rooster, owl and badger in job headgear and barding, weapon strapped on; the favourite) and **Folk** (humans and humanoid races). Portraits are painted headshots with cross-hatched shadows, rim light, brush-wash backdrops and paper grain. Parchment backdrop, FFT-style parchment buttons and navy panels with gold borders, serif headings. Every figure drawn, no emoji, no plain circles.
- References: Final Fantasy Tactics and Tactics Advance (grid, CT, races with their own jobs, equipment by job), Pokémon (party and PC boxes, open team sheet then pick).
- View: 3D · Camera: isometric angle, rotate in 90° snaps, zoom *(inferred (strong))*

## First minute
Main menu: Quick Play, Ranked, Custom Game, Armory, Shop; your gold, rating and battle party of 10 on the right. A new account starts with 3,000 gold and a ready party (two of each race). Quick Play finds an opponent; the map is random and sets 4v4 or 6v6. Both parties are revealed; each player secretly picks their fighters, then both picks flip at once. Hidden deploy with facing. Battle: the CT bar shows who acts next; the damage preview shows a back hit from high ground doing far more, and the crit chance before you commit.

## Challenge
The opponent is a person. Trouble comes when the lines meet around the third turn: terrain (thin ice, lava, quicksand, bog, moss) and height decide who gets the first good hit. A loss ends the match; online matches pay gold either way. No round limit.

## Core loop
- Shop for recruits and equipment → change jobs and gear in the armory → set the battle party of 10
- Queue or host → see the enemy party → blind pick a counter → deploy with facing
- Each CT turn: move (elevation-aware reach), act (attack / job ability), choose facing
- Damage from stats, gear, facing and height, plus a critical-hit chance shown in the forecast
- Last team standing wins → gold (and rating in Ranked) → back to the armory

## Goal & fail state
- Win: be the last team with units standing. Surrender always available. No round limit.

## Features
- [x] Main menu with account: name, gold, rating and rank title, record, battle party
- [x] 5 races (Bunny, Armadillo, Chicken, Owl, Badger), each with 15 jobs: 12 shared and 3 race-only (27 jobs in all), FFT-style grades and race stat modifiers
- [x] FFT-style equipment: weapon, shield, head, body and accessory slots; each job wears set kinds (helms and armour for heavy jobs, hats and clothes or robes for others, shields for some); 95 items with prices
- [x] Shop: recruit any race and job (race-only jobs cost more), buy and sell equipment
- [x] Armory: change a unit's job (unusable gear returns to the bag), equip from the bag, rename, move units between the battle party (10) and 4 PC boxes of 24, release units
- [x] Critical hits: random chance from the weapon type, Keen items and some abilities, rolled on a seeded generator shared by every machine; shown in the attack forecast
- [x] Quick Play and Ranked: find an opponent with no server of our own (numbered PeerJS rooms); Ranked moves an Elo rating and pays more gold
- [x] Custom games: same screen (2 or 3 players) or an online room by code
- [x] Map sets the battle size: Frostpeak, Ashveil Caldera and Sunscar Dunes are 4v4; Mosswall Ruins and Saltmarsh Delta are 6v6; 3-player free-for-all at 4 each
- [x] Full party reveal, then simultaneous blind pick from the party
- [x] Hidden deploy with facing
- [x] CT initiative with turn-order forecast, Haste / Slow / Hamstring / Guard
- [x] Damage preview (facing + elevation + crit), one signature ability per job
- [x] Random maps with biome rules (default), Classic hand-made layouts still selectable
- [x] Painted headshot portraits on the battle status cards, the hover card, the turn order and every list
- [x] Hand-painted sprite models (front and back views) with a Models: Painted / Pixel / 3D switch
- [x] Self-hosting: tools/host/serve.bat / serve.sh serve the shared build from your PC; a Cloudflare quick tunnel gives friends a link

## Your systems
- account (gold, units, bag, party, PC boxes, rating) · in the slice
- shop (recruits, equipment) · in the slice
- armory (jobs, equipment, party and boxes) · in the slice
- party reveal and blind pick · in the slice
- deploy with facing · in the slice
- CT battle with critical hits · in the slice
- online play: rooms by code, Quick Play, Ranked · in the slice
- 3-player free-for-all · in the slice
- 4v4 and 6v6 maps · in the slice
- random map generation by biome rules · in the slice
- server: shared accounts, matchmaking by rating, ranked ladder, seasons · later

## Keep
- ink & wash direction (chosen from five style options) · pins: model_render 1
- both redrawn beasts (one designed silhouette per animal, gear fitted to it) and a Pixel (HD-2D) model mode beside Painted *(you said: do both)* · pins: model_render 1 default, 2 Pixel
- the beast is my favorite art style *(you said)* · pins: unit_style 0
- FFT race / job / item structure: 15 jobs per race with 3 race-only, equipment kinds by job *(you said)*
- critical hits are a random chance *(you said)* · pins: crit_mult, crit_scale

## Avoid
- round, shiny chibi look
- toy-like figures: keep them detailed and lifelike
- collage look (parts that read as cut out and glued on): figures must read as one painted piece
- snake draft
- round limit
- luck beyond the critical hit (no misses, no damage spread); hidden information except simultaneous choices
- Square Enix names, art or assets
- permanent levelling or stat purchases

## Out of scope
- A game server: shared accounts that cannot be edited, matchmaking by rating, a real ranked ladder and seasons (ratings live on each player's device until then)
- Siege mode (hold the centre): add it as a feature
- Bans phase: add it as a feature
- Godot port: /setup-engine after you've played it

## Build order
1. The slice: account, shop, armory, party → reveal → blind pick → deploy → battle → results with gold and rating; Custom, Quick Play and Ranked online; self-hosted from your PC.
2. A small server: accounts, matchmaking by rating, ladder and seasons
3. Siege, bans

---
**Kill condition:** if the blind pick never feels like an answer to the enemy party after one tuning pass.

**Who it's for / what they feel:** tactics fans who want chess-like PvP: "I read you and I won."

**Games you love / don't:** Love Final Fantasy Tactics (the battle engine).
