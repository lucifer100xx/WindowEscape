# Progress

Last updated: 2026-12-18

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

## Recorded shore footage checkpoint (verified)
Camera-recorded Flic-en-Flac beach (Mauritius) is an additional scene; existing Ocean Retreat and 20 original art scenes remain. Credited CC0 author Benoît Prieur; source checksum verified, video-only 20-second crossfade edit, 480p/720p/native 1080p. Real footage and recorded-still labels are distinct. Independent original surf/wind synthesis, no source audio or new music. The new surf track uses irregular swells, crest hiss, receding foam and reduced peak; standalone 32 kHz synthesis checks passed. Production TypeScript/Vite/PWA build passed; 95/95 unit tests across 11 files passed; two focused actual Chromium regressions passed: native 1080p 20s decode, SHA-verified offline download and replay; mobile-size 480p playback, source/license credits, actual still fallback, playable surf/wind mixer with no music. Full cross-browser and physical-device suite not rerun.

Native 1080p delivery encode optimized to 10,423,171 bytes (H.264 High avc1.640028, 1920×1080, 24 fps, 480 frames / 20.000 s). Original high-quality native encode retained privately. Relative to prior delivery encode, 960×540 all-frame SSIM 0.9830; compact loop seam mean RGB error 3.38 vs adjacent 3.67, motion 31.41. No source audio.
Compact final encode verification: production build (48 PWA precache entries), 95/95 unit tests, actual Chromium native 1080p playback + verified offline download/replay, and mobile-size recorded beach 480p playback, source attribution, poster and natural audio controls all passed. No manual live deployment.

## Recorded Bangladesh panorama — Padma Riverbank · Rajshahi
Authentic CC BY-SA 4.0 camera panorama by Roshu Bangal, Rajshahi, preserved as distinct scene alongside the original procedural Padma River. Silent native 1280×720 and derived 854×480, 480 frames/24fps/20s, trimmed 11.75–32.75s with one-second crossfade. RGB seam MAE 2.664 vs adjacent 2.628 (720p); 2.733 vs 2.650 (480p); genuine camera movement ~29.9. Actual frame poster, accurate credit and CC BY-SA 4.0 adaptations/edits; no false 1080p. Added independent synthesized river ripples, wind, birds; no soundtrack/source audio. 97/97 unit checks, production build 49 PWA entries and actual Chromium mobile-size 480/720 playback, offline SHA-verified download/replay, visible offline credit, actual poster and river mixer passed. No live deployment.

### 28 Dec — Bengal monsoon & Lovachora cinematic scenes

Kept all existing scenes. Added two separately labeled Bengal variants: Monsoon Veranda (fictional original photoreal AI-generated artwork animated with layered rain, eave drips and puddle ripples; not camera footage) and Lovachora Tea Garden (real still photograph by Shahriar Islam, CC BY-SA 4.0, artificially animated camera drift; not recorded video). Rendered 20 s / 24 fps / 480 frames, silent H.264; Monsoon 480/720, Lovachora 480/720/1080 from original 4096×1840 photo. No fake captured footage or 4K claim. Separate synthesized tin-roof rain and environmental ambience; retain offline stills and source credits. Native rendered variants decoded and measured; compact Lovachora 1080p 9,970,832 B, full downscaled SSIM 0.995305 vs higher-bitrate render. Final 100/100 unit tests; production PWA shell 51 entries; two focused Chromium mobile-viewport tests passed (480p/720p/1080p decode, offline verified download/replay, truthful labels/credits, tin rain AudioContext). Explicit main, no manual deployment.

## Bengal waters — real footage + generated foreground (28 Dec)
- Village Pond: genuine Bangladesh duck footage (Tanvir Rahat, CC BY-SA 4.0), crop and light grading, 6.5-second loop using a short optical-flow-aligned transition, original photoreal AI transparent wooden window foreground. 720p/480p delivery; no claim of a filmed window or native 1080p. Independent water/forest/bird/wind stems.
- Padma Twilight · Rajbari: genuine 3840×2160 source still by Nazmulasha (CC BY-SA 4.0), 20-second periodic lower-water animation; original boat and sky retained. 480/720/1080p, honest animated-photo label.
- All derived media silent; separate independent on-device ambience. Both source author/license/edit details visible in Quality panel and per-scene credits files.
- Verified five encoded variants, H.264, 24fps, native output sizes, 156/480 frames, file hashes. Pond 720p boundary RGB MAE 7.68 vs mean adjacent 6.699/max 11.883; twilight 1080p boundary .655 vs mean .137/max .541 at 320×180. Pond 480p compact rendition SSIM .95266 vs first 480p rendition, ~2.2 MB. Visual contact sheets inspected (motion-aligned short transition reduces double ducks). Short repeated nature footage remains perceptibly cyclic; twilight is a subtle animation of a real still, not camera footage.
- Final production build (53 PWA precache entries), 102/102 unit tests, 2/2 actual Chromium mobile-viewport browser tests for honest labels, playback, offline verified downloads, attribution and active sound mixer. 26 scenes total. No deployment performed.

## Dhanmondi and Kochikhali (28 Dec)
- Dhanmondi Rain Window: actual 2014 rooftop photo by Ibrahim Husain Meraj (CC BY-SA 3.0), cool color grade, original AI-generated fictional apartment foreground (curtain, plant and window), authored two-depth rain trails and moving glass droplets. Real photo and synthetic motion are labeled separately. 20s 24fps 480/720p loops, independent rain/city/wind stems.
- Kochikhali · Sundarbans: real native 1080p camera source by Yahya (CC BY-SA 4.0), actual landscape-only interval 16–31s, cropped vignette, modest 1.4× time expansion, one-second dissolve, 20-second 480/720p deliverables. No passengers or source soundtrack included; original river/forest/bird/wind ambience. Source identity SHA-1 confirmed.
- Four final H.264, video-only 480-frame renditions verified dimensions, durations, decoded frame counts and exact manifest hashes. 720p RGB MAE at loop boundary: Kochikhali 2.462 vs adjacent mean 6.109/max 16.556; Dhaka .768 vs .132/.709 (small absolute difference), decoded rain motion range 6.177 vs 3.615 initial version. Visual contact sheets and posters reviewed. Kochikhali is genuine moving footage, Dhaka animated photograph, no 1080 claim for cropped/composite sources.
- Production build + 104/104 unit tests + 2/2 actual Chromium 393×851 viewport E2E for playback dimensions, downloaded offline copies, license links and sound engine. 28 scenes total. No live deployment by this change.

## Legacy cinematic motion — Rainy Train and Forest Cabin (28 Dec)
- Existing scene IDs and all original video/still assets preserved. Rainy Train 480p/720p now adds genuine Swiss Rigi Railway daytime footage by Ddayzzz (CC BY-SA 4.0) inside the original fictional AI carriage matte, selected landscape-only 35–49s, blue-hour grade, slowed and dissolved for 20s. Rain and night are simulated, not captured. Independent existing audio and live rain controls retained.
- Forest Cabin 480p/720p adds a 20-second animated original photoreal still with moving distant mist, slight flicker and cup steam; not actual camera footage. Live weather remains separately adjustable.
- New per-video provenance, actual source labels/links, default Auto prioritizes the cinematic motion when available; explicit old 1080p, original still, time/weather, journey and live-render fallback remain. Existing cached copies use their exact saved URL, avoiding replacing or deleting user downloads. A legacy download can be removed and upgraded by its owner; older offline 720p bytes verified through a real browser fixture.
- Four H.264 silent renditions verified at actual 854×480 and 1280×720, 20s/480 frames, SHA256, no false native HD claim. RGB seam MAE train 3.899 vs adjacent mean1.836/max5.693; cabin .842 vs .036/.830; motion ranges55.75 and2.549. Actual train contact sheet and both final posters visually inspected. Existing clips and captured source audio not changed/used.
- Production build, 105/105 unit tests, 48/50 full desktop/mobile Chromium tests passed first run; the two stale Explore QA expectations (three Padma results and 15 Bengal scenes, lazy-loading test timeout) corrected and verified alongside nine other focused checks (11/11), including a newly added Train offline/credit/rain test. All 51 distinct browser tests passed across full run and corrective recheck. No production deployment, no forced user data migration.

## Legacy Midnight Tokyo and Ocean Retreat (28 Dec)
- Midnight Tokyo: actual 2014 Tokyo Tower nighttime time-lapse (mrhayata, Commons-reviewed CC BY-SA 2.0) with slowed/cropped/color-graded moving skyline through the original fictional AI apartment window. Night source is actual; room and live rain are simulated. Separate independent ambience. 480p/720p video loops.
- Ocean Retreat: genuine Washington Kalaloch Beach sunset surf by Joe Mabel (CC BY-SA 4.0), modest color grade and 1-second dissolve. Native 1920×1080 source retained as 1080p delivery plus 720/480p (no upscale). Independent environmental sound; all source audio removed. Naturally dark dusk image and foreground grass are preserved rather than falsely claiming original illustrated beach.
- Original scene IDs/stills/procedural assets, time/weather and saved offline URLs remain intact. Default Auto now shows cinematic motion. Accurate per-source real-vs-composite labels, credits, quality options and actual video-derived card posters for these two scenes. Quality note derives available resolutions rather than claiming a missing original 1080p.
- Five H.264 silent variants verified dimensions, 480 frames/24fps/20s and SHA256. Ocean 1080p seam RGB MAE1.984 vs adjacent mean1.141/max2.808 and motion59.228; Tokyo720p seam2.057 vs mean.608/max2.456 and motion55.268 at 320×180. Posters and contact sheets visually inspected.
- Production build, 105/105 unit and 22/22 focused actual Chromium tests (Explore thumbnails and accessibility, new city/ocean offline replay and license links, all prior legacy and HD offline paths). 28 scene IDs unchanged. No manual deployment.

## Legacy Winter Morning and Rural Night (28 Dec)
- Original photo-style AI Bengal art now has distinct 20-second animated loops. Winter Morning depicts a dew-covered field, slow low fog and localized grass motion. Rural Night has masked pond reflections, warm window light and subtle moving fireflies; rain/fog remain separately controlled and confined to the doorway. These are animated artwork, not actual recorded footage.
- Four silent H.264 480p/720p variants with 480 frames at 24fps, exact SHA256 and no misleading HD claims. Original stills and alternate time/live render retained. 720p decoded seam RGB MAE winter .946 vs adjacent mean .124/max .644 and motion range 7.007; rural .568 vs .037/.535 and motion 2.396 at 320×180. Posters and decoded contact sheets reviewed; subtle motion rather than fast artificial zoom.
- 105/105 unit tests, production build, 9/9 focused actual Chromium tests including both new scenes at 393×851 (playback, time/weather, verified offline, independent ambience and original still/live render), catalog thumbnails and accessibility. No manual deployment.

## Legacy Village Train Journey and Countryside Road Trip (28 Dec)
- Village Train Journey: genuine 2019 photographic landscape from "Rail to Nature" by রাইফেল (CC BY-SA 3.0, Wikimedia Commons, categorized under Bangladesh rail and landscape), cropped away from nearby occupants, lightly graded and gently animated inside the original fictional AI carriage. Accurate "Photo + AI" source label, not a claim of moving footage. Original day still and journey renderer retained.
- Countryside Road Trip: genuine 2022 car-windshield recording south of Madurai, Tamil Nadu, by Shyamal (CC0). Native 1920×1080 Commons transcode used without upscale; preserved actual dashboard and road, light grade and one-second dissolve. Day is the new default for the real video; original dusk artwork, other times and journey stages retained. No claim of Bangladesh location or nighttime recording. No source sound, no new music.
- Five silent 20-second H.264 video variants, exact hashes, 480 frames at 24fps; 480/720p photograph composite and 480/720/1080p real road footage. 720p train seam RGB MAE 2.084 vs adjacent mean .420/max 1.764, motion range 37.761; 1080p road seam 3.421 vs mean 5.357/max 11.879 and motion 89.710 at 320×180. Visual contact sheets checked; source credits and reproducible render scripts included.
- Production build, 105/105 unit and 23/23 actual Chromium browser tests (both new scenes on 393×851, quality/download/offline/credit/time and journey flow, prior player and catalog). 28 scene IDs unchanged. No manual deployment.

## Legacy Above the Clouds and Underwater World (28 Dec)
- Above the Clouds: real 2016 aircraft-window cloud and wing time-lapse by Fastily (CC BY-SA 4.0), selected stable sky, lightly graded and slowed, with original fictional AI cabin rim over the actual wing and sky (one-second loop dissolve). Original still and journey stages preserved.
- Underwater World: actual 2025 Red Sea reef and fish near Sharm el-Sheikh, Egypt by Kora27 (CC BY-SA 4.0). Selected 2–16s of the original recording, mild grade and 1.5× time expansion, one-second dissolve. Native 1920×1080 source, no upscale and no artificial fish. Both sources independently credited; no original source audio or new music.
- Five 20s/480-frame H.264 silent variants, SHA256 verified. Clouds 720p seam RGB MAE .990 versus adjacent mean .446/max 1.127 and motion 24.089; Reef 1080p seam 21.772 versus adjacent mean 17.295/max 40.887 and motion 200.028 (active underwater camera, not a static photo). Real decoded contact sheets reviewed.
- Production build and 105/105 unit tests; all 62/62 actual Chromium desktop/mobile regression tests passed on final manifest, including new offline downloads, source credit, journey and alternate time controls, all 20 original artwork assets, and eight 1080p offline cases. Initial concurrent QA used an old manifest (59/62); rebuilt final once integration finished and all 62 passed. No manual deployment. 18 of 28 scenes have prepared video; ten original scenes remain without the new cinematic motion.

## Cozy scenes and favorite persistence (28 Dec)
- Midnight Library: actual 2023 rainy Egyptian waterfront by Myousry6666 / Mohamed Ahmed Yousry (CC BY-SA 4.0), cropped, graded, 6–27s landscape passage without title cards, with the original fictional AI library arched mullions, lamp, flowers and desk retained. 20s loop with moving real reflections and independently adjustable live weather.
- Snowy Mountain Cottage and Rainy Coffee Shop: original photoreal AI artwork with distinctive authored motion, not recorded footage. Cottage has drifting valley mist, small falling snow, cup steam and candle light; café has slow glass trails, steam, warm candle light and rain-reflection shimmer. Baseline weather is part of artwork; extra live weather remains separately adjustable.
- All six silent H.264 480p/720p variants: 20s, 24fps, 480 frames, exact manifest hashes, visually checked decoded contact sheets. 720p RGB seam MAE library .726 vs adjacent mean .359/max .710 and motion 10.294; cottage .748 vs .059/.607 and motion 2.991; café .748 vs .063/.627 and motion 2.652 (320×180).
- A real regression check found a favorite could be lost when reloading immediately after clicking. Added a synchronous same-origin write-ahead journal for small library metadata, replay/cleanup after IndexedDB commit, deletion tombstone and clearDatabase cleanup. Existing IDB data remains intact, no migration or external data transfer. Five persistence unit cases and actual repeated rapid add/remove/reload regression.
- Final production build, 110/110 unit and ALL 66/66 actual Chromium desktop/mobile tests passed. Initial 23/24 focused run exposed the favorite persistence error, fixed before final full QA. 21 of 28 scenes now have cinematic video. No manual deployment.

## Space Station and Desert Campfire (28 Dec)
- Space Station: actual 25 May 2025 ISS astronaut sunlit Earth time-lapse, courtesy of Earth Science and Remote Sensing Unit, NASA Johnson Space Center. US public-domain imagery, original 1200×800; rotated, cropped and gently graded; 1.5× slowing and 1s dissolve behind the original fictional AI observation deck. No NASA endorsement, source audio, or native 1080p claim.
- Desert Campfire: actual flame recorded by Cary Bass (2007, author public-domain dedication), brightness keyed onto the original fictional desert artwork with subtle authored sand-light and ember motion. No source audio or real location claim. Both source URLs/credits and reproducible render scripts retained.
- Four 20s, 24fps, 480-frame video-only H.264 renditions at 854×480/1280×720, verified manifest SHA256. At 320×180 RGB MAE loop-boundary Space Station 3.126 vs adjacent mean 1.726/max 3.267, motion65.095; Campfire .737 vs .237/.678, motion3.805. Decoded visuals reviewed; existing artwork/live view and environmental audio preserved.
- Production build and 110/110 unit tests pass. Initial 23/24 focused Chromium tests revealed inherited non-square sample aspect ratio in the Space Station composite; corrected aspect metadata without re-encoding, added setsar to rendering script, rebuilt, and both focused playback/attribution/offline tests passed on the corrected assets. Existing 22/22 other focused regression cases passed. 23 of 28 scenes now have cinematic video. No manual deployment.

## Bengal classics — Padma, Sreemangal, Monsoon (28 Dec)
- Padma River: genuine 5 June 2024 golden-hour photo by Md. Tanvir Alam Limon, "The mighty river Padma" (CC BY-SA 4.0). Gentle grade, overscanned periodic water ripple and original fictional AI boat bow. Actual river and distant boats, synthetic movement and foreground. Different from prior Rajshahi footage and Padma Twilight. Portrait Satbaria footage was considered but not used: sandy view and weak landscape framing.
- Sreemangal: genuine 20 August 2017 photograph by Mar11 (CC BY-SA 4.0) from the Bangladesh Tea Research Institute area, with original fictional bamboo shelter matte, artificial camera drift and soft simulated-dawn haze; distinct from Lovachora. Original photo captured in daytime, no actual dawn claim or recorded motion.
- Bengal Monsoon: original photoreal AI veranda/pond artwork, distinct from Monsoon Veranda; three-depth moving rain masked away from sheltered posts/roof, edge drips, and periodic pond ripples. No outside footage or actual-location claim. All three preserve original still/live weather/time modes and independent audio; no source sound or music added. Two photo-derived composites and posters distributed CC BY-SA 4.0 with author, exact source, changes, license URL and source hash in per-scene credits.
- Six silent H264 square-pixel 480/720p files (20s, 480 frames, 24 fps) verified with ffprobe and exact manifest hashes. 720p seam RGB MAE at 320×180: Padma .576 vs adjacent mean .184/max .990, motion 8.483; Sreemangal 1.458 vs .616/4.625, motion59.451; Monsoon .931 vs .212/.854, motion4.675. Decoded frame sheets and full posters visually checked.
- Production build, 110/110 unit tests, 23/25 focused actual Chromium first run (Padma & Sreemangal reached offline/live fallback but concurrent execution exceeded 45s), then all 3/3 new tests passed serially with wider 90s test budget (15.6/9.5/9.2s actual). Other 22/22 focused Player/Explore tests passed unchanged. All three play, download verified offline, retain original cinematic/live modes and run sound engine. 26 of 28 scenes now have prepared cinematic motion. No manual deployment.
