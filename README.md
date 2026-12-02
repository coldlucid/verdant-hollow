# Verdant Hollow

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/coldlucid/verdant-hollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/coldlucid/verdant-hollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Verdant Hollow — an original gardening game. Twelve beds, five crops, four seasons, one year. Plant in the season a crop loves, keep the soil wet and fed, and harvest before the ripe ones wilt. Water carries across nights, tired soil halves growth, weeds sprout in empty beds, and the basket sells at dusk.

## Run it

```sh
node serve.ts
# open http://localhost:8080 — click a bed to tend it, Space to end the day
```

Node 22.18 or later, standard library only. The game is static files under `game/` (no network, no build step) with synthesized WebAudio sound and no assets.

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

## How it plays

- **Plant** — pick a seed (1–5 or click its card) and click an empty bed. Each crop ripens on its own schedule: Ember Radish and Moon Lettuce in a day, Sun Tomato in two, Dusk Pumpkin and Starflower in three.
- **Seasons** — a crop grows at full speed and sells for +50% in the season it loves, and at half speed anywhere else. Winter loves nothing: rest the soil, compost, and save.
- **Water** — the can (C) fills a bed's moisture, and moisture carries across nights: one watering covers about two nights of growth. A thirsty crop stalls.
- **Soil** — planting and harvesting tire the soil; below 40% growth halves. Empty beds rest overnight, and compost (B, 6 coins) feeds a bed back.
- **Weeds** — empty beds sprout weeds overnight; clear them with the hand (H) before planting.
- **Harvest** — ripe crops are picked with the hand and land in the basket, which sells itself at dusk. Leave a ripe crop standing two nights too long and it wilts.
- **The year** — 20 days, four seasons of five. Earn 300 coins to meet the year's goal.

## Files

- `game/index.html` — the page; `game/src/` — one file per job: `config.js` (tuning), `random.js` (seeded luck), `world.js` (rules), `render.js` (canvas + HUD), `input.js` (keyboard + mouse), `audio.js` (synthesized sound), `shots.js` (screenshot staging), `main.js` (loop + screens)
- `screenshots/` — start, planting, growth and harvest, rendered by the game's own code (`?shot=start|plant|grow|harvest&seed=7`)
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` and writes `dossier.json` with `vendor/makefun-game.ts`
- `serve.ts` — a tiny static server for play-testing

## License

MIT — see LICENSE.
