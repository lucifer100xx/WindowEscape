#!/usr/bin/env node
/**
 * Renders WindowEscape's original media from its own procedural engine:
 *   - a 640×360 WebP thumbnail for every built-in scene  -> public/thumbs/<id>.webp
 *   - seamless video loops for the starter scenes         -> public/media/scenes/<id>/
 *     (background layers only; weather, glass and window frame stay live on top)
 * Then writes sizes and SHA-256 hashes to src/data/media-index.json, which the
 * download manager verifies against.
 *
 * Usage: node scripts/render-media.mjs [--thumbs] [--videos] [--only <sceneId>] [--hd]
 * Optional encoding-only resume: --videos --hd --only <sceneId> --master <verified mkv>
 * Optional CPU controls: WE_FFMPEG_THREADS=2, WE_FFMPEG_REALTIME=1, WE_FFMPEG_PROGRESS=1.
 * Needs ffmpeg with libvpx-vp9 and libx264 on PATH, and Playwright's Chromium.
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const doThumbs = args.includes('--thumbs') || !args.includes('--videos');
const doVideos = args.includes('--videos') || !args.includes('--thumbs');
const hd = args.includes('--hd');
const resumeMaster = args.includes('--master') ? args[args.indexOf('--master') + 1] : null;
if (args.includes('--master') && (!resumeMaster || !only || !hd || doThumbs || !doVideos)) throw new Error('--master requires an existing native master, --videos --hd --only <sceneId>');
const showProgress = process.env.WE_FFMPEG_PROGRESS === '1';
// Optional lower-complexity native HD encoding for CPU-constrained hosts.
// It trades compression efficiency for render speed, retaining a lower CRF.
const realtime = hd && process.env.WE_FFMPEG_REALTIME === '1';
const progressArgs = showProgress ? ['-progress','pipe:2','-stats_period','5','-nostats'] : [];

/** Starter scenes that ship with pre-rendered loops, and how they're rendered. */
const LOOPS = [
  { id: 'rainy-train-journey', seconds: 20 },
  { id: 'forest-cabin', seconds: 20 },
  { id: 'midnight-tokyo', seconds: 20 },
  { id: 'ocean-retreat', seconds: 20 },
];
const FPS = 24;
// Keep render and encode workload bounded on shared development machines.
const requestedThreads = Number(process.env.WE_FFMPEG_THREADS ?? '2');
const ENCODE_THREADS = String(Number.isFinite(requestedThreads) ? Math.max(1, Math.min(4, Math.floor(requestedThreads))) : 2);
const RENDER = hd ? {w:1920,h:1080} : { w: 1280, h: 720 };
const OUTPUTS = hd ? [{ quality:'1080p',h:1080,webmCrf:34,x264Crf:24,level:'4.0' }] : [
  { quality: '720p', h: 720, webmCrf: 36, x264Crf: 26, level: '3.1' },
  { quality: '480p', h: 480, webmCrf: 38, x264Crf: 27, level: '3.0' },
];

const indexPath = join(root, 'src/data/media-index.json');
const index = existsSync(indexPath) ? JSON.parse(await readFile(indexPath, 'utf8')) : {};

const sha256 = async (p) => createHash('sha256').update(await readFile(p)).digest('hex');
// x264's actual profile/compatibility depends on the chosen encoding preset.
// Derive RFC 6381 avc1 codec identifiers from the emitted MP4 avcC header.
function mp4Codec(file) {
  const probe = JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=extradata','-show_data','-of','json',file],{encoding:'utf8'}));
  const hex = probe.streams[0]?.extradata?.match(/00000000:\s+([0-9a-f]{4})\s+([0-9a-f]{4})/i);
  if (!hex || !hex[1].startsWith('01')) throw new Error('Cannot determine MP4 codec from avcC header: '+file);
  return 'avc1.' + (hex[1]+hex[2]).slice(2).toLowerCase();
}

function run(cmd, argv, input) {
  return new Promise((resolvePromise, reject) => {
    const p = spawn(cmd, argv, { stdio: [input ? 'pipe' : 'ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err = (err + d).slice(-8000); if (showProgress) process.stdout.write(d); });
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolvePromise() : reject(new Error(`${cmd} exited ${code}\n${err.slice(-2000)}`))));
    if (input) {
      p.stdin.on('error', reject);
      Promise.resolve(input(p.stdin)).catch((error) => {
        p.kill();
        reject(error);
      });
    }
  });
}

const server = await createServer({ root, logLevel: 'error', server: { port: 5199, strictPort: false, hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls?.local[0] ?? 'http://localhost:5199/';
const browser = await chromium.launch(process.env.WE_CHROMIUM_PATH ? {executablePath:process.env.WE_CHROMIUM_PATH} : {});
const page = await browser.newPage({ viewport: { width: RENDER.w, height: RENDER.h } });
page.on('pageerror', (e) => console.error('page error:', e.message));

try {
  await page.goto(new URL('render.html', base).href);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const scenes = (await page.evaluate(() => window.__scenes())).filter((s) => !only || s.id === only);

  if (doThumbs) {
    await mkdir(join(root, 'public/thumbs'), { recursive: true });
    for (const s of scenes) {
      const dataUrl = await page.evaluate((id) => {
        window.__render({ sceneId: id, w: 640, h: 360, t: 7, loopSec: 3600, layers: 'all', weather: true });
        return document.getElementById('c').toDataURL('image/webp', 0.82);
      }, s.id);
      const file = join(root, 'public/thumbs', `${s.id}.webp`);
      await writeFile(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
      index[s.id] = { ...(index[s.id] ?? {}), thumbnail: `/thumbs/${s.id}.webp` };
      console.log(`thumb  ${s.id}`);
    }
  }

  if (doVideos) {
    for (const loop of LOOPS.filter((l) => !only || l.id === only)) {
      const s = scenes.find((x) => x.id === loop.id);
      if (!s) continue;
      const dir = join(root, 'public/media/scenes', loop.id);
      const tmp = join(tmpdir(), 'windowescape-render', loop.id);
      const master = resumeMaster ? resolve(resumeMaster) : join(tmp, 'master.mkv');
      if (resumeMaster && (master === tmp || master.startsWith(tmp + sep))) throw new Error('Copy the persisted master outside the disposable render directory before resuming.');
      await rm(tmp, { recursive: true, force: true });
      await mkdir(tmp, { recursive: true });
      await mkdir(dir, { recursive: true });
      const frames = loop.seconds * FPS;
      const started = Date.now();

      // Render frames in the browser and pipe them to a near-lossless master.
      // A verified persisted master may be used to resume only the encoding step.
      if (resumeMaster) {
        const probe = JSON.parse(execFileSync('ffprobe',['-v','error','-threads',ENCODE_THREADS,'-show_streams','-show_format','-of','json',master],{encoding:'utf8'}));
        const video = probe.streams.filter(s=>s.codec_type==='video');
        if(video.length!==1 || probe.streams.length!==1 || video[0].width!==RENDER.w || video[0].height!==RENDER.h ||
          video[0].avg_frame_rate!=='24/1' || !Number.isFinite(Number(probe.format.duration)) || Math.abs(Number(probe.format.duration)-loop.seconds)>0.05) throw new Error('Persisted master does not match requested native loop dimensions, FPS, duration, or silence.');
        console.log('Resuming encoding from verified native master: '+master);
      } else {
      await run(
        'ffmpeg',
        ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-threads', ENCODE_THREADS, '-filter_threads', '1', '-i', '-', '-c:v', 'libx264', '-threads', ENCODE_THREADS, '-preset', 'veryfast', '-crf', '8', '-pix_fmt', 'yuv444p', master],
        async (stdin) => {
          for (let i = 0; i < frames; i++) {
            const dataUrl = await page.evaluate(
              ({ id, t, loopSec, w, h }) => {
                window.__render({ sceneId: id, w, h, t, loopSec, layers: 'background' });
                return document.getElementById('c').toDataURL('image/jpeg', 0.96);
              },
              { id: loop.id, t: i / FPS, loopSec: loop.seconds, ...RENDER },
            );
            if (!stdin.write(Buffer.from(dataUrl.split(',')[1], 'base64'))) await new Promise((r) => stdin.once('drain', r));
            if (i % 48 === 0) process.stdout.write(`\rframes ${loop.id} ${i}/${frames}`);
          }
          stdin.end();
        },
      );
      process.stdout.write(`\rframes ${loop.id} ${frames}/${frames} in ${((Date.now() - started) / 1000).toFixed(0)}s\n`);
      }

      const sources = [];
      for (const o of OUTPUTS) {
        const scale = `scale=-2:${o.h}:flags=lanczos`;
        const webm = join(dir, `${o.quality}.webm`);
        const mp4 = join(dir, `${o.quality}.mp4`);
        await run('ffmpeg', ['-y', '-loglevel', 'error', '-threads', ENCODE_THREADS, '-i', master, '-filter_threads', '1', '-vf', scale, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', String(realtime ? 28 : o.webmCrf), '-row-mt', '1', '-deadline', realtime ? 'realtime' : 'good', '-cpu-used', realtime ? '8' : hd ? '6' : '2', ...(realtime ? ['-lag-in-frames','0','-tile-columns','1'] : []), '-threads', ENCODE_THREADS, '-pix_fmt', 'yuv420p', '-g', String(FPS * 4), '-an', ...progressArgs, webm]);
        await run('ffmpeg', ['-y', '-loglevel', 'error', '-threads', ENCODE_THREADS, '-i', master, '-filter_threads', '1', '-vf', scale, '-c:v', 'libx264', '-preset', realtime ? 'ultrafast' : hd ? 'veryfast' : 'slow', '-threads', ENCODE_THREADS, '-crf', String(realtime ? 20 : o.x264Crf), '-profile:v', 'main', '-level', o.level, '-pix_fmt', 'yuv420p', '-g', String(FPS * 4), '-movflags', '+faststart', '-an', ...progressArgs, mp4]);
        for (const [file, type] of [
          [webm, 'video/webm; codecs="vp9"'],
          [mp4, `video/mp4; codecs="${mp4Codec(mp4)}"`],
        ]) {
          sources.push({
            quality: o.quality,
            src: `/media/scenes/${loop.id}/${file.split('/').pop()}`,
            type,
            bytes: (await stat(file)).size,
            sha256: await sha256(file),
          });
        }
      }
      const previous=index[loop.id]?.video?.find(v=>v.time===s.time)?.sources??[];
      const merged=[...previous.filter(p=>!sources.some(n=>n.src===p.src)),...sources];
      index[loop.id] = { ...(index[loop.id] ?? {}), video: [{ time: s.time, durationSec: loop.seconds, sources:merged }] };
      const total = sources.reduce((a, x) => a + x.bytes, 0);
      console.log(`video  ${loop.id}: ${sources.length} files, ${(total / 1024 / 1024).toFixed(1)} MB`);
      await rm(tmp, { recursive: true, force: true });
    }
  }

  const sorted = Object.fromEntries(Object.keys(index).sort().map((k) => [k, index[k]]));
  await writeFile(indexPath, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`wrote ${indexPath}`);
} finally {
  await browser.close();
  await server.close();
}
