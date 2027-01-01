import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

/** WAV mono 16 bits con un Do (261,63 Hz) sostenido 2 s y 1,2 s de silencio, en bucle por Chromium. */
function doWav(path: string): void {
  const sr = 48000;
  const nota = 2 * sr;
  const n = nota + Math.round(1.2 * sr);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let k = 0; k < nota; k++) {
    const env = Math.min(1, k / 480, (nota - k) / 480);
    buf.writeInt16LE(Math.round(0.5 * env * Math.sin((2 * Math.PI * 261.63 * k) / sr) * 32767), 44 + k * 2);
  }
  writeFileSync(path, buf);
}

const wav = resolve('artifacts/playwright/do-apertura.wav');
mkdirSync(resolve('artifacts/playwright'), { recursive: true });
doWav(wav);

test.use({
  permissions: ['microphone'],
  launchOptions: {
    ...(process.env['CHROMIUM_PATH'] ? { executablePath: process.env['CHROMIUM_PATH'] } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'],
  },
});

test('las aperturas Muy abierta y Agrupada cambian el acorde que suena y se guardan en el perfil', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  await page.locator('#tonica').selectOption('0');
  await page.locator('#escala').selectOption('major');
  await page.getByLabel('Acordes', { exact: true }).check();
  const apertura = page.getByLabel('Apertura', { exact: true });
  await expect(apertura).toHaveValue('close');
  expect((await apertura.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  await page.getByRole('button', { name: 'Activar micro' }).click();
  await expect(page.locator('#estado')).toHaveText('Micro activo');
  // Nombres sin octava, en orden ascendente: el acorde suena en la siguiente nota cantada.
  const clases = async (): Promise<string> => ((await page.locator('#acorde').textContent()) ?? '').replace(/-?\d+/g, '').trim();
  await expect.poll(clases, { timeout: 8000, intervals: [50] }).toBe('C E G');
  await apertura.selectOption({ label: 'Muy abierta' });
  await expect.poll(clases, { timeout: 8000, intervals: [50] }).toBe('C G E');
  await apertura.selectOption({ label: 'Agrupada' });
  await expect.poll(clases, { timeout: 8000, intervals: [50] }).toBe('C D E G');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.getByRole('button', { name: 'Detener' }).click();

  await page.getByRole('tab', { name: 'Acordes' }).click();
  await apertura.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: 'artifacts/apertura-acordes.png' });

  await abrirTodo(page);
  await page.getByLabel('Nombre del perfil').fill('Agrupado');
  await page.getByRole('button', { name: 'Guardar perfil' }).click();
  await expect(page.getByText('Perfil "Agrupado" guardado.')).toBeVisible();
  await apertura.selectOption('close');
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Cargar perfil' }).click()]);
  await abrirTodo(page);
  await expect(apertura).toHaveValue('cluster');
});
