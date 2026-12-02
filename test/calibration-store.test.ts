import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CALIBRATIONS_KEY,
  DEFAULT_DEVICE,
  MAX_CALIBRATED_DEVICES,
  calibrationFor,
  deviceOptionLabel,
  isCalibrated,
  loadCalibrations,
  rememberCalibration,
  sanitizeCalibrations,
  saveCalibrations,
  type CalibrationResult,
} from '../src/calibration';

const res = (thresholdDb: number, range: CalibrationResult['range'] = { low: 45, high: 72 }): CalibrationResult => ({ thresholdDb, range });

describe('calibraciones por dispositivo', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('guarda y recupera por deviceId sin mezclar dispositivos', () => {
    let s = rememberCalibration({}, 'mic-a', res(-40), 1000);
    s = rememberCalibration(s, 'mic-b', res(-30, null), 2000);
    expect(calibrationFor(s, 'mic-a')).toEqual({ thresholdDb: -40, range: { low: 45, high: 72 }, at: 1000 });
    expect(calibrationFor(s, 'mic-b')).toEqual({ thresholdDb: -30, range: null, at: 2000 });
    expect(calibrationFor(s, 'mic-c')).toBeNull();
    expect(isCalibrated(s, 'mic-a')).toBe(true);
    expect(isCalibrated(s, 'mic-c')).toBe(false);
  });

  it('recalibrar sustituye la entrada anterior', () => {
    let s = rememberCalibration({}, 'mic-a', res(-40), 1000);
    s = rememberCalibration(s, 'mic-a', res(-50), 3000);
    expect(Object.keys(s)).toEqual(['mic-a']);
    expect(calibrationFor(s, 'mic-a')?.thresholdDb).toBe(-50);
  });

  it('sin deviceId usa la entrada por defecto', () => {
    const s = rememberCalibration({}, undefined, res(-35), 1);
    expect(Object.keys(s)).toEqual([DEFAULT_DEVICE]);
    expect(calibrationFor(s, '')?.thresholdDb).toBe(-35);
    expect(calibrationFor(s, null)?.thresholdDb).toBe(-35);
  });

  it('no confunde claves heredadas de Object con dispositivos', () => {
    expect(calibrationFor({}, 'toString')).toBeNull();
    expect(calibrationFor({}, '__proto__')).toBeNull();
  });

  it('olvida el calibrado mas antiguo al superar el maximo', () => {
    let s = {};
    for (let i = 0; i <= MAX_CALIBRATED_DEVICES; i++) s = rememberCalibration(s, `mic-${i}`, res(-40), 100 + i);
    expect(Object.keys(s)).toHaveLength(MAX_CALIBRATED_DEVICES);
    expect(isCalibrated(s, 'mic-0')).toBe(false);
    expect(isCalibrated(s, `mic-${MAX_CALIBRATED_DEVICES}`)).toBe(true);
  });

  it('sanea datos corruptos', () => {
    expect(sanitizeCalibrations(null)).toEqual({});
    expect(sanitizeCalibrations([1, 2])).toEqual({});
    expect(sanitizeCalibrations('x')).toEqual({});
    const s = sanitizeCalibrations({
      ok: { thresholdDb: -90.4, range: { low: 40, high: 70 }, at: 5 },
      rangoMalo: { thresholdDb: -10, range: { low: 70, high: 40 }, at: 6 },
      rangoFuera: { thresholdDb: -30, range: { low: -1, high: 200 }, at: 7 },
      sinUmbral: { range: null, at: 8 },
      sinFecha: { thresholdDb: -30, range: null },
      nan: { thresholdDb: Number.NaN, range: null, at: 9 },
      texto: 'hola',
    });
    expect(Object.keys(s).sort()).toEqual(['ok', 'rangoFuera', 'rangoMalo']);
    expect(s.ok).toEqual({ thresholdDb: -60, range: { low: 40, high: 70 }, at: 5 });
    expect(s.rangoMalo).toEqual({ thresholdDb: -25, range: null, at: 6 });
    expect(s.rangoFuera?.range).toBeNull();
  });

  it('carga y guarda en localStorage, tolerando fallos', () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
    });
    expect(loadCalibrations()).toEqual({});
    const s = rememberCalibration({}, 'mic-a', res(-42), 10);
    saveCalibrations(s);
    expect(JSON.parse(mem.get(CALIBRATIONS_KEY) ?? '{}')).toEqual(s);
    expect(loadCalibrations()).toEqual(s);
    mem.set(CALIBRATIONS_KEY, '{roto');
    expect(loadCalibrations()).toEqual({});
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    });
    expect(loadCalibrations()).toEqual({});
    expect(() => saveCalibrations(s)).not.toThrow();
  });
});

describe('deviceOptionLabel', () => {
  it('marca solo los dispositivos calibrados', () => {
    expect(deviceOptionLabel('Micro USB', true)).toBe('Micro USB (calibrado)');
    expect(deviceOptionLabel('Micro USB', false)).toBe('Micro USB');
  });
});
