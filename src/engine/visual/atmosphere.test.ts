import { describe, expect, it } from 'vitest';
import { AtmosphereLayer } from './layers/atmosphere';
import type { Canvas2D, FrameState, Palette } from './types';

const palette: Palette = {
  time: 'night',
  skyTop: [8, 12, 32],
  skyMid: [20, 30, 60],
  skyBottom: [40, 50, 80],
  haze: [90, 100, 130],
  land: [10, 14, 12],
  water: [16, 30, 44],
  light: 0.1,
  lamps: 0.8,
  stars: 0.9,
  body: { kind: 'moon', x: 0.78, y: 0.24, r: 22, color: [232, 236, 220], glow: 0.7 },
};

function mockCtx() {
  const calls: string[] = [];
  const gradient = { addColorStop: () => calls.push('stop') };
  const ctx = {
    calls,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    translate: () => calls.push('translate'),
    scale: () => calls.push('scale'),
    rotate: () => calls.push('rotate'),
    ellipse: () => calls.push('ellipse'),
    fillRect: () => calls.push('fillRect'),
    beginPath: () => calls.push('beginPath'),
    moveTo: () => calls.push('moveTo'),
    lineTo: () => calls.push('lineTo'),
    closePath: () => calls.push('closePath'),
    arc: () => calls.push('arc'),
    fill: () => calls.push('fill'),
    stroke: () => calls.push('stroke'),
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
  };
  return ctx as unknown as Canvas2D & { calls: string[] };
}

function frame(t: number): FrameState {
  return { t, dt: 1 / 60, w: 1280, h: 720, palette, detail: 1, motion: 1, speed: 1, loopSec: 3600, flicker: 0.6, rain: 0 };
}

describe('AtmosphereLayer', () => {
  it('draws rays, mist, motes and vignette deterministically for a seed', () => {
    const a = new AtmosphereLayer(42);
    const b = new AtmosphereLayer(42);
    a.prepare({ w: 1280, h: 720, scale: 1, palette, detail: 1 });
    b.prepare({ w: 1280, h: 720, scale: 1, palette, detail: 1 });
    const ca = mockCtx();
    const cb = mockCtx();
    a.draw(ca, frame(12.5));
    b.draw(cb, frame(12.5));
    expect(ca.calls.length).toBeGreaterThan(80);
    expect(ca.calls).toEqual(cb.calls);
  });

  it('is a no-op before prepare and after dispose still draws vignette only safely', () => {
    const layer = new AtmosphereLayer(7);
    const ctx = mockCtx();
    layer.draw(ctx, frame(0));
    expect(ctx.calls).toEqual([]);
    layer.prepare({ w: 390, h: 844, scale: 1, palette, detail: 0.4 });
    layer.dispose();
    expect(() => layer.draw(mockCtx(), frame(3))).not.toThrow();
  });
});
