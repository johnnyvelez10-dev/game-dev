using Tactics.Rules.Data;
using Tactics.Rules.Tests.Fixtures;

namespace Tactics.Rules.Tests.Data;

public class GameDataValidatorTests
{
    private static IReadOnlyList<string> ValidateWith(string path, Func<string, string> edit)
    {
        InMemoryDataSource source = DataFixtures.MinimalValid();
        source.Files[path] = edit(source.Files[path]);
        return GameDataValidator.Validate(GameDataLoader.Load(source));
    }

    [Fact]
    public void minimal_fixture_is_valid()
    {
        IReadOnlyList<string> errors = GameDataValidator.Validate(GameDataLoader.Load(DataFixtures.MinimalValid()));

        Assert.Empty(errors);
    }

    [Fact]
    public void job_with_unknown_race_is_reported()
    {
        var errors = ValidateWith("jobs.json", s => s.Replace("\"raceId\": \"r1\", \"equippableCategories\"", "\"raceId\": \"nope\", \"equippableCategories\""));

        Assert.Contains(errors, e => e.Contains("unknown race 'nope'"));
    }

    [Fact]
    public void prerequisite_rank_above_max_is_reported()
    {
        var errors = ValidateWith("jobs.json", s => s.Replace("\"rank\": 2", "\"rank\": 9"));

        Assert.Contains(errors, e => e.Contains("prerequisite rank 9"));
    }

    [Fact]
    public void ability_no_item_teaches_is_reported()
    {
        var errors = ValidateWith("items.json", s => s.Replace("\"teaches\": [\"a1\"]", "\"teaches\": []"));

        Assert.Contains(errors, e => e.Contains("ability 'a1': no item teaches it"));
    }

    [Fact]
    public void item_teaching_more_than_three_is_reported()
    {
        var errors = ValidateWith("items.json", s => s.Replace("\"teaches\": [\"a1\"]", "\"teaches\": [\"a1\",\"a1\",\"a1\",\"a1\"]"));

        Assert.Contains(errors, e => e.Contains("the limit is 3"));
    }

    [Fact]
    public void status_cured_by_equipment_is_reported()
    {
        var errors = ValidateWith("statuses.json", s => s.Replace("\"c1\"", "\"i1\""));

        Assert.Contains(errors, e => e.Contains("is not a consumable"));
    }

    [Fact]
    public void rule_with_unknown_check_is_reported()
    {
        var errors = ValidateWith("rules.json", s => s.Replace("forbidBackAttack", "forbidFun"));

        Assert.Contains(errors, e => e.Contains("unknown check type 'forbidFun'"));
    }

    [Fact]
    public void rule_with_wrong_value_is_reported()
    {
        var errors = ValidateWith("rules.json", s => s.Replace("\"value\": \"fire\"", "\"value\": \"lava\""));

        Assert.Contains(errors, e => e.Contains("does not fit check 'forbidElement'"));
    }

    [Fact]
    public void ranked_rule_mode_is_reported()
    {
        var errors = ValidateWith("config/modes.json", s => s.Replace("\"ranked\": true", "\"ranked\": true, \"usesRules\": true"));

        Assert.Contains(errors, e => e.Contains("never ranked"));
    }

    [Fact]
    public void map_row_of_wrong_width_is_reported()
    {
        var errors = ValidateWith("maps/m1.json", s => s.Replace("\"ggrrgg\"", "\"ggrrg\""));

        Assert.Contains(errors, e => e.Contains("terrain must be 3 rows of 6 characters"));
    }

    [Fact]
    public void deploy_zone_smaller_than_max_team_is_reported()
    {
        var errors = ValidateWith("maps/m1.json", s => s.Replace("[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0]]", "[[0,0],[1,0],[2,0],[3,0],[4,0]]"));

        Assert.Contains(errors, e => e.Contains("deploy zone 'A' has 5 tiles"));
    }

    [Fact]
    public void deploy_tile_on_obstacle_is_reported()
    {
        var errors = ValidateWith("maps/m1.json", s => s.Replace("[5,0]]", "[2,1]]"));

        Assert.Contains(errors, e => e.Contains("deploy tile (2,1) is impassable"));
    }

    [Fact]
    public void decreasing_rank_exp_is_reported()
    {
        var errors = ValidateWith("config/progression.json", s => s.Replace("[0, 100, 250]", "[0, 300, 250]"));

        Assert.Contains(errors, e => e.Contains("must start at 0 and increase"));
    }
}
