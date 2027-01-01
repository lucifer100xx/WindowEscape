# WindowEscape

*Your window to somewhere else.* Cinematic virtual windows, ambient sound, weather, journeys and focus tools, all running in your browser. No accounts or required media uploads. Your scenes, ambient sound generation, weather settings, presets and timers stay on-device. The site separately includes the existing ZeroStudio Stats page tracker.

## Run it

Needs Node 20+.

```bash
npm install
npm run dev          # http://localhost:5173
```

## Check it

```bash
npm run typecheck
npm test             # unit tests (Vitest)
npm run test:e2e     # end-to-end (Playwright, builds and serves the app)
```

## Build and deploy

```bash
npm run build        # outputs dist/
npm run preview      # serve dist/ locally on :4173
```

`dist/` is a static site: deploy it to any static host (Netlify, Cloudflare Pages, GitHub Pages, nginx). Two requirements:

- Serve `index.html` for unknown paths (SPA fallback), so `/play/…` links work.
- Keep HTTP range requests enabled for `/media/` (most hosts do), so downloads can resume.

## Living Window update (January 2027)
- The original animated artwork remains the visual source. Choose a scene, then Weather and light for supported time-of-day choices, simulated weather moods or optional evolving weather. Manual weather changes stop the weather cycle.
- Explore Bengal groups all eight existing Bangladesh settings; Bengali keywords such as পদ্মা or ঢাকা find them quickly.
- Sound mixer includes original river water, tin-roof rain and pond frog ambience, plus independently controlled existing tracks.
- Weather and light → Your window offers frame styles, drapes and room lighting; save a named preset for later replay.
- Focus mode has fast Pomodoro schedules and a minimal timer; sleep mode starts playback and holds a dim screen when the timer finishes.
- Automatic quality reacts to available device/battery/data-saving hints and sustained costly rendering, reducing resolution on prolonged severe frame cost. Manual Eco/Balanced/Cinematic profiles remain available.
- Once the installable PWA shell is cached, all live scenes and original thumbnails work offline. Existing optional procedural video downloads remain available where the catalog includes them.

## Media

All scenes are drawn by the app's own engine and all sound is synthesized on the device. To regenerate thumbnails and the starter video loops (needs ffmpeg with libvpx-vp9 and libx264):

```bash
npm run media:render   # or: node scripts/render-media.mjs --thumbs | --videos | --only <sceneId>
npm run media:icons
```

## Layout

- `src/engine/visual` – procedural scenes and weather
- `src/engine/audio` – sound synthesis and mixer
- `src/offline` – downloads and the service worker
- `src/features` – pages (explore, player, modes, collection, builder, settings)
- `src/store` – persisted state

Progress, decisions and remaining work are in [PROGRESS.md](PROGRESS.md). Media sources are in [public/media/ATTRIBUTION.md](public/media/ATTRIBUTION.md), and the Android and Windows plan is in [docs/ROADMAP.md](docs/ROADMAP.md).
