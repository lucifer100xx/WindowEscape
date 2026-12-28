import type { PerformanceProfile, SceneDefinition, TimeOfDay } from './types';
import index from './cinematic-index.json';

export interface CinematicArt {
  src: string;
  thumbnail: string;
  time: TimeOfDay;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
  window?: [number,number,number,number];
}
export const CINEMATIC_ART = index as unknown as Record<string, CinematicArt>;
export type PlaybackQuality = 'auto' | '480p' | '720p' | '1080p' | 'live' | 'cinematic';

/** Still-image scenes were removed by owner request (28 Dec 2026): every
 *  built-in scene now plays as a live animated procedural scene. These
 *  helpers stay as a stable API for the player/panels and always decline,
 *  so no bundled photo/still is ever shown over the animation.
 */
export function cinematicFor(_scene: SceneDefinition, _time: TimeOfDay): CinematicArt | undefined {
  return undefined;
}
export function chooseCinematic(_scene: SceneDefinition, _time: TimeOfDay, _quality: PlaybackQuality, _profile: PerformanceProfile, _journeyActive = false, _verifiedVideo = false): CinematicArt | undefined {
  return undefined;
}
