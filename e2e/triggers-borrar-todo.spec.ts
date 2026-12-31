import { expect, test } from '@playwright/test';
import { FEATURE_DIM } from '../src/beat/features';
import { abrirTodo } from './helpers';

test('se borran de una vez los ejemplos de todos los sonidos tras confirmar', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((dim) => {
    const examples = [0, 1, 2].map((x) => new Array<number>(dim).fill(x));
    localStorage.setItem('triggers', JSON.stringify({ slots: [{ name: 'Mi bombo', note: 60, examples }, { examples }, {}, {}] }));
  }, FEATURE_DIM);
  await page.reload();
  await abrirTodo(page);
  const luces = page.locator('#trig-slots .luz.encendida');
  const borrar = page.getByRole('button', { name: 'Borrar todos los ejemplos' });
  const si = page.getByRole('button', { name: 'Si, borrar todo' });
  const cancelar = page.getByRole('button', { name: 'Cancelar', exact: true });
  await expect(luces).toHaveCount(6);
  await expect(si).toBeHidden();
  expect((await borrar.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);

  await borrar.tap();
  await expect(page.locator('#trig-pregunta')).toContainText('(6)');
  await expect(borrar).toBeHidden();
  for (const b of [si, cancelar]) expect((await b.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await si.evaluate((b) => b.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: 'artifacts/triggers-borrar-todo.png' });
  await cancelar.tap();
  await expect(luces).toHaveCount(6);

  await borrar.tap();
  await si.tap();
  await expect(luces).toHaveCount(0);
  await expect(borrar).toBeDisabled();
  await expect(page.locator('#trig-estado')).toHaveText('Ejemplos borrados. Graba de nuevo cada sonido.');

  await page.reload();
  await abrirTodo(page);
  await expect(luces).toHaveCount(0);
  await expect(page.getByLabel('Nombre del sonido 1')).toHaveValue('Mi bombo');
  await expect(page.getByLabel('Nota MIDI del sonido 1')).toHaveValue('60');
});
