# G1393: Cuckoo Pyrometer

A 2D match-driven logic game set inside carved **clockmaker attics**, built with HTML5 Canvas and vanilla ES modules.

- **Genre / Category:** Logic
- **Difficulty:** Hard
- **Core Mechanic:** Pendulum-chime pyrometer (match-driven logic)

## Gameplay Overview

Operate your clockmaker striker across carved attic workshops, approach brass pendulum-chime pyrometer rigs, match each unit's active filament color (`Amber ▲`, `Cobalt ◆`, `Emerald ●`) to its target color, and strike the chime when the swinging pendulum passes through the gold resonance arc.

- **Objective:** Regulate all kiln zones within the safe target band (`54° ± tolerance`) simultaneously for the hold duration without letting any **fragile kiln core** melt (`0%`).
- **Ambient Thermal Cycle:** Ambient attic temperature continuously alternates between **EXPANSION** (heat rising) and **CONTRACTION** (cooling), updating target filament colors across pyrometer nodes whenever the phase flips.
- **Resonant vs. Dissonant Chimes:**
  - **Color Matched + Gold Arc:** Resonant chime strongly pulls linked kiln temperatures toward target and restores fragile core integrity.
  - **Color Matched (Off-Beat):** Moderate kiln regulation pull.
  - **Mismatched Filament:** Dissonant surge spikes kiln heat and damages fragile cores.

## Levels

1. **Level 1 — Clockmaker West Attic**
   - Single-screen introductory carved clockmaker attic.
   - Two-node pyrometer (`West Pyrometer`, `East Pyrometer`) regulating two kiln zones (`West Kiln Zone`, `East Kiln Zone`).
   - Expansion / Contraction ambient cycling (`10.5s` per phase) with **no active unsynchronized cuckoo weights**.
2. **Level 2 — Grand Cuckoo Belfry**
   - High-pressure finale with a three-node coupled pyrometer array (`West`, `Heart`, `East`) and three kiln zones.
   - Faster Expansion / Contraction cycling (`8.0s` per phase) and **moving unsynchronized cuckoo weights** swinging across attic lanes — colliding with a weight knocks you back, stuns briefly, and jolts nearby fragile cores.

## Controls

| Action | Input |
| --- | --- |
| Move Striker | `WASD` / `Arrow Keys` or Click attic floor |
| Select / Glide to Node | `1`–`3` or `Tab` |
| Cycle Filament Color | `Q` / `E` (or `[` / `]`) near a node, or Click outer ring |
| Strike Pendulum Chime | `Space` / `F` near a node, or Click center chime bell |
| Instant Restart | `R` or **Restart (R)** button |
| Start / Advance / Retry | `Enter` / `Space` or Click overlay |
| Toggle Audio | `M` or **Sound** button |

## Running Locally

Serve the project over a local HTTP server (required for ES modules):

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/index.html` in your browser.

## Running Tests

The zero-dependency test suite in `tests/game.test.js` runs in both browsers and Node.js:

- **In a browser:** serve the folder as above and open `http://127.0.0.1:8080/tests/test-runner.html`.
- **In Node.js:** run `npm test` (or `node tests/game.test.js`).

## Project Structure

- `index.html` / `styles/main.css` — Canvas shell, level/restart/mute controls, and controls footer
- `src/config.js` — Canvas dimensions, clockmaker attic palette, filament specs, and Hard-difficulty constants
- `src/state.js` — Mutable game state container and state machine (`MENU`, `PLAYING`, `LEVEL_COMPLETE`, `GAME_OVER`, `VICTORY`)
- `src/math.js` — Pendulum kinematics, sweet-spot detection, and circle collision math
- `src/levels.js` — Level 1 and Level 2 blueprints
- `src/ambient.js` — Expansion / Contraction ambient thermal cycle and node target updates
- `src/pyrometer.js` — Filament color cycling and resonant/dissonant chime logic
- `src/kilns.js` — Kiln thermal simulation, fragile core melting, and win hold evaluator
- `src/player.js` — Striker movement, knockback decay, bounds clamping, and node proximity
- `src/cuckooWeights.js` — Moving unsynchronized cuckoo weights and sprite collision penalties
- `src/input.js` — Unified keyboard and mouse pointer input manager
- `src/render/` — Attic (`atticRenderer.js`), pyrometers (`pyrometerRenderer.js`), kilns/weights/player (`kilnAndHazardRenderer.js`), and HUD/overlays (`hudRenderer.js`)
- `src/audio.js` — Procedural Web Audio clockwork and chime SFX
- `src/game.js` / `src/main.js` — Simulation loop (`stepGame`) and canvas bootstrap
- `tests/game.test.js` / `tests/test-runner.html` — Automated unit and simulation test suite
