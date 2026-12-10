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

  it('recupera lo guardado al montar de nuevo', () => {
    setup().set('cc-tim-max', '64');
    const { input } = setup();
    expect(input('cc-tim-max').value).toBe('64');
  });
});
