import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

test('umbral de entrada por seguidor de CC se valida y se recuerda', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  const fill = async (label: string, v: string): Promise<void> => {
    await page.getByLabel(label).fill(v);
    await page.getByLabel(label).blur();
  };
  await expect(page.getByLabel('Entrada minima del volumen')).toHaveValue('0');
  await expect(page.getByLabel('Entrada maxima del timbre')).toHaveValue('127');
  await fill('Entrada minima del volumen', '25');
  await fill('Entrada maxima del volumen', '100');
  await fill('Entrada maxima del timbre', '80');
  // Invertido: se conserva el valor anterior.
  await fill('Entrada minima del timbre', '90');
  await expect(page.getByLabel('Entrada minima del timbre')).toHaveValue('0');
  for (const label of ['Entrada minima del volumen', 'Entrada maxima del timbre']) {
    const box = await page.getByLabel(label).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  await page.reload();
  await abrirTodo(page);
  await expect(page.getByLabel('Entrada minima del volumen')).toHaveValue('25');
  await expect(page.getByLabel('Entrada maxima del volumen')).toHaveValue('100');
  await expect(page.getByLabel('Entrada maxima del timbre')).toHaveValue('80');
  await expect(page.getByLabel('Entrada minima del timbre')).toHaveValue('0');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.getByText('Entrada minima del volumen').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'artifacts/cc-umbral.png' });
});
