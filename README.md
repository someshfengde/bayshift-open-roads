# BayShift • Open Roads

[Play on GitHub Pages](https://someshfengde.github.io/bayshift-open-roads/)

A single-player Three.js driving game with 24 unlocked vehicles, two city variants, and more than 100 km of roads. Explore the coast, take on a circuit race, pick up fares, or practice stunts and drifting. Use Settings to change the weather, graphics, and sound.

## Concept cars

The garage opens on the Apex R1. Its top speed is 520 km/h or 754 km/h with nitro. It has the strongest grip, acceleration and brakes in the garage. Use the handbrake for a deliberate slide.

Select the next car, Stratos VT, and start Free Roam. Press F or tap Fly for vertical takeoff. Use the driving controls to steer and accelerate. Hold J to climb or Q to descend, or use the on-screen arrows. Brake to hover. When Land turns green over a clear road, press F or tap Land for automatic touchdown. Reset returns you to a road. The Stratos stays in driving mode during timed events.

Choose **Manta RX** (vehicle 24) for amphibious driving. Start Free Roam in City and accelerate straight through the breakaway waterfront railing. The wheels retract, the floats extend and the water jets take over automatically. Use the usual throttle, steering, brake, reverse and nitro controls. Water speed reaches 194 km/h or 281 km/h with nitro. Drive onto shore to switch back to wheels.

## Events and personal bests

- **Race** follows 69 gates. The HUD shows your place, time and next gate. The yellow line on the map shows the remaining course.
- **Cab run** gives you three minutes to complete three fares. Follow the yellow route and slow below 35 km/h inside each ring. Missing a turn updates the route.
- **Stunts** records your longest jump in 90 seconds. **Drift** gives you two minutes to build a score.

The results screen shows your best time, jump or drift score on that map. Records stay in this browser when local storage is available. Each hosted address and offline copy may have its own storage.

## Street interactions

Hold E or the horn button to sound the horn. Drivers check for space before moving aside. They also watch for vehicles crossing their path and slow down when closing in on a slower car. Pedestrians may step away from an approaching vehicle.

Light impacts knock pedestrians down temporarily. Severe impacts can be fatal, without gore. Trees, streetlights and traffic signals fall on impact. The car loses a little speed and takes no damage. Restarting a drive restores the streets.

## Jumps and ramps

Drive fast over the crest of a hill to catch air. The car carries its momentum until it meets the road again. Slow approaches and flat stretches keep the wheels on the ground.

In Settings, switch **Free Roam ramps** on to see 29 orange ramps on each map, including six on Summit and six on Coast. Follow the arrows on the map and the chevrons on each ramp. Use nitro on a straight approach for bigger jumps. The switch defaults to Off and saves in your browser. Stunts always has ramps. Hill jumps work with either setting.

## Night driving and water

Select **Settings → Time & weather → Night** or press **H** to cycle through the six presets. Headlights come on automatically. Knocking down a streetlight puts it out.

A fast jump can carry the car across the channel. Shallows slow the car and you can steer back out. In deep water every car except the Manta RX floats briefly before returning to a nearby road. Press **R** or tap Reset for immediate recovery.

## Phone and tablet

Landscape gives you the widest view of the road. Hold an arrow to steer with your left thumb. Use your right thumb to drive. Slide from Gas to Nitro for a boost, or to Drift to engage the handbrake with throttle. Hold Brake to stop and reverse.

Click or tap the minimap to open the world map. Free roam offers nine fast-travel stops. The top buttons sound the horn, reset the car, switch cameras, open photo mode, and pause. Pause to adjust traffic and settings.

## Keyboard

| Action | Keys |
| --- | --- |
| Drive, steer, brake and reverse | WASD or arrow keys |
| Nitro | Shift with throttle |
| Handbrake | Space |
| Sound horn | E |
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

## Checks

With Node.js 20 or newer and Chrome installed, run `npm ci` and `npm test`. The first suite isolates the collision solver. The browser suite builds a temporary offline game with test controls, checks all vehicle starts and resets, samples both circuits, runs the rival drivers, and checks water, flight and event transitions. The event tests move the player to gates to check scoring separately from steering.

## Credits

- [Three.js](https://threejs.org/) is distributed under the MIT license. See [the bundled notice](src/credits.html).
- [Lamborghini Aventador by Arion Digital](https://sketchfab.com/3d-models/lamborghini-aventador-888e37a3641d4f7b94bc1a39396e2441) and [Ferrari 458 Italia by vicent091036](https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6) are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Their geometry, paint, materials and wheels have been adapted for gameplay.
- Apex R1, Stratos VT and Manta RX are original procedural models built for BayShift.
- Other vehicle models come from [Mint](https://mint.gg/free-3d-car-models). Environment textures and lighting assets come from [Poly Haven](https://polyhaven.com/license).
