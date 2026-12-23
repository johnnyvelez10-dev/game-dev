using Tactics.Rules.Data;

namespace Tactics.Rules.Tests.Data;

/// <summary>
/// Checks the real data folder that ships with the game. This is the one test
/// that reads files: it is the gate that stops a balance edit with a typo from
/// reaching a build.
/// </summary>
public class ShippedDataTests
{
    private static string FindDataFolder()
    {
        DirectoryInfo? dir = new(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "TacticsGame.sln")))
        {
            dir = dir.Parent;
        }

        return dir is null
            ? throw new DirectoryNotFoundException("Could not find the repo root (TacticsGame.sln).")
            : Path.Combine(dir.FullName, "data");
    }

    [Fact]
    public void shipped_data_loads_and_validates()
    {
        GameData data = GameDataLoader.Load(new FolderDataSource(FindDataFolder()));

        IReadOnlyList<string> errors = GameDataValidator.Validate(data);

        Assert.True(errors.Count == 0, "Data errors:\n" + string.Join("\n", errors));
        Assert.NotEmpty(data.Maps);
    }
}
