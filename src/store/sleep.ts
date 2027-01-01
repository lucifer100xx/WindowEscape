import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { storage } from './persist';

interface SleepState {
  minutes: number;
  /** Fade-out length at the end, in minutes. */
  fadeMinutes: number;
  stopAtEnd: boolean;
  dim: boolean;
  endsAt: number | null;
  startedAt: number | null;
  finishedDim: boolean;
  configure: (p: Partial<Pick<SleepState, 'minutes' | 'fadeMinutes' | 'stopAtEnd' | 'dim'>>) => void;
  start: () => void;
  cancel: () => void;
  finish: () => void;
}

export const useSleep = create<SleepState>()(
  persist(
    (set, get) => ({
      minutes: 30,
      fadeMinutes: 5,
      stopAtEnd: true,
      dim: true,
      endsAt: null,
      startedAt: null,
      finishedDim:false,
      configure: (p) => set(s=>{
        const next={...s,...p};
        const minutes=Math.max(5,Math.min(180, next.minutes));
        return {...p,minutes,fadeMinutes:Math.max(1,Math.min(20,minutes,next.fadeMinutes))};
      }),
      start: () => {const now=Date.now();set({ startedAt: now, endsAt: now + get().minutes * 60_000,finishedDim:false });},
      cancel: () => set({ endsAt: null, startedAt: null,finishedDim:false }),
      finish: () => set(s=>({endsAt:null,startedAt:null,finishedDim:s.dim&&s.stopAtEnd})),
    }),
    { name: 'we-sleep', storage, version: 1, partialize: (s) => ({ minutes: s.minutes, fadeMinutes: s.fadeMinutes, stopAtEnd: s.stopAtEnd, dim: s.dim }) },
  ),
);

/** How dim the screen should be (1 = normal) given progress through the timer. */
export function sleepDimFactor(now: number, startedAt: number, endsAt: number): number {
  const total = endsAt - startedAt;
  if (total <= 0) return 0.25;
  const p = Math.min(1, Math.max(0, (now - startedAt) / total));
  return 1 - 0.75 * p;
}
