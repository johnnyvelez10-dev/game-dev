using Tactics.Rules.Data;

namespace Tactics.Rules.Tests.Fixtures;

/// <summary>A data source backed by a dictionary, so tests never touch the disk.</summary>
public sealed class InMemoryDataSource(Dictionary<string, string> files) : IDataSource
{
    public Dictionary<string, string> Files { get; } = files;

    public string ReadText(string relativePath) =>
        Files.TryGetValue(relativePath, out string? text) ? text : throw new FileNotFoundException(relativePath);

    public IEnumerable<string> ListFiles(string relativeFolder, string extension) =>
        Files.Keys.Where(k => k.StartsWith(relativeFolder + "/", StringComparison.Ordinal) && k.EndsWith(extension, StringComparison.Ordinal))
            .Order(StringComparer.Ordinal);
}

/// <summary>Builds a minimal, valid set of data files that tests then break on purpose.</summary>
public static class DataFixtures
{
    public static InMemoryDataSource MinimalValid() => new(new Dictionary<string, string>
    {
        ["races.json"] = """[{ "id": "r1", "name": "Race One", "baseStats": { "hp": 100 } }]""",
        ["jobs.json"] = """
            [
              { "id": "j1", "name": "Job One", "raceId": "r1", "equippableCategories": ["sword"] },
              { "id": "j2", "name": "Job Two", "raceId": "r1", "isAdvanced": true,
                "unlockRequirements": [{ "jobId": "j1", "rank": 2 }], "equippableCategories": ["sword"] }
            ]
            """,
        ["abilities.json"] = """
            [{ "id": "a1", "name": "Ability", "kind": "action", "jobId": "j1", "range": 1, "power": 100,
               "damageType": "physical", "element": "fire", "targets": "enemy", "apToLearn": 100,
               "statusEffects": [{ "statusId": "s1", "chance": 50, "durationTurns": 2 }] }]
            """,
        ["items.json"] = """
            [
              { "id": "i1", "name": "Sword", "slot": "weapon", "category": "sword", "price": 10, "weaponPower": 5, "weaponRange": 1, "teaches": ["a1"] },
              { "id": "c1", "name": "Cure", "slot": "consumable", "category": "consumable", "price": 5 }
            ]
            """,
        ["statuses.json"] = """[{ "id": "s1", "name": "Status", "defaultDurationTurns": 2, "curedBy": ["c1"] }]""",
        ["terrains.json"] = """[{ "id": "t1", "name": "Ground" }, { "id": "t2", "name": "Wall", "passable": false }]""",
        ["rules.json"] = """
            [
              { "id": "e1", "name": "No Fire", "check": { "type": "forbidElement", "value": "fire" } },
              { "id": "e2", "name": "No Back", "check": { "type": "forbidBackAttack", "value": null } }
            ]
            """,
        ["maps/m1.json"] = """
            {
              "id": "m1", "name": "Map", "width": 6, "height": 3,
              "terrainLegend": { "g": "t1", "r": "t2" },
              "terrain": ["gggggg", "ggrrgg", "gggggg"],
              "heights": [[0,0,0,0,0,0],[0,1,2,2,1,0],[0,0,0,0,0,0]],
              "deployZones": {
                "A": [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0]],
                "B": [[0,2],[1,2],[2,2],[3,2],[4,2],[5,2]]
              }
            }
            """,
        ["config/modes.json"] = """[{ "id": "md1", "name": "Mode", "teamSizes": [4, 6], "casual": true, "ranked": true }]""",
        ["config/match.json"] = """
            { "koCountdownTurns": 3, "turnLimitRounds": 30, "draftSeconds": 90, "deploySeconds": 60,
              "turnSeconds": 45, "reconnectSeconds": 120, "bandSize": 10,
              "rulesModeRuleCount": { "min": 1, "max": 2 }, "ruleViolationPenalties": ["skipNextTurn"] }
            """,
        ["config/rating.json"] = """
            { "startingRating": 1000, "provisionalGames": 20, "provisionalKFactor": 40, "kFactor": 20,
              "tiers": [{ "name": "Low", "minRating": 0 }, { "name": "High", "minRating": 1200 }] }
            """,
        ["config/progression.json"] = """{ "jobMaxRank": 3, "jobExpToReachRank": [0, 100, 250] }""",
    });
}
