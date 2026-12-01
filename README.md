[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Lhj1-552/gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Lhj1-552/gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sage & Sprout

An original 2D canvas gardening game, built for the [make.fun "Make the best gardening game" bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

You inherit a patch of garden and three seasons — Spring, Summer, Autumn, fourteen days each. Hoe the beds, plant seeds, water them every day, and harvest before the season turns. Each crop pays off on its own schedule: quick radishes in two days, tomatoes in four, sunmelons in five, pumpkins in six. Each season rewards one star crop with double coins — tomatoes in Spring, sunmelons in Summer, pumpkins in Autumn — so the real choice is always what to plant now versus what the season will pay for. Water carries between days, compost speeds growth, weeds and aphids show up overnight, and rain sometimes does the watering for you. Sell your harvest at the stall, buy more seeds, and finish the year with a full purse.

## How to play

- **Mouse** — pick tools and seeds, click a bed to use the tool
- **1 / 2 / 3 / 4** — Hoe / Watering Can / Seeds / Basket
- **Space or Enter** — end the day
- **C** — compost the bed under the cursor
- **R** — restart · **M** — mute · **P** — pause

## The garden

- 24 beds. Hoe grass into tilled soil, plant, and water — a crop only grows on a watered day, and a watered bed stays wet for two days.
- Crops show four stages of growth, from sprout to ripe fruit. Ripe beds are marked and ready for the basket.
- Weeds steal growth until hoed away; aphids must be shooed off with the hoe.
- The season calendar on the top bar tracks the day and the season's progress; the season-end summary pays a bonus for everything you harvested.

## Layout

- `game/index.html` — the page; `game/styles.css` — the frame
- `game/src/config.js` — crops, seasons, tuning, palette
- `game/src/rng.js` — seeded RNG (`?seed=N` replays the same garden)
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/input.js` — keyboard and mouse state
- `game/src/world.js` — beds, crops, water/soil, seasons, economy
- `game/src/render.js` — canvas + HUD drawing
- `game/src/shots.js` — staged screenshot scenes, played through the real rules
- `game/src/main.js` — boot and game loop
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json`)
- `serve.ts` — `node serve.ts` serves the game on http://localhost:8080

Screenshot scenes: `?shot=start|play|water|end&seed=1` stages the title, a mid-season garden, the watering can in hand, and the season-end summary.
