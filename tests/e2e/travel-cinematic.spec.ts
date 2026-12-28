import {expect,test} from '@playwright/test';
async function worker(page:import('@playwright/test').Page){
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
}
test('Village train has real photographic scenery, fictional train and verified offline playback',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/village-train-journey');await worker(page);await expect(page.getByText(/Photo \+ AI · (480p|720p)/)).toBeVisible({timeout:20000});
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByText(/Not recorded moving footage/)).toBeVisible();await expect(page.getByRole('link',{name:'CC BY-SA 3.0'})).toBeVisible();
 await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});
 await context.setOffline(true);try{
 await page.goto('/play/village-train-journey');await expect(page.getByText(/Photo \+ AI · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 3.0'})).toBeVisible();await page.getByRole('radio',{name:'Cinematic view'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');
 await page.getByRole('button',{name:'Close Quality & offline'}).click();await page.getByRole('navigation',{name:'Modes'}).getByRole('button',{name:'Journey'}).click();await page.getByRole('button',{name:/Depart|Start journey/}).click();await expect(page.getByRole('progressbar',{name:/Journey/i})).toBeVisible();
 }finally{await context.setOffline(false);}
});
test('Countryside road plays real daytime drive; dusk still preserved, native 1080p offline',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/countryside-road-trip');await worker(page);await expect(page.getByText(/Real footage · (480p|720p|1080p)/)).toBeVisible({timeout:20000});
 await page.getByRole('button',{name:'Weather and light'}).click();await page.getByRole('radio',{name:'Dusk',exact:true}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');
 await page.getByRole('radio',{name:'Day',exact:true}).click();await expect(page.getByText(/Real footage · (480p|720p|1080p)/)).toBeVisible();await page.getByRole('button',{name:'Close Atmosphere'}).click();
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'Shyamal / Wikimedia Commons'})).toBeVisible();await expect(page.getByRole('link',{name:'CC0 1.0'})).toBeVisible();
 await page.getByRole('radio',{name:'1080p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920);
 await page.getByRole('button',{name:/Download for offline · 1080p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(1080p\)/)).toBeVisible({timeout:30000});
 await context.setOffline(true);try{
 await page.goto('/play/countryside-road-trip');await expect(page.getByText(/Real footage · 1080p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920);
 await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');
 }finally{await context.setOffline(false);}
});
