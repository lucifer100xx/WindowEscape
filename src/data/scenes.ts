import type { CategoryId, RecipeId, SceneDefinition, TrackId, VideoVariant } from './types';
import mediaIndex from './media-index.json';
import { CINEMATIC_ART } from './cinematic';

/**
 * The built-in environment library.
 *
 * Every scene here is genuinely playable: visuals come from the procedural
 * painter (src/engine/visual/recipes) and sound from the in-browser
 * synthesizer (src/engine/audio/dsp). Scenes listed in media-index.json also
 * have original pre-rendered video loops, produced by scripts/render-media.mjs.
 */

const ORIGINAL = {
  visuals: 'Original procedural artwork created for WindowEscape (MIT).',
  audio: 'Synthesized on your device by the WindowEscape sound engine (MIT).',
  attribution: 'WindowEscape contributors',
} as const;

type MediaIndex = Record<string, { thumbnail?: string; motionThumbnail?: string; video?: VideoVariant[] }>;
const media = mediaIndex as unknown as MediaIndex;

type SceneSeed = Omit<SceneDefinition, 'thumbnail' | 'video' | 'license' | 'visual'> & {
  recipe: RecipeId;
};

function scene(seed: SceneSeed): SceneDefinition {
  const { recipe, ...rest } = seed;
  const entry = media[seed.id];
  const def: SceneDefinition = {
    ...rest,
    visual: { kind: 'procedural', recipe },
    thumbnail: seed.recordedFootage?.poster ?? seed.animatedArtwork?.poster ?? entry?.motionThumbnail ?? CINEMATIC_ART[seed.id]?.thumbnail ?? entry?.thumbnail ?? `/thumbs/${seed.id}.webp`,
    license: { ...ORIGINAL, ...(CINEMATIC_ART[seed.id] ? { visuals: 'Original WindowEscape cinematic concept artwork and procedural fallback.' } : {}) },
  };
  if (seed.recordedFootage) def.license = { visuals: `${seed.recordedFootage.composition ? "Camera footage + AI foreground" : "Real camera footage"}, ${seed.recordedFootage.licenseLabel}; ${seed.recordedFootage.editDescription}`, audio: seed.recordedFootage.ambientDescription, attribution: seed.recordedFootage.author };
  if (seed.animatedArtwork) {
    const credit = seed.animatedArtwork.photoCredit;
    def.license = { visuals: credit ? `Animated photograph, ${credit.licenseLabel}; artificial motion applied, derivative under the same license.` : 'Original AI-generated photoreal artwork, with authored rain animation (not camera footage).', audio: ORIGINAL.audio, attribution: credit?.author ?? ORIGINAL.attribution };
  }
  if (entry?.video?.length) def.video = entry.video;
  return def;
}

const mix = (levels: Partial<Record<TrackId, number>>) => levels;

export const SCENES: SceneDefinition[] = [
  // ── Classic collection ─────────────────────────────────────────────
  scene({
    id: 'rainy-train-journey',
    title: 'Rainy Train Journey',
    category: 'rain',
    collection: 'classic',
    recipe: 'rainy-train',
    description: 'A night carriage, rain on the glass, hills sliding past in the dark.',
    audio: { tracks: ['rain', 'train', 'thunder', 'wind', 'music'], defaults: mix({ rain: 0.55, train: 0.5, wind: 0.15 }) },
    time: { default: 'night', supported: ['dusk', 'night'] },
    weather: { supported: ['rain', 'fog', 'lightning', 'condensation'], defaults: { rain: 0.6, condensation: 0.5 } },
    journey: {
      vehicle: 'train',
      stages: [
        { at: 0, label: 'Leaving the city', time: 'dusk', scenery: 'hills' },
        { at: 0.4, label: 'Through the valley', time: 'night', scenery: 'mountains' },
        { at: 0.8, label: 'Along the lake', time: 'night', scenery: 'lake' },
      ],
    },
    tags: ['rain', 'train', 'night', 'journey', 'sleep'],
  }),
  scene({
    id: 'forest-cabin',
    title: 'Forest Cabin',
    category: 'nature',
    collection: 'classic',
    recipe: 'forest-cabin',
    description: 'Pines in the mist outside, a fire ticking behind you.',
    audio: { tracks: ['fireplace', 'rain', 'forest', 'birds', 'wind', 'music'], defaults: mix({ fireplace: 0.5, rain: 0.3, forest: 0.25 }) },
    time: { default: 'dusk', supported: ['dawn', 'day', 'dusk', 'night'] },
    weather: { supported: ['rain', 'fog', 'snow', 'condensation', 'dust'], defaults: { rain: 0.3, fog: 0.4, dust: 0.3 } },
    tags: ['forest', 'cabin', 'fireplace', 'cozy'],
  }),
  scene({
    id: 'midnight-tokyo',
    title: 'Midnight Tokyo',
    category: 'cities',
    collection: 'classic',
    recipe: 'midnight-tokyo',
    description: 'A high window over neon streets, the city still humming at 2 a.m.',
    audio: { tracks: ['city', 'rain', 'thunder', 'music', 'fan'], defaults: mix({ city: 0.45, rain: 0.35, music: 0.2 }) },
    time: { default: 'night', supported: ['dusk', 'night'] },
    weather: { supported: ['rain', 'fog', 'lightning', 'condensation'], defaults: { rain: 0.4, condensation: 0.3 } },
    tags: ['city', 'neon', 'night', 'rain', 'lofi'],
  }),
  scene({
    id: 'ocean-retreat',
    title: 'Ocean Retreat',
    category: 'ocean',
    collection: 'classic',
    recipe: 'ocean-retreat',
    description: 'Long waves rolling onto an empty beach below the cliffs.',
    audio: { tracks: ['ocean', 'wind', 'birds', 'music'], defaults: mix({ ocean: 0.6, wind: 0.2, birds: 0.1 }) },
    time: { default: 'dusk', supported: ['dawn', 'day', 'dusk', 'night'] },
    weather: { supported: ['fog', 'rain'], defaults: { fog: 0.15 } },
    tags: ['ocean', 'beach', 'waves', 'sunset'],
  }),
  scene({
    id: 'flic-en-flac-shore',
    title: 'Flic-en-Flac Shore',
    category: 'ocean',
    collection: 'classic',
    recipe: 'ocean-retreat',
    description: 'Real waves drifting onto the shores of Flic-en-Flac, Mauritius, in daylight.',
    recordedFootage: { author: 'Benoît Prieur', location: 'Flic-en-Flac, Mauritius', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Vagues_%C3%A0_la_plage_de_Flic-en-Flac.webm', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', licenseLabel: 'CC0 1.0', editDescription: 'Edited loop; original audio removed.', ambientDescription: 'Independent synthesized surf and wind; source audio removed.', poster: '/cinematic/flic-en-flac-poster.webp' },
    audio: { tracks: ['ocean', 'wind'], defaults: mix({ ocean: 0.48, wind: 0.12 }) },
    time: { default: 'day', supported: ['day'] },
    weather: { supported: [], defaults: {} },
    tags: ['ocean', 'beach', 'waves', 'real footage', 'mauritius'],
  }),
  scene({
    id: 'snowy-mountain-cottage',
    title: 'Snowy Mountain Cottage',
    category: 'cozy',
    collection: 'classic',
    recipe: 'snowy-cottage',
    description: 'Snow drifting past the window, peaks fading into white.',
    audio: { tracks: ['fireplace', 'wind', 'music'], defaults: mix({ fireplace: 0.45, wind: 0.35 }) },
    time: { default: 'day', supported: ['dawn', 'day', 'dusk', 'night'] },
    weather: { supported: ['snow', 'fog', 'condensation', 'dust'], defaults: { snow: 0.6, condensation: 0.35, fog: 0.2 } },
    tags: ['snow', 'mountains', 'winter', 'cozy'],
  }),
  scene({
    id: 'midnight-library',
    title: 'Midnight Library',
    category: 'cozy',
    collection: 'classic',
    recipe: 'midnight-library',
    description: 'Tall shelves, a warm lamp, and rain on an arched window.',
    audio: { tracks: ['rain', 'fireplace', 'thunder', 'music'], defaults: mix({ rain: 0.4, fireplace: 0.25, music: 0.2 }) },
    time: { default: 'night', supported: ['dusk', 'night'] },
    weather: { supported: ['rain', 'lightning', 'condensation', 'dust'], defaults: { rain: 0.45, dust: 0.4 } },
    tags: ['library', 'books', 'rain', 'study'],
  }),
  scene({
    id: 'above-the-clouds',
    title: 'Above the Clouds',
    category: 'travel',
    collection: 'classic',
    recipe: 'above-clouds',
    description: 'Cruising altitude. A sea of cloud tops under a quiet sky.',
    audio: { tracks: ['brown', 'white', 'music'], defaults: mix({ brown: 0.45, white: 0.08 }) },
    time: { default: 'day', supported: ['dawn', 'day', 'dusk', 'night'] },
    weather: { supported: ['condensation'], defaults: {} },
    journey: {
      vehicle: 'plane',
      stages: [
        { at: 0, label: 'Climbing out', time: 'dawn' },
        { at: 0.2, label: 'Cruising', time: 'day' },
        { at: 0.75, label: 'Into the evening', time: 'dusk' },
      ],
    },
    tags: ['plane', 'clouds', 'flight', 'journey'],
  }),
  scene({
    id: 'space-station',
    title: 'Space Station',
    category: 'space',
    collection: 'classic',
    recipe: 'space-station',
    description: 'A planet turning slowly beyond the observation deck.',
    audio: { tracks: ['fan', 'brown', 'music'], defaults: mix({ fan: 0.35, brown: 0.2, music: 0.25 }) },
    time: { default: 'night', supported: ['night'] },
    weather: { supported: ['dust'], defaults: { dust: 0.2 } },
    tags: ['space', 'planet', 'stars', 'focus'],
  }),
  scene({
    id: 'desert-campfire',
    title: 'Desert Campfire',
    category: 'nature',
    collection: 'classic',
    recipe: 'desert-campfire',
    description: 'Embers rising into a sky thick with stars, dunes all around.',
    audio: { tracks: ['fireplace', 'wind', 'crickets', 'music'], defaults: mix({ fireplace: 0.55, wind: 0.25, crickets: 0.15 }) },
    time: { default: 'night', supported: ['dusk', 'night'] },
    weather: { supported: ['dust'], defaults: { dust: 0.2 } },
    tags: ['desert', 'fire', 'stars', 'night'],
  }),
  scene({
    id: 'rainy-coffee-shop',
    title: 'Rainy Coffee Shop',
    category: 'rain',
    collection: 'classic',
    recipe: 'rainy-cafe',
    description: 'A corner seat by fogged glass, the street lights smeared by rain.',
    audio: { tracks: ['rain', 'city', 'music', 'thunder'], defaults: mix({ rain: 0.45, city: 0.2, music: 0.3 }) },
    time: { default: 'dusk', supported: ['day', 'dusk', 'night'] },
    weather: { supported: ['rain', 'condensation', 'fog', 'lightning'], defaults: { rain: 0.55, condensation: 0.6 } },
    tags: ['cafe', 'rain', 'city', 'study', 'lofi'],
  }),
  scene({
    id: 'underwater-world',
    title: 'Underwater World',
    category: 'ocean',
    collection: 'classic',
    recipe: 'underwater',
    description: 'Light filtering through blue water, coral gardens and fish drifting by.',
    audio: { tracks: ['brown', 'ocean', 'music'], defaults: mix({ brown: 0.4, ocean: 0.15, music: 0.25 }) },
    time: { default: 'day', supported: ['day', 'dusk'] },
    weather: { supported: ['dust'], defaults: { dust: 0.35 } },
    tags: ['underwater', 'ocean', 'calm'],
  }),
  scene({
    id: 'countryside-road-trip',
    title: 'Countryside Road Trip',
    category: 'travel',
    collection: 'classic',
    recipe: 'road-trip',
    description: 'A quiet drive past trees, open fields and distant hills.',
    audio: { tracks: ['brown', 'wind', 'rain', 'music'], defaults: mix({ brown: 0.35, wind: 0.25, music: 0.25 }) },
    time: { default: 'day', supported: ['dawn', 'day', 'dusk', 'night'] },
    weather: { supported: ['rain', 'fog', 'condensation'], defaults: {} },
    journey: {
      vehicle: 'car',
      stages: [
        { at: 0, label: 'Open farmland', time: 'day', scenery: 'fields' },
        { at: 0.45, label: 'Into the hills', time: 'dusk', scenery: 'hills' },
        { at: 0.85, label: 'Night drive', time: 'night', scenery: 'hills' },
      ],
    },
    tags: ['road', 'car', 'journey', 'countryside'],
  }),

  // ── Explore Bengal ────────────────────────────────────────────────
  scene({
    id: 'bengal-monsoon',
    title: 'Bengal Monsoon',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'bengal-monsoon',
    description: 'Monsoon rain drumming on a tin roof, banana leaves bending by the pond.',
    audio: { tracks: ['rain', 'thunder', 'wind', 'birds'], defaults: mix({ rain: 0.7, wind: 0.2, thunder: 0.15 }) },
    time: { default: 'day', supported: ['day', 'dusk'] },
    weather: { supported: ['rain', 'fog', 'lightning'], defaults: { rain: 0.85, fog: 0.25 } },
    tags: ['bengal', 'monsoon', 'rain', 'village', 'tin roof'],
  }),
  scene({
    id: 'bengal-monsoon-veranda',
    title: 'Monsoon Veranda · Bengal',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'bengal-monsoon',
    description: 'A shelter beneath a weathered tin roof, with falling rain, lush village greenery and ripples in the courtyard. Original animated artwork.',
    animatedArtwork: { poster: '/cinematic/bengal-monsoon-veranda.webp', description: 'Original AI-generated photoreal scene of a fictional Bangladeshi veranda, with authored falling rain, eave drips and puddle ripples. This is animated artwork, not real camera footage.' },
    audio: { tracks: ['tin-rain', 'rain', 'wind', 'birds'], defaults: mix({ 'tin-rain': 0.55, rain: 0.26, wind: 0.10, birds: 0.04 }) },
    time: { default: 'day', supported: ['day'] },
    weather: { supported: [], defaults: {} },
    tags: ['bengal', 'bangladesh', 'monsoon', 'rain', 'village', 'tin roof', 'animated artwork'],
  }),
  scene({
    id: 'bengal-pond-window',
    title: 'Village Pond · Bengal',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'bengal-monsoon',
    description: 'Real white ducks glide across a green Bangladeshi pond, framed by an original weathered wooden window and banana leaf.',
    recordedFootage: { composition: 'ai-foreground', author: 'Tanvir Rahat', location: 'Bangladesh', sourceUrl: 'https://commons.wikimedia.org/wiki/File:White_ducks_swim_in_the_pond,_Bangladesh.webm', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', licenseLabel: 'CC BY-SA 4.0', editDescription: 'Real duck and water movement with a fictional AI-generated wooden window foreground. Cropped, color-adjusted, resized and briefly dissolved for looping. Composite clips and poster licensed CC BY-SA 4.0; no native 1080p claim.', ambientDescription: 'Independent synthesized river ripples, forest and birds; source audio removed.', poster: '/cinematic/bengal-pond-window.webp' },
    audio: { tracks: ['river', 'birds', 'forest', 'wind'], defaults: mix({ river: 0.34, birds: 0.16, forest: 0.16, wind: 0.07 }) },
    time: { default: 'day', supported: ['day'] },
    weather: { supported: [], defaults: {} },
    tags: ['bengal', 'bangladesh', 'village', 'pond', 'ducks', 'real footage', 'ai foreground'],
  }),
  scene({
    id: 'village-train-journey',
    title: 'Village Train Journey',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'village-train',
    description: 'Green banana leaves, countryside trees and fields beyond the open train window.',
    audio: { tracks: ['train', 'wind', 'birds', 'music'], defaults: mix({ train: 0.55, wind: 0.3, birds: 0.2 }) },
    time: { default: 'day', supported: ['dawn', 'day', 'dusk'] },
    weather: { supported: ['rain', 'fog'], defaults: {} },
    journey: {
      vehicle: 'train',
      stages: [
        { at: 0, label: 'Paddy fields', time: 'day', scenery: 'paddy' },
        { at: 0.5, label: 'Villages and ponds', time: 'day', scenery: 'village' },
        { at: 0.8, label: 'Evening light', time: 'dusk', scenery: 'paddy' },
      ],
    },
    tags: ['bengal', 'train', 'paddy', 'journey', 'village'],
  }),
  scene({
    id: 'padma-river',
    title: 'Padma River',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'padma-river',
    description: 'A slow boat on a wide river, sails on the horizon, the far bank a thin green line.',
    audio: { tracks: ['ocean', 'wind', 'birds', 'music'], defaults: mix({ ocean: 0.3, wind: 0.3, birds: 0.15 }) },
    time: { default: 'day', supported: ['dawn', 'day', 'dusk'] },
    weather: { supported: ['fog', 'rain'], defaults: { fog: 0.15 } },
    journey: {
      vehicle: 'boat',
      stages: [
        { at: 0, label: 'Morning ghat', time: 'dawn' },
        { at: 0.25, label: 'Open river', time: 'day' },
        { at: 0.8, label: 'Sunset crossing', time: 'dusk' },
      ],
    },
    tags: ['bengal', 'river', 'boat', 'journey'],
  }),
  scene({
    id: 'padma-rajshahi-riverbank',
    title: 'Padma Riverbank · Rajshahi',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'padma-river',
    description: 'A genuine overcast panorama of the broad Padma riverbank near Rajshahi, Bangladesh.',
    recordedFootage: { author: 'Roshu Bangal', location: 'Padma River, Rajshahi, Bangladesh', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Padma_River-Bangladesh.webm', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', licenseLabel: 'CC BY-SA 4.0', editDescription: 'Trimmed panorama, one-second crossfade, resized delivery variants and actual-frame poster; derivatives licensed CC BY-SA 4.0. Original audio removed.', ambientDescription: 'Independent synthesized river ripples, soft wind and birds; not the source recording.', poster: '/cinematic/padma-rajshahi-poster.webp' },
    audio: { tracks: ['river', 'wind', 'birds'], defaults: mix({ river: 0.5, wind: 0.13, birds: 0.07 }) },
    time: { default: 'day', supported: ['day'] },
    weather: { supported: [], defaults: {} },
    tags: ['bengal', 'bangladesh', 'rajshahi', 'river', 'real footage', 'panorama'],
  }),
  scene({
    id: 'padma-twilight',
    title: 'Padma Twilight · Rajbari',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'padma-river',
    description: 'A silhouetted wooden boat and boatman beneath a vivid red-and-gold Padma twilight, with softly animated river reflections.',
    animatedArtwork: { poster: '/cinematic/padma-twilight.webp', description: 'Genuine 2016 still photograph of the Padma in Rajbari, Bangladesh; original boat and sky retained, artificial cyclic motion applied only to the lower water. Not recorded moving footage. Edited photograph and derived video licensed CC BY-SA 4.0.', photoCredit: { author: 'Nazmulasha', sourceUrl: 'https://commons.wikimedia.org/wiki/File:The_Twilight_moment-_Great_Padma_River.jpg', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', licenseLabel: 'CC BY-SA 4.0' } },
    audio: { tracks: ['river', 'wind', 'forest'], defaults: mix({ river: 0.48, wind: 0.14, forest: 0.06 }) },
    time: { default: 'dusk', supported: ['dusk'] },
    weather: { supported: [], defaults: {} },
    tags: ['bengal', 'bangladesh', 'rajbari', 'padma', 'river', 'boat', 'sunset', 'animated photo'],
  }),
  scene({
    id: 'sreemangal-tea-gardens',
    title: 'Sreemangal',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'sreemangal',
    description: 'Misty tea gardens curving over the hills, shade trees standing guard.',
    audio: { tracks: ['birds', 'forest', 'wind', 'rain'], defaults: mix({ birds: 0.35, forest: 0.3, wind: 0.15 }) },
    time: { default: 'dawn', supported: ['dawn', 'day', 'dusk'] },
    weather: { supported: ['fog', 'rain'], defaults: { fog: 0.45 } },
    tags: ['bengal', 'tea', 'hills', 'mist', 'nature'],
  }),
  scene({
    id: 'lovachora-tea-garden',
    title: 'Lovachora Tea Garden · Sylhet',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'sreemangal',
    description: 'A bamboo fence, tall shade trees and rolling tea plantations in Lovachora, Sylhet, seen through a slow animated photographic panorama.',
    animatedArtwork: { poster: '/cinematic/lovachora-tea-garden.webp', description: 'Genuine still photograph of Lovachora, Sylhet, Bangladesh. Cropped, resized and animated with a slow artificial camera drift; not recorded moving footage. Edited photograph and derived video are licensed CC BY-SA 4.0.', photoCredit: { author: 'Shahriar Islam', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Lovachora_Tea_Garden.jpg', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', licenseLabel: 'CC BY-SA 4.0' } },
    audio: { tracks: ['birds', 'forest', 'wind'], defaults: mix({ birds: 0.14, forest: 0.23, wind: 0.15 }) },
    time: { default: 'day', supported: ['day'] },
    weather: { supported: [], defaults: {} },
    tags: ['bengal', 'bangladesh', 'sylhet', 'lovachora', 'tea', 'nature', 'animated photo'],
  }),
  scene({
    id: 'coxs-bazar',
    title: "Cox's Bazar",
    category: 'bengal',
    collection: 'bengal',
    recipe: 'coxs-bazar',
    description: 'Photographed Cox’s Bazar surf and wet sand beneath a fictional golden sunset sky, with gentle animated wave motion.',
    audio: { tracks: ['ocean', 'wind', 'birds'], defaults: mix({ ocean: 0.65, wind: 0.25 }) },
    time: { default: 'dusk', supported: ['day', 'dusk', 'night'] },
    weather: { supported: ['fog'], defaults: {} },
    tags: ['bengal', 'beach', 'sunset', 'ocean'],
  }),
  scene({
    id: 'kochikhali-sundarbans',
    title: 'Kochikhali · Sundarbans',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'padma-river',
    description: 'A real boat-side panorama of Bangladesh’s mangrove roots, green canopy, exposed tidal mudflats and quiet river channel at Kochikhali.',
    recordedFootage: { author: 'Yahya / Wikimedia Commons', location: 'Kochikhali, Sundarbans, Bangladesh', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kochikhali_point,_Sundarbans.webm', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', licenseLabel: 'CC BY-SA 4.0', editDescription: 'Selected landscape-only passage of the real recording; cropped lens edges, lightly graded, slowed camera motion and blended loop transition. 720p and 480p derived from cropped footage, licensed CC BY-SA 4.0.', ambientDescription: 'Independent synthesized river, forest, birds and wind; original source audio removed.', poster: '/cinematic/kochikhali-sundarbans.webp' },
    audio: { tracks: ['river', 'forest', 'birds', 'wind'], defaults: mix({ river: 0.42, forest: 0.24, birds: 0.12, wind: 0.11 }) },
    time: { default: 'day', supported: ['day'] },
    weather: { supported: [], defaults: {} },
    tags: ['bengal', 'bangladesh', 'sundarbans', 'mangrove', 'river', 'nature', 'real footage'],
  }),
  scene({
    id: 'winter-morning',
    title: 'Winter Morning',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'winter-morning',
    description: 'Fog over dew-covered fields, date palms fading into a pale sun.',
    audio: { tracks: ['birds', 'wind', 'forest'], defaults: mix({ birds: 0.3, wind: 0.15, forest: 0.15 }) },
    time: { default: 'dawn', supported: ['dawn', 'day'] },
    weather: { supported: ['fog', 'dust'], defaults: { fog: 0.7 } },
    tags: ['bengal', 'winter', 'fog', 'mustard', 'morning'],
  }),
  scene({
    id: 'rural-night',
    title: 'Rural Night',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'rural-night',
    description: 'Crickets, fireflies over the pond, a lantern still lit in the next hut.',
    audio: { tracks: ['crickets', 'wind', 'forest'], defaults: mix({ crickets: 0.55, wind: 0.15, forest: 0.15 }) },
    time: { default: 'night', supported: ['dusk', 'night'] },
    weather: { supported: ['fog', 'rain'], defaults: { fog: 0.15 } },
    tags: ['bengal', 'night', 'village', 'crickets', 'sleep'],
  }),
  scene({
    id: 'dhaka-rain',
    title: 'Dhaka Rain',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'dhaka-rain',
    description: 'Real Dhaka rain-covered glass and blurred city lights inside a fictional warm apartment window, with gently moving droplets.',
    audio: { tracks: ['rain', 'city', 'thunder', 'music'], defaults: mix({ rain: 0.6, city: 0.35 }) },
    time: { default: 'dusk', supported: ['dusk', 'night'] },
    weather: { supported: ['rain', 'lightning', 'condensation', 'fog'], defaults: { rain: 0.7, condensation: 0.4 } },
    tags: ['bengal', 'city', 'rain', 'evening'],
  }),
  scene({
    id: 'dhanmondi-rain-window',
    title: 'Dhanmondi Rain Window · Dhaka',
    category: 'bengal',
    collection: 'bengal',
    recipe: 'dhaka-rain',
    description: 'A real Dhaka rooftop after monsoon rain, viewed through an imaginary apartment window with a clay plant pot and animated rain on the glass.',
    animatedArtwork: { poster: '/cinematic/dhanmondi-rain-window.webp', description: 'Genuine 2014 Dhanmondi rooftop photograph by Ibrahim Husain Meraj, cropped and color-graded; original AI-generated apartment window and authored moving rain and glass droplets. Fictional composite view, not recorded moving footage. Derived video and poster licensed CC BY-SA 3.0.', photoCredit: { author: 'Ibrahim Husain Meraj', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Buildings_and_roof_after_rain_in_Dhanmondi,_Dhaka.JPG', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', licenseLabel: 'CC BY-SA 3.0' } },
    audio: { tracks: ['rain', 'city', 'wind'], defaults: mix({ rain: 0.58, city: 0.12, wind: 0.08 }) },
    time: { default: 'day', supported: ['day'] },
    weather: { supported: [], defaults: {} },
    tags: ['bengal', 'bangladesh', 'dhaka', 'dhanmondi', 'monsoon', 'rain', 'city', 'animated photo', 'ai foreground'],
  }),

];

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'rain', label: 'Rain & Storm' },
  { id: 'nature', label: 'Nature' },
  { id: 'travel', label: 'Travel' },
  { id: 'cities', label: 'Cities' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'cozy', label: 'Cozy Rooms' },
  { id: 'space', label: 'Space' },
  { id: 'bengal', label: 'Explore Bengal' },
];

/**
 * A scene's categories: its primary one, plus extras implied by its tags.
 * Rainy Train Journey is both Rain and Travel, for example.
 */
export function sceneCategories(scene: SceneDefinition): CategoryId[] {
  const cats = new Set<CategoryId>([scene.category]);
  if (scene.journey) cats.add('travel');
  if (scene.tags.includes('rain') && scene.category !== 'bengal') cats.add('rain');
  if (scene.tags.includes('ocean') || scene.tags.includes('beach')) cats.add('ocean');
  if (scene.tags.includes('city')) cats.add('cities');
  if (scene.tags.includes('cozy')) cats.add('cozy');
  return [...cats];
}

export interface CuratedCollection {
  id: string;
  title: string;
  blurb: string;
  sceneIds: string[];
}

export const CURATED: CuratedCollection[] = [
  {
    id: 'deep-focus',
    title: 'Deep focus',
    blurb: 'Steady sound, little movement.',
    sceneIds: ['midnight-library', 'space-station', 'rainy-coffee-shop', 'midnight-tokyo'],
  },
  {
    id: 'slow-journeys',
    title: 'Slow journeys',
    blurb: 'Somewhere to be, no hurry getting there.',
    sceneIds: ['rainy-train-journey', 'village-train-journey', 'padma-river', 'padma-rajshahi-riverbank', 'countryside-road-trip', 'above-the-clouds'],
  },
  {
    id: 'falling-asleep',
    title: 'Falling asleep',
    blurb: 'Soft, low and dark.',
    sceneIds: ['rural-night', 'rainy-train-journey', 'snowy-mountain-cottage', 'desert-campfire'],
  },
  {
    id: 'monsoon-season',
    title: 'Monsoon season',
    blurb: 'Every kind of rain.',
    sceneIds: ['bengal-monsoon', 'dhaka-rain', 'rainy-coffee-shop', 'forest-cabin'],
  },
];

const byId = new Map(SCENES.map((s) => [s.id, s]));
export function getBuiltInScene(id: string): SceneDefinition | undefined {
  return byId.get(id);
}

export const DEFAULT_SCENE_ID = 'rainy-train-journey';
