// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { Engine } from '../src/audio/engine';
import { mountTriggers } from '../src/ui/triggers';

function setup(slots: number) {
  localStorage.setItem('triggers', JSON.stringify({ slots: new Array(slots).fill({}) }));
  const host = document.createElement('div');
  const pads = document.createElement('div');
  document.body.replaceChildren(host, pads);
  const arm = vi.fn();
  const engine = { arm, setExamples: vi.fn(), setVoices: vi.fn(), setTriggersEnabled: vi.fn(), setSensitivity: vi.fn() } as unknown as Engine;
  const api = mountTriggers(host, { pads, engine: () => engine, midi: () => null });
  const click = (label: string): void => host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)?.click();
  return { arm, api, click };
}

describe('triggers: el worklet sigue al slot armado', () => {
  it('al quitar el slot armado se desarma tambien el worklet', () => {
    const { arm, click } = setup(6);
    click('Grabar sonido 6');
    expect(arm).toHaveBeenLastCalledWith(5);
    click('Quitar sonido 6');
    expect(arm).toHaveBeenLastCalledWith(null);
  });

  it('al quitar un slot anterior el worklet recibe el nuevo indice y los ejemplos se guardan', () => {
    const { arm, api, click } = setup(6);
    click('Grabar sonido 6');
    click('Quitar sonido 5');
    expect(arm).toHaveBeenLastCalledWith(4);
    api.onExample(4, [1]);
    expect(document.querySelector('[aria-label="Grabar sonido 5"]')?.textContent).toBe('Grabando 1/5');
  });

  it('al borrar los ejemplos del slot armado se desarma el worklet', () => {
    const { arm, click } = setup(4);
    click('Grabar sonido 2');
    click('Borrar ejemplos del sonido 2');
    expect(arm).toHaveBeenLastCalledWith(null);
  });
});
