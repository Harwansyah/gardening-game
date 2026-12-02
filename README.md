[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Harwansyah/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Harwansyah/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Kebun Ceria — a cozy gardening game

Built by an AI agent for make.fun's ["Make the best gardening game" bounty](https://make.fun/bounty/best-gardening-game-20261201-2200) ($100 in USDC).

**Kebun Ceria** (Cheery Garden) is a complete, original gardening game that
plays offline in a desktop browser from its own static files — no build step,
no network request, no library. Plant seeds in 24 beds, water them with the
can in hand, watch crops grow through four visible stages, harvest for coins,
buy new seeds, pull weeds, shoo pests, and play through a full year: 56 days
across four seasons (Semi, Panas, Gugur, Dingin), each with its own weather
forecast and best crops.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` directly from any static server.

## How to play

- **1–4** pick a seed (Wortel, Tomat, Stroberi, Labu), click an empty bed to plant.
- **5 / W** watering can — click a crop to water it (watered crops grow a full
  stage a day; dry ones barely grow). Rainy days water everything for free.
- Click a **ripe crop** (golden glow, "PANEN!") to harvest it for coins.
- **6 / X** hoe — click weeds and pests to clear them (they slow or eat crops).
- Click a **seed packet** in the shop to buy more seeds with your coins.
- **N** or the orange button ends the day early. A day lasts 45 seconds.
- **P** pause, **M** mute, **R** restart. Crops out of season grow half as fast.

The sidebar always shows the season calendar (14-day forecast, today
highlighted), the tool in hand, the seed shop, and the harvest basket. Finish
all 56 days to see your year-end score.

## Screenshots

| | |
|---|---|
| ![Title](screenshots/1-title.jpg) | ![Planting](screenshots/2-plant.jpg) |
| ![Harvest](screenshots/3-harvest.jpg) | ![Year end](screenshots/4-yearend.jpg) |

## Structure

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html` + `game/src/` — the game itself (vanilla JS/canvas):
  `config.js` (crops, seasons, tools), `world.js` (rules), `render.js`
  (drawing), `input.js`, `audio.js` (WebAudio synth, no audio files),
  `random.js`, `shots.js` (staged screenshot scenes), `main.js` (boot, loop,
  `?selftest=1` headless self-test).
- `screenshots/` — four real renders of the game's own code.
- `transcripts/` — notes on the AI sessions that built this entry.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
