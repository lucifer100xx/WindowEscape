import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { VideoVariant } from '../../../src/data/types';
const media = JSON.parse(readFileSync(new URL('../../../src/data/media-index.json', import.meta.url), 'utf8')) as Record<string,{video?: VideoVariant[]}>;

/** Exercise a real browser decoder on every scene's economical H.264 source.
 * Feature/quality/offline flows are independently covered by the Player suites.
 */
export async function verifyAllMedia(page: Page) {
  const entries = Object.entries(media).filter(([, e]) => e.video?.length);
  expect(entries).toHaveLength(28);
  await page.goto('/');
  for (const [id, entry] of entries) {
    const variant = entry.video?.[0];
    if (!variant) throw new Error(id);
    const source = variant.sources.find(s => s.quality === '480p' && s.src.endsWith('.mp4'));
    expect(source, id).toBeTruthy();
    const decoded = await page.evaluate(async src => {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true;
      v.preload = 'auto'; v.style.cssText = 'position:fixed;inset:0;width:1px;height:1px;opacity:.01;pointer-events:none';
      document.body.append(v);
      try {
        const loaded = new Promise<void>((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('decode timeout '+src)), 15000);
          v.addEventListener('loadeddata', () => {clearTimeout(t);resolve();}, {once:true});
          v.addEventListener('error', () => {clearTimeout(t);reject(new Error('decode failure '+src));}, {once:true});
        });
        v.src = src; await loaded;
        const sought = new Promise<void>((resolve,reject)=>{
          const t=setTimeout(()=>reject(new Error('seek timeout '+src)),10000);
          v.addEventListener('seeked',()=>{clearTimeout(t);resolve();},{once:true});
        });
        v.currentTime=.3; await sought;
        return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,pixels:v.readyState,time:v.currentTime};
      } finally {v.pause();v.removeAttribute('src');v.load();v.remove();}
    }, source!.src);
    expect(decoded.width,id).toBeGreaterThanOrEqual(850);
    expect(decoded.height,id).toBe(480);
    expect(decoded.duration,id).toBeCloseTo(variant.durationSec,1);
    expect(decoded.pixels,id).toBeGreaterThanOrEqual(2);
    expect(decoded.time,id).toBeCloseTo(.3,1);
  }
}
