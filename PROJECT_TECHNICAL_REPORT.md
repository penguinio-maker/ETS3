# ETS3 Browser MVP Technical Report

## Current State

The project is a lightweight browser truck-driving MVP built with Vite, TypeScript, Three.js, HTML, and CSS. It intentionally avoids React, game engines, physics engines, and extra gameplay libraries.

The current MVP supports:

- low-poly truck driving on a straight highway;
- chase camera with smoothing;
- keyboard controls for throttle, braking, steering, interaction, and reset;
- a compact HUD with speed, gear, target distance, cargo state, and current objective;
- a minimal delivery loop: drive to pickup, stop, attach cargo, drive to depot, stop, finish delivery;
- orientation-aware delivery parking with distance, speed, and angle checks;
- a delivery result overlay with time, distance, reward, balance, and a new-delivery button;
- a simplified mechanic-testing map with road, depot start pad, pickup bay, delivery frame, signs, lamps, and minimal landmarks;
- a primitive cargo trailer that starts at pickup, can be attached, follows the truck, and drives delivery validation;
- Web Audio feel polish: procedural engine hum, soft brake sound, trailer attach clunk, and delivery success sound;
- very light speed-based camera shake that is damped during parking;
- main menu, pause menu, controls screen, and persisted settings.

## Architecture

Source code is split by responsibility:

- `src/game/Game.ts` owns the frame loop and connects input, simulation, renderer, and HUD.
- `src/game/input/KeyboardInput.ts` maps keyboard state to `InputState` and clears inputs on blur/visibility changes.
- `src/game/simulation/TruckSimulation.ts` owns truck movement and the delivery state machine.
- `src/game/simulation/types.ts` defines shared game, truck, input, and mission types.
- `src/render/app/GameRenderer.ts` owns Three.js scene, camera, renderer, and per-frame visual sync.
- `src/render/objects/createTruckView.ts` builds the low-poly truck.
- `src/render/objects/createWorldView.ts` builds the simplified test map and parking-zone markers.
- `src/render/lights/createLights.ts` sets up scene lighting.
- `src/ui/Hud.ts` renders and updates the DOM overlay.
- `src/styles.css` contains global layout and HUD styling.

The simulation remains the source of truth. Three.js objects are view adapters and are updated from simulation state each frame.

## Controls

- `W` / `ArrowUp`: accelerate
- `S` / `ArrowDown`: brake and reverse at low speed
- `A` / `ArrowLeft`: steer left
- `D` / `ArrowRight`: steer right
- `E`: attach cargo or finish delivery when parked in the active zone
- `E`: attach the trailer when stopped close to it, then finish delivery when the trailer is parked correctly
- `R`: reset the truck near the road

## Delivery Completion Conditions

The pickup step requires the truck to be stopped close to the parked trailer.

The delivery step uses the trailer, not just the truck. It requires all parking assist checks to be `OK`:

- distance: trailer is inside the delivery frame;
- speed: truck and trailer rig is almost stopped;
- angle: trailer heading is aligned with the parking direction.

If the truck is in the delivery zone but facing the wrong direction, the HUD prompts: `Align truck with parking direction`.

## Stabilization Changes

- Added a small mission state machine covering pickup, hauling, and delivered states.
- Added parking interaction checks requiring the truck to be near the active zone and almost stopped.
- Added pickup and delivery zone markers in the world.
- Replaced the delivery marker with a rectangular parking frame and direction arrow.
- Added dynamic parking-frame color: neutral/red, yellow, and green.
- Added Parking Assist to the HUD for distance, speed, and angle.
- Added delivery result overlay with restart button.
- Added the starting depot: asphalt yard, warehouse, docks, depot sign, containers, crates, pallets, fence, lamps, cones, and exit arrows.
- Added an intro camera that frames the depot first and blends into the normal driving camera after the truck starts moving.
- Fixed reverse behavior so holding `S` from a stop moves the truck backward.
- Added trailer v1: parked pickup trailer, attach interaction, smooth follow behavior, HUD trailer status and angle, and delivery checks based on trailer position.
- Added sound and feel polish with no external assets: Web Audio API engine/brake/attach/success sounds.
- Tuned truck mass feel: heavier acceleration, smoother braking, and reduced acceleration while towing.
- Added subtle camera shake based on speed, with parking dampening.
- Added Map Polish v1: a cleaner depot layout, dedicated driveway to the road, segmented road markings, road-edge lines that avoid gameplay zones, route signs, ground arrows, extra lamps, and guardrails.
- Added Visual Polish & Map Cleanup: removed temporary route arrows, replaced depot exit arrows with restrained lane guides, reduced cone clutter near the road exit, and added small depot planting to soften empty corners.
- Added ETS2 Feeling Pass: warmer directional lighting, larger shadow coverage, calmer camera smoothing, longer fog depth, richer road/yard materials, wider visual shoulders, asphalt wear patches, larger warehouse/docks, improved depot props, larger signs/lights, varied tree scale, and small truck/trailer visual details.
- Added Main Menu & Settings v1: startup menu, pause menu on `Esc`, controls screen, settings for graphics quality/camera shake/sound volume/engine sound/FPS/UI scale, gameplay input blocking while menus are open, and localStorage persistence.
- Added Core Systems Refactor: simplified the world back to a low-noise mechanic-testing map, grouped mission constants, split truck update into speed/heading/movement phases, and hardened settings loading from localStorage.
- Added Camera Modes & Driving Feedback v1: `C` cycles chase/close/parking cameras, the selected camera mode is stored with settings, HUD shows the active mode, and front wheels visually steer with input.
- Added Navigator v1: compact DOM route panel with depot/pickup/delivery nodes, truck marker, attached-trailer marker, target marker, route progress, distance, and next-step hint.
- Added Core Feel v1: rebuilt truck/trailer primitives, added smoothed throttle/brake/steering, heavier acceleration and braking, speed-limited steering, trailer lag/reverse fold behavior, jackknife angle limiting, and speed/reverse-aware camera pullback.
- Added Truck Visual Polish v1: rebuilt the tractor silhouette with more realistic European cab-over proportions, detailed wheel/rim assemblies, multiple axles, suspension bars, fuel tanks, ladder, mirrors, visor, exhaust, lights, license plate, mudflaps, and fifth-wheel detail.
- Added Vehicle Animation Polish v1: wheel rotation, front-wheel steering, steering-wheel motion, subtle cab idle vibration, braking/acceleration pitch, cornering roll, attached-trailer sway, and brake-light intensity changes without changing gameplay physics.
- Added Lighting & Materials Polish v1: warmer sun/sky balance, visible sun disc, softer shadow settings, deeper atmospheric fog, color-managed output, and tuned material roughness/metalness for road, yard, truck, and trailer surfaces.
- Added Free Camera mode: `C` cycles into a mouse-driven orbit camera with wheel zoom, while truck controls and gameplay state remain unchanged.
- Added Audio Polish v1: replaced the single looping engine oscillator with persistent idle, load, and road/wind layers, smoother pitch/gain ramps, quieter idle, stronger acceleration load, and a softer brake hiss.
- Added Engine & Transmission v1: truck state now includes RPM, automatic gears, shift timing, gear-dependent torque, RPM drop on upshift/downshift, HUD gear/RPM display, and audio pitch driven by RPM.
- Added Truck Weight / Handling v1: heavier acceleration, longer braking, smoother throttle/brake response, stronger high-speed steering fade, low-speed steering boost, smoother steering return, straight-line stabilization, and speed loss in hard turns.
- Added Parking & Low Speed Control v1: near-delivery throttle/reverse limiting, parking-speed caps, stronger low-speed steering, clearer parking assist warning labels, more specific parking hints, and a smoother parking camera.
- Added Gameplay Feedback HUD v1: compact status strip now includes fuel, clearer gear/RPM/cargo/trailer angle status, and a small contextual feedback chip for braking, shifting, action availability, and parking alignment issues.
- Added Job System v2: main menu now opens a job market with five selectable delivery jobs, each with title, cargo, distance, reward, and difficulty while reusing the existing pickup/delivery route.
- Removed the prototype Cockpit View from active camera modes and deleted temporary cabin-interior geometry until the truck has a higher-quality model suitable for an in-cab view.
- Moved the start position to the depot yard at `(-10, 0, -12)` so the first view starts inside the logistics base instead of on the center road.
- Updated the intro-camera start check to measure distance from the depot start position, preserving the depot establishing shot after the start-position move.
- Kept the playable road clamp at `x = +/-34`; the simplified road/depot/pickup/delivery layout remains inside that range.

## Core Systems Audit

- Control/input: good enough for MVP. Input mapping is centralized, one-shot actions are queued, and menu-open states now disable input cleanly. Still needs a remapping layer later.
- Truck physics: heavier arcade truck handling with smoothed driver inputs, slower acceleration, longer braking, and stronger speed fade on steering. It still lacks tire/friction surfaces.
- Trailer physics: suitable v1 follow model with stronger lag, predictable reverse folding, and jackknife angle limiting. It is still not a full articulated-vehicle physics model.
- Camera: explicit chase/close/parking modes with settings-controlled shake, saved camera selection, speed pullback, and better reverse/trailer visibility.
- HUD/UI: DOM-based and separated from WebGL. HUD, navigator, result screen, menu, settings, and FPS are functional, though UI state can later move into a small UI controller module.
- Delivery system: mission state machine is compact and stable. Delivery uses trailer position, speed, and angle, which is the right boundary for the MVP.
- Economy: minimal reward/balance only. It is not yet a full economy or persistent career system.
- Saves/settings: settings are persisted and normalized through `localStorage`; game progression is not yet serialized beyond the Continue flag.
- Project structure: simulation/render/input/ui/audio boundaries are mostly clean. The biggest remaining class is still `TruckSimulation`, though the core update path is now easier to extend.
- Update loop/state management: `Game` remains the coordinator. Simulation remains the source of truth; renderer/audio/HUD are adapters.

## Audio Notes

Audio starts only after the first user gesture (`pointerdown` or `keydown`) so browsers can unlock the `AudioContext`.

Tunable sound/feel parameters:

- `AUDIO_TUNING` in `src/audio/AudioEngine.ts` for idle/load/wind volume, pitch range, smoothing, and brake hiss;
- brake chirp duration/filter/gain in `AudioEngine.playBrake`;
- attach clunk frequencies in `AudioEngine.playClunk`;
- success note sequence in `AudioEngine.playSuccess`;
- acceleration/brake/mass values in `TruckSimulation.ts`;
- shake amplitude and parking dampening in `GameRenderer.ts`.
- Improved HUD messaging so the player sees objective, cargo state, target distance, and available interaction.
- Tuned vehicle feel slightly: lower top speed, stronger brakes, gentler steering, and bounded road recovery.
- Improved camera offset so the road is less blocked by the trailer.
- Cleared active keyboard input when the browser tab loses focus or becomes hidden.
- Prevented default browser handling for game keys.

## Verification

Commands run successfully:

```bash
npm.cmd run build
```

Manual/browser verification:

- Fresh production build loaded in browser from `dist`.
- Canvas rendered correctly.
- HUD displayed the current pickup objective and target distance.
- Browser console reported no errors during smoke test.
- Core Systems Refactor keeps pickup at `(-4.2, 0, 46)` and delivery at `(4.2, 0, 330)`.

Simulation verification:

- Starting mission phase is `pickup`.
- Interacting while parked in the pickup zone changes phase to `hauling`.
- Interacting while parked in the delivery zone changes phase to `delivered`.

## Known Limitations

- The world is intentionally simplified for systems testing and is no longer a detailed industrial route.
- There is no collision system, traffic, advanced economy, save system, or route map.
- The truck is built from simple primitives rather than GLB assets.
- Dev server behavior may vary on this Windows/sandbox setup when port `5180` is already occupied; production build is the reliable verification path.

## Recommended Next Stage

Recommended systems work:

- extract mission/economy persistence into a save module;
- split trailer behavior into its own simulation helper if reverse handling is added;
- introduce lightweight test coverage for pickup, attach, delivery, settings normalization, and menu input blocking.
