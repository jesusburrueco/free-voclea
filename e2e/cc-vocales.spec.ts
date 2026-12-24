import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

// El micro falso reproduce en bucle la fixture de la vocal aaa.
const wav = resolve('test/fixtures/wav/vowel-aaa.wav');

test.use({
  permissions: ['microphone'],
  launchOptions: {
    ...(process.env['CHROMIUM_PATH'] ? { executablePath: process.env['CHROMIUM_PATH'] } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'],
  },
});

test('seguidores de vocal: el medidor se mueve puenteado, pulsarlo lo activa y los ajustes se recuerdan', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Activar micro' }).click();
  await expect(page.locator('#estado[data-activo="1"]')).toBeAttached();
  await page.getByRole('tab', { name: 'Melodia' }).click();
  await page.getByText('Control (CC)').click();
  const aaa = page.getByRole('meter', { name: 'Nivel de la vocal aaa' });
  await aaa.scrollIntoViewIfNeeded();
  await expect(page.locator('#cc-aaa-on')).not.toBeChecked();
  await expect.poll(async () => Number(await aaa.getAttribute('aria-valuenow')), { timeout: 20000, intervals: [50] }).toBeGreaterThan(60);

  const box = await aaa.boundingBox();
  if (!box) throw new Error('medidor sin caja');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('#cc-aaa-on')).toBeChecked();
  await expect(page.locator('#cc-ooo-on')).not.toBeChecked();
  await page.getByText('Ajustes de la vocal aaa').click();
  const cc = page.getByLabel('CC de la vocal aaa');
  await expect(cc).toHaveValue('1');
  await cc.fill('20');
  await cc.blur();
  for (const l of [page.locator('#cc-aaa-on'), page.locator('#cc-ooo-on'), page.locator('#cc-eee-on'), cc, page.getByText('Ajustes de la vocal aaa')]) {
    expect((await l.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await aaa.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'artifacts/cc-vocales.png' });

  await page.reload();
  await abrirTodo(page);
  await expect(page.locator('#cc-aaa-on')).toBeChecked();
  await expect(cc).toHaveValue('20');
  await expect(page.locator('#cc-eee-on')).not.toBeChecked();
});
