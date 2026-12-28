import {expect,test} from '@playwright/test';
async function worker(page:import('@playwright/test').Page){
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
}
test('Above the Clouds real wing and clouds in original fictional window; offline and journey',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/above-the-clouds');await worker(page);await expect(page.getByText(/Footage \+ AI · (480p|720p)/)).toBeVisible({timeout:20000});
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'Fastily / Wikimedia Commons'})).toBeVisible();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();
 await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
 await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});
 await context.setOffline(true);try{
  await page.goto('/play/above-the-clouds');await expect(page.getByText(/Footage \+ AI · 720p · offline/)).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();await page.getByRole('radio',{name:'Cinematic view'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');
  await page.getByRole('button',{name:'Close Quality & offline'}).click();await page.getByRole('navigation',{name:'Modes'}).getByRole('button',{name:'Journey'}).click();await page.getByRole('button',{name:/Depart|Start journey/}).click();await expect(page.getByRole('progressbar',{name:/Journey/i})).toBeVisible();
 }finally{await context.setOffline(false);}
});
test('Underwater World actual reef 1080p with live time controls and offline source credit',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/underwater-world');await worker(page);await expect(page.getByText(/Real footage · (480p|720p|1080p)/)).toBeVisible({timeout:20000});
 await page.getByRole('button',{name:'Weather and light'}).click();await page.getByRole('radio',{name:'Dusk',exact:true}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
 await page.getByRole('radio',{name:'Day',exact:true}).click();await expect(page.getByText(/Real footage · (480p|720p|1080p)/)).toBeVisible();await page.getByRole('button',{name:'Close Atmosphere'}).click();
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'Kora27 / Wikimedia Commons'})).toBeVisible();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();
 await page.getByRole('radio',{name:'1080p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920);await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoHeight',1080);
 await page.getByRole('button',{name:/Download for offline · 1080p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(1080p\)/)).toBeVisible({timeout:30000});
 await context.setOffline(true);try{
  await page.goto('/play/underwater-world');await expect(page.getByText(/Real footage · 1080p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920);
  await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');
 }finally{await context.setOffline(false);}
});
