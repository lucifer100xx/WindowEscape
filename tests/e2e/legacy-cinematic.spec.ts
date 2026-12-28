import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
const media=JSON.parse(readFileSync(new URL('../../src/data/media-index.json',import.meta.url),'utf8'));
async function worker(page:import('@playwright/test').Page) {
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
}
test('Rainy Train default prefers real motion, retains day/time, manual live and journey controls',async({page})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/rainy-train-journey');await expect(page.getByTestId('player')).toBeVisible();
 await expect(page.getByText(/Footage \+ AI · (480p|720p)/)).toBeVisible({timeout:20000});
 await page.getByRole('button',{name:'Quality and offline'}).click();await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280,{timeout:20000});
 await expect(page.getByRole('link',{name:'Ddayzzz / Wikimedia Commons'})).toBeVisible();await expect(page.getByText(/not a real nighttime or rainy recording/)).toBeVisible();
 await page.getByRole('radio',{name:'1080p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});await expect(page.getByText(/Video loop · 1080p/)).toBeVisible();
 await page.getByRole('radio',{name:'Live render'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');await page.getByRole('radiogroup',{name:'Playback quality'}).getByRole('radio',{name:'Auto'}).click();await expect(page.getByText(/Footage \+ AI · (480p|720p)/)).toBeVisible();
 await page.getByRole('button',{name:'Close Quality & offline'}).click();await page.getByRole('button',{name:'Weather and light'}).click();await page.getByRole('radio',{name:'Dusk'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');await page.getByRole('radio',{name:'Night'}).click();await expect(page.getByText(/Footage \+ AI · (480p|720p)/)).toBeVisible();
});
test('Forest Cabin new motion downloads and plays verified offline, with preserved still/live',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/forest-cabin');await worker(page);await expect(page.getByText(/Animated artwork · (480p|720p)/)).toBeVisible({timeout:20000});
 await page.getByRole('button',{name:'Quality and offline'}).click();await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);await expect(page.getByText(/cyclic distant mist/)).toBeVisible();
 await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});await context.setOffline(true);
 try{await page.goto('/play/forest-cabin');await expect(page.getByText(/Animated artwork · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:'Quality and offline'}).click();await page.getByRole('radio',{name:'Cinematic view'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');await page.getByRole('radio',{name:'Live render'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
 }finally{await context.setOffline(false);}
});
test('an existing verified legacy 720p download remains intact and replays exact old bytes offline',async({page,context})=>{
 await page.goto('/play/forest-cabin');await worker(page);
 const old=media['forest-cabin'].video[0].sources.find((s:any)=>s.quality==='720p'&&!s.origin&&s.src.endsWith('.mp4'));
 await page.evaluate(async old=>{
  const url=new URL(old.src,location.origin).href;const res=await fetch(url);const bytes=await res.arrayBuffer();
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(sha!==old.sha256)throw Error('wrong fixture');
  await (await caches.open('we-media-v1')).put(url,new Response(bytes,{headers:{'Content-Length':String(bytes.byteLength),'Content-Type':'video/mp4'}}));
  await new Promise<void>((resolve,reject)=>{const req=indexedDB.open('windowescape',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{const d=req.result;const tx=d.transaction('downloads','readwrite');tx.objectStore('downloads').put({sceneId:'forest-cabin',quality:'720p',status:'complete',bytes:old.bytes,updatedAt:Date.now(),files:[{url,bytes:old.bytes,sha256:old.sha256,type:'video/mp4',verified:true,received:old.bytes,chunks:0}]});tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error);}});
 },old);
 await context.setOffline(true);
 try{await page.goto('/play/forest-cabin');await expect(page.getByText(/Video loop · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 const sha=await page.getByTestId('scene-video').evaluate(async(v:HTMLVideoElement)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(v.src)).arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join(''));expect(sha).toBe(old.sha256);
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByText(/Your original verified loop is preserved/)).toBeVisible();
 }finally{await context.setOffline(false);}
});
test('new Train cinematic copy preserves source credit and live rain while offline',async({page,context})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:393,height:851});await page.goto('/play/rainy-train-journey');await worker(page);
 await page.getByRole('button',{name:'Quality and offline'}).click();await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:90000});await context.setOffline(true);
 try{await page.goto('/play/rainy-train-journey');await expect(page.getByText(/Footage \+ AI · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();await page.getByRole('button',{name:'Close Quality & offline'}).click();
 await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1);
 await page.getByRole('button',{name:'Weather and light'}).click();await expect(page.getByText('Weather is drawn as a live layer over the video loop.')).toBeVisible();
 }finally{await context.setOffline(false);}
});
