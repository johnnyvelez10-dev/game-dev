// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading the enemy roster and blind-picking a counter make the fight feel like your win?
// Date: 2026-12-10
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html). Online, the host's values are sent to every player at
// match start so all machines resolve combat identically.
window.CONFIG = {
  seed: 1, // starter seed for hooks; each battle gets its own seed from the host for critical hits
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // --- Stat base by grade (design doc table) ---
  hp_S: { value: 90, min: 40, max: 140, step: 1 }, hp_A: { value: 78, min: 40, max: 140, step: 1 },
  hp_B: { value: 64, min: 30, max: 120, step: 1 }, hp_C: { value: 50, min: 20, max: 100, step: 1 },
  hp_D: { value: 36, min: 20, max: 90, step: 1 },
  st_S: { value: 15, min: 5, max: 30, step: 1 }, st_A: { value: 13, min: 5, max: 30, step: 1 },
  st_B: { value: 11, min: 4, max: 25, step: 1 }, st_C: { value: 9, min: 3, max: 25, step: 1 },
  st_D: { value: 7, min: 2, max: 20, step: 1 },
  spd_S: { value: 12, min: 4, max: 20, step: 1 }, spd_A: { value: 10, min: 4, max: 20, step: 1 },
  spd_B: { value: 8, min: 3, max: 20, step: 1 }, spd_C: { value: 6, min: 2, max: 20, step: 1 },
  spd_D: { value: 4, min: 1, max: 20, step: 1 },

  // --- Damage (no hit chance, no variance; the only roll is the critical hit) ---
  atk_mult: { value: 2, min: 1, max: 4, step: 0.1 },        // attack stat multiplier
  def_mult: { value: 1, min: 0, max: 2, step: 0.05 },       // defence subtracted per point
  min_dmg_frac: { value: 0.4, min: 0.1, max: 1, step: 0.05 }, // floor: fraction of attack stat that always lands
  side_mult: { value: 1.25, min: 1, max: 2, step: 0.05 },   // hit from the side
  back_mult: { value: 1.5, min: 1, max: 2.5, step: 0.05 },  // hit from behind
  height_step: { value: 0.1, min: 0, max: 0.3, step: 0.01 }, // per level of height difference
  height_cap: { value: 0.3, min: 0, max: 0.6, step: 0.05 },  // max height bonus / penalty
  guard_mult: { value: 0.75, min: 0.3, max: 1, step: 0.05 }, // damage taken while Guarded (Holy Ward)
  heal_flat: { value: 8, min: 0, max: 30, step: 1 },          // flat part of every heal
  crit_mult: { value: 1.5, min: 1, max: 3, step: 0.05 },      // damage of a critical hit
  crit_scale: { value: 1, min: 0, max: 3, step: 0.1 },        // multiplies every weapon type's crit chance (0 turns crits off)
  keen_bonus: { value: 0.1, min: 0, max: 0.5, step: 0.01 },   // crit chance from each Keen item

  // --- CT initiative ---
  ct_full: { value: 100, min: 50, max: 200, step: 5 },   // CT needed to act
  ct_cost_both: { value: 100, min: 50, max: 200, step: 5 }, // spent when the unit moved and acted
  ct_cost_one: { value: 80, min: 40, max: 200, step: 5 },   // moved or acted
  ct_cost_none: { value: 60, min: 20, max: 200, step: 5 },  // waited in place
  haste_mult: { value: 1.4, min: 1, max: 2, step: 0.05 },   // +40% CT per tick
  slow_mult: { value: 0.5, min: 0.2, max: 1, step: 0.05 },  // half CT per tick
  hamstring_ct: { value: 30, min: 0, max: 100, step: 5 },   // CT removed instantly
  status_turns: { value: 3, min: 1, max: 6, step: 1 },      // Haste / Slow length, in the unit's own turns
  quickstart_ct: { value: 40, min: 0, max: 99, step: 5 },   // starting CT from the quickstart bonus

  // --- Bonuses from items ---
  regen_frac: { value: 0.08, min: 0, max: 0.25, step: 0.01 },    // max HP healed at turn start
  lifesteal_frac: { value: 0.25, min: 0, max: 1, step: 0.05 },
  thorns_frac: { value: 0.15, min: 0, max: 1, step: 0.05 },
  counter_mult: { value: 0.5, min: 0, max: 1.5, step: 0.05 },
  backstab_bonus: { value: 0.25, min: 0, max: 1, step: 0.05 },
  pierce_frac: { value: 0.3, min: 0, max: 1, step: 0.05 },
  focus_mult: { value: 1.2, min: 1, max: 2, step: 0.05 },
  mend_mult: { value: 1.3, min: 1, max: 2, step: 0.05 },
  guard_front_mult: { value: 0.8, min: 0.3, max: 1, step: 0.05 },

  // --- Frostpeak terrain ---
  thin_ice_dmg: { value: 0.1, min: 0, max: 0.4, step: 0.01 },   // max HP lost when thin ice cracks under a heavy unit
  thin_ice_slow: { value: 2, min: 0, max: 5, step: 1 },          // Slow turns from cracking
  bump_dmg: { value: 0.06, min: 0, max: 0.3, step: 0.01 },       // max HP lost when knocked into something
  fall_dmg: { value: 0.06, min: 0, max: 0.3, step: 0.01 },       // max HP lost per level fallen
  lava_dmg: { value: 0.08, min: 0, max: 0.3, step: 0.01 },        // max HP lost starting a turn on lava (Ashveil)
  moss_heal: { value: 0.06, min: 0, max: 0.3, step: 0.01 },       // max HP healed starting a turn on moss (Mosswall)
  quicksand_slow: { value: 2, min: 0, max: 5, step: 1 },          // Slow turns for stopping on quicksand (Sunscar)
  bog_cost: { value: 2, min: 1, max: 4, step: 1 },                // move points to enter a bog tile (Saltmarsh)
  ice_damage_bonus: { value: 1.3, min: 1, max: 2, step: 0.05 },  // Frost Spire on ice or lake

  // --- Match ---
  team_size: { value: 4, min: 1, max: 6, step: 1 },        // units each player brings on a 4v4 map
  team_size_ffa: { value: 4, min: 1, max: 5, step: 1 },    // units each player brings in a 3-player custom game
  team_size_war: { value: 6, min: 4, max: 8, step: 1 },    // units each player brings on a 6v6 map

  // --- Account and economy ---
  start_gold: { value: 3000, min: 0, max: 20000, step: 100 },  // gold a new account starts with
  win_gold: { value: 400, min: 0, max: 3000, step: 25 },       // gold for a win
  loss_gold: { value: 150, min: 0, max: 3000, step: 25 },      // gold for a loss (and a draw)
  ranked_bonus: { value: 1.5, min: 1, max: 3, step: 0.1 },     // gold multiplier in ranked
  sell_frac: { value: 0.5, min: 0, max: 1, step: 0.05 },       // share of the price an item sells back for
  party_size: { value: 10, min: 6, max: 10, step: 1 },         // units in the battle party
  box_count: { value: 4, min: 1, max: 12, step: 1 },           // PC boxes
  box_size: { value: 24, min: 6, max: 48, step: 1 },           // units per box
  elo_start: { value: 1000, min: 0, max: 3000, step: 50 },
  elo_k: { value: 32, min: 4, max: 64, step: 1 },              // rating swing per ranked match

  // --- Presentation ---
  unit_style: { value: 0, min: 0, max: 1, step: 1 },
  model_render: { value: 1, min: 0, max: 2, step: 1 },    // 1 hand-painted sprites, 2 pixel art (HD-2D), 0 the 3D models; each player's own view
  pixel_size: { value: 9, min: 4, max: 14, step: 1 },     // Pixel models: sprite pixels per art pixel (bigger = chunkier)
  sprite_width: { value: 1.4, min: 0.8, max: 2, step: 0.05 }, // world width of a painted unit card      // 0 Beasts (realistic animals), 1 Folk (humans and humanoid races); each player's own view
  move_anim: { value: 0.16, min: 0.05, max: 0.5, step: 0.01 },  // seconds per tile
  hit_anim: { value: 0.45, min: 0.1, max: 1.5, step: 0.05 },
  cam_pitch: { value: 0.62, min: 0.3, max: 1.2, step: 0.01 },   // radians above the horizon
  cam_zoom: { value: 1, min: 0.6, max: 1.8, step: 0.05 },
};
