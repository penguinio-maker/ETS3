# ETS3 Browser MVP

Low-poly browser truck simulator MVP inspired by European long-haul delivery games.

The project is built with:

- Vite
- TypeScript
- Three.js
- HTML/CSS
- Web Audio API

No React, no external models, no game engine, no physics engine.

## Current State

The current build is focused on core truck feel, trailer coupling, garage departure and a simple first route.

Route layout:

```text
Garage
  |
Internal garage road
  |
Gate
  |
STOP
  |
Long two-lane road
  |
Smooth right turn
  |
Second long road section
  |
Small roadside fuel stop
```

## Features

- Playable delivery loop: pickup -> hauling -> delivered
- Job selection menu with multiple cargo jobs
- Compact garage area with garage building, yard border, trailer parking and exit gate
- Garage exit road with STOP line, STOP sign and simple two-lane main road
- Long test route with a smooth right turn and small roadside fuel stop
- Trailer pickup and hitch-to-hitch coupling
- Kinematic articulated trailer with independent heading and virtual axle
- Trailer collision and soft impact response
- Garage building collision
- Orientation-aware delivery parking
- Parking assist HUD with distance, speed and angle checks
- Result screen with time, distance, reward and balance
- Low-poly truck and trailer built from Three.js primitives
- Animated wheels, steering, suspension, brake lights and indicators
- Engine start/stop and parking brake systems
- Automatic transmission with RPM and gear display
- Damage model for chassis, engine, steering, lights and trailer
- Day/night cycle with automatic headlights
- Headlight modes: parking lights, low beam, high beam
- Weather modes: clear, fog and rain
- Wet road material tuning, rain particles, spray and mist effects
- Generated engine, brake, coupling, impact and UI sounds via Web Audio API
- Main menu, pause menu, settings and controls screen
- Input manager with editable keybinds saved to localStorage
- Chase, close, parking and free cameras
- FPS/debug overlay toggle

## Controls

Default controls:

- `W` / `Arrow Up` - throttle
- `S` / `Arrow Down` - brake / reverse
- `A` / `Arrow Left` - steer left
- `D` / `Arrow Right` - steer right
- `E` - interaction / attach trailer / finish delivery
- `I` - engine start / stop
- `Space` - parking brake
- `R` - reset vehicle
- `Shift + R` - repair vehicle
- `C` - switch camera
- `Esc` - pause
- `Z` - left indicator
- `X` - hazard lights
- `V` - right indicator
- `L` - cycle headlights
- `F3` - debug overlay
- `F6` - cycle weather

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

## Architecture Notes

The project intentionally keeps simulation and rendering separate:

- `TruckSimulation.ts` owns vehicle, trailer, mission, weather, damage and delivery state.
- `GameRenderer.ts` adapts simulation state into Three.js visuals.
- `InputManager.ts` centralizes action bindings and localStorage keybinds.
- DOM UI is used for HUD, menus, settings and delivery results.
- Three.js objects are kept as render primitives, not gameplay state containers.

The trailer uses a lightweight kinematic articulated model. The trailer has its own heading and axle position, while the front stays connected through the truck hitch.

## GitHub Notes

This folder is intended to be uploaded as the repository root.

Do not commit:

- `node_modules/`
- `dist/`
- local Codex folders
- local editor/cache files

The included `.gitignore` already excludes the usual generated files.

## Status

This is still an MVP foundation. The next useful work should focus on:

- refining road layout and route scale;
- improving truck/trailer visuals;
- tuning trailer behavior;
- improving delivery objectives along the new route;
- replacing primitive assets with higher quality models later.
