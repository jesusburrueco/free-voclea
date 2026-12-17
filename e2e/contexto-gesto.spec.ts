import { expect, test } from '@playwright/test';

test.use({
  launchOptions: {
    ...(process.env['CHROMIUM_PATH'] ? { executablePath: process.env['CHROMIUM_PATH'] } : {}),
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  },
  permissions: ['microphone'],
});

test('el AudioContext se crea y reanuda dentro del gesto, antes de cargar el motor', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __creados: number; __resumes: number; __alTerminarClick: number[] | null };
    w.__creados = 0;
    w.__resumes = 0;
    w.__alTerminarClick = null;
    const Orig = window.AudioContext;
    window.AudioContext = class extends Orig {
      constructor(opts?: AudioContextOptions) {
        super(opts);
        w.__creados++;
      }
      override resume(): Promise<void> {
        w.__resumes++;
        return super.resume();
      }
    };
    // Un oyente en window (fase de burbuja) corre justo despues de la parte sincrona del manejador del boton.
    window.addEventListener('click', (e) => {
      if ((e.target as HTMLElement | null)?.closest('#mic') && w.__alTerminarClick === null) w.__alTerminarClick = [w.__creados, w.__resumes];
    });
  });
  await page.goto('/');
  const boton = page.getByRole('button', { name: 'Activar micro' });
  expect(await boton.evaluate((b) => b.id)).toBe('mic');
  await boton.click();
  await expect(page.locator('#estado')).toContainText('Micro activo');
  const [creados, resumes] = (await page.evaluate(() => (window as unknown as { __alTerminarClick: number[] }).__alTerminarClick)) ?? [0, 0];
  expect(creados).toBe(1);
  expect(resumes).toBeGreaterThanOrEqual(1);
  await page.screenshot({ path: 'artifacts/contexto-gesto.png', fullPage: true });
});
