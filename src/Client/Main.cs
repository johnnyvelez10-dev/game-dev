using System.Linq;
using System.Text;
using Godot;
using Tactics.Rules.Data;
using Tactics.Rules.Random;

namespace Tactics.Client;

/// <summary>
/// Phase 0 boot scene: proves the client can load and validate the shared game
/// data through the Rules library, and draws the first map as placeholder tiles.
/// </summary>
public partial class Main : Node2D
{
    /// <summary>Seed used for the on-screen RNG check.</summary>
    private const ulong DemoSeed = 42;

    /// <inheritdoc />
    public override void _Ready()
    {
        var status = GetNode<Label>("Status");
        string dataPath = DataPaths.Resolve();
        var text = new StringBuilder();
        text.AppendLine("Phase 0: data pipeline check");
        text.AppendLine($"Data folder: {dataPath}");
        text.AppendLine();

        try
        {
            GameData data = GameDataLoader.Load(new FolderDataSource(dataPath));
            var errors = GameDataValidator.Validate(data);

            text.AppendLine($"Races: {data.Races.Count}   Jobs: {data.Jobs.Count}");
            text.AppendLine($"Abilities: {data.Abilities.Count}   Items: {data.Items.Count}");
            text.AppendLine($"Statuses: {data.Statuses.Count}   Terrains: {data.Terrains.Count}");
            text.AppendLine($"Maps: {data.Maps.Count}   Edicts: {data.Rules.Count}   Modes: {data.Modes.Count}");
            text.AppendLine();
            text.AppendLine(errors.Count == 0 ? "Validation: OK" : $"Validation: {errors.Count} error(s)");
            foreach (string error in errors.Take(8))
            {
                text.AppendLine("  - " + error);
            }

            var rng = new Pcg32(DemoSeed);
            string rolls = string.Join(" ", Enumerable.Range(0, 8).Select(_ => rng.NextInt(1, 100)));
            text.AppendLine();
            text.AppendLine($"Seeded RNG (seed {DemoSeed}): {rolls}");

            MapDef map = data.Maps.Values.First();
            text.AppendLine();
            text.AppendLine($"Map: {map.Name} ({map.Width}x{map.Height})");
            text.AppendLine("Violet = side A deploy, red = side B deploy");
            GetNode<MapPreview>("MapPreview").Show(map, data);
        }
        catch (GameDataException e)
        {
            text.AppendLine("Data failed to load:");
            text.AppendLine(e.Message);
        }

        status.Text = text.ToString();
        GD.Print(status.Text);
        CaptureScreenshotIfRequested();
    }

    /// <summary>
    /// Dev tool: run with <c>-- --screenshot=path.png</c> to save one frame and quit.
    /// Used to capture QA evidence without opening a window by hand.
    /// </summary>
    private async void CaptureScreenshotIfRequested()
    {
        string? arg = OS.GetCmdlineUserArgs().FirstOrDefault(a => a.StartsWith("--screenshot="));
        if (arg is null)
        {
            return;
        }

        for (int i = 0; i < 3; i++)
        {
            await ToSignal(GetTree(), SceneTree.SignalName.ProcessFrame);
        }

        string path = arg["--screenshot=".Length..];
        Error result = GetViewport().GetTexture().GetImage().SavePng(path);
        GD.Print($"Screenshot {path}: {result}");
        GetTree().Quit();
    }
}
