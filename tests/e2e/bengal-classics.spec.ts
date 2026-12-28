import {expect,test} from '@playwright/test';
for(const [id,label,author,license] of [
 ['padma-river','Photo + AI','Md. Tanvir Alam Limon / Wikimedia Commons','CC BY-SA 4.0'],
 ['sreemangal-tea-gardens','Photo + AI','Mar11 / Wikimedia Commons','CC BY-SA 4.0'],
 ['bengal-monsoon','Animated artwork','',''],
 ['coxs-bazar','Photo + AI','CAPTAIN RAJU / Wikimedia Commons','CC0 1.0'],
 ['dhaka-rain','Photo + AI','ASaber91 / Flickr via Wikimedia Commons','CC BY 2.0']
] as const){
 test(id+' Bangladesh cinematic motion, source label, offline and alternate views',async({page,context})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:393,height:851});await page.goto('/play/'+id);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}));});
  await expect(page.getByText(new RegExp(label.replace('+','\\+')+' · (480p|720p)'))).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Quality and offline'}).click();
  if(author){await expect(page.getByRole('link',{name:author})).toBeVisible();await expect(page.getByRole('link',{name:license})).toBeVisible();}
  await page.getByRole('radio',{name:'720p'}).click();await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
  await expect.poll(()=>page.getByTestId('scene-video').evaluate((v:HTMLVideoElement)=>v.duration)).toBeCloseTo(20,1);
  await page.getByRole('button',{name:/Download for offline · 720p/}).click();await expect(page.getByText(/Downloaded and verified\s*\(720p\)/)).toBeVisible({timeout:30000});
  await context.setOffline(true);try{
   await page.goto('/play/'+id);
   await expect(page.getByText(new RegExp(label.replace('+','\\+')+' · 720p · offline'))).toBeVisible({timeout:20000});
   await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',1280);
   await page.getByRole('button',{name:'Quality and offline'}).click();
   if(author)await expect(page.getByRole('link',{name:author})).toBeVisible();
   await page.getByRole('radio',{name:'Cinematic view'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','cinematic');
   await page.getByRole('radio',{name:'Live render'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-source','live');
   await page.getByRole('button',{name:'Close Quality & offline'}).click();
   await page.getByRole('button',{name:'Play (Space)'}).click();await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');
  }finally{await context.setOffline(false);}
 });
}
