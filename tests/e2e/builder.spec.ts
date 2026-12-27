import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

test('build a scene from your own image and sound, then play it', async ({ page }) => {
  await page.goto('/create');
  await page.getByTestId('builder-visual-input').setInputFiles(fixture('window.png'));
  await expect(page.getByText(/window\.png · /)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Scene thumbnail' })).toBeVisible();

  await page.getByLabel('Name').fill('Study window');
  await page.getByLabel('Rain', { exact: true }).first().fill('0.6');
  await page.getByTestId('builder-audio-input').setInputFiles(fixture('hum.wav'));
  await expect(page.getByRole('slider',{name:'hum',exact:true})).toBeVisible();

  await page.getByRole('button', { name: 'Save and play' }).click();
  await expect(page).toHaveURL(/\/play\/custom-/);
  await expect(page.getByTestId('player')).toHaveAttribute('data-source', 'image');
  await page.getByRole('button', { name: 'Play (Space)' }).click();
  await expect(page.getByTestId('player')).toHaveAttribute('data-audio', 'running');
  await page.getByRole('button', { name: 'Sound mixer' }).click();
  await expect(page.getByRole('dialog', { name: 'Sound' }).getByRole('slider',{name:'hum',exact:true})).toBeVisible();

  // It survives a reload and shows up in the collection.
  await page.goto('/collection');
  await page.getByRole('button', { name: 'Your scenes' }).or(page.getByRole('tab', { name: 'Your scenes' })).click();
  await expect(page.getByText('Study window').first()).toBeVisible();
});

test('rejects files that are not what they claim to be', async ({ page }) => {
  await page.goto('/create');
  await page.getByTestId('builder-visual-input').setInputFiles(fixture('broken.png'));
  await expect(page.getByRole('alert').filter({ hasText: /couldn’t be read as an image/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save and play' })).toBeDisabled();

  await page.getByTestId('builder-config-input').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"kind":"other"}') });
  await expect(page.getByRole('alert').filter({ hasText: /isn't a valid WindowEscape scene file/ })).toBeVisible();
});

test('edit and delete a custom scene', async ({ page }) => {
  await page.goto('/create');
  await page.getByTestId('builder-visual-input').setInputFiles(fixture('window.png'));
  await page.getByLabel('Name').fill('Temporary');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(/\/create\/custom-/);
  await expect(page.getByRole('heading', { name: 'Edit scene' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete scene and its files' }).click();
  await expect(page).toHaveURL(/\/collection/);
  const blobs = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const req = indexedDB.open('windowescape');
        req.onsuccess = () => {
          const c = req.result.transaction('blobs').objectStore('blobs').count();
          c.onsuccess = () => resolve(c.result);
        };
      }),
  );
  expect(blobs).toBe(0);
});

test('export and reimport a package with original image and audio as a new local scene', async ({page},testInfo)=>{
  await page.goto('/create');
  await page.getByTestId('builder-visual-input').setInputFiles(fixture('window.png'));
  await page.getByLabel('Name').fill('Packaged window');
  await page.getByTestId('builder-audio-input').setInputFiles(fixture('hum.wav'));
  await expect(page.getByRole('slider',{name:'hum',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect(page).toHaveURL(/\/create\/custom-/);
  const old=page.url();
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export with media'}).click()]);
  const file=testInfo.outputPath('personal.wepack');await download.saveAs(file);
  await page.goto('/create');
  await page.getByTestId('builder-config-input').setInputFiles(file);
  await expect(page).toHaveURL(/\/create\/custom-/);
  expect(page.url()).not.toBe(old);
  await expect(page.getByLabel('Name')).toHaveValue('Packaged window');
  await expect(page.getByRole('slider',{name:'hum',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Save and play'}).click();
  await expect(page.getByTestId('player')).toHaveAttribute('data-source','image');
});
