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

/** An original still with gentle camera drift, not a photographic video.
 *  Never conceal a real journey stage/time change or force extra media in Eco.
 */
export function cinematicFor(scene: SceneDefinition, time: TimeOfDay): CinematicArt | undefined {
  const art = CINEMATIC_ART[scene.id];
  return scene.visual.kind === 'procedural' && art?.time === time ? art : undefined;
}
export function chooseCinematic(scene: SceneDefinition, time: TimeOfDay, quality: PlaybackQuality, profile: PerformanceProfile, journeyActive = false, verifiedVideo = false) {
  const hasVideo=scene.video?.some(v=>v.time===time);
  if(journeyActive||quality==='live'||(quality==='auto'&&(profile==='eco'||(verifiedVideo&&hasVideo))))return undefined;
  if(quality!=='auto'&&quality!=='cinematic'&&hasVideo)return undefined;
  return cinematicFor(scene, time);
}
