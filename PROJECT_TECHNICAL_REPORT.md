# ETS3 Browser MVP Technical Report

## Current State

ETS3 is a lightweight browser truck-driving MVP built with Vite, TypeScript, Three.js, HTML, and CSS. It does not use React, a game engine, a physics engine, external models, or extra gameplay libraries.

The current build focuses on the core feel of a small Euro Truck Simulator-inspired delivery loop:

- job selection with five delivery jobs;
- start at depot, drive to pickup, couple trailer, drive to delivery, park, complete job;
- engine start/stop and parking brake;
- automatic transmission with RPM, gears, shift delay, and gear-dependent torque;
- axle-based truck steering where A/D steer the front wheels and the body turns only while moving;
- articulated trailer simulation with independent trailer heading, hitch constraint, delayed alignment, reverse jackknife control, and real trailer angle HUD;
- hitch-to-hitch coupling with alignment checks and a short coupling animation;
- orientation-aware parking based on trailer position, speed, and angle;
- DOM HUD, navigator, parking assist, job/result screens, pause/settings/controls menus;
- Web Audio engine layers, brake hiss, coupling clank, success sound, and impact feedback;
- bounded tire marks, dust, and smoke effects;
- day/night cycle with accelerated game time, dynamic sky/fog/sun colors, night lamps, and auto headlights;
- basic weather system with Clear, Fog, and Rain modes;
- primitive-based low-poly truck, trailer, road, depot, pickup, and delivery visuals;
- chase, close, parking, and free camera modes.

## Architecture

The simulation is the source of truth. Rendering, audio, HUD, and menus are adapters that read the current `GameState`.

- `src/game/Game.ts`: frame loop, input/simulation/render/audio/UI coordination, settings application, F3 debug toggle.
- `src/game/input/InputManager.ts`: persisted action-to-key mapping and key conflict detection.
- `src/game/input/KeyboardInput.ts`: raw keyboard state, queued one-shot actions, input enable/disable while menus block gameplay.
- `src/game/simulation/TruckSimulation.ts`: truck state, engine, parking brake, transmission, steering, trailer, coupling, collision response, delivery flow.
- `src/game/simulation/types.ts`: shared state and input types.
- `src/render/app/GameRenderer.ts`: Three.js scene, cameras, graphics quality, vehicle visual sync, lights/material animation, pooled tire effects.
- `src/render/lights/createLights.ts`: reusable ambient/hemisphere/sun rig used by the day/night cycle.
- `src/render/objects/createTruckView.ts`: primitive-based truck model.
- `src/render/objects/createTrailerView.ts`: primitive-based trailer model.
- `src/render/objects/createWorldView.ts`: simplified mechanic-testing world, pickup/delivery frames, route visuals.
- `src/render/lights/createLights.ts`: static scene lighting.
- `src/audio/AudioEngine.ts`: Web Audio engine, road/wind, brake, coupling, engine start/stop, impact, and success sounds.
- `src/ui/Hud.ts`: gameplay HUD and feedback chips.
- `src/ui/GameMenu.ts`: main menu, pause, settings, controls, job selection, FPS setting.
- `src/ui/DevDebugOverlay.ts`: F3-only development stats overlay.
- `src/styles.css`: DOM HUD/menu/debug styling.

## Controls

Defaults are stored through the Input Manager and can be changed in Settings.

- `W` / `ArrowUp`: throttle.
- `S` / `ArrowDown`: brake, then reverse at low speed.
- `A` / `ArrowLeft`: steer front wheels left.
- `D` / `ArrowRight`: steer front wheels right.
- `E`: interaction for coupling or delivery completion.
- `R`: reset vehicle.
- `C`: camera mode.
- `Esc`: pause.
- `I`: engine start/stop.
- `Space`: parking brake.
- `Z`: left indicator.
- `X`: hazard lights.
- `V`: right indicator.
- `F3`: developer debug overlay.

## Day/Night Cycle

`TruckSimulation` owns `gameTime` as a 0-24 hour value. Time advances by `minutesPerRealSecond`, which defaults to `8` and can be changed in Settings with the Time Speed slider.

Settings also include:

- `Set Time`: jumps the simulation clock to a chosen time of day;
- `Auto Headlights`: lets the renderer turn truck headlights on during night hours.

`GameRenderer` reads `gameTime` and interpolates between day/night keyframes:

- 00:00: dark blue night, low sun intensity, shorter fog range, lamps on;
- 06:00: warm morning, soft orange sun, medium visibility;
- 12:00: bright neutral day, long visibility, lamps nearly off;
- 18:15: orange evening, warmer fog and sunlight;
- 21:00: blue night, lower visibility, lamps on.

The scene creates ambient, hemisphere, directional sun, and sun-disc objects once. The cycle only updates color, intensity, fog range, and positions each frame.

Night Visibility Fix v1 keeps night atmospheric but playable:

- night ambient and hemisphere light are brighter blue instead of near-black;
- moonlight uses the existing directional sun light at low intensity;
- truck headlights now include one reusable forward `SpotLight` plus brighter emissive lenses;
- road/depot lamps include a limited set of reusable `PointLight` objects with shadows disabled;
- road marking material gets a subtle night emissive boost;
- night fog starts farther away and uses a longer range so it does not swallow the road.

Headlights & Lighting System v1 adds a proper vehicle lighting layer:

- `L` cycles manual light modes: Off -> Parking -> Low Beam -> High Beam -> Off.
- Settings `Auto Headlights` keeps an automatic mode active until the player switches lights manually.
- AUTO resolves to Low Beam during night hours and Off during daytime.
- Parking Lights use marker/tail light emissive only and do not cast a driving beam.
- Low Beam uses two warm reusable `SpotLight` beams with a wide cone and medium range.
- High Beam uses the same reusable beams with higher intensity, narrower angle, and longer range.
- Headlight geometry was retuned for ETS-style night driving: Low Beam now reaches about 78 m with a wide 43 degree cone, while High Beam reaches about 170 m with a stronger 30 degree cone and slower falloff.
- The two beams overlap ahead of the truck and aim farther down the road instead of ending close to the bumper.
- Rear lighting is split into marker lights, brake lights, reverse lights, indicators, and hazards.
- Trailer lights are split into marker lights, brake lights, reverse lights, side markers, indicators, and reflectors while attached.
- Street lamps use a small bounded set of reusable `PointLight` objects with shadows disabled.
- No vehicle or street light objects are created in the update loop.

## Weather System v1

Weather is owned by `TruckSimulation` and exposed through `GameState.weather`.

Weather state:

- `weatherMode`: `clear`, `fog`, or `rain`;
- `rainIntensity`;
- `fogIntensity`;
- `wetness`.

Controls:

- `F6`: Clear -> Fog -> Rain -> Clear;
- Settings -> Weather can set the mode directly.

Modes:

- Clear: normal day/night lighting and dry road materials.
- Fog: cold grey-blue fog, shorter visibility, no rain particles, dry handling.
- Rain: bounded rain streak particles, small wheel splash particles, darker/glossier asphalt, darker yard/shoulders, mild haze, and wet handling.
- Wet Road v1: rain wetness rises/dries smoothly, wet asphalt uses a darker color, lower roughness, and a tiny metalness lift so existing headlights and street lamps read as soft highlights without visible fake reflection planes.

Rain driving feel is intentionally light:

- braking is slightly weaker via `rainBrakeMultiplier`;
- grip/steering/acceleration are slightly reduced via `rainGripMultiplier`.

Performance:

- rain and splash effects use fixed pools;
- rain particles are hidden in Clear/Fog;
- no rain materials, geometries, or lights are created during update;
- wet road polish does not add extra reflection meshes; it only updates shared material properties;
- F3 debug particles include rain/splash counts.

## Stability Pass v1

The current stability pass focuses on avoiding long-session slowdown and fixing reset/debug gaps without changing gameplay.

Performance checks and limits:

- Tire marks, dust, and smoke use fixed pools in `GameRenderer`.
- Current effect limits are 24 tire marks, 16 dust puffs, and 8 smoke puffs.
- Effect geometry is reused per pool; effects are hidden and recycled instead of being created every frame.
- `clearEffects()` resets all effect pools and spawn timers on new delivery, restart, and vehicle reset.
- Dynamic vehicle lights use emissive materials, not new real-time lights per frame.
- Scene lighting is created once in `createLights.ts`.
- Active light count is available through `GameRenderer.getPerformanceStats()`.
- Graphics quality changes shadow usage and pixel ratio instead of recreating the scene.

Bug checks:

- Parking brake uses `approachZero(speed, 0, decel)` style logic and cannot push speed through zero into reverse.
- Reset now turns the engine off, cancels engine start, sets parking brake on, clears speed/RPM/gear, cancels coupling animation, and resyncs attached trailer to the hitch.
- Trailer collision response no longer uses aggressive side push-out. It damps speed, applies a small bounce along travel direction, uses impact cooldown, and adds damage once per impact window.
- Coupling is hitch-to-hitch only: truck hitch distance, trailer hitch distance, heading alignment, and low speed are all checked before interaction can start.
- Trailer remains an independent articulated body while attached and does not copy truck heading directly.
- Engine idle vibration is disabled when the engine is off.

## Debug Overlay

Press `F3` to toggle the developer debug overlay.

It displays:

- FPS;
- active particles;
- active tire marks;
- active real lights;
- speed;
- trailer angle;
- engine state;
- parking brake state.

The overlay only collects renderer performance stats while it is visible or while the normal FPS setting is enabled.

## Tuning Constants

Main tuning lives in:

- `VEHICLE_TUNING` in `src/game/simulation/TruckSimulation.ts`;
- `EFFECT_TUNING` and `SUSPENSION_TUNING` in `src/render/app/GameRenderer.ts`;
- `DAY_NIGHT_KEYFRAMES` in `src/render/app/GameRenderer.ts`;
- `NIGHT_VISIBILITY_TUNING` in `src/render/app/GameRenderer.ts`;
- `HEADLIGHT_TUNING` in `src/render/app/GameRenderer.ts`;
- `WEATHER_RENDER_TUNING` in `src/render/app/GameRenderer.ts`;
- `WEATHER_TUNING` in `src/game/simulation/TruckSimulation.ts`;
- `AUDIO_TUNING` in `src/audio/AudioEngine.ts`.

Important vehicle values include:

- `wheelbase`, `maxSteerAngle`, `steerSpeed`, `steerReturnSpeed`;
- `parkingBrakeDecel`, `parkingBrakeStopThreshold`;
- `gearMaxSpeeds`, `gearTorque`, `shiftDuration`, `rpmResponse`;
- `hitchAttachDistance`, `hitchAttachAngle`, `hitchSpeedLimit`;
- `hitchToAxleDistance`, `trailerFollowRate`, `trailerHeadingDamping`, `maxJackknifeAngle`;
- `trailerImpactSpeedDamping`, `trailerImpactBounceDistance`, `trailerImpactDamageMultiplier`, `trailerImpactCooldown`.

## Known Limitations

- The map is intentionally simplified for systems testing and is not a finished industrial zone.
- Vehicle and trailer visuals are still primitive-based and not production model quality.
- Collision is lightweight and only covers the truck/trailer interaction needed for the MVP.
- There is no traffic, AI, advanced road network, full save/career system, or realistic tire model.
- The free camera is useful for inspection but is not a production photo mode.

## Verification

Required verification command:

```bash
npm.cmd run build
```

Recommended manual smoke test:

1. Start the game, press `W` before engine start: truck should not move and HUD should explain why.
2. Press `I`, wait for engine start, release parking brake with `Space`, drive forward.
3. Press `Space` while moving forward: truck must stop without rolling backward.
4. Reset with `R`: engine should turn off, parking brake should be on, speed/RPM should be zero, effects should clear.
5. Drive to pickup and try coupling from the side: it should fail or count as a collision, not attach.
6. Align hitch-to-hitch, stop, press interaction: coupling animation should complete.
7. Drive and turn with trailer: trailer angle should change naturally.
8. Park in the delivery frame: distance, speed, and angle must be OK before delivery can complete.
9. Toggle `F3`: debug overlay should show stable effect counts and no unbounded growth.
