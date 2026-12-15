// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mountOutputPanel, type PanelState } from '../src/ui/output-panel';

function setup() {
  const hosts = { quick: document.createElement('div'), melodia: document.createElement('div'), acordes: document.createElement('div'), cc: document.createElement('div') };
  document.body.replaceChildren(...Object.values(hosts));
  const onChange = vi.fn<(s: PanelState) => void>();
  const panel = mountOutputPanel(hosts, onChange);
  const input = (id: string): HTMLInputElement => document.querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
  const set = (id: string, v: string): void => {
    input(id).value = v;
    input(id).dispatchEvent(new Event('change', { bubbles: true }));
  };
  return { panel, input, set, onChange };
}

describe('panel de CC: rango de salida y suavizado', () => {
  beforeEach(() => localStorage.clear());

  it('muestra los valores por defecto (0..127, suavizado 60 %)', () => {
    const { input } = setup();
    expect(input('cc-env-min').value).toBe('0');
    expect(input('cc-env-max').value).toBe('127');
    expect(input('cc-env-suave').value).toBe('60');
    expect(input('cc-tim-suave').value).toBe('60');
  });

  it('lee rango invertido y suavizado por seguidor, los limita y los guarda', () => {
    const { panel, set, input, onChange } = setup();
    set('cc-env-min', '100');
    set('cc-env-max', '20');
    set('cc-tim-suave', '200');
    const cc = panel.state().cc;
    expect(cc.envelope.outMin).toBe(100);
    expect(cc.envelope.outMax).toBe(20);
    expect(cc.timbre.smoothing).toBeCloseTo(0.95);
    expect(input('cc-tim-suave').value).toBe('95');
    expect(cc.envelope.smoothing).toBeCloseTo(0.6);
    expect(onChange).toHaveBeenCalled();
    const stored = JSON.parse(localStorage.getItem('salida') ?? '{}') as { cc: PanelState['cc'] };
    expect(stored.cc.envelope.outMin).toBe(100);
    expect(stored.cc.timbre.smoothing).toBeCloseTo(0.95);
  });

  it('un campo vacio conserva el valor anterior y no invierte el control', () => {
    const { panel, set, input } = setup();
    set('cc-env-max', '90');
    set('cc-env-max', '');
    set('cc-tim-suave', '');
    set('cc-tim-cc', '');
    const cc = panel.state().cc;
    expect(cc.envelope.outMax).toBe(90);
    expect(input('cc-env-max').value).toBe('90');
    expect(cc.timbre.smoothing).toBeCloseTo(0.6);
    expect(cc.timbre.controller).toBe(74);
  });

  it('recupera lo guardado al montar de nuevo', () => {
    setup().set('cc-tim-max', '64');
    const { input } = setup();
    expect(input('cc-tim-max').value).toBe('64');
  });
});

describe('panel de CC: umbral de entrada', () => {
  beforeEach(() => localStorage.clear());

  it('muestra 0..127 por defecto y lee el umbral por seguidor', () => {
    const { panel, set, input } = setup();
    expect(input('cc-env-inmin').value).toBe('0');
    expect(input('cc-tim-inmax').value).toBe('127');
    set('cc-env-inmin', '30');
    set('cc-tim-inmax', '90');
    const cc = panel.state().cc;
    expect(cc.envelope).toMatchObject({ inMin: 30, inMax: 127 });
    expect(cc.timbre).toMatchObject({ inMin: 0, inMax: 90 });
    const stored = JSON.parse(localStorage.getItem('salida') ?? '{}') as { cc: PanelState['cc'] };
    expect(stored.cc.envelope.inMin).toBe(30);
    expect(stored.cc.timbre.inMax).toBe(90);
  });

  it('un umbral invertido o vacio conserva el anterior y limita fuera de 0..127', () => {
    const { panel, set, input } = setup();
    set('cc-env-inmin', '40');
    set('cc-env-inmax', '20');
    expect(panel.state().cc.envelope).toMatchObject({ inMin: 40, inMax: 127 });
    expect(input('cc-env-inmax').value).toBe('127');
    set('cc-env-inmin', '500');
    expect(panel.state().cc.envelope).toMatchObject({ inMin: 40, inMax: 127 });
    expect(input('cc-env-inmin').value).toBe('40');
    set('cc-env-inmax', '300');
    expect(panel.state().cc.envelope.inMax).toBe(127);
  });

  it('cambiar otro control no pierde el umbral', () => {
    setup().set('cc-tim-inmin', '50');
    const { panel, set, input } = setup();
    expect(input('cc-tim-inmin').value).toBe('50');
    set('cc-tim-cc', '20');
    expect(panel.state().cc.timbre).toMatchObject({ controller: 20, inMin: 50, inMax: 127 });
  });
});
