import { expect, test } from '@playwright/test';

test('recorded beach credit, audio controls, actual poster and mobile low-data playback', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 851 });
  await page.goto('/play/flic-en-flac-shore');
  await expect(page.getByTestId('player')).toBeVisible();
  await page.getByRole('button', {name:'Quality and offline'}).click();
  await expect(page.getByRole('link', {name:'Benoît Prieur'})).toHaveAttribute('href', /commons\.wikimedia\.org/);
  await expect(page.getByRole('link', {name:'CC0 1.0'})).toHaveAttribute('href', 'https://creativecommons.org/publicdomain/zero/1.0/');
  await page.getByRole('radio', {name:'480p'}).click();
  await expect(page.getByTestId('scene-video')).toHaveJSProperty('videoWidth',854,{timeout:20000});
  await expect(page.getByTestId('scene-video')).toHaveJSProperty('muted',true);
  await page.getByRole('radio', {name:'Recorded still'}).click();
  await expect(page.getByTestId('player')).toHaveAttribute('data-source','recorded-still');
  await expect(page.getByTestId('recorded-poster')).toHaveJSProperty('naturalWidth',1920);
  await page.getByRole('button', {name:'Close Quality & offline'}).click();
  await page.getByRole('button', {name:'Play (Space)'}).click();
  await expect(page.getByTestId('player')).toHaveAttribute('data-audio','running');
  await page.getByRole('button', {name:'Sound mixer'}).click();
  await expect(page.getByRole('dialog',{name:'Sound'})).toContainText(/ocean|waves|surf/i);
  await expect(page.getByRole('dialog',{name:'Sound'})).toContainText(/wind/i);
  await expect(page.getByRole('dialog',{name:'Sound'})).not.toContainText(/ambient music/i);
});
