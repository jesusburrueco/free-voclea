import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

test.use({
  permissions: ['microphone'],
  launchOptions: {
    ...(process.env['CHROMIUM_PATH'] ? { executablePath: process.env['CHROMIUM_PATH'] } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
  },
});

test('los sonidos de beatbox se nombran, mapean y se recuerdan', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  await page.getByLabel('Nombre del sonido 1').fill('Mi bombo');
  await page.getByLabel('Nombre del sonido 1').blur();
  await page.getByLabel('Nota MIDI del sonido 1').fill('999');
  await page.getByLabel('Nota MIDI del sonido 1').blur();
  await expect(page.getByLabel('Nota MIDI del sonido 1')).toHaveValue('127');
  await page.getByLabel('Voz interna del sonido 2').selectOption('clap');
  await page.getByRole('button', { name: 'Grabar sonido 1' }).click();
  await expect(page.locator('#trig-estado')).toHaveText('Activa el micro para grabar.');
  await page.reload();
  await abrirTodo(page);
  await expect(page.getByLabel('Nombre del sonido 1')).toHaveValue('Mi bombo');
  await expect(page.getByLabel('Voz interna del sonido 2')).toHaveValue('clap');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.screenshot({ path: 'artifacts/triggers.png', fullPage: true });
});

test('con el micro falso se pueden grabar ejemplos de un sonido', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  await page.getByRole('button', { name: 'Activar micro' }).click();
  await expect(page.locator('#estado')).toHaveText('Micro activo');
  await page.getByRole('button', { name: 'Grabar sonido 3' }).click();
  // Se espera al estado duradero del slot; "Listo." se mantiene unos segundos
  // aunque lleguen mas golpes del micro falso.
  const slot = page.locator('fieldset.slot').filter({ has: page.getByLabel('Nombre del sonido 3') });
  await expect(slot.getByText('5 de 12 ejemplos')).toBeVisible({ timeout: 20000 });
  // Fila de 12 indicadores: se encienden tantos como ejemplos.
  await expect(slot.locator('.luz')).toHaveCount(12);
  await expect(slot.locator('.luz.encendida')).toHaveCount(5);
  await expect(slot.getByRole('img', { name: '5 de 12 ejemplos del sonido 3' })).toBeVisible();
  const fila = await slot.locator('.luces').boundingBox();
  expect(fila?.width ?? 999).toBeLessThanOrEqual(375);
  await expect(page.getByRole('button', { name: 'Grabar sonido 3' })).toHaveText('Grabar');
  await expect(page.locator('#trig-estado')).toHaveText('Listo.');
  await page.waitForTimeout(800);
  await expect(page.locator('#trig-estado')).toHaveText('Listo.');
  await slot.screenshot({ path: 'artifacts/triggers-listo.png' });
});
