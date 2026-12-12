# The Last Lantern

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/feriyansyahlubis/maze-game-20261212/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/feriyansyahlubis/maze-game-20261212/reward.svg)](https://make.fun)

*Eight drowned vaults. One lantern. Every beacon dark but yours.*

An original maze game for the browser, built for make.fun's
"Make the best maze game" bounty. You are the keeper of the last lantern,
descending through eight flooded vaults to relight their beacons. Each vault
is a seeded procedural maze — the same for every player — and each adds one
new idea: tide-stars hidden in dead ends, a brass key and the barred gate it
opens, violet wardens that patrol and hunt by your lantern-light, and lantern
oil that burns down until the light pinches in.

Every run is **timed and step-counted** against par, the **map fills in** as
you explore, and the **beacon exit** burns gold across the vault so the way
out is always worth finding. A warden's touch snuffs one of your three
flames, costs 15 seconds, and sends you back to the stair — wrong turns and
dead ends cost time, and time is score.

## Play

Open `game/index.html` in a desktop browser, or serve it locally:

```sh
node serve.ts          # then visit http://localhost:8080
```

No build step, no network, no dependencies — the game is plain HTML, CSS and
JavaScript modules under `game/`, and every sound is synthesised with
WebAudio.

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move (buffered turns, instant reverse) |
| Click a corridor | Walk there along the shortest route (golden thread) |
| Shift | Sprint (drinks lantern oil faster; a dry lantern cannot sprint) |
| Space | Flare — reveal the map around you, stun nearby wardens |
| P / Esc | Pause |
| H | Help (freezes the run) |
| M | Mute (remembered, like unlocked vaults and your best descent) |
| R | Restart the vault |
| Enter | Confirm (begin / next / retry) |

## The eight vaults

1. **The Drowned Stair** — learn the corridors, gather tide-stars.
2. **Salt and Cinder** — the brass key and the barred gate arrive.
3. **The Warden's Round** — the first violet warden starts its patrol.
4. **Oil and Ember** — the lantern burns down; amber flasks refill it.
5. **The Violet Deep** — two wardens.
6. **Moss over Marble** — larger, loopier, darker.
7. **The Sunken Choir** — three wardens.
8. **The Last Lantern** — the largest vault; relight the final beacon.

Scoring rewards beating par time and par steps, gathering tide-stars,
keeping your flames lit, and finishing untouched, with an S/A/B/C grade per
vault and for the whole descent.

## Structure

One clear job per file under `game/src/`:

- `config.js` — canvas, the eight vaults, speeds, scoring, palette.
- `random.js` — seeded generator, so every vault is reproducible.
- `maze-generator.js` — carves and braids the maze; places exit, key, gate,
  stars, flasks and warden spawns by distance field, always solvable.
- `pathfinding.js` — breadth-first routes and distance fields.
- `game-state.js` — the rules: movement, pickups, gate, oil, flares,
  being caught, scoring and grades.
- `sentries.js` — warden patrol and hunting.
- `input.js` — keyboard and mouse intentions.
- `render-maze.js` — floor, walls, gate, beacon, lantern darkness.
- `render-actors.js` — the keeper, wardens, key, stars, flasks, route thread.
- `render-hud.js` — HUD, explored-map panel, objective card, every screen.
- `audio.js` — synthesised footsteps, chimes, gate, shrieks and music.
- `particles.js` — sparks, motes and celebration bursts.
- `shots.js` — staged scenes for the entry screenshots.
- `main.js` — boot, frame loop, and wiring.

`main.ts` at the repository root hands the entry in for the bounty: it copies
`game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
