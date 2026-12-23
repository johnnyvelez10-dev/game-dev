namespace Tactics.Rules.Data;

/// <summary>An inclusive integer range.</summary>
/// <param name="Min">Smallest value.</param>
/// <param name="Max">Largest value.</param>
public sealed record IntRange(int Min, int Max);

/// <summary>Match timers and limits (data/config/match.json).</summary>
public sealed record MatchConfig
{
    /// <summary>Turns a KO'd unit can be revived before it is removed.</summary>
    public int KoCountdownTurns { get; init; }
    /// <summary>Rounds before the HP-percentage tiebreaker decides the match.</summary>
    public int TurnLimitRounds { get; init; }
    /// <summary>Blind draft timer.</summary>
    public int DraftSeconds { get; init; }
    /// <summary>Blind deployment timer.</summary>
    public int DeploySeconds { get; init; }
    /// <summary>Per-turn timer; the unit waits when it expires.</summary>
    public int TurnSeconds { get; init; }
    /// <summary>Reconnect window before a disconnect counts as a loss.</summary>
    public int ReconnectSeconds { get; init; }
    /// <summary>Units in a saved band.</summary>
    public int BandSize { get; init; }
    /// <summary>How many rules Edict Mode draws.</summary>
    public IntRange RulesModeRuleCount { get; init; } = new(1, 2);
    /// <summary>Penalty for each successive violation by the same unit.</summary>
    public IReadOnlyList<string> RuleViolationPenalties { get; init; } = [];
}

/// <summary>A game mode (data/config/modes.json).</summary>
public sealed record ModeDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>Allowed units per side.</summary>
    public IReadOnlyList<int> TeamSizes { get; init; } = [];
    /// <summary>Playable unranked.</summary>
    public bool Casual { get; init; }
    /// <summary>Playable ranked.</summary>
    public bool Ranked { get; init; }
    /// <summary>Draws Edict Mode rules.</summary>
    public bool UsesRules { get; init; }
}

/// <summary>A visible rank tier.</summary>
/// <param name="Name">Tier name.</param>
/// <param name="MinRating">Lowest Elo in the tier.</param>
public sealed record RankTier(string Name, int MinRating);

/// <summary>Elo settings (data/config/rating.json).</summary>
public sealed record RatingConfig
{
    /// <summary>Rating of a new player.</summary>
    public int StartingRating { get; init; }
    /// <summary>Games that use the provisional K-factor.</summary>
    public int ProvisionalGames { get; init; }
    /// <summary>K-factor while provisional.</summary>
    public int ProvisionalKFactor { get; init; }
    /// <summary>K-factor afterwards.</summary>
    public int KFactor { get; init; }
    /// <summary>Tiers, lowest first.</summary>
    public IReadOnlyList<RankTier> Tiers { get; init; } = [];
}

/// <summary>Ability slots a unit has.</summary>
public sealed record AbilitySlots
{
    /// <summary>Primary action sets (the current job's).</summary>
    public int Primary { get; init; }
    /// <summary>Secondary action sets (any learned job of the race).</summary>
    public int Secondary { get; init; }
    /// <summary>Reaction abilities.</summary>
    public int Reaction { get; init; }
    /// <summary>Support abilities.</summary>
    public int Support { get; init; }
}

/// <summary>Job ranks and slots (data/config/progression.json).</summary>
public sealed record ProgressionConfig
{
    /// <summary>Highest job rank.</summary>
    public int JobMaxRank { get; init; }
    /// <summary>Total job EXP to reach rank i+1 (index 0 is rank 1, always 0).</summary>
    public IReadOnlyList<int> JobExpToReachRank { get; init; } = [];
    /// <summary>Ability slots.</summary>
    public AbilitySlots AbilitySlots { get; init; } = new();
}
