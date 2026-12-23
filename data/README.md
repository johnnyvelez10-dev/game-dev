# Game data

All game content and tuning lives here as JSON. Balancing never needs a code
change. The C# types in `src/Rules/Data/` are the format definition; field names
are the camelCase form of the C# property names, and enum values are camelCase
strings (`"fire"`, `"physical"`, `"weapon"`). `//` comments and trailing commas are allowed.

| File | Contents | C# type |
|---|---|---|
| `races.json` | Races and base stats | `RaceDef` |
| `jobs.json` | Jobs, unlock requirements (job + rank), stat modifiers, equippable categories | `JobDef` |
| `abilities.json` | Action, reaction and support abilities | `AbilityDef` |
| `items.json` | Equipment (which abilities each teaches, max 3) and consumables | `ItemDef` |
| `statuses.json` | Status effects and the consumables that cure them | `StatusDef` |
| `terrains.json` | Terrain types: passable, move cost, damage per turn | `TerrainDef` |
| `rules.json` | Edict Mode rules (`check.type` must be one the engine knows) | `RuleDef` |
| `maps/*.json` | One file per map: legend, terrain rows, heights `[y][x]`, deploy zones `[x, y]` | `MapDef` |
| `config/match.json` | Timers, KO countdown, turn limit, Edict penalties | `MatchConfig` |
| `config/modes.json` | Game modes and team sizes | `ModeDef` |
| `config/rating.json` | Elo settings and rank tiers | `RatingConfig` |
| `config/progression.json` | Job ranks and EXP thresholds, ability slots | `ProgressionConfig` |

## Checking your edits

```bash
dotnet test TacticsGame.sln
```

The `ShippedDataTests` test loads this folder and runs `GameDataValidator`, which
reports broken references (unknown race, ability no item teaches, cure that isn't
a consumable), bad map shapes, deploy zones smaller than 6 tiles, and invalid
config. CI runs it on every push.

Sample content (2 races, 4 jobs, 1 map) is Phase 0/1 placeholder; names are original
and provisional.
