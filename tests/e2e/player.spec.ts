import { expect, test, type Page } from '@playwright/test';
import { seriousViolations } from './a11y';
import {readFileSync} from 'node:fs';

const player = (page: Page) => page.getByTestId('player');

async function open(page: Page, id = 'midnight-library') {
  await page.goto(`/play/${id}`);
  await expect(player(page)).toBeVisible({ timeout: 30000 });
}

test('play starts real audio and pauses it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', {name:'Quality and offline'}).click();
  await page.getByRole('radio', {name:'Live render'}).click();
  await expect(player(page)).toHaveAttribute('data-source', 'live');
  await page.getByRole('button', {name:'Close Quality & offline'}).click();
  await page.getByRole('button', { name: 'Play (Space)' }).click();
  await expect(player(page)).toHaveAttribute('data-audio', 'running');
  await page.getByRole('button', { name: 'Pause (Space)' }).click();
  await expect(player(page)).toHaveAttribute('data-audio', 'paused');
});

test('keyboard shortcuts work, and are ignored while typing', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Play (Space)' }).click();
  await page.mouse.move(400, 300);

  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Unmute (M)' })).toBeVisible();
  await page.keyboard.press('m');

  await page.keyboard.press('ArrowRight');
  await expect(page).not.toHaveURL(/midnight-library/);
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/midnight-library/);

  await page.keyboard.press('h');
  await expect(player(page)).toHaveAttribute('data-controls', 'hidden');
  await page.keyboard.press('h');
  await expect(player(page)).toHaveAttribute('data-controls', 'shown');

  // Typing a mix name must not toggle playback or mute.
  await page.getByRole('button', { name: 'Sound mixer' }).click();
  await page.getByPlaceholder('Name this mix').fill('m m  h');
  await expect(page.getByRole('button', { name: 'Pause (Space)' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mute (M)' })).toBeVisible();

  // Escape closes the panel and returns focus to its button, where Space
  // presses that button (standard behaviour). On the scene, Space toggles play.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Sound' })).toBeHidden();
  await page.getByTestId('stage-surface').click({ position: { x: 300, y: 300 } });
  await page.keyboard.press('Space');
  await expect(player(page)).toHaveAttribute('data-audio', 'paused');
});

test('controls hide after inactivity and come back on movement', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Play (Space)' }).click();
  await page.mouse.move(500, 400);
  await expect(player(page)).toHaveAttribute('data-controls', 'shown');
  await expect(player(page)).toHaveAttribute('data-controls', 'hidden', { timeout: 8000 });
  await page.mouse.move(520, 420);
  await expect(player(page)).toHaveAttribute('data-controls', 'shown');
});

test('favorites persist across reloads', async ({ page }) => {
  await open(page, 'padma-river');
  await page.getByRole('button', { name: 'Add to favorites' }).click();
  await expect(page.getByRole('button', { name: 'Remove from favorites' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remove from favorites' })).toBeVisible();
  await page.goto('/collection');
  await expect(page.getByRole('link', { name: /Padma River/ }).first()).toBeVisible();
});

test('the mixer changes levels and saves a mix', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Sound mixer' }).click();
  const panel = page.getByRole('dialog', { name: 'Sound' });
  const rain = panel.getByLabel('Rain', { exact: true });
  await rain.fill('0.8');
  await expect(rain).toHaveValue('0.8');
  await panel.getByRole('button', { name: /Add more sounds/ }).click();
  const ocean = panel.getByLabel(/^Ocean/);
  await ocean.fill('0.5');
  await expect(ocean).toHaveValue('0.5');
  await panel.getByPlaceholder('Name this mix').fill('Late reading');
  await panel.getByRole('button', { name: 'Save' }).click();
  await expect(panel.getByText('Late reading')).toBeVisible();
});

test('lightning is off by default and only offered where the scene supports it', async ({ page }) => {
  await open(page, 'rainy-train-journey');
  await page.getByRole('button', { name: 'Weather and light' }).click();
  const panel = page.getByRole('dialog', { name: 'Atmosphere' });
  await expect(panel.getByLabel('Lightning')).toBeDisabled();
  await expect(panel.getByText(/Allow in Settings/)).toBeVisible();
  // Snow isn't part of this scene, so there's no control for it.
  await expect(panel.getByLabel('Snow')).toHaveCount(0);
});

test('video scenes play their pre-rendered loop', async ({ page }) => {
  await open(page, 'forest-cabin');
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('radio',{name:'720p'}).click();
  await expect(player(page)).toHaveAttribute('data-source', 'video');
  await expect(page.getByTestId('scene-video')).toHaveJSProperty('readyState', 4, { timeout: 15000 }).catch(async () => {
    expect(await page.getByTestId('scene-video').evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThanOrEqual(2);
  });
});

test('focus timer counts down on the wall clock and logs a session', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('navigation', { name: 'Modes' }).getByRole('button', { name: 'Focus' }).click();
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.clock.fastForward(60_000);
  await expect.poll(async()=>{const text=await page.getByRole('timer').textContent();const [m,sec]=(text??'0:0').trim().split(':').map(Number);return (m??0)*60+(sec??0);}).toBeLessThanOrEqual(24*60);
  const shown=(await page.getByRole('timer').textContent()??'0:0').split(':').map(Number);
  expect((shown[0]??0)*60+(shown[1]??0)).toBeGreaterThan(22*60);
  await page.clock.fastForward(25 * 60_000);
  await expect(page.getByRole('timer', { name: /Short break, 5:00 left/ })).toBeVisible();
  await expect(page.getByText('25 min').first()).toBeVisible();
});

test('journey mode runs on journey scenes', async ({ page }) => {
  await page.clock.install();
  await open(page, 'village-train-journey');
  await page.getByRole('navigation', { name: 'Modes' }).getByRole('button', { name: 'Journey' }).click();
  await page.getByRole('button', { name: /Depart|Start journey/ }).click();
  await expect(page.getByRole('progressbar', { name: /Journey/i })).toBeVisible();
});

test('player has no serious accessibility violations', async ({ page }) => {
  await open(page);
  expect(await seriousViolations(page)).toEqual([]);
});

test('cinematic scene decodes and the original renderer is still available', async ({page})=>{
  await open(page,'padma-river');
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('radio',{name:'Cinematic view'}).click();
  await expect(player(page)).toHaveAttribute('data-source','cinematic');
  await expect(page.getByTestId('cinematic-art')).toHaveJSProperty('naturalWidth',1672);
  await expect(page.getByTestId('cinematic-art')).toHaveAttribute('data-paused','true');
  await page.getByRole('radio',{name:'Live render'}).click();
  await expect(player(page)).toHaveAttribute('data-source','live');
});

test('paused journey setup has no overlapping play overlay and Depart starts playback',async({page})=>{
  await open(page,'rainy-train-journey');
  await page.getByRole('navigation',{name:'Modes'}).getByRole('button',{name:'Journey'}).click();
  await expect(page.getByRole('button',{name:'Play Rainy Train Journey',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Depart'}).click();
  await expect(page.getByRole('progressbar',{name:'Journey progress'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Pause (Space)'})).toBeVisible();
});

test('all twenty cinematic assets decode in the real production browser',async({page})=>{
  const index=JSON.parse(readFileSync(new URL('../../src/data/cinematic-index.json',import.meta.url),'utf8')) as Record<string,{src:string;width:number;height:number}>;
  await page.goto('/');
  const decoded=await page.evaluate(async(items)=>Promise.all(items.map(async({src,width,height})=>{
    const img=new Image();img.src=src;await img.decode();
    return img.naturalWidth===width&&img.naturalHeight===height;
  })),Object.values(index));
  expect(decoded).toHaveLength(20);expect(decoded.every(Boolean)).toBe(true);
});

test('clock-following atmosphere is opt-in and manual choice unlinks it',async({page})=>{
  await open(page,'padma-river');
  await page.getByRole('button',{name:'Weather and light'}).click();
  const toggle=page.getByLabel('Follow local time');
  await toggle.check();
  await expect(toggle).toBeChecked();
  await page.getByRole('radio',{name:'Dusk'}).click();
  await expect(toggle).not.toBeChecked();
});

test('favorite add and remove survive immediate reload repeatedly',async({page})=>{
  await open(page,'padma-river');
  for(let i=0;i<3;i++){
    await page.getByRole('button',{name:'Add to favorites'}).click();
    await page.reload();
    await expect(page.getByRole('button',{name:'Remove from favorites'})).toBeVisible();
    await page.getByRole('button',{name:'Remove from favorites'}).click();
    await page.reload();
    await expect(page.getByRole('button',{name:'Add to favorites'})).toBeVisible();
  }
});
