import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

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

test('la preescucha no sale por MIDI aunque el micro siga oyendo notas', async ({ page }) => {
  await page.addInitScript(() => {
    const log: { status: number; preescucha: boolean }[] = [];
    const send = (d: number[]): void => void log.push({ status: d[0] ?? 0, preescucha: !!document.querySelector('[aria-label^="Parar "]') });
    const access = { outputs: { values: () => [{ id: 'p1', name: 'Puerto de prueba', send }] }, onstatechange: null };
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: () => Promise.resolve(access), configurable: true });
    Object.assign(window, { midiLog: log });
  });
  const notasOn = (preescucha: boolean): Promise<number> =>
    page.evaluate((p) => (window as unknown as { midiLog: { status: number; preescucha: boolean }[] }).midiLog.filter((m) => (m.status & 0xf0) === 0x90 && m.preescucha === p).length, preescucha);
  await page.goto('/');
  await page.getByRole('tab', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Activar MIDI' }).click();
  await page.getByLabel('Puerto MIDI', { exact: true }).selectOption('p1');
  await page.getByRole('tab', { name: 'Tocar' }).click();
  await page.getByRole('button', { name: 'Activar micro' }).click();
  const oir = page.getByRole('button', { name: 'Oir D Mayor', exact: true });
  await expect(oir).toBeVisible({ timeout: 20000 });
  const antes = await notasOn(false);
  expect(antes).toBeGreaterThan(0);

  // La preescucha dura unos 2 s: el micro falso canta varias notas mientras suena.
  await oir.tap();
  await expect(page.getByRole('button', { name: 'Parar D Mayor', exact: true })).toBeVisible();
  await page.screenshot({ path: 'artifacts/preescucha-midi.png', fullPage: true });
  await expect(oir).toBeVisible();
  expect(await notasOn(true)).toBe(0);
  // Al terminar, la voz vuelve a salir por MIDI.
  await expect.poll(() => notasOn(false), { timeout: 10000 }).toBeGreaterThan(antes);
});

for (const caso of ['activar el micro', 'reactivar el sonido interno'] as const) {
  test(`${caso} durante la preescucha no hace sonar el sinte de la voz`, async ({ page }) => {
    // Cuenta los osciladores del contexto del micro: la preescucha usa el suyo propio.
    await page.addInitScript(() => {
      const micro = new WeakSet<BaseAudioContext>();
      const log: boolean[] = [];
      const source = AudioContext.prototype.createMediaStreamSource;
      AudioContext.prototype.createMediaStreamSource = function (s) {
        micro.add(this);
        return source.call(this, s);
      };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (t) {
        if (micro.has(this.context)) log.push(!!document.querySelector('[aria-label^="Parar "]'));
        start.call(this, t);
      };
      Object.assign(window, { vozLog: log });
    });
    const notasVoz = (preescucha: boolean): Promise<number> =>
      page.evaluate((p) => (window as unknown as { vozLog: boolean[] }).vozLog.filter((x) => x === p).length, preescucha);
    await page.goto('/');
    await page.getByRole('button', { name: 'Activar micro' }).click();
    const oir = page.getByRole('button', { name: 'Oir D Mayor', exact: true });
    await expect(oir).toBeVisible({ timeout: 20000 });
    if (caso === 'activar el micro') await page.getByRole('button', { name: 'Detener' }).click();
    const antes = await notasVoz(false);
    expect(antes).toBeGreaterThan(0);

    await oir.tap();
    if (caso === 'activar el micro') await page.getByRole('button', { name: 'Activar micro' }).click();
    else for (let i = 0; i < 2; i++) await page.locator('#sonido').dispatchEvent('click');
    await expect(page.locator('#sonido')).toBeChecked();
    await expect(page.locator('#estado')).toHaveText('Micro activo');
    await expect(page.getByRole('button', { name: 'Parar D Mayor', exact: true })).toBeVisible();
    await expect(oir).toBeVisible();
    expect(await notasVoz(true)).toBe(0);
    // Al terminar, la voz vuelve a sonar.
    await expect.poll(() => notasVoz(false), { timeout: 10000 }).toBeGreaterThan(antes);
  });
}

test('durante la preescucha los pads suenan, pero ni la grabacion ni la calibracion oyen el micro', async ({ page }) => {
  // Cuenta lo que suena en el contexto del micro (voz y pads) mientras hay una preescucha.
  await page.addInitScript(() => {
    const micro = new WeakSet<BaseAudioContext>();
    const log = { n: 0 };
    const source = AudioContext.prototype.createMediaStreamSource;
    AudioContext.prototype.createMediaStreamSource = function (s) {
      micro.add(this);
      return source.call(this, s);
    };
    for (const proto of [OscillatorNode.prototype, AudioBufferSourceNode.prototype]) {
      const start = proto.start;
      proto.start = function (this: AudioScheduledSourceNode, ...args: [number?]) {
        if (micro.has(this.context) && document.querySelector('[aria-label^="Parar "]')) log.n++;
        start.apply(this as never, args);
      };
    }
    Object.assign(window, { sonidos: log });
  });
  const sonidos = (): Promise<number> => page.evaluate(() => (window as unknown as { sonidos: { n: number } }).sonidos.n);
  await page.goto('/');
  await abrirTodo(page);
  await page.getByRole('button', { name: 'Activar micro' }).click();
  const oir = page.getByRole('button', { name: 'Oir D Mayor', exact: true });
  const parar = page.getByRole('button', { name: 'Parar D Mayor', exact: true });
  await expect(oir).toBeVisible({ timeout: 20000 });
  const estadoCal = page.locator('#cal-estado');
  await page.getByRole('button', { name: 'Calibrar' }).click();
  await expect(estadoCal).toContainText('Silencio');

  await oir.tap();
  await expect(estadoCal).toHaveText('Calibracion en pausa mientras suena la escala.');
  // Se pulsan por evento para no gastar en desplazamientos los 2 s de preescucha.
  await page.locator('#grabar-melodia').dispatchEvent('click');
  expect(await sonidos()).toBe(0);
  await page.locator('#pads .pad').first().dispatchEvent('pointerdown');
  expect(await sonidos()).toBeGreaterThan(0);
  await page.screenshot({ path: 'artifacts/preescucha-pads.png' });
  // El micro falso canta una nota cada 0,65 s: en este tiempo habria grabado al menos una.
  await page.waitForTimeout(1000);
  await expect(parar).toBeVisible();
  await page.locator('#grabar-melodia').dispatchEvent('click');
  await expect(page.locator('#estado-sugerencia')).toContainText('No se detectaron notas');

  await expect(oir).toBeVisible();
  await expect(estadoCal).toContainText('Silencio');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});
