using System.IO;
using Godot;

namespace Tactics.Client;

/// <summary>Finds the game data folder for the running build.</summary>
public static class DataPaths
{
    /// <summary>
    /// In the editor and in development runs the data lives at the repo root,
    /// two folders above this Godot project. Exported builds will ship it next to
    /// the executable (set up in Phase 1).
    /// </summary>
    public static string Resolve()
    {
        string besideExe = Path.Combine(Path.GetDirectoryName(OS.GetExecutablePath()) ?? ".", "data");
        if (!OS.HasFeature("editor") && Directory.Exists(besideExe))
        {
            return besideExe;
        }

        string projectRoot = ProjectSettings.GlobalizePath("res://");
        return Path.GetFullPath(Path.Combine(projectRoot, "..", "..", "data"));
    }
}
