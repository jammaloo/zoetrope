# The Pocket Zoetrope

A static, phone-first optical toy. Spin the phone face-up on a stable phone spinner, or turn the disc with a mouse, touch, or the arrow keys. In **Try virtual spin**, flick the disc or press **Give it a spin** for a simulated turn with friction. The normal sensor experience never plays on a timer.

## Run and deploy
[Open the GitHub Pages site](https://jammaloo.github.io/zoetrope/).


```sh
python3 -m http.server 8000
```

Open `http://localhost:8000` for desktop testing. For sensor testing on a phone, serve the project over **HTTPS** from a static host. A plain HTTP address on the local network is usually not a secure context. Open the page directly in Safari on iPhone or Chrome on Android, then tap **Enable motion** and grant any requested permissions. No build, account, backend, or network fonts are required.

Use **Settings → Calibrate upright** with the phone face-up and pointing in the desired viewing direction. Tap the display to reveal controls after a spin. The app uses the Screen Wake Lock and Fullscreen APIs where available, with a viewport-filling fallback. **Shift+D** or the small diamond in the cabinet footer toggles diagnostics.

## Code

- `src/motion.js`: integrates the screen-normal gyroscope rate, rejects low-rate jitter, and unwraps orientation headings if gyroscope data is unavailable. The discrete frame index and the counter-rotation are derived independently from the accumulator.
- `src/studies.js`: eight original Canvas ink illustrations. Add a study by appending a single-turn pose function with a phase in `[0, 1)`.
- `src/renderer.js`: cached instrument face and Canvas rendering for Magic Window, Traditional Zoetrope, and Kaleidoscope.
- `src/app.js`: sensor permissions, controls, wake lock, touch and virtual inertia, and animation-frame scheduling. Unchanged scenes are not redrawn.

```sh
npm test       # motion math, wraparound, calibration, hysteresis, inertia
npm run check  # syntax-check browser modules
```

## Physical-device check

With an iPhone and an Android phone on a suitable spinner away from edges, check permission grant and denial, calibration, a slow 90° turn (frame 7 of 24), several full turns, a reversal, and a stationary hold. Check that the subject remains upright, test changing screen orientation, and confirm controls can be revealed after rotation. Report the device and browser if counter-rotation drifts or sensor updates stop. Orientation fallback quality depends on the device and surrounding magnetic interference.
