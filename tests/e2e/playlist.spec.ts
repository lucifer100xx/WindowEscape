import {expect,test} from '@playwright/test';
test('custom playlist advances automatically then stops',async({page})=>{
 await page.clock.install();
 await page.goto('/collection');
 await page.getByRole('tab',{name:'Playlists'}).click();
 await page.getByLabel('Playlist scene').selectOption('padma-river');
 await page.getByLabel('Scene duration').fill('1');
 await page.getByRole('button',{name:'Add scene'}).click();
 await page.getByLabel('Playlist scene').selectOption('bengal-monsoon');
 await page.getByRole('button',{name:'Add scene'}).click();
 await page.getByRole('button',{name:'Start playlist'}).click();
 await expect(page).toHaveURL(/padma-river/);
 await page.clock.fastForward(61_000);
 await expect(page).toHaveURL(/bengal-monsoon/);
 await page.clock.fastForward(61_000);
 await expect(page.getByRole('button',{name:'Play (Space)'})).toBeVisible();
});
