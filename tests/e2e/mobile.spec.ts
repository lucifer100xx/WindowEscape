import { expect, test } from '@playwright/test';

test('mobile: bottom navigation and player sheets', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main navigation' }).last();
  await expect(nav).toBeVisible();
  await nav.getByRole('link', { name: 'Collection' }).click();
  await expect(page).toHaveURL(/\/collection/);
  await nav.getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings/);
  await nav.getByRole('link', { name: 'Player' }).click();
  await expect(page).toHaveURL(/\/play\//);

  await page.getByRole('button', { name: 'Play (Space)' }).click();
  await page.getByRole('button', { name: 'Sound mixer' }).click();
  const sheet = page.getByRole('dialog', { name: 'Sound' });
  await expect(sheet).toBeVisible();
  const box = await sheet.boundingBox();
  const vp = page.viewportSize()!;
  // A bottom sheet: full width, anchored to the bottom of the screen.
  expect(box!.width).toBeGreaterThan(vp.width * 0.9);
  expect(Math.round(box!.y + box!.height)).toBeGreaterThanOrEqual(vp.height - 4);
});

test('mobile: Create is directly reachable and journey setup stays in bounds', async ({page})=>{
  await page.goto('/');
  await page.getByRole('navigation',{name:'Main navigation'}).last().getByRole('link',{name:'Create'}).click();
  await expect(page.getByRole('heading',{name:'Build a scene'})).toBeVisible();
  await page.goto('/play/padma-river');
  await page.getByRole('navigation',{name:'Modes'}).getByRole('button',{name:'Journey'}).click();
  const depart=page.getByRole('button',{name:'Depart'});
  await expect(depart).toBeVisible();
  const box=await depart.boundingBox();const vp=page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.y+box!.height).toBeLessThan(vp.height);
  await expect(page.getByRole('button',{name:'Play Padma River',exact:true})).toHaveCount(0);
});

test('compact landscape mode keeps focus and player controls reachable',async({page})=>{
  await page.setViewportSize({width:844,height:390});
  await page.goto('/play/padma-river');
  await page.getByRole('navigation',{name:'Modes'}).getByRole('button',{name:'Focus'}).click();
  const start=page.getByRole('button',{name:'Start',exact:true});
  await start.scrollIntoViewIfNeeded();
  await expect(start).toBeVisible();
  const vp=page.viewportSize()!,box=await start.boundingBox();
  expect(box!.x+box!.width).toBeLessThanOrEqual(vp.width);
  expect(box!.y+box!.height).toBeLessThanOrEqual(vp.height);
});

test('mobile viewport decoder: all 28 scene video variants decode and seek',async({page})=>{
 test.setTimeout(360000);
 const {verifyAllMedia}=await import('./fixtures/verify-all-media');
 await verifyAllMedia(page);
});
