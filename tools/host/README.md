# Host Tactics Clash from your PC

Friends play from a link you give them. Your PC serves the game files; online matches then run
browser to browser (PeerJS), so your PC only has to stay on while people load the page.

## 1. Start the server

- **Windows:** double-click `tools\host\serve.bat` (needs Git for Windows and Python).
- **Mac / Linux:** `bash tools/host/serve.sh`

It builds the shared copy (`prototypes/tactics-clash/dist`) and serves it at
`http://localhost:8080`. Open that link yourself to check it works.

## 2. Give friends a link

**Easiest: a free Cloudflare quick tunnel** (no router changes, gives an https link):

1. Install `cloudflared` (https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/).
2. With the server running, open a second window and run:
   `cloudflared tunnel --url http://localhost:8080`
3. It prints a link like `https://something-random.trycloudflare.com`. Send that to friends.
   The link changes each time you start the tunnel.

**Same house / same Wi-Fi:** friends can use `http://<your PC's local IP>:8080`
(find the IP with `ipconfig` on Windows). Allow Python through the Windows firewall if asked.

**Port forwarding (permanent address):** forward TCP port 8080 on your router to your PC and
share `http://<your public IP>:8080`. Only do this if you know your router; the tunnel is safer.

## 3. Play

- **Custom Game → Host a room**, read out the code, friends **Join** with it.
- **Quick Play / Ranked** pair whoever is searching at the same time, from any link to the game.

## Good to know

- Online play needs the internet on each player's machine: the browser loads PeerJS from
  cdn.jsdelivr.net and uses the free PeerJS server to find the other player.
- Accounts (gold, units, items, rating) live in each player's own browser. Clearing site data
  or switching browsers starts a new account. Ratings are honour-system until there is a server.
- After changing the game, restart the server so it rebuilds `dist/`.
