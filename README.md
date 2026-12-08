# Pocket Pitch
[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/exp761/pocket-pitch/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/exp761/pocket-pitch/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Pocket Pitch** is a 3-a-side street soccer game. Ember Foxes take on Harbor
Gulls in a 2-minute match: first to 3 goals wins, or the best score at full
time — tied at the whistle means golden goal. You control the Fox nearest
the ball (it switches automatically); pass, shoot, sprint, and mind your
stamina, because a tired player gets caught. Tackles steal the ball, the
keeper rushes a close shot, and the crowd jumps out of its seats on every
goal. Pure Canvas 2D, zero libraries, zero network — deterministic from a
seed (`?seed=`), with screenshot poses under `?shot=start|play|goal|end`.

## Controls

| Key / Input | Action |
|---|---|
| W A S D / Arrow keys | Move the controlled player |
| Space / J | Pass to the best open teammate (or click a teammate to pass to them) |
| K / L | Shoot at the goal you attack |
| Shift | Sprint (drains stamina) |
| Mouse click | Pass to a teammate, start the match, restart after full time |
| P | Pause |
| R | Restart |
| Enter | Kick off / play again |

## Run it

```sh
node serve.mjs       # serves game/ at http://localhost:8080 (outside the repo)
node shots.mjs       # captures the 4 screenshots into screenshots/
node main.ts         # builds the make.fun dossier into $MAKEFUN_OUTPUT_DIR
```

## Files

- `game/index.html` — the page; loads the sources below in order.
- `game/src/config.js` — pitch geometry, teams, tuning numbers.
- `game/src/rng.js` — seeded random numbers (deterministic poses).
- `game/src/input.js` — keyboard and mouse state.
- `game/src/sound.js` — synthesised WebAudio sounds, no audio files.
- `game/src/world.js` — match state, kickoff, goals, full time.
- `game/src/ai.js` — pressing, support runs, passing, shooting.
- `game/src/physics.js` — movement, ball, tackles, goals, clock.
- `game/src/render.js` — pitch, crowd, players, ball, scoreboard, banners.
- `game/src/main.js` — game loop, state machine, screenshot poses.
