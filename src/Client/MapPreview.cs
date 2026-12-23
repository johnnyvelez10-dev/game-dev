using System.Collections.Generic;
using Godot;
using Tactics.Rules.Data;

namespace Tactics.Client;

/// <summary>
/// Draws a map as flat-colored isometric blocks. Placeholder art until real
/// tiles exist; the battle view in Phase 1 replaces it.
/// </summary>
public partial class MapPreview : Node2D
{
    private const float TileWidth = 56f;
    private const float TileHeight = 28f;
    private const float StepHeight = 12f;

    private static readonly Dictionary<string, Color> TerrainColors = new()
    {
        ["grass"] = new Color(0.36f, 0.62f, 0.32f),
        ["sand"] = new Color(0.82f, 0.74f, 0.48f),
        ["water"] = new Color(0.25f, 0.48f, 0.78f),
        ["lava"] = new Color(0.86f, 0.32f, 0.12f),
        ["rock"] = new Color(0.45f, 0.44f, 0.46f),
    };

    private MapDef? _map;
    private GameData? _data;

    /// <summary>Sets the map to draw.</summary>
    public void Show(MapDef map, GameData data)
    {
        _map = map;
        _data = data;
        QueueRedraw();
    }

    /// <inheritdoc />
    public override void _Draw()
    {
        if (_map is null || _data is null)
        {
            return;
        }

        var sideA = ZoneSet("A");
        var sideB = ZoneSet("B");

        // Back-to-front so nearer tiles overlap farther ones.
        for (int sum = 0; sum < _map.Width + _map.Height - 1; sum++)
        {
            for (int y = 0; y < _map.Height; y++)
            {
                int x = sum - y;
                if (x < 0 || x >= _map.Width)
                {
                    continue;
                }

                string terrainId = _map.TerrainLegend[_map.Terrain[y][x].ToString()];
                Color top = TerrainColors.GetValueOrDefault(terrainId, Colors.Magenta);
                if (sideA.Contains((x, y)))
                {
                    top = top.Lerp(new Color(0.62f, 0.38f, 1f), 0.65f);
                }
                else if (sideB.Contains((x, y)))
                {
                    top = top.Lerp(new Color(1f, 0.3f, 0.3f), 0.6f);
                }

                DrawBlock(x, y, _map.Heights[y][x], top);
            }
        }
    }

    private HashSet<(int, int)> ZoneSet(string side)
    {
        var set = new HashSet<(int, int)>();
        if (_map!.DeployZones.TryGetValue(side, out var tiles))
        {
            foreach (var t in tiles)
            {
                set.Add((t[0], t[1]));
            }
        }

        return set;
    }

    private void DrawBlock(int x, int y, int height, Color top)
    {
        float lift = height * StepHeight;
        var center = new Vector2((x - y) * TileWidth / 2f, (x + y) * TileHeight / 2f - lift);
        var n = center + new Vector2(0, -TileHeight / 2f);
        var e = center + new Vector2(TileWidth / 2f, 0);
        var s = center + new Vector2(0, TileHeight / 2f);
        var w = center + new Vector2(-TileWidth / 2f, 0);
        var down = new Vector2(0, lift + 6f);

        DrawColoredPolygon([w, s, s + down, w + down], top.Darkened(0.35f));
        DrawColoredPolygon([s, e, e + down, s + down], top.Darkened(0.5f));
        DrawColoredPolygon([n, e, s, w], top);
        DrawPolyline([n, e, s, w, n], top.Darkened(0.25f), 1f);
    }
}
