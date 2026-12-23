namespace Tactics.Rules.Data;

/// <summary>
/// Where game data files come from. Injected so the loader can be tested
/// without touching the disk, and so the client and server can each point it
/// at their own copy of the data folder.
/// </summary>
public interface IDataSource
{
    /// <summary>Reads one file, by path relative to the data root ("/" separators).</summary>
    string ReadText(string relativePath);

    /// <summary>Lists file paths, relative to the data root, in one folder.</summary>
    IEnumerable<string> ListFiles(string relativeFolder, string extension);
}

/// <summary>Reads game data from a folder on disk.</summary>
public sealed class FolderDataSource(string rootPath) : IDataSource
{
    /// <inheritdoc />
    public string ReadText(string relativePath) =>
        File.ReadAllText(Path.Combine(rootPath, relativePath));

    /// <inheritdoc />
    public IEnumerable<string> ListFiles(string relativeFolder, string extension)
    {
        string folder = Path.Combine(rootPath, relativeFolder);
        if (!Directory.Exists(folder))
        {
            return [];
        }

        return Directory.GetFiles(folder, "*" + extension)
            .Select(f => relativeFolder + "/" + Path.GetFileName(f))
            .Order(StringComparer.Ordinal);
    }
}
