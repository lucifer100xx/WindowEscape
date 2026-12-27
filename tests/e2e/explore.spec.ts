import { expect, test } from '@playwright/test';
import { seriousViolations } from './a11y';

test('explore shows a featured scene, searches and filters by category', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: /Step inside/ })).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search scenes' }).or(page.getByLabel('Search scenes')).fill('padma');
  await expect(page.getByRole('heading', { name: '3 scenes' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Play Padma River', exact:true })).toBeVisible();
  await expect(page.getByRole('link', { name: /Play Padma Riverbank/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Play Padma Twilight/ })).toBeVisible();

  await page.getByLabel('Clear search').click();
  await page.getByRole('tab', { name: 'Explore Bengal' }).click();
  await expect(page.getByRole('heading', { name: '15 scenes' })).toBeVisible();
});

test('every thumbnail is a real image, not a placeholder', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'All' }).click();
  const broken = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll<HTMLImageElement>('img[src^="/thumbs/"],img[src^="/cinematic/"]')];
    for(const img of imgs)img.loading='eager'; // force offscreen lazy thumbnails to load in QA
    await Promise.all(imgs.map((i) => i.decode().catch(() => undefined)));
    return imgs.filter((i) => i.naturalWidth === 0).map((i) => i.src);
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

test('featured hero preserves cinematic artwork instead of covering it with the old live renderer',async({page})=>{
  await page.goto('/settings');
  await page.getByRole('radio',{name:'Cinematic',exact:true}).click();
  await page.getByRole('link',{name:'Explore',exact:true}).click();
  const hero=page.locator('section[aria-labelledby="featured-title"]');
  const art=hero.getByTestId('cinematic-art');
  await expect(art).toBeVisible({timeout:15000});
  await expect.poll(()=>art.evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBeGreaterThan(1400);
  await expect(art).toHaveCSS('opacity','1');
});
