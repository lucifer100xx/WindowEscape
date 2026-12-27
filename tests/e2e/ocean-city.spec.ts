import {expect,test} from '@playwright/test';
async function worker(page:import('@playwright/test').Page){
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
}
test('Midnight Tokyo uses real skyline plus fictional room; preserves original controls and offline attribution',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/midnight-tokyo');await worker(page);await expect(page.getByText(/Footage \+ AI · (480p|720p)/)).toBeVisible({timeout:20000});
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'mrhayata / Flickr via Wikimedia Commons'})).toBeVisible();await expect(page.getByRole('link',{name:'CC BY-SA 2.0'})).toBeVisible();
 await expect(page.getByRole('radio',{name:'1080p'})).toHaveCount(0);await expect(page.getByText(/Cinematic motion is available at 480p, 720p/)).toBeVisible();await expect(page.getByText(/original 1080p loop/)).toHaveCount(0);
 await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});await context.setOffline(true);
 try{await page.goto('/play/midnight-tokyo');await expect(page.getByText(/Footage \+ AI · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 2.0'})).toBeVisible();await page.getByRole('radio',{name:'Cinematic view'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');await page.getByRole('radio',{name:'Live render'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
 }finally{await context.setOffline(false);}
});
test('Ocean Retreat upgrades original scene to actual sunset footage in native 1080p and verified offline',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/ocean-retreat');await worker(page);
 await expect(page.getByText(/Real footage · (480p|720p|1080p)/)).toBeVisible({timeout:20000});await page.getByRole('button',{name:'Quality and offline'}).click();
 await expect(page.getByRole('link',{name:'Joe Mabel'})).toBeVisible();await expect(page.getByText(/Cinematic motion is available at 480p, 720p, 1080p/)).toBeVisible();
 await page.getByRole('radio',{name:'1080p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920);await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoHeight',1080);await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.duration)).toBeCloseTo(20,1);
 await page.getByRole('button',{name:/Download for offline · 1080p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(1080p\)/)).toBeVisible({timeout:30000});await context.setOffline(true);
 try{await page.goto('/play/ocean-retreat');await expect(page.getByText(/Real footage · 1080p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920);
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();await page.getByRole('button',{name:'Close Quality & offline'}).click();await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');
 }finally{await context.setOffline(false);}
});
