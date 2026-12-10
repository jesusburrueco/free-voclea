import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

test('rango de salida y suavizado por seguidor de CC se limitan y se recuerdan', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  const fill = async (label: string, v: string): Promise<void> => {
    await page.getByLabel(label).fill(v);
    await page.getByLabel(label).blur();
  };
  await expect(page.getByLabel('Salida maxima del volumen')).toHaveValue('127');
  await expect(page.getByLabel('Suavizado del timbre (%)')).toHaveValue('60');
  await fill('Salida minima del volumen', '110');
  await fill('Salida maxima del volumen', '10');
  await fill('Suavizado del volumen (%)', '0');
  await fill('Salida maxima del timbre', '300');
  await fill('Suavizado del timbre (%)', '99');
  await expect(page.getByLabel('Salida maxima del timbre')).toHaveValue('127');
  await expect(page.getByLabel('Suavizado del timbre (%)')).toHaveValue('95');
  for (const label of ['Salida minima del volumen', 'Suavizado del timbre (%)']) {
    const box = await page.getByLabel(label).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  await page.reload();
  await abrirTodo(page);
  await expect(page.getByLabel('Salida minima del volumen')).toHaveValue('110');
  await expect(page.getByLabel('Salida maxima del volumen')).toHaveValue('10');
  await expect(page.getByLabel('Suavizado del volumen (%)')).toHaveValue('0');
  await expect(page.getByLabel('Suavizado del timbre (%)')).toHaveValue('95');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
  await page.getByText('Salida minima del volumen').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'artifacts/cc-rango.png' });
});
