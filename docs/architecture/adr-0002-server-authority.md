# ADR-0002: Server authority, intents only, seeded per-match RNG

## Status

Accepted

## Date

2026-12-23

## Decision Makers

Project owner (spec requirement), technical design.

## Summary

Every match is a pure function of **(game data version, match seed, ordered list
of player intents)**. The authority — the server online, the local client
offline — applies intents through `Tactics.Rules`; clients only send intents and
draw the resulting state.

## Context

### Problem Statement

Competitive PvP needs the server to own all outcomes, RNG and timers, and needs
hidden draft and deployment information to stay on the server until both sides
lock in. Retrofitting this later means rewriting combat.

## Decision

1. **Intents, not results.** A client sends e.g. `Move(unit, tile)`,
   `Act(unit, ability, target)`, `Wait(unit, facing)`, `DraftPick(...)`,
   `Deploy(...)`. The authority validates and resolves it.
2. **One RNG per match.** `Tactics.Rules.Random.Pcg32`, seeded at match creation.
   It is a hand-written PCG32 (checked against the reference implementation's
   published output in tests) so results never change with a .NET upgrade.
   Every random draw in a match comes from it, in a fixed order. `RollPercent`
   always draws exactly one value, even at 0% or 100%.
3. **Hidden information.** Draft picks and deployments are stored server-side and
   only broadcast once both players lock in (or the timer auto-completes them).
   Spectators receive nothing during these phases and battle events on a delay.
4. **Timers on the authority.** Turn, draft, deploy and reconnect timers run on the
   server; the client shows a countdown only.
5. **Match log = replay.** The log stores the data version, seed and ordered
   intents. Re-running it must reproduce the match exactly; this is a standing test.
6. **No hidden state leaks.** The rules engine never reads wall-clock time,
   `System.Random`, `Dictionary` iteration order for gameplay decisions, or floats
   for outcome math (integers and fixed-point only), so client and server agree.

## Alternatives Considered

### Client-side resolution with server verification
Rejected: hidden information would reach clients, and verification is the same
work as resolution.

## Consequences

### Positive
- Cheating by editing the client cannot change outcomes.
- Replays, reconnects and spectating all come from the same log.

### Negative
- Every action waits for a server round trip (fine for a turn-based game).

## Validation Criteria

- Phase 0: `Pcg32Tests` (reference output, same-seed, state restore).
- Phase 1: a test that replays a recorded match log and compares the final state.
