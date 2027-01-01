import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const mediaIndex = JSON.parse(readFileSync(new URL('../../src/data/media-index.json', import.meta.url), 'utf8')) as Record<string, {video?: {sources: {quality: string}[]}[]}>;

test('all Bangladesh live windows can open offline after the shell is cached',async({page,context})=>{
  await page.goto('/play/padma-river');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await context.setOffline(true);
  try{
    for(const id of ['bengal-monsoon','padma-river','sreemangal-tea-gardens','dhaka-rain','winter-morning','village-train-journey','rural-night','coxs-bazar']){
      await page.goto('/play/'+id);
      await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
      await expect(page.getByTestId('stage-foreground')).toBeVisible();
    }
    await page.goto('/');
    const decoded=await page.evaluate(async()=>Promise.all(['padma-river','dhaka-rain','winter-morning','forest-cabin'].map(async id=>{
      const image=new Image();image.src='/thumbs/'+id+'.webp';await image.decode();return image.naturalWidth>0;
    })));
    expect(decoded.every(Boolean)).toBe(true);
  }finally{await context.setOffline(false);}
});

test('a verified standard-quality video download can be removed',async({page,context})=>{
  await page.goto('/play/ocean-retreat');
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('radio',{name:'480p'}).click();
  await page.getByRole('button',{name:/Download for offline · 480p/}).click();
  await expect(page.getByText(/Downloaded and verified/)).toBeVisible({timeout:20000});
  await context.setOffline(true);
  try{
    await page.goto('/play/ocean-retreat');
    await expect(page.getByText(/Video loop · 480p · offline/)).toBeVisible({timeout:20000});
  }finally{await context.setOffline(false);}
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Remove'}).click();
  await expect(page.getByRole('button',{name:/Download for offline ·/})).toBeVisible();
  expect(await page.evaluate(async()=>(await(await caches.open('we-media-v1')).keys()).length)).toBe(0);
});

// Every scene with a genuine native HD asset gets the same online decode
// and offline download/playback regression. New HD scenes cannot silently
// escape coverage, and non-HD scenes are not falsely expected to offer 1080p.
const hdSceneIds = Object.entries(mediaIndex)
  .filter(([,entry]) => entry.video?.some(v=>v.sources.some(source=>source.quality==="1080p")))
  .map(([id])=>id);
for (const sceneId of hdSceneIds) test(`${sceneId} offers verified native 1080p video and replays it offline`,async({page,context})=>{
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
    await expect(page.getByText(/Video loop · 1080p · offline/)).toBeVisible({timeout:20000});
    await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});
  }finally{await context.setOffline(false);}
});
