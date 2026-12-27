# Media attribution

Except for expressly credited recorded footage below, visuals and sound are original and made for this project.

| Media | Source | Licence |
| --- | --- | --- |
| Scene artwork (all 20 scenes) | Procedural painter in `src/engine/visual` | MIT |
| Video loops (`scenes/*/480p|720p.webm|mp4`) | Rendered from the same painter by `scripts/render-media.mjs`, encoded with ffmpeg (libvpx-vp9, libx264) | MIT |
| Thumbnails (`/thumbs/*.webp`) | Rendered by `scripts/render-media.mjs` | MIT |
| Ambient sounds (14 tracks) | Synthesized on the device by `src/engine/audio/dsp` | MIT |
| App icons | Drawn from `public/favicon.svg` by `scripts/gen-icons.mjs` | MIT |
| Fonts | Fraunces and Instrument Sans via `@fontsource-variable` | SIL Open Font License 1.1 |

No third-party footage, photos, recordings or remote URLs are used. Sizes and SHA-256 hashes of every video file are listed in `src/data/media-index.json`, and downloads are verified against them.

Files you import in the scene builder stay in your browser's storage. They are never uploaded, and they aren't covered by this file.

## V2 cinematic concept art
The individual `/cinematic/*.webp` stills and corresponding `/thumbs/*-cinematic.webp` were newly generated with OpenAI's built-in image generator for WindowEscape. No third-party footage or recording was retrieved. Prompt summaries and usage distinction are in docs/V2-CINEMATIC.md; source dimensions, checksums and crop/window masks are recorded in src/data/cinematic-index.json. Original runtime renderer and sound assets are unchanged.

## Recorded footage — Flic-en-Flac Shore

Camera footage: *Vagues à la plage de Flic-en-Flac*, Benoît Prieur, 19 February 2018, Flic-en-Flac, Mauritius. [Source](https://commons.wikimedia.org/wiki/File:Vagues_%C3%A0_la_plage_de_Flic-en-Flac.webm) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The author explicitly dedicated the work to the public domain under CC0; original file SHA-1 e4e2fac59affce7e300b7817c2f70007df759a75 verified. See Commons page revision 806391765. Structured metadata also lists CC BY-SA, but the author's explicit CC0 dedication is the selected grant. We edited the recording with a one-second crossfade, made 20-second 24fps silent loops at 480p, 720p and native 1080p, and derived the poster from an actual frame. Original audio is removed; independent surf and wind tracks are synthesized locally, not field recordings.
