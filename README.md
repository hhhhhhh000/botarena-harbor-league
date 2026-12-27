# BotArena · Harbor League

<!-- badges -->
<!-- /badges -->

Open **game/index.html** directly in desktop Chrome. The app runs offline with no server, installation, network requests or accounts. Click **How to play** for the rules.

## A one-minute tour

1. The opening match is paused at order 9. Bolt bids 12 on an order that costs 6 and beats Nova’s 18. Press Space to resume, or use the arrow keys to inspect adjacent orders. Choose a different pair and seed, then click **New duel** to start from order 1.
2. Open **Replay**, choose leg 2 and click 05. On seed 4217, Bolt and Nova bid 5 each. Nova now has seat 1 and earns 2. The double arrow jumps to the final score, 123–59 for Bolt. The log fingerprint is B3BF5D76.
3. **Leaderboard** plays each pair of registered bots on the selected seed, including both seat orders. Select a match below the table to replay it.
4. **Compare** runs two strategies against the same three other bots over up to ten distinct seeds. Expand **Tune Pilot X and Y** to adjust two versions of one strategy. Score change is B minus A. A changed order means a different winner or a different profit. A/B buttons jump to the exact frame in either replay. The opponent list uses registration order and excludes the selected reference bots.
5. **Developer** exports or verifies a complete JSON log. A valid import opens in Replay. The app remembers up to twelve recent lineups and seeds locally when browser storage is available. Export before closing to keep a full match. Custom Pilot settings are included in exported matches.

## Write a strategy

Append a registration to **game/bots.js**, then reload the page. Give each version a unique lowercase alphanumeric ID starting with a letter, up to 13 characters. Use a short display name.

```js
registerBot('kite', 'Kite', 'Small loads', ({size, cost, ceiling, remaining}) => {
  if (size > 3 && remaining > 5) return null
  return Math.min(ceiling, cost + 2)
})
```

A pure function receives frozen state. Return an integer in (cost, ceiling] or null to pass. An invalid quote cannot win. The engine passes automatically if the load cannot fit or the ceiling cannot cover a profit. The function receives no rival bids.

| Field | Meaning |
|---|---|
| size, cost, ceiling | Load 1–5, cost of 3 per unit, maximum price 8–28 |
| capacity, seat | Own remaining units before bidding, seat 1 or 2 |
| number, remaining | Order 1–30, orders left including this one |
| random | Seeded fraction in [0, 1), shared by order across legs and versions |

Keep strategies deterministic. Use only trusted local code. The interface is for adding code you control and provides no isolation for untrusted scripts. Use new IDs to preserve old replays.

Each player starts each leg with 24 units. The lowest affordable valid bid wins, with priority to seat 1 on equality. Only the winner consumes capacity and earns bid minus cost. Unfilled orders expire. The second leg swaps seats and reuses the same sequence. Combined profit decides the duel, with equal totals drawing. The generator uses a deterministic 32-bit recurrence. The short FNV-1a log hash is a visual identifier. Import verifies the entire parsed log against a fresh simulation in export field order.

## Run checks and build

Use Node 22.18 or later. Run from this directory. The browser test uses Chrome or Chromium on a local machine with a temporary browser profile. It defaults to the chromium executable on PATH.

```sh
node tests/engine.mjs
node tests/package.mjs
CHROME=/path/to/chrome node tests/browser.mjs
MAKEFUN_OUTPUT_DIR=out-new node main.ts
```

The output directory must be new or empty. In the competition sandbox the default is /output. The package test builds twice in isolated directories and compares all file digests. To replace the four supplied screenshots with fresh 1280×800 captures, add `--capture` to the browser test before building.

## Credits

Original JavaScript, CSS, SVG couriers and procedurally drawn harbor. The unchanged Node packaging helper **vendor/makefun-game.ts** comes from the [make.fun BotArena kit](https://make.fun/c/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/kit) under the MIT license. No runtime libraries. See LICENSE.

[![make.fun](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/hhhhhhh000/botarena-harbor-league/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/hhhhhhh000/botarena-harbor-league/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
