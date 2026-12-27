# Media attribution

Except for expressly credited recorded footage below, visuals and sound are original and made for this project.

| Media | Source | Licence |
| --- | --- | --- |
| Scene artwork (all 20 scenes) | Procedural painter in `src/engine/visual` | MIT |
| Video loops (`scenes/*/480p|720p.webm|mp4`) | Rendered from the same painter by `scripts/render-media.mjs`, encoded with ffmpeg (libvpx-vp9, libx264) | MIT |
| Thumbnails (`/thumbs/*.webp`) | Rendered by `scripts/render-media.mjs` | MIT |
| Ambient sounds (including river ripples) | Synthesized on the device by `src/engine/audio/dsp` | MIT |
| App icons | Drawn from `public/favicon.svg` by `scripts/gen-icons.mjs` | MIT |
| Fonts | Fraunces and Instrument Sans via `@fontsource-variable` | SIL Open Font License 1.1 |

Except for credited recorded-footage scenes listed below, the original environments are generated or procedurally rendered locally. Sizes and SHA-256 hashes of every video file are listed in `src/data/media-index.json`, and downloads are verified against them.

Files you import in the scene builder stay in your browser's storage. They are never uploaded, and they aren't covered by this file.

## V2 cinematic concept art
The individual `/cinematic/*.webp` stills and corresponding `/thumbs/*-cinematic.webp` were newly generated with OpenAI's built-in image generator for WindowEscape. No third-party footage or recording was retrieved. Prompt summaries and usage distinction are in docs/V2-CINEMATIC.md; source dimensions, checksums and crop/window masks are recorded in src/data/cinematic-index.json. Original runtime renderer and sound assets are unchanged.

## Recorded footage — Flic-en-Flac Shore

Camera footage: *Vagues à la plage de Flic-en-Flac*, Benoît Prieur, 19 February 2018, Flic-en-Flac, Mauritius. [Source](https://commons.wikimedia.org/wiki/File:Vagues_%C3%A0_la_plage_de_Flic-en-Flac.webm) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The author explicitly dedicated the work to the public domain under CC0; original file SHA-1 e4e2fac59affce7e300b7817c2f70007df759a75 verified. See Commons page revision 806391765. Structured metadata also lists CC BY-SA, but the author's explicit CC0 dedication is the selected grant. We edited the recording with a one-second crossfade, made 20-second 24fps silent loops at 480p, 720p and native 1080p, and derived the poster from an actual frame. Original audio is removed; independent surf and wind tracks are synthesized locally, not field recordings.

## Recorded footage — Padma Riverbank · Rajshahi

*Padma River-Bangladesh*, Roshu Bangal, 16 October 2015, Rajshahi, Bangladesh. [Original source](https://commons.wikimedia.org/wiki/File:Padma_River-Bangladesh.webm) · [CC BY-SA 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/). Original description revision 456174273; original SHA-256 c6896a9115cb7d62e0109ee0e11bcac64728aeaf5a7b36e20beec66a917c096c. Original audio removed entirely. The new 20-second panorama loop is trimmed from the recording with a one-second crossfade and encoded at native 1280×720 and derived 854×480 at 24 fps; poster from actual footage. Distributed video and poster adaptations are licensed CC BY-SA 4.0, separate from independent app code and original synthesized river/wind/bird audio. No native 1080p/4K claim.

### Monsoon Veranda · Bengal
Original generated photoreal artwork of a fictional rural Bangladesh veranda with independently authored rain, eave drips and puddle-ripple animation, not real footage. 720p/480p, 20-second cyclic animation. Silent video; on-device tin-roof rain ambience and separate environmental stems. See `scenes/bengal-monsoon-veranda/CREDITS.txt`.

### Lovachora Tea Garden · Sylhet
Genuine still photograph by Shahriar Islam, [Lovachora Tea Garden.jpg](https://commons.wikimedia.org/wiki/File:Lovachora_Tea_Garden.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Cropped, resized and animated with artificial camera drift; derivative clips/poster remain CC BY-SA 4.0. Not real video footage. Separate on-device environmental ambience.

### Village Pond · Bengal
Genuine video footage of white ducks in Bangladesh, Tanvir Rahat, 15 May 2024. [Source](https://commons.wikimedia.org/wiki/File:White_ducks_swim_in_the_pond,_Bangladesh.webm) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Silent source SHA-256 0376432b194221b025d8b262b16671b68308b7c4b75f44e0d1870c503a94d9a8. Cropped, graded, short motion-aligned loop transition, resized, and composited behind an original AI-generated transparent wooden window and banana leaf. The composite still and videos remain CC BY-SA 4.0, separate from independent app code and synthesized environmental audio. The window is fictional, the ducks and water are recorded, and the source audio is removed. 480p and 720p delivery from cropped footage.

### Padma Twilight · Rajbari
Real source photograph by Nazmulasha, 29 August 2016. [Source](https://commons.wikimedia.org/wiki/File:The_Twilight_moment-_Great_Padma_River.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Source SHA-256 51282a08db7dc6adc9a0cda1a0fb98ac8f821b3204497024d1b0bf1a1413f36a. Generated 20-second animation from the photograph using cyclic displacement in the lower water, not recorded moving footage. Original sky and boat retained. Photo-derived clips and poster remain CC BY-SA 4.0. Separate synthesized non-musical ambience.

### Kochikhali · Sundarbans
Real moving camera footage, © Yahya / Wikimedia Commons, [Kochikhali point, Sundarbans.webm](https://commons.wikimedia.org/wiki/File:Kochikhali_point,_Sundarbans.webm), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Original SHA-1 a3e72efb44e852f094f230e965ff5433db7d9663 verified; original audio removed. A continuous landscape passage is cropped, lightly graded, slowed, dissolved into a loop, resized and made available at 720p and 480p. Poster/edited video derivatives CC BY-SA 4.0; separate synthesized environmental audio.

### Dhanmondi Rain Window · Dhaka
Actual 2014 still photo by Ibrahim Husain Meraj, [Buildings and roof after rain in Dhanmondi, Dhaka.JPG](https://commons.wikimedia.org/wiki/File:Buildings_and_roof_after_rain_in_Dhanmondi,_Dhaka.JPG), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Source SHA256 79575fe9f304a555cc68ec1a464545712d59a69e91d0e869de9b87f85d609d7c. Cropped and color-graded, with independent original AI-generated fictional window foreground and authored moving rain/glass particles. Animated photograph, not real moving footage; composite poster and clips CC BY-SA 3.0. Independent synthesized rain, distant city and wind stems. Delivery 720p/480p.

### Legacy Rainy Train cinematic motion (480p/720p)
Genuine moving landscape filmed on the Rigi Railway, Switzerland, by Ddayzzz / Wikimedia Commons ([source](https://commons.wikimedia.org/wiki/File:View_from_a_Rigi_Railways_cogwheel_train_between_Rigi_Kulm_and_Rigi_Staffel,_2026.webm), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), as composited into the original AI-generated fictional carriage image. Selected continuous landscape-only daytime passage, crop, slow motion, blue-hour color grade and dissolve; the new composite video is CC BY-SA 4.0. Rain/time are simulated, not a recording of a rainy night. Source audio removed. Original procedural loop, separate AI art, live-render and original synthesized sounds remain independent.

### Legacy Forest Cabin cinematic motion (480p/720p)
Original AI-generated WindowEscape scene artwork with independently authored periodic mist, lamp glow and steam. Not real moving camera footage; independent on-device audio and live weather remain. Original procedural video files and still are retained.

### Midnight Tokyo cinematic motion (480p/720p)
Real 2014 Tokyo Tower timelapse by mrhayata, [source](https://commons.wikimedia.org/wiki/File:Tokyo_Tower_-_Time-Lapse.webm), [original Flickr](https://www.flickr.com/photos/mrhayata/11682719514/), CC BY-SA 2.0 (license reviewed by Commons in 2021). Selected actual nighttime passage, slowed, cropped, graded and dissolved, composited behind original fictional AI apartment window. Real city and fictional room; live rain separate, no source audio. The edited composite media are CC BY-SA 2.0.

### Ocean Retreat cinematic motion (480p/720p/1080p)
Actual sunset surf at Beach 4, Kalaloch, Washington, © Joe Mabel, 7 November 2020, [original](https://commons.wikimedia.org/wiki/File:Waves_crashing_on_rocks_off_Beach_4,_Kalaloch_Beach,_Washington_01.webm), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Selected continuous passage, light color grade, one-second dissolve, native 1080p and downsized variants. Derivatives CC BY-SA 4.0; source soundtrack removed. Original fictional artwork and live/procedural rendering remain.
