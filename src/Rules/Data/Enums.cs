namespace Tactics.Rules.Data;

/// <summary>Elemental affinity of an ability or weapon.</summary>
public enum Element
{
    /// <summary>No element.</summary>
    None,
    /// <summary>Fire.</summary>
    Fire,
    /// <summary>Ice.</summary>
    Ice,
    /// <summary>Lightning.</summary>
    Lightning,
    /// <summary>Earth.</summary>
    Earth,
    /// <summary>Water.</summary>
    Water,
    /// <summary>Wind.</summary>
    Wind,
    /// <summary>Holy.</summary>
    Holy,
    /// <summary>Dark.</summary>
    Dark,
}

/// <summary>Which ability slot an ability fills.</summary>
public enum AbilityKind
{
    /// <summary>Used on the unit's turn (primary or secondary set).</summary>
    Action,
    /// <summary>Triggers automatically in response to an event.</summary>
    Reaction,
    /// <summary>Passive effect while equipped.</summary>
    Support,
}

/// <summary>How an ability's power is applied.</summary>
public enum DamageType
{
    /// <summary>No damage or healing (pure status or passive).</summary>
    None,
    /// <summary>Uses Attack against Defense.</summary>
    Physical,
    /// <summary>Uses Magic against Resistance.</summary>
    Magical,
    /// <summary>Restores HP.</summary>
    Heal,
}

/// <summary>Who an ability may target.</summary>
public enum TargetType
{
    /// <summary>Only opposing units.</summary>
    Enemy,
    /// <summary>Only friendly units.</summary>
    Ally,
    /// <summary>Any unit.</summary>
    Any,
    /// <summary>The user only.</summary>
    Self,
}

/// <summary>Equipment slot.</summary>
public enum EquipSlot
{
    /// <summary>Main weapon.</summary>
    Weapon,
    /// <summary>Shield or off-hand.</summary>
    Offhand,
    /// <summary>Head.</summary>
    Head,
    /// <summary>Body.</summary>
    Body,
    /// <summary>Accessory.</summary>
    Accessory,
    /// <summary>Not worn: a usable item carried into battle.</summary>
    Consumable,
}
