namespace Tactics.Rules.Random;

/// <summary>
/// Deterministic pseudo-random number generator (PCG32, XSH-RR variant).
/// </summary>
/// <remarks>
/// Every random outcome in a match (hit rolls, crits, status procs, auto-picks)
/// draws from one <see cref="Pcg32"/> seeded per match. The algorithm is written
/// out here rather than using <see cref="System.Random"/> so its output can never
/// change with a .NET upgrade: the same seed and the same moves must give the same
/// match forever, which is what replays and the server-authority model rely on.
/// See docs/architecture/adr-0002-server-authority.md.
/// </remarks>
public sealed class Pcg32
{
    private const ulong Multiplier = 6364136223846793005UL;

    private ulong _state;
    private readonly ulong _increment;

    /// <summary>Creates a generator from a seed and an optional stream id.</summary>
    /// <param name="seed">The match seed.</param>
    /// <param name="stream">Selects an independent sequence for the same seed.</param>
    public Pcg32(ulong seed, ulong stream = 54UL)
    {
        _increment = (stream << 1) | 1UL;
        _state = 0UL;
        NextUInt();
        _state += seed;
        NextUInt();
    }

    private Pcg32(ulong state, ulong increment, bool _)
    {
        _state = state;
        _increment = increment;
    }

    /// <summary>The generator's full state, for saving into a match snapshot.</summary>
    public Pcg32State State => new(_state, _increment);

    /// <summary>Recreates a generator exactly where <paramref name="state"/> left off.</summary>
    public static Pcg32 FromState(Pcg32State state)
    {
        if ((state.Increment & 1UL) == 0UL)
        {
            throw new ArgumentException("A PCG32 increment is always odd.", nameof(state));
        }

        return new Pcg32(state.State, state.Increment, true);
    }

    /// <summary>Returns the next 32-bit value.</summary>
    public uint NextUInt()
    {
        ulong old = _state;
        _state = unchecked(old * Multiplier + _increment);
        uint xorShifted = (uint)(((old >> 18) ^ old) >> 27);
        int rotation = (int)(old >> 59);
        return (xorShifted >> rotation) | (xorShifted << ((-rotation) & 31));
    }

    /// <summary>Returns a value in [0, <paramref name="maxExclusive"/>) with no modulo bias.</summary>
    public int NextInt(int maxExclusive)
    {
        if (maxExclusive <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(maxExclusive), "Must be positive.");
        }

        uint bound = (uint)maxExclusive;
        uint threshold = unchecked((uint)-bound) % bound;
        while (true)
        {
            uint value = NextUInt();
            if (value >= threshold)
            {
                return (int)(value % bound);
            }
        }
    }

    /// <summary>Returns a value in [<paramref name="min"/>, <paramref name="maxInclusive"/>].</summary>
    public int NextInt(int min, int maxInclusive)
    {
        if (maxInclusive < min)
        {
            throw new ArgumentOutOfRangeException(nameof(maxInclusive), "Must be at least min.");
        }

        return min + NextInt(maxInclusive - min + 1);
    }

    /// <summary>
    /// Rolls a percentage check. Always draws exactly one value, so a 0% or 100%
    /// roll keeps the sequence the same as any other roll.
    /// </summary>
    /// <param name="chancePercent">Success chance; values outside 0–100 are clamped.</param>
    /// <returns>True when the roll succeeds.</returns>
    public bool RollPercent(int chancePercent)
    {
        int roll = NextInt(100);
        return roll < Math.Clamp(chancePercent, 0, 100);
    }
}

/// <summary>A saved <see cref="Pcg32"/> position.</summary>
/// <param name="State">Internal state word.</param>
/// <param name="Increment">Stream increment; always odd.</param>
public readonly record struct Pcg32State(ulong State, ulong Increment);
