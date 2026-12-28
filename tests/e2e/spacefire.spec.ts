import {expect,test} from '@playwright/test';
for(const [id,author,license] of [
 ['space-station','NASA Johnson Space Center / Earth Science and Remote Sensing Unit','Public domain (NASA, US)'],
 ['desert-campfire','Cary Bass / Wikimedia Commons','Public domain (author dedication)']
] as const){
 test(id+' actual footage composite, source attribution and offline playback',async({page,context})=>{
  await page.setViewportSize({width:393,height:851});await page.goto('/play/'+id);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await expect(page.getByText(/Footage \+ AI · (480p|720p)/)).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:author})).toBeVisible();await expect(page.getByRole('link',{name:license})).toBeVisible();
  await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
  await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.duration)).toBeCloseTo(20,1);
  await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});
  await context.setOffline(true);try{
   await page.goto('/play/'+id);await expect(page.getByText(/Footage \+ AI · 720p · offline/)).toBeVisible({timeout:20000});await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
   await page.getByRole('button',{name:'Quality and offline'}).click();await expect(page.getByRole('link',{name:license})).toBeVisible();await page.getByRole('radio',{name:'Cinematic view'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');await page.getByRole('radio',{name:'Live render'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
   await page.getByRole('button',{name:'Close Quality & offline'}).click();await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');
  }finally{await context.setOffline(false);}
 });
}
