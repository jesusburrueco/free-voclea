import { describe, expect, it } from 'vitest';
import { CcMapper, DEFAULT_SMOOTHING, MAX_SMOOTHING, envelopeToCc, sanitizeCcSettings, scaleToRange, timbreToCc } from '../src/audio/cc';
import { FEATURE_LEN, spectralCentroidHz } from '../src/beat/features';
import { sine } from './fixtures/signals';

describe('CC', () => {
  it('mapea nivel y timbre a 0..127', () => {
    expect(envelopeToCc(-60)).toBe(0);
    expect(envelopeToCc(-10)).toBe(127);
    expect(envelopeToCc(-30)).toBe(64);
    expect(timbreToCc(0)).toBe(0);
    expect(timbreToCc(300)).toBe(0);
    expect(timbreToCc(4000)).toBe(127);
    expect(timbreToCc(20000)).toBe(127);
  });
  it('sanea ajustes', () => {
    const s = sanitizeCcSettings({ envelope: { on: true, controller: 999, channel: 0 } });
    expect(s.envelope).toEqual({ on: true, controller: 127, channel: 1, outMin: 0, outMax: 127, smoothing: DEFAULT_SMOOTHING });
    expect(s.timbre).toEqual({ on: false, controller: 74, channel: 1, outMin: 0, outMax: 127, smoothing: DEFAULT_SMOOTHING });
  });
  it('no manda nada si esta desactivado', () => {
    expect(new CcMapper().update({ db: -20, centroidHz: 1000, voiced: true })).toEqual([]);
  });
  it('suaviza, evita repetidos y manda un 0 al callar', () => {
    const m = new CcMapper(1);
    m.setConfig(sanitizeCcSettings({ envelope: { on: true, controller: 7, channel: 3 } as never }));
    const a = m.update({ db: -10, centroidHz: 0, voiced: true });
    expect(a).toEqual([{ controller: 7, value: 127, channel: 3 }]);
    expect(m.update({ db: -10, centroidHz: 0, voiced: true })).toEqual([]);
    expect(m.update({ db: -10, centroidHz: 0, voiced: false })).toEqual([{ controller: 7, value: 0, channel: 3 }]);
    expect(m.update({ db: -10, centroidHz: 0, voiced: false })).toEqual([]);
  });
  it('el centroide crece con la frecuencia', () => {
    const low = spectralCentroidHz(sine(300, 0.1, 0.5, 44100).slice(0, FEATURE_LEN), 44100);
    const high = spectralCentroidHz(sine(3000, 0.1, 0.5, 44100).slice(0, FEATURE_LEN), 44100);
    expect(low).toBeGreaterThan(200);
    expect(low).toBeLessThan(450);
    expect(high).toBeGreaterThan(2500);
    expect(spectralCentroidHz(new Float32Array(FEATURE_LEN), 44100)).toBe(0);
  });
  it('sanea rango de salida y suavizado', () => {
    const s = sanitizeCcSettings({
      envelope: { outMin: -5, outMax: 300.4, smoothing: 2 } as never,
      timbre: { outMin: 100, outMax: 20, smoothing: Number.NaN } as never,
    });
    expect([s.envelope.outMin, s.envelope.outMax, s.envelope.smoothing]).toEqual([0, 127, MAX_SMOOTHING]);
    expect([s.timbre.outMin, s.timbre.outMax, s.timbre.smoothing]).toEqual([100, 20, DEFAULT_SMOOTHING]);
    expect(sanitizeCcSettings({ envelope: { smoothing: -1 } as never }).envelope.smoothing).toBe(0);
  });
  it('escala al rango de salida, tambien invertido', () => {
    expect(scaleToRange(0, { outMin: 20, outMax: 100 })).toBe(20);
    expect(scaleToRange(127, { outMin: 20, outMax: 100 })).toBe(100);
    expect(scaleToRange(64, { outMin: 20, outMax: 100 })).toBe(60);
    expect(scaleToRange(127, { outMin: 127, outMax: 0 })).toBe(0);
    expect(scaleToRange(0, { outMin: 127, outMax: 0 })).toBe(127);
    expect(scaleToRange(500, { outMin: 0, outMax: 127 })).toBe(127);
  });
  it('manda el rango de salida y el minimo al callar', () => {
    const m = new CcMapper(1);
    m.setConfig(sanitizeCcSettings({ envelope: { on: true, controller: 7, channel: 1, outMin: 30, outMax: 90 } as never }));
    expect(m.update({ db: -10, centroidHz: 0, voiced: true })).toEqual([{ controller: 7, value: 90, channel: 1 }]);
    expect(m.update({ db: -60, centroidHz: 0, voiced: true })).toEqual([{ controller: 7, value: 30, channel: 1 }]);
    expect(m.update({ db: -10, centroidHz: 0, voiced: true })).toEqual([{ controller: 7, value: 90, channel: 1 }]);
    expect(m.update({ db: -10, centroidHz: 0, voiced: false })).toEqual([{ controller: 7, value: 30, channel: 1 }]);
  });
  it('el suavizado de la ruta marca la velocidad de respuesta', () => {
    const steps = (smoothing: number): number[] => {
      const m = new CcMapper();
      m.setConfig(sanitizeCcSettings({ envelope: { on: true, controller: 1, channel: 1, smoothing } as never }));
      return [0, 1, 2].map(() => m.update({ db: -10, centroidHz: 0, voiced: true })[0]?.value ?? -1);
    };
    expect(steps(0)).toEqual([127, -1, -1]);
    const def = steps(DEFAULT_SMOOTHING);
    expect(def[0]).toBe(51);
    const slow = steps(0.9);
    expect(slow[0]).toBe(13);
    expect(slow[2] ?? 0).toBeLessThan(def[2] ?? 0);
  });
});
