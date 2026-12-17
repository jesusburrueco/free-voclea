import { expect, test, type Locator, type Page } from '@playwright/test';
import { abrirTodo } from './helpers';

// El interruptor invisible cubre todo el bloque: se toca la barra donde la veria el dedo.
const tocar = async (page: Page, target: Locator): Promise<void> => {
  const box = await target.boundingBox();
  if (!box) throw new Error('medidor sin caja');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
};

test('medidor de cada seguidor de CC: pulsarlo lo activa o lo puentea y se recuerda', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  const vol = page.getByRole('meter', { name: 'Nivel del volumen' });
  const tim = page.getByRole('meter', { name: 'Nivel del timbre' });
  await expect(vol).toHaveAttribute('aria-valuenow', '0');
  await expect(tim).toHaveAttribute('aria-valuenow', '0');
  await expect(page.locator('#cc-env-on')).not.toBeChecked();
  await vol.scrollIntoViewIfNeeded();
  await tocar(page, vol);
  await expect(page.locator('#cc-env-on')).toBeChecked();
  await expect(page.locator('#cc-tim-on')).not.toBeChecked();
  for (const id of ['#cc-env-on', '#cc-tim-on']) {
    const box = await page.locator(id).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  const bar = await vol.boundingBox();
  expect(bar?.width ?? 0).toBeGreaterThan(200);
  await page.reload();
  await abrirTodo(page);
  await expect(page.locator('#cc-env-on')).toBeChecked();
  await vol.scrollIntoViewIfNeeded();
  await tocar(page, vol);
  await expect(page.locator('#cc-env-on')).not.toBeChecked();
  await tim.scrollIntoViewIfNeeded();
  await tocar(page, tim);
  await expect(page.locator('#cc-tim-on')).toBeChecked();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.screenshot({ path: 'artifacts/cc-medidor.png' });
});
