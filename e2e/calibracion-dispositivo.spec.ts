import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

test.use({
  permissions: ['microphone'],
  launchOptions: {
    ...(process.env['CHROMIUM_PATH'] ? { executablePath: process.env['CHROMIUM_PATH'] } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
  },
});

test('la calibracion se guarda por dispositivo, se marca en el selector y se aplica a la entrada que usa el motor', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  await page.getByRole('button', { name: 'Activar micro' }).click();
  await expect(page.locator('#estado')).toHaveText('Micro activo');
  const select = page.getByLabel('Entrada de audio', { exact: true });
  await expect.poll(async () => select.locator('option').count()).toBeGreaterThan(1);
  await expect(select.locator('option').first()).toHaveText('Predeterminada');

  // Calibrar con la entrada predeterminada la guarda y la marca.
  await page.getByRole('button', { name: 'Calibrar' }).click();
  await expect(page.locator('#cal-estado')).toContainText(/Umbral -?\d+ dB|Listo: umbral -?\d+ dB/, { timeout: 20000 });
  await expect(select.locator('option').first()).toHaveText('Predeterminada (calibrado)');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('calibraciones') ?? '{}') as Record<string, unknown>);
  expect(Object.keys(stored)).toEqual(['default']);

  // Otra entrada con calibracion guardada: aparece marcada y al elegirla aplica su rango.
  // Chromium expone tambien el id "default", que comparte clave con la predeterminada.
  const values = await select.locator('option').evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  const other = values.find((v) => v !== '' && v !== 'default') ?? '';
  expect(other).not.toBe('');
  await page.evaluate((id) => {
    const all = JSON.parse(localStorage.getItem('calibraciones') ?? '{}') as Record<string, unknown>;
    all[id] = { thresholdDb: -42, range: { low: 50, high: 70 }, at: Date.now() };
    localStorage.setItem('calibraciones', JSON.stringify(all));
  }, other);
  await page.reload();
  await abrirTodo(page);
  await page.getByRole('button', { name: 'Activar micro' }).click();
  await expect(page.locator('#estado')).toHaveText('Micro activo');
  const option = select.locator(`option[value="${other}"]`);
  await expect(option).toHaveText(/\(calibrado\)$/);
  // Con el micro activo el motor sigue en la entrada anterior: no se aplica la calibracion de la nueva.
  const minBefore = await page.getByLabel('Nota minima (MIDI)').inputValue();
  await select.selectOption(other);
  await page.waitForTimeout(300);
  await expect(page.getByLabel('Nota minima (MIDI)')).toHaveValue(minBefore);
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('ajustes') ?? '{}') as { thresholdDb?: number }).thresholdDb)).not.toBe(-42);

  // Calibrar ahora guarda en la entrada que usa el motor (predeterminada), no en la elegida.
  await page.getByRole('button', { name: 'Calibrar' }).click();
  await expect(page.locator('#cal-estado')).toContainText(/Umbral -?\d+ dB|Listo: umbral -?\d+ dB/, { timeout: 20000 });
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('calibraciones') ?? '{}') as Record<string, { thresholdDb: number }>);
  expect(after[other]?.thresholdDb).toBe(-42);

  // Al reactivar el micro con la nueva entrada se aplica su calibracion.
  await page.getByRole('button', { name: 'Detener' }).click();
  await expect(page.getByRole('button', { name: 'Activar micro' })).toBeVisible();
  await page.getByRole('button', { name: 'Activar micro' }).click();
  await expect(page.locator('#estado')).toHaveText('Micro activo');
  await expect(page.getByLabel('Nota minima (MIDI)')).toHaveValue('50');
  await expect(page.getByLabel('Nota maxima (MIDI)')).toHaveValue('70');
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('ajustes') ?? '{}') as { thresholdDb?: number }).thresholdDb)).toBe(-42);

  const box = await select.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await select.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'artifacts/calibracion-dispositivo.png' });
});
