import {expect,test} from '@playwright/test';
for(const [id,time,alternate,label,credit] of [
 ['midnight-library','Night','Dusk','Footage + AI','Myousry6666 / Wikimedia Commons'],
 ['snowy-mountain-cottage','Day','Dusk','Animated artwork',''],
 ['rainy-coffee-shop','Dusk','Night','Animated artwork','']
] as const){
 test(id+' realistic cinematic motion, credits, weather control and offline',async({page,context})=>{
  await page.setViewportSize({width:393,height:851});await page.goto('/play/'+id);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await expect(page.getByText(new RegExp(label.replace('+','\\+')+' · (480p|720p)'))).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Quality and offline'}).click();
  if(credit){await expect(page.getByRole('link',{name:credit})).toBeVisible();await expect(page.getByRole('link',{name:'CC BY-SA 4.0'})).toBeVisible();}
  else await expect(page.getByText(/Not recorded moving footage/)).toBeVisible();
  await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
  await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.duration)).toBeCloseTo(20,1);
  await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:'Close Quality & offline'}).click();await page.getByRole('button',{name:'Weather and light'}).click();
  await expect(page.getByText('Weather is drawn as a live layer over the video loop.')).toBeVisible();await page.getByRole('radio',{name:alternate,exact:true}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
  await page.getByRole('radio',{name:time,exact:true}).click();await expect(page.getByText(label+' · 720p')).toBeVisible();
  await context.setOffline(true);try{
   await page.goto('/play/'+id);await expect(page.getByText(label+' · 720p · offline')).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
   await page.getByRole('button',{name:'Quality and offline'}).click();if(credit)await expect(page.getByRole('link',{name:credit})).toBeVisible();
   await page.getByRole('radio',{name:'Cinematic view'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');
   await page.getByRole('radio',{name:'Live render'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
   await page.getByRole('button',{name:'Close Quality & offline'}).click();await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');
  }finally{await context.setOffline(false);}
 });
}
