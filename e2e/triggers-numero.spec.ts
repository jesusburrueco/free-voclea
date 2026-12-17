import { expect, test } from '@playwright/test';
import { abrirTodo } from './helpers';

test('se anaden triggers hasta 8, se quitan hasta 4 y el numero se recuerda', async ({ page }) => {
  await page.goto('/');
  await abrirTodo(page);
  const anadir = page.getByRole('button', { name: 'Anadir trigger' });
  const slots = page.locator('#trig-slots fieldset.slot');
  const pads = page.locator('#pads .pad');
  await expect(slots).toHaveCount(4);
  await expect(page.getByRole('button', { name: 'Quitar sonido 1' })).toBeDisabled();
  for (let n = 5; n <= 8; n++) {
    await anadir.click();
    await expect(slots).toHaveCount(n);
  }
  await expect(pads).toHaveCount(8);
  await expect(anadir).toBeDisabled();
  await expect(page.getByLabel('Nombre del sonido 5')).toHaveValue('Palmada');
  await expect(page.getByLabel('Voz interna del sonido 8')).toHaveValue('tom');
  await expect(page.locator('#trig-cuenta')).toHaveText('8 de 8 triggers (minimo 4).');

  // Quitar el 5: el 6 (Charles abierto) sube a la posicion 5.
  await page.getByRole('button', { name: 'Quitar sonido 5' }).click();
  await expect(slots).toHaveCount(7);
  await expect(page.getByLabel('Nombre del sonido 5')).toHaveValue('Charles abierto');
  await expect(anadir).toBeEnabled();

  const box = await page.getByRole('button', { name: 'Quitar sonido 7' }).boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  const addBox = await anadir.boundingBox();
  expect(addBox?.height ?? 0).toBeGreaterThanOrEqual(44);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);

  await page.reload();
  await abrirTodo(page);
  await expect(slots).toHaveCount(7);
  await expect(pads).toHaveCount(7);
  await expect(page.getByLabel('Nombre del sonido 5')).toHaveValue('Charles abierto');
  await page.locator('#pads').screenshot({ path: 'artifacts/triggers-numero.png' });

  for (let n = 6; n >= 4; n--) {
    await page.getByRole('button', { name: `Quitar sonido ${n + 1}` }).click();
    await expect(slots).toHaveCount(n);
  }
  await expect(page.getByRole('button', { name: 'Quitar sonido 4' })).toBeDisabled();
});
