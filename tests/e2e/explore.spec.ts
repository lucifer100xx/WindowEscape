import { expect, test } from '@playwright/test';
import { seriousViolations } from './a11y';

test('explore shows a featured scene, searches and filters by category', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /Step inside/ })).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search scenes' }).or(page.getByLabel('Search scenes')).fill('padma');
  await expect(page.getByRole('heading', { name: '1 scene' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Padma River/ }).first()).toBeVisible();

  await page.getByLabel('Clear search').click();
  await page.getByRole('tab', { name: 'Explore Bengal' }).click();
  await expect(page.getByRole('heading', { name: '8 scenes' })).toBeVisible();
});

test('every thumbnail is a real image, not a placeholder', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'All' }).click();
  const broken = await page.evaluate(async () => {
    const urls=[...new Set([...document.querySelectorAll<HTMLImageElement>('img[src^="/thumbs/"]')].map(i=>i.src))];
    const results=await Promise.all(urls.map(async src=>{const img=new Image();img.src=src;await img.decode().catch(()=>undefined);return img.naturalWidth===0?src:null;}));
    return results.filter(Boolean);
  });
  expect(broken).toEqual([]);
});

for (const path of ['/', '/collection', '/settings', '/create']) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test('featured hero preserves the original animated renderer',async({page})=>{
  await page.goto('/settings');
  await page.getByRole('radio',{name:'Cinematic',exact:true}).click();
  await page.getByRole('link',{name:'Explore',exact:true}).click();
  const hero=page.locator('section[aria-labelledby="featured-title"]');
  await expect(hero.getByTestId('stage-foreground')).toBeVisible({timeout:15000});
  await expect(hero.getByTestId('cinematic-art')).toHaveCount(0);
});

test('Bangladesh collection is searchable with Bengali words',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{name:/বাংলার জানালা/})).toBeVisible();
  await page.getByLabel('Search scenes').fill('পদ্মা');
  await expect(page.getByRole('heading',{name:'1 scene'})).toBeVisible();
  await expect(page.getByRole('link',{name:/Padma River/})).toBeVisible();
});
