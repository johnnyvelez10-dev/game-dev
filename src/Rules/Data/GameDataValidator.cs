namespace Tactics.Rules.Data;

/// <summary>Checks loaded data for broken references and impossible values.</summary>
public static class GameDataValidator
{
    /// <summary>The largest team size any mode may use; every map must deploy this many.</summary>
    public const int MaxTeamSize = 6;

    /// <summary>Returns one message per problem found. An empty list means the data is valid.</summary>
    public static IReadOnlyList<string> Validate(GameData data)
    {
        var errors = new List<string>();
        CheckJobs(data, errors);
        CheckAbilities(data, errors);
        CheckItems(data, errors);
        CheckStatuses(data, errors);
        CheckRules(data, errors);
        CheckModes(data, errors);
        CheckConfig(data, errors);
        foreach (MapDef map in data.Maps.Values)
        {
            CheckMap(data, map, errors);
        }

        return errors;
    }

    private static void CheckJobs(GameData data, List<string> errors)
    {
        foreach (JobDef job in data.Jobs.Values)
        {
            if (!data.Races.ContainsKey(job.RaceId))
            {
                errors.Add($"job '{job.Id}': unknown race '{job.RaceId}'.");
            }

            if (job.IsAdvanced && job.UnlockRequirements.Count == 0)
            {
                errors.Add($"job '{job.Id}': advanced job has no unlock requirements.");
            }

            if (!job.IsAdvanced && job.UnlockRequirements.Count > 0)
            {
                errors.Add($"job '{job.Id}': base job must not have unlock requirements.");
            }

            foreach (JobRequirement req in job.UnlockRequirements)
            {
                if (!data.Jobs.TryGetValue(req.JobId, out JobDef? prereq))
                {
                    errors.Add($"job '{job.Id}': unknown prerequisite job '{req.JobId}'.");
                }
                else if (prereq.RaceId != job.RaceId)
                {
                    errors.Add($"job '{job.Id}': prerequisite '{req.JobId}' belongs to another race.");
                }

                if (req.Rank < 1 || req.Rank > data.Progression.JobMaxRank)
                {
                    errors.Add($"job '{job.Id}': prerequisite rank {req.Rank} is outside 1..{data.Progression.JobMaxRank}.");
                }
            }
        }
    }

    private static void CheckAbilities(GameData data, List<string> errors)
    {
        foreach (AbilityDef ability in data.Abilities.Values)
        {
            if (!data.Jobs.ContainsKey(ability.JobId))
            {
                errors.Add($"ability '{ability.Id}': unknown job '{ability.JobId}'.");
            }

            if (ability.MpCost < 0 || ability.Range < 0 || ability.AreaRadius < 0 ||
                ability.VerticalTolerance < 0 || ability.ChargeTime < 0 || ability.Power < 0)
            {
                errors.Add($"ability '{ability.Id}': numeric fields must not be negative.");
            }

            if (ability.ApToLearn <= 0)
            {
                errors.Add($"ability '{ability.Id}': apToLearn must be positive.");
            }

            foreach (StatusApplication status in ability.StatusEffects)
            {
                if (!data.Statuses.ContainsKey(status.StatusId))
                {
                    errors.Add($"ability '{ability.Id}': unknown status '{status.StatusId}'.");
                }

                if (status.Chance is < 0 or > 100)
                {
                    errors.Add($"ability '{ability.Id}': status chance {status.Chance} is outside 0..100.");
                }
            }

            bool taught = data.Items.Values.Any(i => i.Teaches.Contains(ability.Id));
            if (!taught)
            {
                errors.Add($"ability '{ability.Id}': no item teaches it, so it can never be learned.");
            }
        }
    }

    private static void CheckItems(GameData data, List<string> errors)
    {
        foreach (ItemDef item in data.Items.Values)
        {
            if (item.Price < 0)
            {
                errors.Add($"item '{item.Id}': price must not be negative.");
            }

            if (item.Slot == EquipSlot.Weapon && item.WeaponRange < 1)
            {
                errors.Add($"item '{item.Id}': weapons need a weaponRange of at least 1.");
            }

            if (item.Slot == EquipSlot.Consumable && item.Teaches.Count > 0)
            {
                errors.Add($"item '{item.Id}': consumables cannot teach abilities.");
            }

            if (item.Teaches.Count > 3)
            {
                errors.Add($"item '{item.Id}': teaches {item.Teaches.Count} abilities; the limit is 3.");
            }

            foreach (string abilityId in item.Teaches)
            {
                if (!data.Abilities.ContainsKey(abilityId))
                {
                    errors.Add($"item '{item.Id}': teaches unknown ability '{abilityId}'.");
                }
            }

            bool wearable = item.Slot == EquipSlot.Consumable ||
                data.Jobs.Values.Any(j => j.EquippableCategories.Contains(item.Category));
            if (!wearable)
            {
                errors.Add($"item '{item.Id}': no job can equip category '{item.Category}'.");
            }
        }
    }

    private static void CheckStatuses(GameData data, List<string> errors)
    {
        foreach (StatusDef status in data.Statuses.Values)
        {
            foreach (string itemId in status.CuredBy)
            {
                if (!data.Items.TryGetValue(itemId, out ItemDef? item))
                {
                    errors.Add($"status '{status.Id}': unknown cure item '{itemId}'.");
                }
                else if (item.Slot != EquipSlot.Consumable)
                {
                    errors.Add($"status '{status.Id}': cure '{itemId}' is not a consumable.");
                }
            }
        }
    }

    private static void CheckRules(GameData data, List<string> errors)
    {
        foreach (RuleDef rule in data.Rules.Values)
        {
            if (!RuleDef.KnownCheckTypes.Contains(rule.Check.Type))
            {
                errors.Add($"rule '{rule.Id}': unknown check type '{rule.Check.Type}'.");
                continue;
            }

            bool valueOk = rule.Check.Type switch
            {
                "forbidElement" => Enum.TryParse<Element>(rule.Check.Value, ignoreCase: true, out _),
                "forbidDamageType" => Enum.TryParse<DamageType>(rule.Check.Value, ignoreCase: true, out _),
                _ => rule.Check.Value is null,
            };
            if (!valueOk)
            {
                errors.Add($"rule '{rule.Id}': value '{rule.Check.Value}' does not fit check '{rule.Check.Type}'.");
            }
        }
    }

    private static void CheckModes(GameData data, List<string> errors)
    {
        foreach (ModeDef mode in data.Modes.Values)
        {
            if (mode.TeamSizes.Count == 0 || mode.TeamSizes.Any(s => s < 1 || s > MaxTeamSize))
            {
                errors.Add($"mode '{mode.Id}': team sizes must be within 1..{MaxTeamSize}.");
            }

            if (mode.TeamSizes.Any(s => s > data.Match.BandSize))
            {
                errors.Add($"mode '{mode.Id}': team size is larger than the band size {data.Match.BandSize}.");
            }

            if (!mode.Casual && !mode.Ranked)
            {
                errors.Add($"mode '{mode.Id}': must be casual, ranked, or both.");
            }

            if (mode.UsesRules && mode.Ranked)
            {
                errors.Add($"mode '{mode.Id}': rule modes are never ranked.");
            }
        }
    }

    private static void CheckConfig(GameData data, List<string> errors)
    {
        MatchConfig m = data.Match;
        if (m.KoCountdownTurns < 0 || m.TurnLimitRounds < 1 || m.DraftSeconds < 1 ||
            m.DeploySeconds < 1 || m.TurnSeconds < 1 || m.ReconnectSeconds < 0 || m.BandSize < 1)
        {
            errors.Add("config/match.json: timers and limits must be positive.");
        }

        if (m.RulesModeRuleCount.Min < 1 || m.RulesModeRuleCount.Max < m.RulesModeRuleCount.Min)
        {
            errors.Add("config/match.json: rulesModeRuleCount must have 1 <= min <= max.");
        }

        if (m.RulesModeRuleCount.Max > data.Rules.Count)
        {
            errors.Add("config/match.json: rulesModeRuleCount.max is more than the number of rules.");
        }

        RatingConfig r = data.Rating;
        if (r.Tiers.Count == 0 || r.Tiers[0].MinRating != 0)
        {
            errors.Add("config/rating.json: the first tier must start at 0.");
        }

        for (int i = 1; i < r.Tiers.Count; i++)
        {
            if (r.Tiers[i].MinRating <= r.Tiers[i - 1].MinRating)
            {
                errors.Add("config/rating.json: tiers must be in increasing order of minRating.");
                break;
            }
        }

        ProgressionConfig p = data.Progression;
        if (p.JobExpToReachRank.Count != p.JobMaxRank)
        {
            errors.Add("config/progression.json: jobExpToReachRank needs one entry per rank.");
        }
        else if (p.JobExpToReachRank[0] != 0 ||
                 p.JobExpToReachRank.Zip(p.JobExpToReachRank.Skip(1)).Any(pair => pair.Second <= pair.First))
        {
            errors.Add("config/progression.json: jobExpToReachRank must start at 0 and increase.");
        }
    }

    private static void CheckMap(GameData data, MapDef map, List<string> errors)
    {
        string where = $"map '{map.Id}'";
        if (map.Width < 1 || map.Height < 1)
        {
            errors.Add($"{where}: width and height must be positive.");
            return;
        }

        if (map.Terrain.Count != map.Height || map.Terrain.Any(row => row.Length != map.Width))
        {
            errors.Add($"{where}: terrain must be {map.Height} rows of {map.Width} characters.");
            return;
        }

        if (map.Heights.Count != map.Height || map.Heights.Any(row => row.Count != map.Width))
        {
            errors.Add($"{where}: heights must be {map.Height} rows of {map.Width} numbers.");
            return;
        }

        foreach ((string code, string terrainId) in map.TerrainLegend)
        {
            if (code.Length != 1)
            {
                errors.Add($"{where}: legend code '{code}' must be one character.");
            }

            if (!data.Terrains.ContainsKey(terrainId))
            {
                errors.Add($"{where}: legend uses unknown terrain '{terrainId}'.");
            }
        }

        for (int y = 0; y < map.Height; y++)
        {
            for (int x = 0; x < map.Width; x++)
            {
                if (!map.TerrainLegend.ContainsKey(map.Terrain[y][x].ToString()))
                {
                    errors.Add($"{where}: tile ({x},{y}) uses code '{map.Terrain[y][x]}' missing from the legend.");
                }

                if (map.Heights[y][x] < 0)
                {
                    errors.Add($"{where}: tile ({x},{y}) has a negative height.");
                }
            }
        }

        foreach (string side in new[] { "A", "B" })
        {
            if (!map.DeployZones.TryGetValue(side, out IReadOnlyList<IReadOnlyList<int>>? tiles))
            {
                errors.Add($"{where}: missing deploy zone '{side}'.");
                continue;
            }

            var distinct = new HashSet<(int, int)>();
            foreach (IReadOnlyList<int> tile in tiles)
            {
                if (tile.Count != 2 || tile[0] < 0 || tile[0] >= map.Width || tile[1] < 0 || tile[1] >= map.Height)
                {
                    errors.Add($"{where}: deploy zone '{side}' has an out-of-bounds tile.");
                    continue;
                }

                distinct.Add((tile[0], tile[1]));
                string code = map.Terrain[tile[1]][tile[0]].ToString();
                if (map.TerrainLegend.TryGetValue(code, out string? terrainId) &&
                    data.Terrains.TryGetValue(terrainId, out TerrainDef? terrain) && !terrain.Passable)
                {
                    errors.Add($"{where}: deploy tile ({tile[0]},{tile[1]}) is impassable.");
                }
            }

            if (distinct.Count < MaxTeamSize)
            {
                errors.Add($"{where}: deploy zone '{side}' has {distinct.Count} tiles; it needs at least {MaxTeamSize}.");
            }
        }

        if (map.DeployZones.TryGetValue("A", out var a) && map.DeployZones.TryGetValue("B", out var b) &&
            a.Any(t => b.Any(u => t.SequenceEqual(u))))
        {
            errors.Add($"{where}: deploy zones A and B overlap.");
        }
    }
}
