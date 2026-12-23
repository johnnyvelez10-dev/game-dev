namespace Tactics.Rules.Data;

/// <summary>
/// A full or partial set of unit stats. Used for race base stats, job modifiers
/// and equipment bonuses; omitted JSON fields are 0.
/// </summary>
public sealed record StatBlock
{
    /// <summary>Hit points.</summary>
    public int Hp { get; init; }
    /// <summary>Magic points.</summary>
    public int Mp { get; init; }
    /// <summary>Physical power.</summary>
    public int Attack { get; init; }
    /// <summary>Physical damage reduction.</summary>
    public int Defense { get; init; }
    /// <summary>Magical power.</summary>
    public int Magic { get; init; }
    /// <summary>Magical damage reduction.</summary>
    public int Resistance { get; init; }
    /// <summary>Turn-gauge fill rate.</summary>
    public int Speed { get; init; }
    /// <summary>Tiles a unit may move per turn.</summary>
    public int Move { get; init; }
    /// <summary>Height difference a unit may climb or drop.</summary>
    public int Jump { get; init; }
    /// <summary>Chance-to-avoid bonus, in percent.</summary>
    public int Evade { get; init; }
}

/// <summary>A playable race.</summary>
public sealed record RaceDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>Design role (Balanced, Strong, Agile, Scholarly, Small).</summary>
    public string Role { get; init; } = "";
    /// <summary>Flavor text.</summary>
    public string Description { get; init; } = "";
    /// <summary>Stats before job and equipment.</summary>
    public StatBlock BaseStats { get; init; } = new();
}

/// <summary>A requirement to unlock an advanced job.</summary>
/// <param name="JobId">Prerequisite job.</param>
/// <param name="Rank">Job rank needed in that job.</param>
public sealed record JobRequirement(string JobId, int Rank);

/// <summary>A job a unit of one race can take.</summary>
public sealed record JobDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>The race that can take this job.</summary>
    public required string RaceId { get; init; }
    /// <summary>True when the job must be unlocked.</summary>
    public bool IsAdvanced { get; init; }
    /// <summary>Job ranks needed to unlock this job. Empty for base jobs.</summary>
    public IReadOnlyList<JobRequirement> UnlockRequirements { get; init; } = [];
    /// <summary>Flat stat changes while in this job.</summary>
    public StatBlock StatModifiers { get; init; } = new();
    /// <summary>Item categories this job can equip.</summary>
    public IReadOnlyList<string> EquippableCategories { get; init; } = [];
}

/// <summary>A status applied by an ability.</summary>
/// <param name="StatusId">Status to apply.</param>
/// <param name="Chance">Chance to apply, in percent.</param>
/// <param name="DurationTurns">How many of the target's turns it lasts.</param>
public sealed record StatusApplication(string StatusId, int Chance, int DurationTurns);

/// <summary>An action, reaction or support ability.</summary>
public sealed record AbilityDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>Which slot the ability uses.</summary>
    public AbilityKind Kind { get; init; }
    /// <summary>The job whose ability set contains this ability.</summary>
    public required string JobId { get; init; }
    /// <summary>Flavor and rules text.</summary>
    public string Description { get; init; } = "";
    /// <summary>MP spent on use.</summary>
    public int MpCost { get; init; }
    /// <summary>Horizontal range in tiles; 0 means self-centred.</summary>
    public int Range { get; init; }
    /// <summary>Area radius in tiles; 0 means a single tile.</summary>
    public int AreaRadius { get; init; }
    /// <summary>Largest height difference the ability can reach.</summary>
    public int VerticalTolerance { get; init; }
    /// <summary>Charge-time ticks before it resolves; 0 means instant.</summary>
    public int ChargeTime { get; init; }
    /// <summary>Power, as a percentage of the base formula.</summary>
    public int Power { get; init; }
    /// <summary>How power is applied.</summary>
    public DamageType DamageType { get; init; }
    /// <summary>Element.</summary>
    public Element Element { get; init; }
    /// <summary>Who it may target.</summary>
    public TargetType Targets { get; init; }
    /// <summary>Statuses the ability may apply.</summary>
    public IReadOnlyList<StatusApplication> StatusEffects { get; init; } = [];
    /// <summary>AP needed to learn it permanently from equipment.</summary>
    public int ApToLearn { get; init; }
}

/// <summary>An equipment piece or consumable.</summary>
public sealed record ItemDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>Flavor text.</summary>
    public string Description { get; init; } = "";
    /// <summary>Slot the item occupies.</summary>
    public EquipSlot Slot { get; init; }
    /// <summary>Category checked against <see cref="JobDef.EquippableCategories"/>.</summary>
    public required string Category { get; init; }
    /// <summary>Shop price in gold.</summary>
    public int Price { get; init; }
    /// <summary>Weapon power; 0 for non-weapons.</summary>
    public int WeaponPower { get; init; }
    /// <summary>Basic-attack range; 0 for non-weapons.</summary>
    public int WeaponRange { get; init; }
    /// <summary>Weapon element.</summary>
    public Element Element { get; init; }
    /// <summary>Stat bonuses while equipped.</summary>
    public StatBlock StatBonuses { get; init; } = new();
    /// <summary>Abilities learned by earning AP while wearing this item.</summary>
    public IReadOnlyList<string> Teaches { get; init; } = [];
}

/// <summary>A status effect.</summary>
public sealed record StatusDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>Rules text.</summary>
    public string Description { get; init; } = "";
    /// <summary>Default duration in the affected unit's turns.</summary>
    public int DefaultDurationTurns { get; init; }
    /// <summary>Item ids that cure it.</summary>
    public IReadOnlyList<string> CuredBy { get; init; } = [];
}

/// <summary>A terrain type a map tile can have.</summary>
public sealed record TerrainDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>False for obstacles.</summary>
    public bool Passable { get; init; } = true;
    /// <summary>Move points spent entering the tile.</summary>
    public int MoveCost { get; init; } = 1;
    /// <summary>Max-HP percentage lost when ending a turn here.</summary>
    public int DamagePercentPerTurn { get; init; }
}

/// <summary>A battle map.</summary>
public sealed record MapDef
{
    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>Tiles along x.</summary>
    public int Width { get; init; }
    /// <summary>Tiles along y.</summary>
    public int Height { get; init; }
    /// <summary>One-character code to terrain id.</summary>
    public IReadOnlyDictionary<string, string> TerrainLegend { get; init; } = new Dictionary<string, string>();
    /// <summary>One string per row (y); one legend character per tile (x).</summary>
    public IReadOnlyList<string> Terrain { get; init; } = [];
    /// <summary>Tile heights, indexed [y][x].</summary>
    public IReadOnlyList<IReadOnlyList<int>> Heights { get; init; } = [];
    /// <summary>Deployment tiles per side ("A", "B"), each as [x, y].</summary>
    public IReadOnlyDictionary<string, IReadOnlyList<IReadOnlyList<int>>> DeployZones { get; init; } =
        new Dictionary<string, IReadOnlyList<IReadOnlyList<int>>>();
}

/// <summary>What an Edict Mode rule forbids.</summary>
/// <param name="Type">Check type; see <see cref="RuleDef.KnownCheckTypes"/>.</param>
/// <param name="Value">Check parameter, such as an element or damage type.</param>
public sealed record RuleCheck(string Type, string? Value);

/// <summary>An Edict Mode rule.</summary>
public sealed record RuleDef
{
    /// <summary>Check types the rules engine understands.</summary>
    public static readonly IReadOnlySet<string> KnownCheckTypes = new HashSet<string>
    {
        "forbidElement", "forbidDamageType", "forbidBackAttack", "forbidItems",
    };

    /// <summary>Unique id.</summary>
    public required string Id { get; init; }
    /// <summary>Display name.</summary>
    public required string Name { get; init; }
    /// <summary>Text shown to both players.</summary>
    public string Description { get; init; } = "";
    /// <summary>What the rule forbids.</summary>
    public required RuleCheck Check { get; init; }
}
