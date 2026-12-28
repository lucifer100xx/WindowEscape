import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const mediaIndex = JSON.parse(readFileSync(new URL('../../src/data/media-index.json', import.meta.url), 'utf8')) as Record<string, {video?: {sources: {quality: string}[]}[]}>;

test('a downloaded scene is verified, then plays from the cache with the network off', async ({ page, context }) => {
  test.setTimeout(150000);
  await page.goto('/play/forest-cabin');
  // Wait for the service worker to take control, so the app shell works offline.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });

  await page.getByRole('button', { name: 'Quality and offline' }).click();
  await page.getByRole('button', { name: /Download for offline ·/ }).click();
  await expect(page.getByText(/Downloaded and verified/)).toBeVisible({ timeout: 60000 });

  await page.goto('/settings#storage');
  await expect(page.getByText('verified', { exact: false }).first()).toBeVisible();

  await context.setOffline(true);
  await page.goto('/play/forest-cabin');
  await expect(page.getByTestId('player')).toHaveAttribute('data-source', 'video');
  await expect(page.getByText(/(?:Video loop|Animated artwork) · \d+p · offline/)).toBeVisible();
  const ready = await page.getByTestId('scene-video').evaluate(
    (v: HTMLVideoElement) => new Promise<number>((r) => (v.readyState >= 2 ? r(v.readyState) : v.addEventListener('loadeddata', () => r(v.readyState), { once: true }))),
  );
  expect(ready).toBeGreaterThanOrEqual(2);

  // A scene that isn't downloaded falls back to the live render rather than breaking.
  await page.goto('/play/midnight-tokyo');
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('radio',{name:'720p'}).click();
  await expect(page.getByTestId('player')).toHaveAttribute('data-source', 'live', { timeout: 15000 });
  await context.setOffline(false);
});

test('removing a download clears it everywhere', async ({ page }) => {
  await page.goto('/play/ocean-retreat');
  await page.getByRole('button', { name: 'Quality and offline' }).click();
  await page.getByRole('button', { name: /Download for offline ·/ }).click();
  await expect(page.getByText(/Downloaded and verified/)).toBeVisible({ timeout: 20000 });
  await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByRole('button', { name: /Download for offline ·/ })).toBeVisible();
  const cached = await page.evaluate(async () => (await (await caches.open('we-media-v1')).keys()).length);
  expect(cached).toBe(0);
});

test('bundled cinematic view is available offline and original fallback remains selectable',async({page,context})=>{
  await page.goto('/play/padma-river');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await context.setOffline(true);
  try {
    await page.goto('/play/padma-river');
    await page.getByRole('button',{name:'Quality and offline'}).click();
    await page.getByRole('radio',{name:'Cinematic view'}).click();
    await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');
    await expect(page.getByTestId('cinematic-art')).toHaveJSProperty('naturalWidth',1672);
  } finally {await context.setOffline(false);}
});

// Every scene with a verified 1080p rendition gets the same online decode
// and offline download/playback regression. New HD scenes cannot silently
// escape coverage, and non-HD scenes are not falsely expected to offer 1080p.
const hdSceneIds = Object.entries(mediaIndex)
  .filter(([,entry]) => entry.video?.some(v=>v.sources.some(source=>source.quality==="1080p")))
  .map(([id])=>id);
for (const sceneId of hdSceneIds) test(`${sceneId} offers verified 1080p video and replays it offline`,async({page,context})=>{
  await page.goto(`/play/${sceneId}`);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('radio',{name:'1080p'}).click();
  await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});
  await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoHeight',1080);
  await expect.poll(()=>page.getByTestId('scene-video').evaluate((video:HTMLVideoElement)=>video.duration)).toBeCloseTo(20,1);
  await page.getByRole('button',{name:/Download for offline · 1080p/}).click();
  await expect(page.getByText(/Downloaded and verified\s*\(1080p\)/)).toBeVisible({timeout:30000});
  await context.setOffline(true);
  try{
    await page.goto(`/play/${sceneId}`);
    await expect(page.getByText(/(?:Video loop|Real footage|Animated photo|Animated artwork|Footage \+ AI) · 1080p · offline/)).toBeVisible({timeout:20000});
    await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});
  }finally{await context.setOffline(false);}
});
