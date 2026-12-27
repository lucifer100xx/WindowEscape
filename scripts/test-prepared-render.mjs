#!/usr/bin/env node
/** Pixel-equivalence regression for the accelerated native background exporter. */
import { createServer } from 'vite';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const server=await createServer({logLevel:'error',server:{port:5200,strictPort:false,hmr:false,watch:null}});
await server.listen();
const browser=await chromium.launch(process.env.WE_CHROMIUM_PATH?{executablePath:process.env.WE_CHROMIUM_PATH}:{});
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  await page.goto(new URL('render.html',server.resolvedUrls.local[0]).href);
  await page.waitForFunction(()=>window.__ready===true,null,{timeout:90000});
  const ids=process.argv.slice(2);
  const checks=await page.evaluate(async(scenes)=>{
    const times=[0,1/24,10,479/24];
    const results=[];
    const c=document.getElementById('c');
    const hash=async()=>{
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const digest=await crypto.subtle.digest('SHA-256',pixels);
      return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
    };
    for(const id of scenes){
      const cfg={sceneId:id,w:1920,h:1080,loopSec:20,layers:'background'};
      const start=performance.now(), reference=[];
      for(const t of times){window.__render({...cfg,t,uncached:true});reference.push(await hash());}
      const oldMs=performance.now()-start;
      const newStart=performance.now(), prepared=[];
      for(const t of times){window.__render({...cfg,t});prepared.push(await hash());}
      results.push({id,pixelExact:prepared.every((h,i)=>h===reference[i]),referenceMs:Math.round(oldMs),preparedMs:Math.round(performance.now()-newStart),frames:times.length});
    }
    return results;
  },ids.length?ids:['rainy-train-journey','forest-cabin','midnight-tokyo','ocean-retreat']);
  console.log(JSON.stringify(checks,null,2));
  for(const c of checks) assert.equal(c.pixelExact,true,c.id+' accelerated frames differ from reference');
  console.log(checks.reduce((sum,c)=>sum+c.frames,0)+' native 1080p frame hash comparisons passed.');
}finally{await browser.close();await server.close();}
