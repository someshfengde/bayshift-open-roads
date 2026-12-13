# BayShift • Open Roads

[Play on GitHub Pages](https://someshfengde.github.io/bayshift-open-roads/)

A single-player Three.js driving game with 23 unlocked vehicles, two city variants, and more than 100 km of roads. Explore the coast, take on a circuit race, pick up fares, or practice stunts and drifting. Use Settings to change the weather, graphics, and sound.

## Autopilot

In Free Roam, face along a road and press B or tap Autopilot. All 23 vehicles can follow a continuous route on either map, even with traffic turned off. The Stratos VT uses autopilot on the ground.

Press − or +, or use the on-screen buttons, to set a ceiling from 20 to 180 km/h in 10 km/h steps. The speedometer shows your actual speed. The car slows for curves, traffic and red lights. The highlighted control shows what it is doing.

Steer, accelerate, brake, drift, use nitro or toggle autopilot again for manual control. A blocked road or collision can also return control to you. Reset, fast travel and takeoff cancel autopilot.

## Concept cars

The garage opens on the Apex R1. Its top speed is 520 km/h or 754 km/h with nitro. It has the strongest grip, acceleration and brakes in the garage. Use the handbrake for a deliberate slide.

Select the next car, Stratos VT, and start Free Roam. Press F or tap Fly for vertical takeoff. Use the driving controls to steer and accelerate. Hold E to climb or Q to descend, or use the on-screen arrows. Brake to hover. When Land turns green over a clear road, press F or tap Land for automatic touchdown. Reset returns you to a road. The Stratos stays in driving mode during timed events.

## Phone and tablet

Landscape gives you the widest view of the road. Hold an arrow to steer with your left thumb. Use your right thumb to drive. Slide from Gas to Nitro for a boost, or to Drift to engage the handbrake with throttle. Hold Brake to stop and reverse.

Tap the minimap to open the world map. Free roam offers nine fast-travel stops. The top buttons reset the car, switch cameras, open photo mode, and pause. Pause to adjust traffic and settings.

## Keyboard

| Action | Keys |
| --- | --- |
| Drive, steer, brake and reverse | WASD or arrow keys |
| Nitro | Shift with throttle |
| Toggle Free Roam autopilot | B |
| Lower or raise the autopilot speed | − or + |
| Handbrake | Space |
| Settings, cycle weather, mute | O, H, M |
| Traffic density and pace | T, Y |
| Map and fast travel | G then 1–9 in free roam |
| Camera, photo mode, reset | C, P, R |
| Pause or resume | Esc |

## Run locally

Use a modern browser with WebGL 2 and hardware acceleration. The playable files are committed in `docs/`. To run them from the repository root with Python 3, use the following command.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost](http://127.0.0.1:8000). Choose Eco if performance is low.

## Build and play offline

Edit the game in `src/game.js` and the interface in `src/index.html`. The asset modules reference the packed resources in `docs/assets*.js`. Keep these files together. With Node.js and npm installed, run

```sh
npm ci
npm run build
```

This updates `docs/index.html` for Pages and writes a single offline `BayShift.html` in the repository root. Open the latter directly in a desktop browser without a server.

## Credits

- [Three.js](https://threejs.org/) is distributed under the MIT license. See [the bundled notice](src/credits.html).
- [Lamborghini Aventador by Arion Digital](https://sketchfab.com/3d-models/lamborghini-aventador-888e37a3641d4f7b94bc1a39396e2441) and [Ferrari 458 Italia by vicent091036](https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6) are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Their geometry, paint, materials and wheels have been adapted for gameplay.
- Apex R1 and Stratos VT are original procedural models built for BayShift.
- Other vehicle models come from [Mint](https://mint.gg/free-3d-car-models). Environment textures and lighting assets come from [Poly Haven](https://polyhaven.com/license).
