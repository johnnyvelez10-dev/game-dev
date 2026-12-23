using System.Text.Json;
using System.Text.Json.Serialization;

namespace Tactics.Rules.Data;

/// <summary>Raised when a data file is missing or cannot be parsed.</summary>
public sealed class GameDataException(string message, Exception? inner = null) : Exception(message, inner);

/// <summary>Loads the data folder into a <see cref="GameData"/>.</summary>
/// <remarks>
/// Loading only parses. Call <see cref="GameDataValidator.Validate"/> afterwards
/// to check cross-references and map shapes.
/// </remarks>
public static class GameDataLoader
{
    /// <summary>JSON settings shared by every data file.</summary>
    public static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false) },
    };

    /// <summary>Loads every data file from <paramref name="source"/>.</summary>
    /// <exception cref="GameDataException">A file is missing, malformed, or has a duplicate id.</exception>
    public static GameData Load(IDataSource source)
    {
        return new GameData
        {
            Races = LoadList<RaceDef>(source, "races.json", r => r.Id),
            Jobs = LoadList<JobDef>(source, "jobs.json", j => j.Id),
            Abilities = LoadList<AbilityDef>(source, "abilities.json", a => a.Id),
            Items = LoadList<ItemDef>(source, "items.json", i => i.Id),
            Statuses = LoadList<StatusDef>(source, "statuses.json", s => s.Id),
            Terrains = LoadList<TerrainDef>(source, "terrains.json", t => t.Id),
            Rules = LoadList<RuleDef>(source, "rules.json", r => r.Id),
            Maps = LoadMaps(source),
            Modes = LoadList<ModeDef>(source, "config/modes.json", m => m.Id),
            Match = Parse<MatchConfig>(source, "config/match.json"),
            Rating = Parse<RatingConfig>(source, "config/rating.json"),
            Progression = Parse<ProgressionConfig>(source, "config/progression.json"),
        };
    }

    private static Dictionary<string, MapDef> LoadMaps(IDataSource source)
    {
        var maps = new Dictionary<string, MapDef>(StringComparer.Ordinal);
        foreach (string path in source.ListFiles("maps", ".json"))
        {
            MapDef map = Parse<MapDef>(source, path);
            if (!maps.TryAdd(map.Id, map))
            {
                throw new GameDataException($"{path}: duplicate map id '{map.Id}'.");
            }
        }

        return maps;
    }

    private static Dictionary<string, T> LoadList<T>(IDataSource source, string path, Func<T, string> idOf)
    {
        var result = new Dictionary<string, T>(StringComparer.Ordinal);
        foreach (T entry in Parse<List<T>>(source, path))
        {
            if (!result.TryAdd(idOf(entry), entry))
            {
                throw new GameDataException($"{path}: duplicate id '{idOf(entry)}'.");
            }
        }

        return result;
    }

    private static T Parse<T>(IDataSource source, string path)
    {
        string text;
        try
        {
            text = source.ReadText(path);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException)
        {
            throw new GameDataException($"{path}: cannot read file ({e.Message}).", e);
        }

        try
        {
            return JsonSerializer.Deserialize<T>(text, JsonOptions)
                ?? throw new GameDataException($"{path}: file is empty or null.");
        }
        catch (JsonException e)
        {
            throw new GameDataException($"{path}: {e.Message}", e);
        }
    }
}
