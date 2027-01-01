import { expect, test, type Page } from '@playwright/test';
import { seriousViolations } from './a11y';
import {readFileSync} from 'node:fs';

const player = (page: Page) => page.getByTestId('player');

async function open(page: Page, id = 'midnight-library') {
  await page.goto(`/play/${id}`);
  await expect(player(page)).toBeVisible();
}

test('play starts real audio and pauses it', async ({ page }) => {
  await open(page);
  await page.getByRole('button', {name:'Quality and offline'}).click();
  await expect(player(page)).toHaveAttribute('data-source', 'live');
  await page.getByRole('button', {name:'Close Quality & offline'}).click();
  await page.getByRole('button', { name: 'Play (Space)' }).click();
  await expect(player(page)).toHaveAttribute('data-audio', 'running');
  await page.getByRole('button', { name: 'Pause (Space)' }).click();
  await expect(player(page)).toHaveAttribute('data-audio', 'paused');
});

test('keyboard shortcuts work, and are ignored while typing', async ({ page }) => {
  await open(page);
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('radiogroup',{name:'Performance profile'}).getByRole('radio',{name:'Eco'}).click();
  await page.getByRole('button',{name:'Close Quality & offline'}).click();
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
  await page.mouse.move(550,600);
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

test('forest cabin retains its live animated foreground',async({page})=>{
  await open(page,'forest-cabin');
  await page.getByRole('button',{name:'Quality and offline'}).click();
  await page.getByRole('radio',{name:'Live render'}).click();
  await expect(player(page)).toHaveAttribute('data-source','live');
  await expect(page.getByTestId('stage-foreground')).toBeVisible();
  await expect(page.getByTestId('scene-video')).toHaveCount(0);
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

test('original animated artwork stays live with no cinematic still', async ({page})=>{
  await open(page,'padma-river');
  await expect(player(page)).toHaveAttribute('data-source','live');
  await expect(page.getByTestId('cinematic-art')).toHaveCount(0);
  await expect(page.getByTestId('stage-foreground')).toBeVisible();
});

test('paused journey setup has no overlapping play overlay and Depart starts playback',async({page})=>{
  await open(page,'rainy-train-journey');
  await page.getByRole('navigation',{name:'Modes'}).getByRole('button',{name:'Journey'}).click();
  await expect(page.getByRole('button',{name:'Play Rainy Train Journey',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Depart'}).click();
  await expect(page.getByRole('progressbar',{name:'Journey progress'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Pause (Space)'})).toBeVisible();
});

test('animated-only production catalog contains no cinematic stills',async({page})=>{
  const index=JSON.parse(readFileSync(new URL('../../src/data/cinematic-index.json',import.meta.url),'utf8')) as Record<string,unknown>;
  expect(Object.keys(index)).toHaveLength(0);
  await page.goto('/');
  await expect(page.getByTestId('cinematic-art')).toHaveCount(0);
});

test('living weather presets and manual override work in the paused player',async({page})=>{
  await open(page,'padma-river');
  await page.getByRole('button',{name:'Weather and light'}).click();
  const panel=page.getByRole('dialog',{name:'Atmosphere'});
  await panel.getByRole('button',{name:'Rain shower'}).click();
  await expect(panel.getByLabel('Rain',{exact:true})).toHaveValue('0.72');
  await panel.getByLabel('Let weather evolve').check();
  await expect(panel.getByLabel('Let weather evolve')).toBeChecked();
  await panel.getByLabel('Fog & mist',{exact:true}).fill('0.4');
  await expect(panel.getByLabel('Let weather evolve')).not.toBeChecked();
  await panel.getByRole('button',{name:'Soft mist'}).click();
  await expect(panel.getByLabel('Fog & mist',{exact:true})).toHaveValue('0.58');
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

test('personal window design persists in a named scene preset', async ({page})=>{
  await open(page,'padma-river');
  await page.getByRole('button',{name:'Weather and light'}).click();
  const panel=page.getByRole('dialog',{name:'Atmosphere'});
  await panel.getByRole('radiogroup',{name:'Window frame'}).getByRole('radio',{name:'Wood'}).click();
  await panel.getByRole('radiogroup',{name:'Curtains'}).getByRole('radio',{name:'Drapes'}).click();
  await panel.getByRole('radiogroup',{name:'Room lighting'}).getByRole('radio',{name:'Warm'}).click();
  await expect(page.locator('[data-window-look="wood"]')).toHaveAttribute('data-curtain-look','drapes');
  await panel.getByLabel('Window preset name').fill('Rainy reading nook');
  await panel.getByRole('button',{name:'Save this setup as a preset'}).click();
  await expect(panel.getByRole('button',{name:'Saved to Collection'})).toBeVisible();
  await page.goto('/collection');
  await page.getByRole('tab',{name:'Presets'}).click();
  const preset=page.getByRole('listitem').filter({hasText:'Rainy reading nook'});
  await preset.getByRole('button',{name:'Open'}).click();
  await expect(page.locator('[data-window-look="wood"]')).toHaveAttribute('data-room-light','warm');
});

test('sleep timer fades and leaves a dimmed window until restored', async ({page})=>{
  await page.clock.install();
  await open(page,'padma-river');
  await page.getByRole('navigation',{name:'Modes'}).getByRole('button',{name:'Sleep'}).click();
  await page.getByRole('radiogroup',{name:'Sleep timer length'}).getByRole('radio',{name:'10m'}).click();
  await page.getByRole('button',{name:'Start sleep timer'}).click();
  await expect(page.getByRole('button',{name:'Pause (Space)'})).toBeVisible();
  await page.clock.fastForward(601000);
  await expect(page.getByText('Sleep timer finished.',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Restore brightness'}).click();
  await expect(page.getByRole('button',{name:'Restore brightness'})).toHaveCount(0);
});
