import type { PerformancePreference, PerformanceProfile, VideoQuality } from '@/data/types';

export interface ProfileSettings {
  id: PerformanceProfile;
  /** Device pixels per CSS pixel for the procedural background. */
  bgScale: number;
  /** Device pixels per CSS pixel for the frame/weather overlay. */
  fgScale: number;
  maxFps: number;
  /** Particle and detail density 0..1. */
  detail: number;
  /** Preferred video loop quality. */
  video: VideoQuality;
}

export const PROFILE_LABELS: Record<PerformanceProfile, { label: string; hint: string }> = {
  eco: { label: 'Eco', hint: 'Lower resolution, 30 fps, light effects. Best for battery and older phones.' },
  balanced: { label: 'Balanced', hint: 'Sharp visuals and smooth motion with moderate effects.' },
  cinematic: { label: 'Cinematic', hint: 'Full resolution and every effect. Needs a capable device.' },
};

export function profileSettings(id: PerformanceProfile, dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1): ProfileSettings {
  switch (id) {
    case 'eco':
      return { id, bgScale: 1, fgScale: 1.5, maxFps: 30, detail: 0.65, video: '480p' };
    case 'balanced':
      // Deep supersampled upscale render: draw well above CSS resolution
      // even on 1x displays, then let the browser downscale — gradients,
      // mist, particles and edges come out smooth and painterly instead
      // of aliased. safeCanvasScale() caps total pixels on huge screens.
      return { id, bgScale: Math.min(Math.max(dpr, 2), 2.5), fgScale: Math.min(Math.max(dpr, 2.25), 2.75), maxFps: 60, detail: 1, video: '720p' };
    case 'cinematic':
      return { id, bgScale: Math.min(Math.max(dpr, 2.75), 3.25), fgScale: Math.min(Math.max(dpr, 2.75), 3.25), maxFps: 60, detail: 1, video: '1080p' };
  }
}

export interface DeviceHints {
  cores?: number;
  memoryGb?: number;
  saveData?: boolean;
  mobile?: boolean;
  dpr?: number;
  lowBattery?:boolean;
}

/** Pick a profile from what the browser tells us about the device. */
export function detectProfile(h: DeviceHints): PerformanceProfile {
  if (h.saveData || h.lowBattery) return 'eco';
  const cores = h.cores ?? 4;
  const mem = h.memoryGb ?? 4;
  if (cores <= 2 || mem <= 2) return 'eco';
  if (h.mobile) return cores >= 8 && mem >= 6 ? 'cinematic' : cores >= 6 ? 'balanced' : 'eco';
  if (cores >= 6 && mem >= 8) return 'cinematic';
  return 'balanced';
}

export function deviceHints(): DeviceHints {
  if (typeof navigator === 'undefined') return {};
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return {
    cores: nav.hardwareConcurrency,
    memoryGb: nav.deviceMemory,
    saveData: nav.connection?.saveData,
    mobile: /Android|iPhone|iPad|Mobile/i.test(nav.userAgent),
    dpr: window.devicePixelRatio,
  };
}

export function resolveProfile(pref: PerformancePreference): PerformanceProfile {
  return pref === 'auto' ? detectProfile(deviceHints()) : pref;
}

/** Limit each canvas allocation on ultrawide/4K/high-DPR displays. The
 * animated scene is supersampled up to this budget, then capped. */
export function safeCanvasScale(w:number,h:number,requested:number,maxPixels=12_000_000):number{
  return Math.min(requested,Math.sqrt(maxPixels/Math.max(1,w*h)));
}

/** Frame-cost hysteresis. A slow auto-profile gets a gentler 30 fps cap;
 * recovery requires sustained headroom, avoiding rapid oscillation. */
export class AdaptiveFrameBudget {
  private slow=0;
  private fast=0;
  private capped=false;
  private excessive=0;
  reset(){this.slow=0;this.fast=0;this.capped=false;this.excessive=0;}
  get lowerResolution(){return this.excessive>=12;}
  observe(renderMs:number){
    if(!Number.isFinite(renderMs)||renderMs<0)return;
    this.excessive=renderMs>34?this.excessive+1:Math.max(0,this.excessive-1);
    if(!this.capped){
      this.slow=renderMs>15?this.slow+1:Math.max(0,this.slow-2);
      if(this.slow>=30){this.capped=true;this.fast=0;}
    }else{
      this.fast=renderMs<10?this.fast+1:0;
      if(this.fast>=180)this.reset();
    }
  }
  limit(maxFps:number){return this.capped?Math.min(30,maxFps):maxFps;}
}
