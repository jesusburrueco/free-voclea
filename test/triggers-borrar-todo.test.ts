// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Engine } from '../src/audio/engine';
import { FEATURE_DIM } from '../src/beat/features';
import { clearExamples, countExamples, slotDefault, type Slot } from '../src/beat/slots';
import { mountTriggers } from '../src/ui/triggers';

const vec = (x: number): number[] => new Array<number>(FEATURE_DIM).fill(x);

describe('clearExamples', () => {
  it('vacia los ejemplos de todos los sonidos y conserva su configuracion', () => {
    const slots: Slot[] = [
      { ...slotDefault(0), name: 'Mi bombo', note: 60, dest: 'midi', velocity: false, examples: [vec(1), vec(2)] },
      { ...slotDefault(5), examples: [vec(3)] },
    ];
    expect(countExamples(slots)).toBe(3);
    clearExamples(slots);
    expect(countExamples(slots)).toBe(0);
    expect(slots).toEqual([
      { name: 'Mi bombo', note: 60, voice: 'kick', dest: 'midi', velocity: false, examples: [] },
      slotDefault(5),
    ]);
  });
});

describe('boton de borrar todos los ejemplos', () => {
  beforeEach(() => localStorage.clear());

  function setup(examples: number[][][]) {
    localStorage.setItem('triggers', JSON.stringify({ slots: examples.map((e, i) => ({ ...slotDefault(i), examples: e })) }));
    const host = document.createElement('div');
    document.body.replaceChildren(host);
    const arm = vi.fn();
    const setExamples = vi.fn();
    const engine = { arm, setExamples, setVoices: vi.fn(), setTriggersEnabled: vi.fn(), setSensitivity: vi.fn() } as unknown as Engine;
    const api = mountTriggers(host, { pads: document.createElement('div'), engine: () => engine, midi: () => null });
    const el = <T extends HTMLElement>(sel: string): T => host.querySelector<T>(sel) as T;
    const stored = (): number => countExamples((JSON.parse(localStorage.getItem('triggers') ?? '{}') as { slots: Slot[] }).slots);
    return { arm, setExamples, api, el, stored };
  }

  it('sin ejemplos esta desactivado y se activa al grabar el primero', () => {
    const { api, el } = setup([[], [], [], []]);
    expect(el<HTMLButtonElement>('#trig-borrar-todo').disabled).toBe(true);
    el('[aria-label="Grabar sonido 1"]').click();
    api.onExample(0, vec(1));
    expect(el<HTMLButtonElement>('#trig-borrar-todo').disabled).toBe(false);
  });

  it('pide confirmacion y cancelar no borra nada', () => {
    const { el, stored } = setup([[vec(1)], [vec(2)], [], []]);
    el('#trig-borrar-todo').click();
    expect(el('#trig-confirmar').hidden).toBe(false);
    expect(el('#trig-pregunta').textContent).toContain('(2)');
    el('#trig-borrar-no').click();
    expect(el('#trig-confirmar').hidden).toBe(true);
    expect(stored()).toBe(2);
  });

  it('al confirmar borra lo guardado, vacia el clasificador y desarma la grabacion', () => {
    const { arm, setExamples, el, stored } = setup([[vec(1)], [vec(2)], [], []]);
    el('[aria-label="Grabar sonido 2"]').click();
    expect(arm).toHaveBeenLastCalledWith(1);
    el('#trig-borrar-todo').click();
    el('#trig-borrar-si').click();
    expect(stored()).toBe(0);
    expect(setExamples).toHaveBeenLastCalledWith([]);
    expect(arm).toHaveBeenLastCalledWith(null);
    expect(el('[aria-label="Grabar sonido 2"]').textContent).toBe('Grabar');
  });

  it('si se vacia el banco sonido a sonido, la confirmacion abierta se cierra', () => {
    const { el } = setup([[vec(1)], [], [], []]);
    el('#trig-borrar-todo').click();
    el('[aria-label="Borrar ejemplos del sonido 1"]').click();
    expect(el('#trig-confirmar').hidden).toBe(true);
    expect(el<HTMLButtonElement>('#trig-borrar-todo').disabled).toBe(true);
  });
});
