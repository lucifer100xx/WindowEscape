# Progress

Last updated: 2027-01-01

## Status

Phases 0–6 are done and verified: typecheck, production build, 65 unit tests and 24 end-to-end tests (desktop and mobile) pass. Phase 7 is written up as a platform plan in [docs/ROADMAP.md](docs/ROADMAP.md); nothing native is built or claimed.

## Completed

- **Foundation:** Vite + React 19 + TypeScript (strict), Tailwind 4, Zustand stores persisted to IndexedDB, routing with lazy-loaded pages.
- **Library:** 20 original scenes (12 classic, 8 Explore Bengal). Each has metadata for tracks, defaults, supported times and weather, journeys and licence. The UI only shows the controls a scene declares.
- **Visual engine:** Canvas 2D procedural painter with seamless periodic animation. Live rain, snow, fog, glass condensation, dust and opt-in lightning. Brightness and warmth overlays, crossfades, Eco/Balanced/Cinematic profiles. Rendering pauses when the tab is hidden.
- **Sound engine:** 14 tracks synthesized in a worker. Equal-power crossfaded loops, mixer, presets, master and mute, sleep fade, thunder tied to lightning, user-gesture unlock.
- **Player:** play/pause, prev/next, fullscreen, auto-hide, hard hide, panels (sound, atmosphere, timers, quality and offline), favorite, download, keyboard shortcuts (ignored while typing).
- **Modes:** Escape, Focus (wall-clock pomodoro, tasks, stats), Sleep (countdown, dimming, fade, stop), Journey (progress drives scenery and time of day), Desk (draggable, keyboard-movable widgets).
- **Offline:** installable PWA with a precached app shell. Per-scene downloads use 1 MiB range requests and are resumable. Each file is SHA-256 verified before it counts as downloaded, then stored in Cache Storage. Startup re-checks the cache. Quota checks, storage view, persistence request, clear cache.
- **Media:** `scripts/render-media.mjs` renders thumbnails (all scenes) and VP9 and H.264 loops at 480p and 720p (4 starter scenes, 6.3 MB total) from the engine itself, and writes sizes and hashes to `src/data/media-index.json`. `scripts/gen-icons.mjs` makes the PWA icons.
- **Customization:** scene builder (your image or video, up to 4 audio files, effects, tone, thumbnail). Files are validated by decoding them and stored only in IndexedDB. Config export/import, edit and delete with blob cleanup. Collection page, settings, preferences backup with zod validation.
- **Docs:** README (install, test, deploy), `public/media/ATTRIBUTION.md` (every asset is original; fonts are OFL), `docs/ROADMAP.md` (Capacitor and Tauri plan).
- **Tests:** Vitest covers DSP loops and determinism, pomodoro, download manager (fake server and cache), manifest and media hashes, backup schemas and utilities. Playwright covers explore, player, shortcuts, auto-hide, mixer, focus timer, journey, offline playback, builder, settings, mobile sheets, and axe WCAG A/AA scans.

## Problems found and fixed during verification

- An infinite render loop on load: a Zustand selector returned a new array on every render (`StatusPill`).
- Quick repeated ←/→ presses stepped from a stale scene.
- Escape did nothing while typing in a panel's field.
- The Explore hero was blank on phones (thumbnail collapsed to zero height).
- Mode tabs were unreadable over a bright sun.
- Player controls showed through mobile bottom sheets.
- Scene-file import demanded all 14 track levels.
- The render script broke when the dev server hot-reloaded mid-render.
- The reduced-motion description overstated what it does.

## Decisions

- **All visuals and audio are original and generated locally.** No stock footage, no external URLs, so nothing can break or need a licence. Video loops are pre-rendered from the same engine; weather and window frame stay live on top, so time and weather controls stay honest.
- **Video loops only exist for one time of day.** Other times switch to the live render, and the UI says so.
- **Downloads use Cache Storage plus blob URLs,** not service worker interception of `/media/`, so playback works with or without the worker.
- **Lightning is off until allowed in Settings,** and always off under reduced motion.
- **Scene media stays local:** exported scene configs never contain it.

## Remaining work

- Phase 7 build-out: Capacitor (Android) and Tauri (Windows) shells, following docs/ROADMAP.md. Live wallpaper and background audio are not implemented and must not be claimed until built and tested on device.
- Optional: 1080p loops, more video-backed scenes, Firefox and Safari e2e runs (only Chromium is tested here).
- Possible: a vendor chunk split. The main bundle is 351 kB (113 kB gzip).

## V2 cinematic upgrade — 2026-12-27
20 original high-detail stills, one per built-in environment, bundled offline with gentle drift and real live weather (not camera footage). Actual 20s 1080p Rainy Train rendered from original procedural engine with VP9 and H.264, legacy 480p/720p kept. Updated photo window weather clipping and live water/boat/wood detail, capped canvas memory. Journey overlay fix, mobile Create, smaller/clearer controls, daily focus goal + seven-day activity, timed scene playlist, rain-sound link, quick mixes, local clock atmosphere, supported video PiP and full local personal-media packages. No new external service or telemetry. See docs/V2-CINEMATIC.md for limitations and asset prompts. Real mobile hardware, 4K and authentic moving footage are not yet verified/delivered. Review branch only; live/default branch unchanged.

## Native HD extension (27 Dec)
Forest Cabin now has two new original native 1920×1080 codec variants, 24fps/480 frames/20s, with measured subtle motion and low loop-boundary differences. Old 480p/720p and Rainy Train 1080p assets are not modified. Added prepared-background export caching, bounded CPU encoder settings, verified master resume, actual MP4 codec identification and native media regression scripts. The cinematic photo mode remains a separate original still with live effects, not a claim of filmed video. Remaining HD motion loops: Midnight Tokyo and Ocean Retreat. See docs/V2-CINEMATIC.md for source evidence and exact hashes.
Verification: 94/94 unit tests across 11 files; production build including PWA; native Forest Cabin four-frame cached/uncached pixel equivalence; independent 1080p decoder/codec/hash validation for both new files; actual Chromium desktop explicit 1080p selection, 1920×1080/20-second playback, SHA-verified download and offline replay passed. Full mobile/Firefox/Safari sweep not rerun at this checkpoint.

## 2027-01-01 — Living Window (phase 1)
- Preserves the restored procedural/animated main branch (05c8744); no photographic backgrounds added.
- Scene-aware calmer, mist, rain and snow presets (only supported effects are shown); optional simulated three-minute weather moods during playback; manual overrides stop automatic weather and never auto-enable lightning.
- Weather intensities interpolate smoothly while playing. Paused weather controls update the static frame immediately. Existing local-time selector remains available for supported times.
- Replaced two stale cinematic-still browser checks with checks for the owner-requested animated-only catalog.

## 2027-01-01 — Bangladesh collection (phase 2)
The eight existing animated Bengal scenes are now highlighted together as বাংলার জানালা with Bengali and English discovery keywords; original IDs and saved favorites remain intact. Rain impact rings on pond/river surfaces, rooted sway in monsoon banana/palm and tea-garden/winter trees, plus animated original illustrated cycle rickshaws on Dhaka's wet street enhance the existing scenes. No footage or external media added.

## 2027-01-01 — Ambient mixer (phase 3)
Three original non-musical sound effects synthesized locally: soft river current/lapping, tin-roof rain impacts, sparse pond-frog croaks. Separate slider levels, existing independent mixer, and River/Monsoon/Village night quick mixes; default levels tailored to Padma, Bengal Monsoon and Rural Night. No new music or copyrighted recordings added. Existing generated-sound loop continuity tests cover new tracks automatically.

## 2027-01-01 — Personal Window (phase 4)
Original, open, wood, modern and arched window views; independent drapes/room lighting; names for saved scene presets, with appearance included in local preferences and backwards-compatible backup. Opening a saved preset restores exact atmosphere, sound and window design and disables automatic weather/time override. Existing favorites and custom media remain.

## 2027-01-01 — Focus & Sleep (phase 5)
Pomodoro quick schedules and minimal focus display. Sleep timer starts playback from its own user gesture, more duration choices, fade length clamped to session, and final dim state held after stopping until explicit restore/resume. Light changes interpolate; existing app-wide wall-clock timers and fullscreen are preserved.

## 2027-01-01 — Adaptive rendering and offline (phase 6)
Auto mode reacts to accessible low-battery/save-data hints and reduces FPS after sustained expensive frames, with a slow recovery to avoid oscillation; sustained severe frame costs also lower the automatic resolution tier. Explicit graphics presets remain manual. Canvas animation no longer keeps scheduling after a paused frame or when the tab is hidden; changes and visibility resume safely. Precache the small original thumbnails with the PWA shell so all animated windows and previews can open offline without video downloads. Legacy cinematic-still test assumptions were replaced with live-animation coverage. Existing original video playback, verified downloads and checksum downloader tests are retained.

### Final verification (2027-01-01)
- TypeScript typecheck: passed. Vitest: 90/90 across 14 files. Production PWA build: passed; 47 precache entries (~1007 KiB, including original thumbnails).
- Chromium full run 35/39 passed; repaired legacy/stale expectations, lazy thumbnail decode and playlist route timer; first retry 8/9, then exact latest build 4/4 including playlist, offline Bengal, personal preset and mobile controls. All 40 distinct browser scenarios passed across the full and targeted reruns (not a single all-green run). Original 1080p downloads/replay, standard 480p download/removal, desktop and mobile, keyboard, accessibility, all 8 Bengal windows offline, named presets, weather, sleep and focus flows were exercised.
- Actual production render captures inspected (Dhaka Rain, Padma wood/drape window); no JS runtime exceptions in those captures. Refined drape silhouette and rickshaw placement after visual inspection.
- Actual phone hardware FPS, battery consumption, native background playback, Safari and Firefox remain unverified. Automatic resolution/FPS adaptation is tested by synthetic measured-cost inputs, not a hardware benchmark. The pre-existing site statistics tracker was preserved and documented; all newly added weather/audio/preferences run locally.
- These are local source checkpoints on top of original animated main 05c8744. No remote push or deployment is implied by local testing.
