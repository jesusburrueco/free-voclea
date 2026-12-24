// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mountOutputPanel, type PanelState } from '../src/ui/output-panel';

function setup() {
  const hosts = { quick: document.createElement('div'), melodia: document.createElement('div'), acordes: document.createElement('div'), cc: document.createElement('div') };
  document.body.replaceChildren(...Object.values(hosts));
  const onChange = vi.fn<(s: PanelState) => void>();
  const panel = mountOutputPanel(hosts, onChange);
  const meter = (id: string): HTMLElement => document.querySelector<HTMLElement>(`#${id}`) as HTMLElement;
  return { panel, meter, onChange };
}

describe('panel de CC: medidores de los seguidores', () => {
  beforeEach(() => localStorage.clear());

  it('arranca a 0 y pinta el nivel de cada seguidor, limitado a 0..127', () => {
    const { panel, meter } = setup();
    expect(meter('cc-env-nivel').getAttribute('role')).toBe('meter');
    expect(meter('cc-env-nivel').getAttribute('aria-valuenow')).toBe('0');
    panel.setCcLevels({ envelope: 63.6, timbre: 300 });
    expect(meter('cc-env-nivel').getAttribute('aria-valuenow')).toBe('64');
    expect(meter('cc-tim-nivel').getAttribute('aria-valuenow')).toBe('127');
    expect((meter('cc-tim-nivel').firstElementChild as HTMLElement).style.transform).toBe('scaleX(1)');
    panel.setCcLevels({ envelope: Number.NaN, timbre: -5 });
    expect(meter('cc-env-nivel').getAttribute('aria-valuenow')).toBe('0');
    expect((meter('cc-tim-nivel').firstElementChild as HTMLElement).style.transform).toBe('scaleX(0)');
  });

  it('pulsar el medidor activa o puentea su seguidor y se guarda en el perfil', () => {
    const { panel, meter, onChange } = setup();
    expect(panel.state().cc.envelope.on).toBe(false);
    meter('cc-env-nivel').click();
    expect(panel.state().cc.envelope.on).toBe(true);
    expect(panel.state().cc.timbre.on).toBe(false);
    expect(onChange).toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('salida') ?? '{}').cc.envelope.on).toBe(true);
    meter('cc-env-nivel').click();
    expect(panel.state().cc.envelope.on).toBe(false);
  });

  it('el nivel no cambia los ajustes ni avisa de cambios', () => {
    const { panel, onChange } = setup();
    panel.setCcLevels({ envelope: 90, timbre: 40 });
    expect(onChange).not.toHaveBeenCalled();
    expect(panel.state().cc.envelope.on).toBe(false);
  });

  it('los seguidores de vocal tienen medidor y ajustes propios que se guardan', () => {
    const { panel, meter } = setup();
    panel.setCcLevels({ aaa: 10, ooo: 64, eee: 127 });
    expect(['aaa', 'ooo', 'eee'].map((v) => meter(`cc-${v}-nivel`).getAttribute('aria-valuenow'))).toEqual(['10', '64', '127']);
    expect(['aaa', 'ooo', 'eee'].map((v) => (meter(`cc-${v}-cc`) as HTMLInputElement).value)).toEqual(['1', '2', '4']);
    meter('cc-ooo-nivel').click();
    const cc = meter('cc-ooo-cc') as HTMLInputElement;
    cc.value = '21';
    cc.dispatchEvent(new Event('change', { bubbles: true }));
    expect(panel.state().cc.ooo).toMatchObject({ on: true, controller: 21 });
    expect(panel.state().cc.aaa.on).toBe(false);
    expect(panel.state().cc.eee.on).toBe(false);
    expect(JSON.parse(localStorage.getItem('salida') ?? '{}').cc.ooo).toMatchObject({ on: true, controller: 21 });
  });

  it('cambiar un control conserva las rutas de vocal guardadas', () => {
    localStorage.setItem('salida', JSON.stringify({ cc: { aaa: { on: true, controller: 20, channel: 5 } } }));
    const { panel, meter } = setup();
    meter('cc-env-nivel').click();
    expect(panel.state().cc.aaa).toMatchObject({ on: true, controller: 20, channel: 5 });
    expect(JSON.parse(localStorage.getItem('salida') ?? '{}').cc.aaa).toMatchObject({ on: true, controller: 20, channel: 5 });
  });
});
