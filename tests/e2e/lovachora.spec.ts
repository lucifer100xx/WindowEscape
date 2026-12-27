import {expect,test} from '@playwright/test';
test('Lovachora animated photo uses honest labels, 1080p render and offline photo credits',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});await page.goto('/play/lovachora-tea-garden');await expect(page.getByTestId('player')).toBeVisible();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
 await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByText(/not recorded moving footage/)).toBeVisible();
 await expect(page.getByRole('link',{name:'Shahriar Islam'})).toHaveAttribute('href',/Lovachora_Tea_Garden.jpg/);await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toHaveAttribute('href','https://creativecommons.org/licenses/by-sa/4.0/');
 await page.getByRole('radio',{name:'480p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',854,{timeout:20000});
 await page.getByRole('radio',{name:'Photographic still'}).click();await expect(page.getByTestId('animated-poster')).toHaveJSProperty('naturalWidth',1600);
 await page.getByRole('radio',{name:'1080p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoHeight',1080);
 await page.getByRole('button',{name:/Download for offline · 1080p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(1080p\)/)).toBeVisible({timeout:30000});await context.setOffline(true);
 try{await page.goto('/play/lovachora-tea-garden');await expect(page.getByText(/Animated photo · 1080p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1920,{timeout:20000});await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();}finally{await context.setOffline(false);}
});
