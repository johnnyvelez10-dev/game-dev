using Tactics.Rules.Data;
using Tactics.Rules.Tests.Fixtures;

namespace Tactics.Rules.Tests.Data;

public class GameDataLoaderTests
{
    [Fact]
    public void loads_every_file_type()
    {
        GameData data = GameDataLoader.Load(DataFixtures.MinimalValid());

        Assert.Single(data.Races);
        Assert.Equal(2, data.Jobs.Count);
        Assert.Equal(Element.Fire, data.Abilities["a1"].Element);
        Assert.Equal(EquipSlot.Consumable, data.Items["c1"].Slot);
        Assert.False(data.Terrains["t2"].Passable);
        Assert.Equal(6, data.Maps["m1"].Width);
        Assert.Equal(3, data.Match.KoCountdownTurns);
        Assert.Equal(40, data.Rating.ProvisionalKFactor);
        Assert.Equal(3, data.Progression.JobMaxRank);
    }

    [Fact]
    public void omitted_stats_default_to_zero()
    {
        GameData data = GameDataLoader.Load(DataFixtures.MinimalValid());

        Assert.Equal(100, data.Races["r1"].BaseStats.Hp);
        Assert.Equal(0, data.Races["r1"].BaseStats.Speed);
    }

    [Fact]
    public void duplicate_id_is_rejected()
    {
        InMemoryDataSource source = DataFixtures.MinimalValid();
        source.Files["races.json"] = """[{ "id": "r1", "name": "A" }, { "id": "r1", "name": "B" }]""";

        var error = Assert.Throws<GameDataException>(() => GameDataLoader.Load(source));
        Assert.Contains("duplicate id 'r1'", error.Message);
    }

    [Fact]
    public void malformed_json_names_the_file()
    {
        InMemoryDataSource source = DataFixtures.MinimalValid();
        source.Files["jobs.json"] = "[{ broken";

        var error = Assert.Throws<GameDataException>(() => GameDataLoader.Load(source));
        Assert.StartsWith("jobs.json:", error.Message);
    }

    [Fact]
    public void unknown_enum_value_is_rejected()
    {
        InMemoryDataSource source = DataFixtures.MinimalValid();
        source.Files["abilities.json"] = source.Files["abilities.json"].Replace("\"fire\"", "\"plasma\"");

        Assert.Throws<GameDataException>(() => GameDataLoader.Load(source));
    }

    [Fact]
    public void missing_file_is_reported()
    {
        InMemoryDataSource source = DataFixtures.MinimalValid();
        source.Files.Remove("config/rating.json");

        var error = Assert.Throws<GameDataException>(() => GameDataLoader.Load(source));
        Assert.StartsWith("config/rating.json: cannot read file", error.Message);
    }
}
