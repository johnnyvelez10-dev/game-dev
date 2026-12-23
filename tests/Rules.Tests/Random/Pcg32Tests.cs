using Tactics.Rules.Random;

namespace Tactics.Rules.Tests.Random;

public class Pcg32Tests
{
    // Published output of the reference implementation (pcg32-demo, seed 42,
    // stream 54). If this fails, the algorithm changed and every saved match
    // log and replay would stop reproducing.
    private static readonly uint[] ReferenceSeed42Stream54 =
        [0xa15c02b7, 0x7b47f409, 0xba1d3330, 0x83d2f293, 0xbfa4784b, 0xcbed606e];

    [Fact]
    public void next_uint_matches_reference_implementation()
    {
        var rng = new Pcg32(seed: 42, stream: 54);

        uint[] actual = Enumerable.Range(0, ReferenceSeed42Stream54.Length).Select(_ => rng.NextUInt()).ToArray();

        Assert.Equal(ReferenceSeed42Stream54, actual);
    }

    [Fact]
    public void same_seed_gives_same_sequence()
    {
        var a = new Pcg32(seed: 123456789);
        var b = new Pcg32(seed: 123456789);

        for (int i = 0; i < 1000; i++)
        {
            Assert.Equal(a.NextInt(100), b.NextInt(100));
        }
    }

    [Fact]
    public void different_seeds_give_different_sequences()
    {
        var a = new Pcg32(seed: 1);
        var b = new Pcg32(seed: 2);

        uint[] first = Enumerable.Range(0, 8).Select(_ => a.NextUInt()).ToArray();
        uint[] second = Enumerable.Range(0, 8).Select(_ => b.NextUInt()).ToArray();

        Assert.NotEqual(first, second);
    }

    [Fact]
    public void restored_state_continues_identically()
    {
        var original = new Pcg32(seed: 99);
        for (int i = 0; i < 17; i++)
        {
            original.NextUInt();
        }

        Pcg32 restored = Pcg32.FromState(original.State);

        for (int i = 0; i < 100; i++)
        {
            Assert.Equal(original.NextUInt(), restored.NextUInt());
        }
    }

    [Fact]
    public void from_state_rejects_even_increment()
    {
        Assert.Throws<ArgumentException>(() => Pcg32.FromState(new Pcg32State(1, 2)));
    }

    [Fact]
    public void next_int_stays_in_range_and_hits_every_value()
    {
        var rng = new Pcg32(seed: 7);
        var seen = new HashSet<int>();

        for (int i = 0; i < 2000; i++)
        {
            int value = rng.NextInt(1, 6);
            Assert.InRange(value, 1, 6);
            seen.Add(value);
        }

        Assert.Equal(6, seen.Count);
    }

    [Fact]
    public void next_int_rejects_non_positive_bound()
    {
        var rng = new Pcg32(seed: 7);

        Assert.Throws<ArgumentOutOfRangeException>(() => rng.NextInt(0));
    }

    [Fact]
    public void roll_percent_boundaries_are_never_and_always()
    {
        var rng = new Pcg32(seed: 2024);

        for (int i = 0; i < 500; i++)
        {
            Assert.False(rng.RollPercent(0));
            Assert.True(rng.RollPercent(100));
        }
    }

    [Fact]
    public void roll_percent_draws_one_value_regardless_of_chance()
    {
        var withRolls = new Pcg32(seed: 5);
        var withDraws = new Pcg32(seed: 5);

        withRolls.RollPercent(0);
        withRolls.RollPercent(100);
        withRolls.RollPercent(50);
        withDraws.NextInt(100);
        withDraws.NextInt(100);
        withDraws.NextInt(100);

        Assert.Equal(withDraws.NextUInt(), withRolls.NextUInt());
    }
}
