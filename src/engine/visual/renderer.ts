import { hex } from '@/lib/color';
import { ORIGINAL_WINDOW, type WindowDesign, type RecipeId, type TimeOfDay, type WeatherState } from '@/data/types';
import { phase } from './canvas';
import { BASE_PALETTES } from './palettes';
import { getRecipe } from './recipes';
import { AdaptiveFrameBudget, profileSettings, safeCanvasScale, type ProfileSettings } from './profiles';
import type { Canvas2D, FrameState, Layer, Palette, PrepareEnv } from './types';
import { blendWeather } from './living';
import { EMPTY_WEATHER, WeatherRenderer } from './weather';
import { FrameLayer, type GlassRect } from './layers/frame';
import { AtmosphereLayer } from './layers/atmosphere';

export interface SceneSpec {
  /** null for user media scenes: only weather overlays are drawn. */
  recipe: RecipeId | null;
  time: TimeOfDay;
  scenery?: string;
  seed: number;
  design?: WindowDesign;
  photoWindow?: {width:number;height:number;rect:[number,number,number,number]};
}

/** In live mode all periodic motion repeats every hour. Video renders use the loop length. */
export const LIVE_LOOP_SEC = 3600;

export interface RendererOptions {
  bg: HTMLCanvasElement;
  fg: HTMLCanvasElement;
  profile?: ProfileSettings;
  reducedMotion?: boolean;
  adaptive?:boolean;
}

function flickerAt(f: FrameState): number {
  const a = Math.sin(phase(f, 1.7) * Math.PI * 2);
  const b = Math.sin(phase(f, 3.1) * Math.PI * 2 + 1.3);
  const c = Math.sin(phase(f, 0.43) * Math.PI * 2);
  return Math.max(0, Math.min(1, 0.55 + a * 0.18 + b * 0.12 + c * 0.15));
}

/**
 * Drives the two canvases of a stage: the procedural background (skipped
 * while a video loop is shown) and the live foreground of weather, glass
 * and window frame. One requestAnimationFrame loop, capped by profile,
 * paused while the page is hidden or playback is paused.
 */
export class EnvironmentRenderer {
  private bg: HTMLCanvasElement;
  private fg: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private fgCtx: CanvasRenderingContext2D;
  private profile: ProfileSettings;
  private requestedProfile:ProfileSettings;
  private reduced: boolean;
  private spec: SceneSpec | null = null;
  private pal: Palette | null = null;
  private bgLayers: Layer[] = [];
  private fgLayers: Layer[] = [];
  private atmosphere: AtmosphereLayer | null = null;
  private bgPrepared = false;
  private weather = new WeatherRenderer();
  private weatherState: WeatherState = { ...EMPTY_WEATHER };
  private weatherTarget: WeatherState = { ...EMPTY_WEATHER };
  private videoBg = false;
  private playing = false;
  private speed = 1;
  private t = 0;
  private w = 0;
  private h = 0;
  private raf = 0;
  private started=false;
  private adaptive=false;
  private frameBudget=new AdaptiveFrameBudget();
  private last = 0;
  private lastDraw = 0;
  private dirty = true;
  private ro: ResizeObserver | null = null;
  private resizeTimer = 0;
  private disposed = false;
  private onVisibility = () => {
    this.last = performance.now();
    if(document.hidden){
      cancelAnimationFrame(this.raf);this.raf=0;
    }else this.markDirty();
  };
  /** Called when lightning strikes, so the sound engine can answer with thunder. */
  onLightning?: (power: number) => void;
  /** Reports a rendering failure instead of failing silently. */
  onError?: (err: unknown) => void;

  constructor(opts: RendererOptions) {
    this.bg = opts.bg;
    this.fg = opts.fg;
    const bgCtx = this.bg.getContext('2d', { alpha: false });
    const fgCtx = this.fg.getContext('2d');
    if (!bgCtx || !fgCtx) throw new Error('Canvas 2D is not supported in this browser.');
    this.bgCtx = bgCtx;
    this.fgCtx = fgCtx;
    this.profile = opts.profile ?? profileSettings('balanced');
    this.requestedProfile=this.profile;
    this.reduced = !!opts.reducedMotion;
    this.adaptive=!!opts.adaptive;
    this.weather.onStrike = (p) => this.onLightning?.(p);
    this.weather.lightningAllowed = !this.reduced;
    const parent = this.fg.parentElement;
    if (parent && typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.scheduleResize());
      this.ro.observe(parent);
    }
    document.addEventListener('visibilitychange', this.onVisibility);
    this.measure();
  }

  private scheduleResize() {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => this.measure(), 120);
  }

  private measure() {
    const parent = this.fg.parentElement;
    const rect = parent?.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect?.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect?.height || window.innerHeight));
    if (w === this.w && h === this.h && this.bg.width > 1) return;
    this.w = w;
    this.h = h;
    this.prepareAll();
  }

  private env(scale: number): PrepareEnv {
    return { w: this.w, h: this.h, scale, palette: this.pal!, detail: this.profile.detail };
  }

  private prepareAll() {
    if (!this.spec || !this.pal || this.w < 2) return;
    try {
      const fgS=safeCanvasScale(this.w,this.h,this.profile.fgScale);
      this.fg.width = Math.round(this.w * fgS);
      this.fg.height = Math.round(this.h * fgS);
      this.fgLayers.forEach((l) => l.prepare(this.env(fgS)));
      this.atmosphere?.prepare(this.env(fgS));
      this.weather.resize(this.w, this.h, fgS, this.profile.detail);
      this.weather.setGlass(this.glass());
      this.bgPrepared = false;
      if (!this.videoBg) this.prepareBg();
      this.markDirty();
    } catch (err) {
      this.onError?.(err);
    }
  }

  private prepareBg() {
    const s=safeCanvasScale(this.w,this.h,this.profile.bgScale);
    this.bg.width = Math.round(this.w * s);
    this.bg.height = Math.round(this.h * s);
    this.bgLayers.forEach((l) => l.prepare(this.env(s)));
    this.bgPrepared = true;
  }

  glass(): GlassRect | null {
    const photo=this.spec?.photoWindow;
    if(photo){
      const k=Math.max(this.w/photo.width,this.h/photo.height);
      const dx=(this.w-photo.width*k)/2,dy=(this.h-photo.height*k)/2;
      const [x,y,w,h]=photo.rect;
      const left=Math.max(0,dx+x*photo.width*k),top=Math.max(0,dy+y*photo.height*k);
      const right=Math.min(this.w,dx+(x+w)*photo.width*k),bottom=Math.min(this.h,dy+(y+h)*photo.height*k);
      if(right>left&&bottom>top)return {x:left,y:top,w:right-left,h:bottom-top,r:0};
      return null;
    }
    for (const l of this.fgLayers) if (l instanceof FrameLayer) return l.glass;
    return null;
  }

  setScene(spec: SceneSpec) {
    const same =
      this.spec && this.spec.recipe === spec.recipe && this.spec.time === spec.time && this.spec.scenery === spec.scenery && this.spec.seed === spec.seed && JSON.stringify(this.spec.design)===JSON.stringify(spec.design) && JSON.stringify(this.spec.photoWindow)===JSON.stringify(spec.photoWindow);
    if (same) return;
    this.disposeLayers();
    this.spec = spec;
    if (spec.recipe) {
      const recipe = getRecipe(spec.recipe);
      this.pal = recipe.palette(spec.time);
      this.bgLayers = recipe.background(spec);
      this.fgLayers = recipe.foreground(spec);
      this.atmosphere = new AtmosphereLayer(spec.seed);
    } else {
      this.pal = BASE_PALETTES[spec.time];
      this.bgLayers = [];
      this.fgLayers = [];
      this.atmosphere = null;
    }
    const design=spec.design??ORIGINAL_WINDOW;
    if(design.windowLook!=='original'){
      this.fgLayers=this.fgLayers.filter(l=>!(l instanceof FrameLayer));
      if(design.windowLook!=='open'){
        const style=design.windowLook==='wood'?'cabin':design.windowLook==='modern'?'apartment':'arched';
        this.fgLayers.push(new FrameLayer({style,wall:hex(style==='apartment'?'#324249':'#6e5038')}).customized(design));
      }
    }else if(design.curtainLook!=='original'||design.roomLight!=='original'){
      this.fgLayers=this.fgLayers.map(l=>l instanceof FrameLayer?l.customized(design):l);
    }
    this.prepareAll();
  }

  setWeather(state: WeatherState) {
    this.weatherTarget = { ...state };
    if (!this.playing || this.reduced) this.weatherState = { ...state };
    this.weather.set(this.weatherState);
    this.markDirty();
  }

  setVideoBackground(on: boolean) {
    if (on === this.videoBg) return;
    this.videoBg = on;
    if (on) {
      // Release the background canvas memory while video is showing.
      this.bg.width = 1;
      this.bg.height = 1;
      this.bgPrepared = false;
    } else if (this.spec) {
      this.prepareBg();
    }
    this.markDirty();
  }

  setPlaying(p: boolean) {
    this.playing = p;
    this.last = performance.now();
    this.markDirty();
  }

  setSpeed(s: number) {
    this.speed = s;
    this.markDirty();
  }

  setProfile(p: ProfileSettings) {
    if(this.requestedProfile===p)return;
    this.requestedProfile=p;
    this.profile = p;
    this.frameBudget.reset();
    this.prepareAll();
  }

  setReducedMotion(r: boolean) {
    this.reduced = r;
    this.weather.lightningAllowed = !r;
    this.markDirty();
  }

  /** Strike lightning immediately (used by tests and the thunder button). */
  strike() {
    this.weather.strike(1);
    this.markDirty();
  }

  setAdaptive(enabled:boolean){
    this.adaptive=enabled;this.frameBudget.reset();
    if(!enabled&&this.profile!==this.requestedProfile){this.profile=this.requestedProfile;this.prepareAll();}
    this.markDirty();
  }

  private markDirty(){this.dirty=true;this.requestFrame();}
  private requestFrame(){
    if(this.started&&!this.disposed&&!this.raf&&!document.hidden)this.raf=requestAnimationFrame(this.tick);
  }
  private tick=(now:number)=>{
    this.raf=0;
    if(this.disposed||!this.started||document.hidden)return;
    const fps=this.adaptive?this.frameBudget.limit(this.profile.maxFps):this.profile.maxFps;
    if(now-this.lastDraw<1000/fps-2){this.requestFrame();return;}
    const dt=Math.min(.25,Math.max(0,(now-this.last)/1000));
    this.last=now;
    if(!this.playing&&!this.dirty)return;
    if(this.videoBg&&!this.fgLayers.length&&!Object.values(this.weatherState).some(v=>v>.01)&&!Object.values(this.weatherTarget).some(v=>v>.01)&&!this.dirty)return;
    this.lastDraw=now;
    if(this.playing)this.t+=dt;
    const began=performance.now();
    this.frame(this.playing?dt:0);
    this.dirty=false;
    if(this.adaptive&&this.playing&&this.profile.maxFps>30){
      this.frameBudget.observe(performance.now()-began);
      // Real software-rendering stalls need a lower pixel budget, not merely
      // a 30fps cap. Downshift each tier at most once until profile changes.
      if(this.frameBudget.lowerResolution&&this.profile.id!=='eco'){
        this.profile=profileSettings(this.profile.id==='cinematic'?'balanced':'eco');
        this.frameBudget.reset();
        this.prepareAll();
      }
    }
    if(this.playing)this.requestFrame();
  };

  start() {
    if(this.started)return;
    this.started=true;this.last=performance.now();this.requestFrame();
  }

  stop() {
    this.started=false;cancelAnimationFrame(this.raf);this.raf=0;
  }

  frameState(dt: number): FrameState {
    const f: FrameState = {
      t: this.t,
      dt,
      w: this.w,
      h: this.h,
      palette: this.pal!,
      detail: this.profile.detail,
      motion: this.reduced ? 0.3 : 1,
      speed: this.speed,
      loopSec: LIVE_LOOP_SEC,
      flicker: 0.6,
      rain: this.weatherState.rain,
    };
    f.flicker = flickerAt(f);
    return f;
  }

  private frame(dt: number) {
    if (!this.pal || !this.spec) return;
    try {
      this.weatherState = dt > 0 && !this.reduced ? blendWeather(this.weatherState,this.weatherTarget,dt) : {...this.weatherTarget};
      this.weather.set(this.weatherState);
      const f = this.frameState(dt);
      if (!this.videoBg) {
        if (!this.bgPrepared) this.prepareBg();
        const s=safeCanvasScale(this.w,this.h,this.profile.bgScale);
        // Slow living-camera drift over the animated scene (never a still):
        // a breathing zoom with a gentle multi-sine pan — like sitting by
        // the window and slowly looking around. Calmer under reduced motion.
        const zoom=1.055+Math.sin(phase(f,0.009)*Math.PI*2)*0.012*f.motion;
        const driftX=(Math.sin(phase(f,0.01)*Math.PI*2)*0.011+Math.sin(phase(f,0.0043)*Math.PI*2+1.7)*0.006)*this.w*f.motion;
        const driftY=(Math.cos(phase(f,0.0075)*Math.PI*2+0.8)*0.008+Math.sin(phase(f,0.0037)*Math.PI*2+0.4)*0.004)*this.h*f.motion;
        this.bgCtx.imageSmoothingEnabled=true;
        this.bgCtx.imageSmoothingQuality='high';
        this.bgCtx.setTransform(s*zoom,0,0,s*zoom,(driftX-this.w*(zoom-1)/2)*s,(driftY-this.h*(zoom-1)/2)*s);
        drawLayers(this.bgCtx, this.bgLayers, f);
      }
      this.weather.update(dt, f);
      const fs=safeCanvasScale(this.w,this.h,this.profile.fgScale);
      const c = this.fgCtx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.fg.width, this.fg.height);
      c.imageSmoothingEnabled=true;
      c.imageSmoothingQuality='high';
      c.setTransform(fs, 0, 0, fs, 0, 0);
      // The authored photo has its own frame: keep rain and glass in the
      // actual window opening rather than raining over the room furniture.
      const photoGlass=this.spec?.photoWindow?this.glass():null;
      c.save();
      if(photoGlass){c.beginPath();c.rect(photoGlass.x,photoGlass.y,photoGlass.w,photoGlass.h);c.clip();}
      this.weather.drawOutside(c, f);
      this.weather.drawGlass(c, f);
      c.restore();
      // Cinematic atmosphere (rays/mist/motes) sits over the scenery but
      // under the window frame; video backgrounds keep their own motion.
      if (!this.videoBg) this.atmosphere?.draw(c, f);
      drawLayers(c, this.fgLayers, f);
      this.weather.drawInside(c, f);
    } catch (err) {
      this.stop();
      this.onError?.(err);
    }
  }

  /** Composite what is on screen into a canvas, for crossfade transitions. */
  snapshot(target: HTMLCanvasElement, video?: HTMLVideoElement | null, image?: HTMLImageElement | null) {
    const ctx = target.getContext('2d');
    if (!ctx) return;
    target.width = this.fg.width;
    target.height = this.fg.height;
    try {
      if (this.videoBg && video && video.readyState >= 2) {
        // object-fit: cover
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const k = Math.max(target.width / vw, target.height / vh);
        ctx.drawImage(video, (target.width - vw * k) / 2, (target.height - vh * k) / 2, vw * k, vh * k);
      } else if (this.videoBg && image?.complete && image.naturalWidth) {
        const k = Math.max(target.width / image.naturalWidth, target.height / image.naturalHeight);
        ctx.drawImage(image, (target.width - image.naturalWidth*k)/2, (target.height-image.naturalHeight*k)/2, image.naturalWidth*k, image.naturalHeight*k);
      } else if (!this.videoBg) {
        ctx.drawImage(this.bg, 0, 0, target.width, target.height);
      }
      ctx.drawImage(this.fg, 0, 0);
    } catch {
      // A tainted or empty source just means no crossfade.
    }
  }

  private disposeLayers() {
    this.bgLayers.forEach((l) => l.dispose?.());
    this.fgLayers.forEach((l) => l.dispose?.());
    this.atmosphere?.dispose();
    this.atmosphere = null;
    this.bgLayers = [];
    this.fgLayers = [];
  }

  dispose() {
    this.disposed = true;
    this.stop();
    window.clearTimeout(this.resizeTimer);
    this.ro?.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.disposeLayers();
    this.weather.dispose();
    this.bg.width = 1;
    this.bg.height = 1;
    this.fg.width = 1;
    this.fg.height = 1;
  }
}

export function drawLayers(ctx: Canvas2D, layers: Layer[], f: FrameState) {
  for (const l of layers) {
    ctx.save();
    l.draw(ctx, f);
    ctx.restore();
  }
}

/**
 * Render a single still or video frame without a live loop. Used by the
 * media pipeline (scripts/render-media.mjs) and for custom-scene previews.
 */
export function renderStill(
  canvas: HTMLCanvasElement,
  spec: SceneSpec,
  opts: { w: number; h: number; t: number; loopSec: number; layers: 'background' | 'all'; weather?: WeatherState; detail?: number },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  canvas.width = opts.w;
  canvas.height = opts.h;
  if (!spec.recipe) throw new Error('renderStill needs a procedural recipe');
  const recipe = getRecipe(spec.recipe);
  const pal = recipe.palette(spec.time);
  const env: PrepareEnv = { w: opts.w, h: opts.h, scale: 1, palette: pal, detail: opts.detail ?? 1 };
  const bg = recipe.background(spec);
  const fg = opts.layers === 'all' ? recipe.foreground(spec) : [];
  bg.forEach((l) => l.prepare(env));
  fg.forEach((l) => l.prepare(env));
  const f: FrameState = {
    t: opts.t,
    dt: 1 / 30,
    w: opts.w,
    h: opts.h,
    palette: pal,
    detail: env.detail,
    motion: 1,
    speed: 1,
    loopSec: opts.loopSec,
    flicker: 0.6,
    rain: opts.weather?.rain ?? 0,
  };
  f.flicker = flickerAt(f);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawLayers(ctx, bg, f);
  if (opts.layers === 'all') {
    const weather = new WeatherRenderer();
    weather.lightningAllowed = false;
    weather.resize(opts.w, opts.h, 1, env.detail);
    const frame = fg.find((l): l is FrameLayer => l instanceof FrameLayer);
    weather.setGlass(frame?.glass ?? null);
    weather.set(opts.weather ?? EMPTY_WEATHER);
    for (let i = 0; i < 40; i++) weather.update(1 / 30, f);
    weather.drawOutside(ctx, f);
    weather.drawGlass(ctx, f);
    const atmosphere = new AtmosphereLayer(spec.seed);
    atmosphere.prepare(env);
    atmosphere.draw(ctx, f);
    atmosphere.dispose();
    drawLayers(ctx, fg, f);
    weather.drawInside(ctx, f);
    weather.dispose();
  }
  bg.forEach((l) => l.dispose?.());
  fg.forEach((l) => l.dispose?.());
}

/**
 * Offline/export-only preparation for a deterministic background loop.
 * The recipe's resource-intensive static tiles are built once rather than
 * allocating new canvases on every frame. The frame state is identical to
 * renderStill() and no foreground or runtime effects are baked into the loop.
 */
export function prepareBackgroundLoop(
  canvas: HTMLCanvasElement,
  spec: SceneSpec,
  opts: { w: number; h: number; loopSec: number; rain?: number; detail?: number },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  if (!spec.recipe) throw new Error('prepareBackgroundLoop needs a procedural recipe');
  canvas.width = opts.w;
  canvas.height = opts.h;
  const recipe = getRecipe(spec.recipe);
  const pal = recipe.palette(spec.time);
  const detail = opts.detail ?? 1;
  const env: PrepareEnv = { w: opts.w, h: opts.h, scale: 1, palette: pal, detail };
  const layers = recipe.background(spec);
  try {
    layers.forEach(layer => layer.prepare(env));
  } catch (error) {
    layers.forEach(layer => layer.dispose?.());
    throw error;
  }
  return {
    draw(t: number) {
      // renderStill starts from a blank canvas; preserve that exact behavior.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, opts.w, opts.h);
      const f: FrameState = {
        t, dt: 1 / 30, w: opts.w, h: opts.h, palette: pal, detail,
        motion: 1, speed: 1, loopSec: opts.loopSec, flicker: 0.6, rain: opts.rain ?? 0,
      };
      f.flicker = flickerAt(f);
      drawLayers(ctx, layers, f);
    },
    dispose() { layers.forEach(layer => layer.dispose?.()); },
  };
}
