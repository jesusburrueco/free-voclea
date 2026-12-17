// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mountOutputPanel, type PanelState } from '../src/ui/output-panel';

function setup() {
  const hosts = { quick: document.createElement('div'), melodia: document.createElement('div'), acordes: document.createElement('div'), cc: document.createElement('div') };
  document.body.replaceChildren(...Object.values(hosts));
  const panel = mountOutputPanel(hosts, vi.fn<(s: PanelState) => void>());
  const input = (id: string): HTMLInputElement => document.querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
  const set = (id: string, v: string): void => {
    input(id).value = v;
    input(id).dispatchEvent(new Event('change', { bubbles: true }));
  };
  return { panel, input, set };
}

describe('panel de melodia y acordes: campos numericos vacios', () => {
  beforeEach(() => localStorage.clear());

  it('un canal vacio conserva el canal anterior y no pasa a 1', () => {
    const { panel, set, input } = setup();
    set('o-canal-mel', '5');
    set('o-canal-mel', '');
    set('o-canal-ac', '');
    expect(panel.state().output.melodyChannel).toBe(5);
    expect(panel.state().output.chordChannel).toBe(2);
    expect(input('o-canal-mel').value).toBe('5');
  });

  it('un rango vacio conserva el anterior y no recorta las notas', () => {
    const { panel, set, input } = setup();
    set('o-min', '40');
    set('o-max', '90');
    set('o-max', '');
    set('o-min', '');
    expect(panel.state().output).toMatchObject({ rangeLow: 40, rangeHigh: 90 });
    expect(input('o-max').value).toBe('90');
  });

  it('octava, transposicion y octavas del bajo vacias conservan el valor anterior', () => {
    const { panel, set } = setup();
    set('o-octava', '2');
    set('o-transp', '-5');
    set('o-octacordes', '0');
    set('o-bajo-oct', '3');
    for (const id of ['o-octava', 'o-transp', 'o-octacordes', 'o-bajo-oct']) set(id, '');
    const o = panel.state().output;
    expect(o).toMatchObject({ octave: 2, transpose: -5, chordOctave: 0 });
    expect(o.chord.bassOctaves).toBe(3);
  });

  it('un valor valido sigue aplicandose y limitandose', () => {
    const { panel, set, input } = setup();
    set('o-canal-ac', '30');
    expect(panel.state().output.chordChannel).toBe(16);
    expect(input('o-canal-ac').value).toBe('16');
    set('o-transp', '0');
    expect(panel.state().output.transpose).toBe(0);
  });

  it('el valor conservado se guarda y se recupera al montar de nuevo', () => {
    const a = setup();
    a.set('o-canal-mel', '7');
    a.set('o-canal-mel', '');
    const stored = JSON.parse(localStorage.getItem('salida') ?? '{}') as { output: PanelState['output'] };
    expect(stored.output.melodyChannel).toBe(7);
    expect(setup().input('o-canal-mel').value).toBe('7');
  });
});
