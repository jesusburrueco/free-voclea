import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

/** WAV mono 16 bits con una escala de Re mayor (senos de 0,5 s separados por silencios), en bucle por Chromium. */
function melodiaWav(path: string): void {
  const sr = 48000;
  const notas = [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33];
  const nota = Math.round(0.5 * sr);
  const hueco = Math.round(0.15 * sr);
  const n = notas.length * (nota + hueco);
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
  let i = 0;
  for (const f of notas) {
    for (let k = 0; k < nota; k++, i++) {
      const env = Math.min(1, k / 480, (nota - k) / 480);
      buf.writeInt16LE(Math.round(0.5 * env * Math.sin((2 * Math.PI * f * k) / sr) * 32767), 44 + i * 2);
    }
    i += hueco;
  }
  writeFileSync(path, buf);
}

const wav = resolve('artifacts/playwright/escala-re.wav');
mkdirSync(resolve('artifacts/playwright'), { recursive: true });
melodiaWav(wav);

test.use({
  permissions: ['microphone'],
  launchOptions: {
    ...(process.env['CHROMIUM_PATH'] ? { executablePath: process.env['CHROMIUM_PATH'] } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'],
  },
});

test('cantar una escala muestra una lista que se puede oir y aplicar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Activar micro' }).click();
  await expect(page.locator('#estado')).toHaveText('Micro activo');
  const filas = page.getByRole('list', { name: 'Escalas sugeridas' }).locator('li');
  // La escala entera dura 5,2 s y el audio falso puede empezar a mitad.
  await expect(page.getByRole('button', { name: 'Aplicar D Mayor', exact: true })).toBeVisible({ timeout: 20000 });
  // Con el micro parado la lista ya no cambia y se puede seguir usando.
  await page.getByRole('button', { name: 'Detener' }).click();
  expect(await filas.count()).toBeGreaterThan(1);

  await page.getByRole('button', { name: 'Oir D Mayor', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Parar D Mayor', exact: true })).toBeVisible();
  await expect(page.locator('#escala')).toHaveValue('chromatic');
  await expect(page.getByRole('button', { name: 'Oir D Mayor', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Aplicar D Mayor', exact: true }).tap();
  await expect(page.locator('#tonica')).toHaveValue('2');
  await expect(page.locator('#escala')).toHaveValue('major');
  await expect(page.locator('#sugerencia')).toHaveText('Aplicada: D Mayor.');

  for (const b of await page.locator('#sugerir-tonalidad button').all()) {
    const caja = await b.boundingBox();
    expect(caja?.height).toBeGreaterThanOrEqual(44);
    expect(caja?.width).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.screenshot({ path: 'artifacts/sugerir-tonalidad.png', fullPage: true });

  await page.reload();
  await expect(page.locator('#tonica')).toHaveValue('2');
  await expect(page.locator('#escala')).toHaveValue('major');
});
