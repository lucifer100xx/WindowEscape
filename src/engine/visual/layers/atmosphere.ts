import { mix, rgba, type RGB } from '@/lib/color';
import { hash01, mulberry32 } from '@/lib/rng';
import { phase, radialGlow } from '../canvas';
import type { Canvas2D, FrameState, Layer, PrepareEnv } from '../types';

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
  private w = 0;
  private h = 0;

  constructor(private seed: number) {}

  prepare(env: PrepareEnv) {
    this.w = env.w;
    this.h = env.h;
    const rand = mulberry32(this.seed ^ 0x9e3779b9);
    const count = Math.round(Math.min(64, Math.max(14, (env.w * env.h) / 42000)) * (0.35 + env.detail * 0.65));
    this.motes = Array.from({ length: count }, () => ({
      x: rand(),
      y: 0.12 + rand() * 0.8,
      r: 0.7 + rand() * 1.7,
      depth: 0.35 + rand() * 0.65,
      rate: 0.03 + rand() * 0.09,
      off: rand(),
    }));
  }

  draw(ctx: Canvas2D, f: FrameState) {
    if (!this.w || !this.h) return;
    const { w, h, palette: p } = f;
    this.drawRays(ctx, f);
    this.drawMist(ctx, f);
    this.drawShootingStar(ctx, f);
    this.drawMotes(ctx, f);
    // Breathing vignette: barely-there darkening that swells and relaxes.
    const breathe = 0.5 + 0.5 * Math.sin(phase(f, 0.045) * Math.PI * 2);
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(0,0,0,${(0.1 + breathe * 0.045).toFixed(3)})`);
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
    const sway = Math.sin(phase(f, 0.02) * Math.PI * 2) * 0.05;
    const pulse = 0.75 + 0.25 * Math.sin(phase(f, 0.07) * Math.PI * 2 + 1.1);
    const base = Math.atan2(h * 0.72 - by, w / 2 - bx);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.translate(bx, by);
    for (let i = 0; i < 7; i++) {
      const spread = (i / 6 - 0.5) * 1.15;
      const ang = base + spread + sway * (0.5 + Math.abs(spread));
      const width = 0.035 + 0.05 * (1 - Math.abs(spread) * 1.4);
      const alpha = Math.max(0, 0.05 * b.glow * pulse * (1 - Math.abs(spread) * 1.25));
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
    const bands = [0.56, 0.7, 0.84];
    const strength = (0.05 + p.light * 0.05 + f.rain * 0.06) * (0.5 + f.detail * 0.5);
    for (let i = 0; i < bands.length; i++) {
      const drift = Math.sin((phase(f, 0.008 + i * 0.004) + i * 0.37) * Math.PI * 2);
      const cx = w * (0.5 + drift * 0.16);
      const cy = h * bands[i]! + Math.sin(phase(f, 0.013 + i * 0.005) * Math.PI * 2 + i) * h * 0.008;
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
    const period = 19;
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
    const alpha = Math.sin(prog * Math.PI) * 0.85;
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

  dispose() {
    this.motes = [];
  }
}
