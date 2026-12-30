// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CalibrationResult } from '../src/calibration';
import { STEP_MS, mountSetup } from '../src/ui/setup';

function montar() {
  const host = document.createElement('div');
  const onCalibrated = vi.fn<(r: CalibrationResult) => void>();
  const setup = mountSetup(host, { active: () => true, onCalibrated });
  const estado = (): string => host.querySelector('#cal-estado')?.textContent ?? '';
  const calibrar = (): void => host.querySelector<HTMLButtonElement>('#cal-iniciar')?.click();
  const oir = (db: number, freq = 0): void => {
    for (let i = 0; i < 20; i++) setup.feed({ db, freq, clarity: freq ? 1 : 0 });
  };
  return { setup, estado, calibrar, oir, onCalibrated };
}

describe('calibracion en pausa', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('descarta lo que se oye en la pausa y repite entero el paso interrumpido', () => {
    const { setup, estado, calibrar, oir, onCalibrated } = montar();
    calibrar();
    vi.advanceTimersByTime(STEP_MS - 100);
    oir(-20);
    setup.setPaused(true);
    expect(estado()).toBe('Calibracion en pausa mientras suena la escala.');
    oir(-10, 587);
    vi.advanceTimersByTime(STEP_MS * 5);
    expect(onCalibrated).not.toHaveBeenCalled();

    setup.setPaused(false);
    expect(estado()).toMatch(/^Silencio/);
    oir(-60);
    vi.advanceTimersByTime(STEP_MS - 1);
    expect(estado()).toMatch(/^Silencio/);
    vi.advanceTimersByTime(1);
    oir(-20, 110);
    vi.advanceTimersByTime(STEP_MS);
    oir(-20, 440);
    vi.advanceTimersByTime(STEP_MS);
    // Umbral = -60 + 10; rango A2..A4 (45..69) con margen de 2 semitonos.
    expect(onCalibrated).toHaveBeenCalledExactlyOnceWith({ thresholdDb: -50, range: { low: 43, high: 71 } });
  });

  it('si se inicia durante la pausa espera a que termine', () => {
    const { setup, estado, calibrar } = montar();
    setup.setPaused(true);
    calibrar();
    vi.advanceTimersByTime(STEP_MS * 2);
    expect(estado()).toMatch(/en pausa/);
    setup.setPaused(false);
    expect(estado()).toMatch(/^Silencio/);
  });

  it('sin calibracion en curso la pausa no cambia el texto', () => {
    const { setup, estado } = montar();
    setup.setPaused(true);
    setup.setPaused(false);
    expect(estado()).toBe('');
  });
});
