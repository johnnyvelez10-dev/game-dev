# ADR-0001: C# everywhere — Godot 4 .NET client, ASP.NET Core server, shared rules library

## Status

Accepted

## Date

2026-12-23

## Decision Makers

Project owner (chose option "C# everywhere" over TypeScript/Electron and over GDScript + Node/Go).

## Summary

All combat rules live in one C# library (`src/Rules`) with no engine dependency.
The Godot 4.8 .NET client (`src/Client`) and the ASP.NET Core server (`src/Server`,
Phase 4) both reference it. Offline hot-seat and vs-AI run the library in the
client process; online matches run it on the server.

## Engine Compatibility

- Godot 4.8 stable, .NET build. Godot 4.8's `Godot.NET.Sdk` targets **.NET 10**,
  so every project targets `net10.0`; the SDK is pinned in `global.json`.
- `src/Rules` must not reference `GodotSharp`. It is a plain class library.

## Context

### Problem Statement

The spec requires a server-authoritative game from the start, but Phase 1 is an
offline game on one PC. With a GDScript client and a Node/Go server, the rules
would be written twice and drift apart — the hardest class of bug to find in a
competitive game.

### Constraints

Cheap hosting (own PC, then one small server). Windows desktop first, Steam later.
Game data in JSON, never in code.

## Decision

One language end to end. The `Rules` library exposes pure, deterministic functions:
state + intent + seeded RNG → new state + events. The client draws state and
sends intents; it never decides outcomes.

## Alternatives Considered

### Alternative 1: TypeScript everywhere (web client wrapped in Electron)
Fastest to build and test in a container, shared code with Node. Rejected by the
owner in favour of Godot's editor and native export.

### Alternative 2: GDScript client + Node or Go server (the original spec)
Rejected: the rules engine would exist twice.

## Consequences

### Positive
- One rules implementation; offline play needs no local server process.
- xUnit tests run without Godot, in CI on every push.

### Negative
- Godot C# cannot export to web (not a target). Requires the .NET 10 SDK to build.
- The server is ASP.NET Core rather than the spec's Node/Go.

## Risks

Godot API changes after the model's training cutoff — check
`docs/engine-reference/` and the 4.8 docs before using engine APIs.

## Validation Criteria

`dotnet build TacticsGame.sln` builds all projects; the client loads data through
`Tactics.Rules` (evidence: `production/qa/evidence/phase0-data-pipeline.png`).
