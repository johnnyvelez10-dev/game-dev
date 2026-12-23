namespace Tactics.Rules.Data;

/// <summary>All game content and configuration, loaded from the data folder.</summary>
public sealed class GameData
{
    /// <summary>Races by id.</summary>
    public required IReadOnlyDictionary<string, RaceDef> Races { get; init; }
    /// <summary>Jobs by id.</summary>
    public required IReadOnlyDictionary<string, JobDef> Jobs { get; init; }
    /// <summary>Abilities by id.</summary>
    public required IReadOnlyDictionary<string, AbilityDef> Abilities { get; init; }
    /// <summary>Items by id.</summary>
    public required IReadOnlyDictionary<string, ItemDef> Items { get; init; }
    /// <summary>Statuses by id.</summary>
    public required IReadOnlyDictionary<string, StatusDef> Statuses { get; init; }
    /// <summary>Terrains by id.</summary>
    public required IReadOnlyDictionary<string, TerrainDef> Terrains { get; init; }
    /// <summary>Edict Mode rules by id.</summary>
    public required IReadOnlyDictionary<string, RuleDef> Rules { get; init; }
    /// <summary>Maps by id.</summary>
    public required IReadOnlyDictionary<string, MapDef> Maps { get; init; }
    /// <summary>Game modes by id.</summary>
    public required IReadOnlyDictionary<string, ModeDef> Modes { get; init; }
    /// <summary>Match timers and limits.</summary>
    public required MatchConfig Match { get; init; }
    /// <summary>Elo settings.</summary>
    public required RatingConfig Rating { get; init; }
    /// <summary>Job rank and slot settings.</summary>
    public required ProgressionConfig Progression { get; init; }
}
