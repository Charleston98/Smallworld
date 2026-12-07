# 🌍 Small Realms

A free, browser-based, **Smallworld-style** conquest game for 2–5 friends. Pure static
HTML/CSS/JS – no build step, no accounts, no game server. Host it on GitHub Pages and share
a 5-letter room code.

> Unofficial fan project. It is *not* affiliated with Days of Wonder or the makers of
> Small World, uses no official art, names or rule text, and simplifies/changes many rules.
> All artwork (crest, icons, tokens, textures, UI chrome) is original.
> If you enjoy it, buy the real board game!

## Put it online with GitHub Pages (≈2 minutes)

1. Create a new repository on GitHub (e.g. `small-realms`) and push this folder to it:
   ```bash
   git remote add origin https://github.com/<you>/small-realms.git
   git branch -M main
   git push -u origin main
   ```
2. In the repo: **Settings → Pages → Build and deployment → Source: "Deploy from a branch"**,
   branch `main`, folder `/ (root)`, then **Save**.
3. After a minute your game is live at `https://<you>.github.io/small-realms/`.

Send that link to your friends. That's it.

## Playing with friends

- **Host:** enter your name → *Create room* → send friends the link (it contains the room
  code) or the 5-letter code. Press *Start game* once everyone is in.
- **Friends:** open the link (or enter the code on the home page) and pick a name.
- **Dropped connection / closed tab?** Friends: reopen the page and press *Rejoin* (or just
  reload – it reconnects automatically). Host: the game is saved in your browser; press
  *Resume hosting* and friends reconnect to the same room code.
- **One screen?** Use *Pass & play*.
- **No friends handy?** *Play against the computer* (1–4 opponents; Squire / Knight / Warlord difficulty). As host you can also add computer players to an online room with *+ Add computer player*.

### How online play works

The host's browser is the game server. Friends connect to it directly via WebRTC
([PeerJS](https://peerjs.com), vendored in `js/vendor/`); only the initial handshake touches
PeerJS's free public signalling server. So: the host must keep their tab open, and the game
state lives on the host's machine.

If a friend can't connect (some corporate/school networks and mobile carriers block
peer-to-peer traffic), add a TURN relay in [`js/config.js`](js/config.js). You can also point
`peerOptions` at your own [PeerServer](https://github.com/peers/peerjs-server).

## Rules in brief

- Most 🪙 after the final round wins (10 rounds for 2–3 players, 9 for 4, 8 for 5). Everyone
  starts with 5 🪙.
- Take a **race + power** combo from the row of six. Slot 1 is free; each later slot costs 1 🪙 per
  slot skipped (those coins land on the skipped combos).
- **Conquer** with tokens: a region costs 2, +1 per defending token, +1 Mountain, +1 Lost
  Tribe. First conquest on the map edge, then only next to your land. On later turns, *Conquer*
  first picks up all but one token from each of your regions.
- **Reinforcement die** (0,0,0,1,2,3): once per turn, as your last conquest, when you're short.
  Win or lose, conquering ends (Berserk may roll before every conquest).
- A defender loses 1 token per region lost (Elves none); the rest go back onto their other
  regions at the end of the attacker's turn.
- **Redeploy** all but one token per region, then **score** 1 🪙 per region plus bonuses.
- **Decline** your race when it runs out of steam: one token per region stays (still scoring),
  and you pick a fresh race next turn. Your new race may attack your old one.

Race and power token counts, costs, round counts and board sizes follow the base game.

The map is generated fresh every game: an irregular island (Voronoi regions with hand-drawn,
wobbly borders and a rugged coast) with 23 / 30 / 39 / 48 regions for 2 / 3 / 4 / 5 players, as in the base game
(`SIZES` in `js/engine.js`). Hover a race card to zoom it.

The in-game *Rules* button has the same summary. Race and power tables are at the top of
[`js/engine.js`](js/engine.js) – adding or rebalancing one is a few lines.

## Development

No build needed – open `index.html`, or serve the folder (`python3 -m http.server`).

```bash
node test/sim.js   # plays 600 random full games through the rules engine, checks map invariants, and plays 480 all-AI games (every AI move must be legal; easy must be clearly weakest)
```

Layout: `js/engine.js` (rules, pure functions) · `js/ai.js` (computer players: `SWAI.decide(state, seat, level)` returns one legal action per call) · `js/net.js` (local / host / client sessions) ·
`js/ui.js` (rendering & input) · `js/sprite.js` (inline icon sprite) · `style.css` ·
`assets/art/` (the art kit: logos, icons, terrain textures, tokens, 9-slice UI chrome and a
`preview.html` contact sheet; see its README) · `assets/art-src/` (the Python generators that
produced it) · `assets/fonts/` (Cinzel & EB Garamond, SIL OFL) · `docs/DESIGN_BRIEF.md` (the brief
the art was made from).

To change an icon: edit `assets/art/sprite.svg` (or regenerate it from `assets/art-src/`), then
rebuild `js/sprite.js` from it (it is just `sprite.svg` wrapped in a script that injects it).

The host validates every action with the same engine, so clients can't cheat their way around
the rules (they could still peek at the full state in dev tools – this is a game for friends).

## Full race & power roster

All 14 races (including Amazons, Dwarves with Mines, Ghouls, Sorcerers) and all 20 powers (Bivouacking, Diplomat, Dragon Master, Fortified, Heroic, Spirit, Underworld and the rest) are implemented. Ghouls stay active in decline as a second army that acts first each turn. The extra artwork for these (`assets/art/sprite-extra.svg`, built by `assets/art-src/extra.py`) is placeholder and can be swapped for Claude Design art later.

## Music

Background tracks by Deskant (Epidemic Sound): Cave Memories, Forest Myths, Genie's Bane, Marching to Liberty, Shapes on the Wind. They are re-encoded to 112 kbps in `assets/music/` and played by `js/music.js`. The music starts on the first tap or click, and the Music button in the header mutes it (shift-click skips a track).

Sound effects are synthesised in the browser with the Web Audio API (`js/sfx.js`) with a medieval palette (lute plucks, war drums, a horn call, coin and anvil clinks, wooden dice), for every player's moves. The Effects button in the header toggles them.

## Big-screen mode (Jackbox style)

On the home page choose **Host on a big screen** on a TV or laptop. It shows a room code and a QR code, everyone joins from their own phone, and the board, scores and log stay on the big screen while players take their turns on their phones. The screen is not a player; the computer players can still be added from its lobby. It uses the same host-authoritative PeerJS rooms as normal online games, so keep the big-screen tab open. The QR code comes from `js/vendor/qrcode.js` (qrcode-generator, MIT).
