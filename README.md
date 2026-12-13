# Tide & Tally

![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ukyo9k/tide-and-tally-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ukyo9k/tide-and-tally-fishing/reward.svg)

**One day on Lantern Bay. Dawn to dusk — how much is your day worth?**

An original browser fishing game built for the
[make.fun "Make the best fishing game" bounty](https://make.fun/c/best-fishing-game-20261213-1200)
([bounty page](https://make.fun/bounty/best-fishing-game-20261213-1200)).
No build step, no network requests, no image or audio assets: every fish,
wave and sound is drawn or synthesised in code.

![Reeling in a Pearl Sturgeon](screenshots/1-reel.png)

## How to play

Serve the `game/` folder with any static server (for example
`python3 -m http.server -d game`) and open `index.html` in a desktop browser.

- **Aim** with the mouse or arrow keys. Pick a spot with **1** Sunny Shallows,
  **2** Reed Bed, **3** Deep Channel — or click a buoy. Spots hold different fish.
- **Cast**: hold **Space** or the mouse to charge the power meter (the white
  tick is the spot's sweet spot), release to throw.
- **Hook**: little bobber dips are nibbles. When it plunges and the bell rings,
  tap **Space** at once. Too early spooks the fish; too late loses it.
- **Reel**: hold to gain line, release to shed tension. Keep the needle in the
  **green** — too slack and the fish shakes free, in the red the line snaps.
  When the fish surges, ease off until the run ends.
- **Sell & upgrade**: **B** opens the tackle shop, **L** the catch log,
  **S** sells your basket. Upgrade rod (wider green), bait (sooner bites),
  lure (rarer fish) and line (survives surges).
- **H** help · **P** pause · **M** mute · **R** new day at dusk.

## Why the day matters

- A full dawn-to-dusk clock (about six minutes) with a moving sun, changing
  sky and water, and weather that turns: clear, breeze, overcast, soft rain.
- Ten species with their own shapes, patterns, weights, values and fight —
  from Reed Minnows to the legendary Old King Carp, who only stirs at the
  day's edges. Rain brings the Storm Marlin; dusk wakes the Moon Eel and the
  Lantern Catfish.
- A catch log and day ledger that always show what the day was worth, and an
  end-of-day grade from Storyteller to Legend of Lantern Bay.
- Synthesised WebAudio: cast whoosh, splashes, the bite bell, reel clicks,
  catch chimes, coins, and the bay breathing underneath.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/*.js` modules:
  species data, fish art, scene, panels, audio, rng, main loop).
- `screenshots/` — real browser renders of the game (deterministic demo
  scenes via `?shot=reel|cast|catch|shop&seed=N`).
- `main.ts` + `vendor/makefun-game.ts` — the make.fun kit handover program:
  copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`)
  and writes `dossier.json`.

MIT licensed — see [LICENSE](LICENSE).
