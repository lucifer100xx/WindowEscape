import {expect,test} from '@playwright/test';
test('real pond footage plus AI foreground has honest labels, two qualities and offline playback',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/bengal-pond-window');await expect(page.getByTestId('player')).toBeVisible();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
 await page.getByRole('button',{name:'Quality and offline'}).click();
 await expect(page.getByText(/fictional AI-generated wooden window foreground/)).toBeVisible();await expect(page.getByRole('link',{name:'Tanvir Rahat'})).toHaveAttribute('href',/White_ducks_swim_in_the_pond/);
 await expect(page.getByRole('radio',{name:'1080p'})).toHaveCount(0);
 await page.getByRole('radio',{name:'480p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',854,{timeout:20000});
 await page.getByRole('radio',{name:'Composite still'}).click();await expect(page.getByTestId('recorded-poster')).toHaveJSProperty('naturalWidth',1280);
 await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280,{timeout:20000});await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.duration)).toBeCloseTo(6.5,1);
 await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});await context.setOffline(true);
 try{await page.goto('/play/bengal-pond-window');await expect(page.getByText(/Footage \+ AI · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280,{timeout:20000});
  await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();await page.getByRole('button',{name:'Close Quality & offline'}).click();
  await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');await page.getByRole('button',{name:'Sound mixer'}).click();await expect(page.getByRole('dialog',{name:'Sound'})).toContainText('River ripples');
 }finally{await context.setOffline(false);}
});
test('Padma twilight animated photo offers native 1080p and offline photo attribution',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/padma-twilight');await expect(page.getByTestId('player')).toBeVisible();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByText(/Not recorded moving footage/)).toBeVisible();await expect(page.getByRole('link',{name:'Nazmulasha'})).toHaveAttribute('href',/The_Twilight_moment/);
 await page.getByRole('radio',{name:'480p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',854,{timeout:20000});
 await page.getByRole('radio',{name:'1080p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.duration)).toBeCloseTo(20,1);
 await page.getByRole('button',{name:/Download for offline · 1080p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(1080p\)/)).toBeVisible({timeout:30000});await context.setOffline(true);
 try{await page.goto('/play/padma-twilight');await expect(page.getByText(/Animated photo · 1080p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();}finally{await context.setOffline(false);}
});
