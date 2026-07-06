# ETS3 Browser MVP

Low-poly browser truck simulator MVP inspired by the feeling of long-haul delivery games.

Built with:

- Vite
- TypeScript
- Three.js
- HTML/CSS
- Web Audio API

No React, no external models, no game engine, no physics engine.

## Current Features

- Playable delivery loop: pickup -> hauling -> delivered
- Job selection menu with multiple cargo jobs
- Trailer pickup and coupling flow
- Kinematic articulated trailer behavior
- Orientation-aware delivery parking
- Parking assist HUD with distance, speed and angle checks
- Result screen with time, distance, reward and balance
- Low-poly truck and trailer built from Three.js primitives
- Animated wheels, steering, suspension and brake lights
- Indicators and hazard lights with custom keybinds
- Generated engine, braking, coupling and delivery sounds via Web Audio API
- Main menu, pause menu, settings and controls screen
- Input manager with editable keybinds saved to localStorage
- Chase, close, parking and free cameras
- Tire marks, dust and subtle braking smoke effects

## Controls

Default controls:

- `W` / `Arrow Up` - throttle
- `S` / `Arrow Down` - brake / reverse
- `A` / `Arrow Left` - steer left
- `D` / `Arrow Right` - steer right
- `E` - interaction
- `R` - reset vehicle
- `C` - switch camera
- `Esc` - pause
- `Z` - left indicator
- `X` - hazard lights
- `V` - right indicator

Controls can be changed in the Settings menu.

## Getting Started

Install dependencies:

```bash
npm install
```

Run the dev server:

```bash
npm run dev
```

Build production files:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Project Structure

```text
src/
  audio/              Web Audio engine and generated sound effects
  game/               Game orchestration, simulation and input
  render/             Three.js renderer, lights and primitive objects
  ui/                 DOM HUD, menus and settings
  main.ts             App entry point
  styles.css          Global UI and layout styles
```

## Development Notes

The project intentionally keeps game logic separate from Three.js objects:

- `TruckSimulation.ts` owns vehicle, trailer, mission and delivery state.
- `GameRenderer.ts` adapts simulation state into Three.js visuals.
- `InputManager.ts` centralizes action bindings.
- DOM UI is used for HUD, menus and settings.

The trailer uses a lightweight kinematic articulated model. It has its own heading and a virtual rear axle, while the front hitch point stays connected to the truck saddle.

## Status

This is a polished MVP foundation, not a finished game. The next logical improvements are focused tuning, route variety, better vehicle art, save progression and higher-quality assets.
