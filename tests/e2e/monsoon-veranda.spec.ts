import {expect,test} from '@playwright/test';

test('original Bengal veranda 720p animation plays offline with separate tin rain sound',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/bengal-monsoon-veranda');await expect(page.getByTestId('player')).toBeVisible();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
 await page.getByRole('button',{name:'Quality and offline'}).click();
 await expect(page.getByText(/not real camera footage/)).toBeVisible();await expect(page.getByRole('radio',{name:'1080p'})).toHaveCount(0);
 await page.getByRole('radio',{name:'480p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',854,{timeout:20000});
 await page.getByRole('radio',{name:'Artwork still'}).click();await expect(page.getByTestId('animated-poster')).toHaveJSProperty('naturalWidth',1672);
 await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280,{timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoHeight',720);await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.duration)).toBeCloseTo(20,1);await expect(page.getByTestId('scene-video')).toHaveJSProperty('muted',true);
 await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});await context.setOffline(true);
 try {
  await page.goto('/play/bengal-monsoon-veranda');await expect(page.getByText(/Animated artwork · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280,{timeout:20000});
  await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByText(/not real camera footage/)).toBeVisible();await page.getByRole('button',{name:'Close Quality & offline'}).click();
  await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');await page.getByRole('button',{name:'Sound mixer'}).click();await expect(page.getByRole('dialog',{name:'Sound'})).toContainText('Rain on tin roof');
 }finally{await context.setOffline(false);}
});
