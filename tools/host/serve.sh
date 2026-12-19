#!/usr/bin/env bash
# Serve Tactics Clash from this computer so friends can play from a link.
# Builds the shared copy (prototypes/tactics-clash/dist), then serves it on a port (default 8080).
# Usage: bash tools/host/serve.sh [port]
set -e
cd "$(dirname "$0")/../.."
bash .claude/scripts/one-shot-share.sh prototypes/tactics-clash > /dev/null
PORT="${1:-8080}"
echo "Tactics Clash is at http://localhost:$PORT  (Ctrl+C to stop)"
echo "For friends elsewhere, run in a second window:  cloudflared tunnel --url http://localhost:$PORT"
cd prototypes/tactics-clash/dist
if command -v python3 > /dev/null; then python3 -m http.server "$PORT"; else python -m http.server "$PORT"; fi
