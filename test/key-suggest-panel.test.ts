// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PREVIEW_STEP, playNotes } from '../src/audio/scale-player';
import { mountKeySuggest, PREVIEW_GUARD } from '../src/ui/key-suggest-panel';

function setup() {
  const root = document.createElement('div');
  let t = 0;
  let end: (() => void) | null = null;
  const apply = vi.fn();
  const stop = vi.fn(() => end?.());
  const play = vi.fn((_notes: readonly number[], onEnd: () => void) => {
    end = onEnd;
    return stop;
  });
  const panel = mountKeySuggest(root, { apply, play, now: () => t });
  const sing = (notes: number[], dur = 0.5): void => {
    for (const n of notes) {
      panel.noteOn(n);
      t += dur;
      panel.noteOff();
    }
  };
  const names = (): (string | null | undefined)[] => [...root.querySelectorAll('li span')].map((e) => e.textContent);
  const button = (label: string): HTMLButtonElement => {
    const b = [...root.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') ?? x.textContent) === label);
    if (!b) throw new Error(`Sin boton ${label}`);
    return b;
  };
  return { root, apply, stop, play, sing, names, button, end: () => end?.(), wait: (s: number) => (t += s) };
}

const C_MAJOR = [60, 62, 64, 65, 67, 69, 71, 60];

describe('mountKeySuggest', () => {
  it('no sugiere nada hasta tener cinco notas', () => {
    const p = setup();
    p.sing([60, 64, 67, 72]);
    expect(p.names()).toEqual([]);
    p.sing([60]);
    expect(p.names().length).toBeGreaterThan(1);
  });

  it('lista las escalas y aplica la elegida', () => {
    const p = setup();
    p.sing(C_MAJOR);
    expect(p.names()[0]).toBe('C Mayor');
    p.button('Aplicar C Mayor').click();
    expect(p.apply).toHaveBeenCalledExactlyOnceWith(0, 'major');
    expect(p.root.querySelector('#sugerencia')?.textContent).toBe('Aplicada: C Mayor.');
  });

  it('oir toca la escala sin aplicarla y el mismo boton la para', () => {
    const p = setup();
    p.sing(C_MAJOR);
    const hear = p.button('Oir C Mayor');
    hear.click();
    expect(p.play.mock.calls[0]?.[0]).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect(p.apply).not.toHaveBeenCalled();
    expect(hear.textContent).toBe('Parar');
    hear.click();
    expect(p.stop).toHaveBeenCalledTimes(1);
    expect(p.play).toHaveBeenCalledTimes(1);
    expect(hear.textContent).toBe('Oir');
  });

  it('ignora lo que oye el micro durante la preescucha y justo despues', () => {
    const p = setup();
    p.sing(C_MAJOR);
    const before = p.names();
    p.button('Oir C Mayor').click();
    p.sing([61, 63, 66, 68, 70], 5);
    p.end();
    p.sing([61], PREVIEW_GUARD / 2);
    expect(p.names()).toEqual(before);
    p.wait(PREVIEW_GUARD);
    p.sing([61, 63, 66, 68, 70], 5);
    expect(p.names()).not.toEqual(before);
  });

  it('conserva los botones si la lista no cambia', () => {
    const p = setup();
    p.sing(C_MAJOR);
    const b = p.button('Aplicar C Mayor');
    const before = p.names();
    p.sing([60]);
    expect(p.names()).toEqual(before);
    expect(p.button('Aplicar C Mayor')).toBe(b);
  });

  it('empezar de nuevo vacia la lista', () => {
    const p = setup();
    p.sing(C_MAJOR);
    p.button('Empezar de nuevo').click();
    expect(p.names()).toEqual([]);
    expect(p.root.querySelector('#sugerencia')?.textContent).toContain('Canta unas notas');
    expect(p.button('Empezar de nuevo').hidden).toBe(true);
  });
});

describe('playNotes', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const fake = () => {
    const close = vi.fn(() => Promise.resolve());
    const synth = { noteOn: vi.fn(), noteOff: vi.fn() };
    const open = () => ({ ctx: { close } as unknown as AudioContext, resumed: Promise.resolve() });
    return { close, synth, open };
  };

  it('toca las notas en orden, avisa al acabar y cierra el contexto', () => {
    const { close, synth, open } = fake();
    const onEnd = vi.fn();
    playNotes([60, 62, 64], onEnd, open, () => synth);
    expect(synth.noteOn.mock.calls).toEqual([[60]]);
    vi.advanceTimersByTime(PREVIEW_STEP * 1000 * 3 + 5);
    expect(synth.noteOn.mock.calls).toEqual([[60], [62], [64]]);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('al parar no suenan mas notas y solo avisa una vez', () => {
    const { synth, open } = fake();
    const onEnd = vi.fn();
    const stop = playNotes([60, 62, 64], onEnd, open, () => synth);
    stop();
    stop();
    vi.runAllTimers();
    expect(synth.noteOn).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
});
