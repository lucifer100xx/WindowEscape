import { mix, rgba, type RGB } from '@/lib/color';
import { hash01, mulberry32 } from '@/lib/rng';
import { phase, radialGlow } from '../canvas';
import type { Canvas2D, FrameState, Layer, PrepareEnv } from '../types';

interface Petal {
  x: number;
  y: number;
  r: number;
  fall: number;
  sway: number;
  spin: number;
  off: number;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  depth: number;
  rate: number;
  off: number;
}

const wrap01 = (v: number) => v - Math.floor(v);

/**
 * Universal cinematic atmosphere drawn over every procedural scene, under
 * the window frame: soft light rays from the sun/moon, slow drifting mist
 * bands, sparse floating dust by day (firefly-like sparkles at night), an
 * occasional shooting star, and a gently breathing vignette.
 *
 * Everything is a pure function of FrameState time through phase(), so the
 * layer is deterministic, seamless over the loop window, and automatically
 * calmer under reduced motion (phase() scales by f.motion).
 */
export class AtmosphereLayer implements Layer {
  private motes: Mote[] = [];
  private petals: Petal[] = [];
  private w = 0;
  private h = 0;

  constructor(private seed: number) {}

  prepare(env: PrepareEnv) {
    this.w = env.w;
    this.h = env.h;
    const rand = mulberry32(this.seed ^ 0x9e3779b9);
    const count = Math.round(Math.min(120, Math.max(22, (env.w * env.h) / 24000)) * (0.4 + env.detail * 0.6));
    this.motes = Array.from({ length: count }, () => ({
      x: rand(),
      y: 0.12 + rand() * 0.8,
      r: 0.7 + rand() * 1.7,
      depth: 0.35 + rand() * 0.65,
      rate: 0.018 + rand() * 0.05,
      off: rand(),
    }));
    const petalCount = Math.round(Math.min(34, Math.max(10, (env.w * env.h) / 70000)) * (0.4 + env.detail * 0.6));
    this.petals = Array.from({ length: petalCount }, () => ({
      x: rand(),
      y: rand(),
      r: 2.2 + rand() * 3.4,
      fall: 0.008 + rand() * 0.014,
      sway: 0.05 + rand() * 0.09,
      spin: 0.05 + rand() * 0.12,
      off: rand(),
    }));
  }

  draw(ctx: Canvas2D, f: FrameState) {
    if (!this.w || !this.h) return;
    const { w, h } = f;
    this.drawAurora(ctx, f);
    this.drawHorizonGlow(ctx, f);
    this.drawRays(ctx, f);
    this.drawMist(ctx, f);
    this.drawBirds(ctx, f);
    this.drawShootingStar(ctx, f);
    this.drawPetals(ctx, f);
    this.drawMotes(ctx, f);
    this.drawColorWash(ctx, f);
    // Breathing vignette: barely-there darkening that swells and relaxes.
    const breathe = 0.5 + 0.5 * Math.sin(phase(f, 0.028) * Math.PI * 2);
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(0,0,0,${(0.09 + breathe * 0.035).toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  private drawRays(ctx: Canvas2D, f: FrameState) {
    const b = f.palette.body;
    if (!b || b.glow < 0.05) return;
    const { w, h } = f;
    const bx = b.x * w;
    const by = b.y * h * 0.62;
    const diag = Math.hypot(w, h);
    const sway = Math.sin(phase(f, 0.012) * Math.PI * 2) * 0.04;
    const pulse = 0.8 + 0.2 * Math.sin(phase(f, 0.04) * Math.PI * 2 + 1.1);
    const base = Math.atan2(h * 0.72 - by, w / 2 - bx);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(bx, by);
    for (let i = 0; i < 9; i++) {
      const spread = (i / 8 - 0.5) * 1.25;
      const ang = base + spread + sway * (0.5 + Math.abs(spread));
      const width = 0.035 + 0.05 * (1 - Math.abs(spread) * 1.4);
      const alpha = Math.max(0, 0.08 * b.glow * pulse * (1 - Math.abs(spread) * 1.15));
      if (alpha < 0.004) continue;
      const g = ctx.createLinearGradient(0, 0, Math.cos(ang) * diag, Math.sin(ang) * diag);
      g.addColorStop(0, rgba(b.color, alpha));
      g.addColorStop(0.55, rgba(b.color, alpha * 0.45));
      g.addColorStop(1, rgba(b.color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang - width) * diag, Math.sin(ang - width) * diag);
      ctx.lineTo(Math.cos(ang + width) * diag, Math.sin(ang + width) * diag);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawMist(ctx: Canvas2D, f: FrameState) {
    const { w, h, palette: p } = f;
    const bands = [0.42, 0.54, 0.66, 0.78, 0.88];
    const strength = (0.07 + p.light * 0.06 + f.rain * 0.07) * (0.5 + f.detail * 0.5);
    for (let i = 0; i < bands.length; i++) {
      const drift = Math.sin((phase(f, 0.005 + i * 0.0025) + i * 0.37) * Math.PI * 2);
      const cx = w * (0.5 + drift * 0.16);
      const cy = h * bands[i]! + Math.sin(phase(f, 0.008 + i * 0.003) * Math.PI * 2 + i) * h * 0.008;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.14);
      radialGlow(ctx, 0, 0, w * (0.55 + i * 0.12), mix(p.haze, p.skyBottom, 0.4), strength * (1 - i * 0.22), 0.25);
      ctx.restore();
    }
  }

  private drawShootingStar(ctx: Canvas2D, f: FrameState) {
    const p = f.palette;
    if (p.stars < 0.45 || p.light > 0.4) return;
    const period = 21;
    const total = (f.t / f.loopSec) * Math.max(1, Math.round(f.loopSec / period));
    const cycle = Math.floor(total);
    const prog = (total - cycle) / 0.035;
    if (prog >= 1) return;
    const { w, h } = f;
    const sx = w * (0.12 + hash01(cycle, this.seed) * 0.5);
    const sy = h * (0.05 + hash01(cycle + 7919, this.seed) * 0.16);
    const dx = w * 0.34;
    const dy = h * 0.17;
    const x = sx + dx * prog;
    const y = sy + dy * prog;
    const alpha = Math.sin(prog * Math.PI) * 0.7;
    const tail = 0.16;
    const g = ctx.createLinearGradient(x - dx * tail, y - dy * tail, x, y);
    g.addColorStop(0, 'rgba(245,242,230,0)');
    g.addColorStop(1, `rgba(245,242,230,${alpha.toFixed(3)})`);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - dx * tail, y - dy * tail);
    ctx.lineTo(x, y);
    ctx.stroke();
    radialGlow(ctx, x, y, 9, [245, 242, 230], alpha * 0.5);
    ctx.restore();
  }

  private drawMotes(ctx: Canvas2D, f: FrameState) {
    const { w, h, palette: p } = f;
    const night = p.light < 0.35;
    const color: RGB = night ? [196, 255, 158] : p.body ? mix(p.body.color, [255, 240, 210], 0.45) : [255, 236, 196];
    const fade = (night ? 0.75 : 0.4 + p.light * 0.35) * (1 - f.rain * 0.7);
    if (fade < 0.03) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const m of this.motes) {
      const ph = (phase(f, m.rate) + m.off) * Math.PI * 2;
      const x = wrap01(m.x + Math.sin(ph) * 0.014 * m.depth + Math.sin(ph * 0.37) * 0.006) * w;
      const y = (m.y + Math.cos(ph * 0.83) * 0.012 * m.depth) * h;
      const twinkle = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(ph * 2.3 + m.off * 9), 2);
      const a = fade * twinkle * m.depth;
      radialGlow(ctx, x, y, m.r * (night ? 5.5 : 4), color, a * 0.32);
      ctx.fillStyle = rgba(color, Math.min(1, a));
      ctx.beginPath();
      ctx.arc(x, y, m.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Distant birds gliding across daylight/dusk skies in a loose V. */
  private drawBirds(ctx: Canvas2D, f: FrameState) {
    const p = f.palette;
    if (p.light < 0.3 || f.rain > 0.45) return;
    const { w, h } = f;
    const travel = phase(f, 0.007);
    const flockX = (-0.15 + travel * 1.3) * w;
    const flockY = h * (0.16 + 0.05 * Math.sin(phase(f, 0.03) * Math.PI * 2));
    const alpha = Math.min(0.55, p.light * 0.6) * (0.5 + f.detail * 0.5);
    ctx.save();
    ctx.strokeStyle = rgba(p.land, alpha);
    ctx.lineCap = 'round';
    const birds = 7;
    for (let i = 0; i < birds; i++) {
      const row = Math.ceil(i / 2);
      const side = i === 0 ? 0 : i % 2 === 0 ? 1 : -1;
      const bx = flockX - row * w * 0.028;
      const by = flockY + side * row * h * 0.02 + Math.sin(phase(f, 0.55) * Math.PI * 2 + i * 1.7) * 2;
      const wing = (5 + f.detail * 4) * (0.75 + 0.25 * Math.sin(phase(f, 1.05) * Math.PI * 2 + i * 2.1));
      const flap = wing * (0.35 + 0.4 * Math.abs(Math.sin(phase(f, 1.05) * Math.PI * 2 + i * 2.1)));
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx - wing, by - flap * 0.4);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + wing, by - flap * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Slow aurora ribbons on clear, starry nights. */
  private drawAurora(ctx: Canvas2D, f: FrameState) {
    const p = f.palette;
    if (p.stars < 0.55 || p.light > 0.32) return;
    const { w, h } = f;
    const strength = (p.stars - 0.5) * (0.5 + f.detail * 0.5);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const ribbons: { color: RGB; base: number; amp: number; rate: number; width: number }[] = [
      { color: [86, 255, 178], base: 0.16, amp: 0.045, rate: 0.01, width: 0.09 },
      { color: [96, 196, 255], base: 0.24, amp: 0.055, rate: 0.008, width: 0.12 },
      { color: [196, 120, 255], base: 0.32, amp: 0.04, rate: 0.013, width: 0.08 },
    ];
    for (const r of ribbons) {
      const steps = 24;
      for (let sIdx = 0; sIdx < steps; sIdx++) {
        const x0 = (sIdx / steps) * w;
        const x1 = ((sIdx + 1) / steps) * w;
        const yAt = (x: number) =>
          h * (r.base + Math.sin((x / w) * Math.PI * 2.2 + phase(f, r.rate) * Math.PI * 2) * r.amp);
        const fade = Math.sin((sIdx / steps) * Math.PI);
        const g = ctx.createLinearGradient(0, yAt(x0), 0, yAt(x0) + h * r.width);
        g.addColorStop(0, rgba(r.color, strength * 0.16 * fade));
        g.addColorStop(1, rgba(r.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x0, yAt(x0));
        ctx.lineTo(x1, yAt(x1));
        ctx.lineTo(x1, yAt(x1) + h * r.width);
        ctx.lineTo(x0, yAt(x0) + h * r.width);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Large, slow-breathing glow around the sun/moon and along the horizon —
   *  the warm halo that makes the whole scene feel calm and golden. */
  private drawHorizonGlow(ctx: Canvas2D, f: FrameState) {
    const { w, h, palette: p } = f;
    const breathe = 0.82 + 0.18 * Math.sin(phase(f, 0.03) * Math.PI * 2 + 0.6);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    if (p.body && p.body.glow > 0.04) {
      radialGlow(ctx, p.body.x * w, p.body.y * h * 0.62, Math.max(w, h) * 0.55, p.body.color, 0.16 * p.body.glow * breathe, 0.12);
    }
    ctx.translate(w / 2, h * 0.74);
    ctx.scale(1, 0.32);
    radialGlow(ctx, 0, 0, w * 0.72, mix(p.haze, p.skyBottom, 0.35), (0.05 + p.light * 0.07) * breathe, 0.3);
    ctx.restore();
  }

  /** Soft petals / leaves drifting down on a slow breeze by day and dusk;
   *  at night they fade out and the firefly motes take over. */
  private drawPetals(ctx: Canvas2D, f: FrameState) {
    const { w, h, palette: p } = f;
    const fade = Math.max(0, Math.min(1, (p.light - 0.18) * 2.2)) * (1 - f.rain * 0.85);
    if (fade < 0.03 || !this.petals.length) return;
    const warm: RGB = p.body ? mix(p.body.color, [255, 214, 196], 0.55) : [255, 224, 205];
    ctx.save();
    for (const petal of this.petals) {
      const fallPh = wrap01(petal.y + phase(f, petal.fall) + petal.off);
      const swayPh = (phase(f, petal.sway) + petal.off) * Math.PI * 2;
      const x = wrap01(petal.x + Math.sin(swayPh) * 0.035 + fallPh * 0.05) * w;
      const y = (-0.04 + fallPh * 1.08) * h;
      const edgeFade = Math.min(1, fallPh * 8, (1 - fallPh) * 8);
      const a = fade * edgeFade * 0.5;
      if (a < 0.01) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin((phase(f, petal.spin) + petal.off) * Math.PI * 2) * 0.9);
      ctx.fillStyle = rgba(warm, a);
      ctx.beginPath();
      ctx.ellipse(0, 0, petal.r, petal.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Barely-there warm-to-cool colour wash that slowly breathes, like
   *  light changing through the day — ties every scene together. */
  private drawColorWash(ctx: Canvas2D, f: FrameState) {
    const { w, h, palette: p } = f;
    const breathe = 0.75 + 0.25 * Math.sin(phase(f, 0.022) * Math.PI * 2 + 2.1);
    const top: RGB = p.body ? mix(p.skyTop, p.body.color, 0.22) : p.skyTop;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(top, 0.07 * breathe));
    g.addColorStop(0.55, rgba(p.haze, 0.03 * breathe));
    g.addColorStop(1, rgba(p.land, 0.06 * breathe));
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  dispose() {
    this.motes = [];
    this.petals = [];
  }
}
