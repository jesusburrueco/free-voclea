import { describe, expect, it } from 'vitest';
import { CcMapper, DEFAULT_SMOOTHING, applyInputThreshold, MAX_SMOOTHING, envelopeToCc, sanitizeCcSettings, scaleToRange, timbreToCc, vowelsActive } from '../src/audio/cc';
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
    expect(s.envelope).toEqual({ on: true, controller: 127, channel: 1, outMin: 0, outMax: 127, smoothing: DEFAULT_SMOOTHING, inMin: 0, inMax: 127 });
    expect(s.timbre).toEqual({ on: false, controller: 74, channel: 1, outMin: 0, outMax: 127, smoothing: DEFAULT_SMOOTHING, inMin: 0, inMax: 127 });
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
  it('el umbral de entrada estira el tramo util y recorta fuera de el', () => {
    const r = { inMin: 32, inMax: 96 };
    expect(applyInputThreshold(0, r)).toBe(0);
    expect(applyInputThreshold(32, r)).toBe(0);
    expect(applyInputThreshold(64, r)).toBeCloseTo(63.5);
    expect(applyInputThreshold(96, r)).toBe(127);
    expect(applyInputThreshold(127, r)).toBe(127);
    expect(applyInputThreshold(50, { inMin: 0, inMax: 127 })).toBe(50);
  });
  it('sanea el umbral de entrada', () => {
    const s = sanitizeCcSettings({
      envelope: { inMin: -3, inMax: 400 } as never,
      timbre: { inMin: 90, inMax: 40 } as never,
    });
    expect([s.envelope.inMin, s.envelope.inMax]).toEqual([0, 127]);
    expect([s.timbre.inMin, s.timbre.inMax]).toEqual([0, 127]);
    const ok = sanitizeCcSettings({ envelope: { inMin: 20, inMax: 100 } as never });
    expect([ok.envelope.inMin, ok.envelope.inMax]).toEqual([20, 100]);
  });
  it('por debajo del umbral sale el minimo del rango y por encima el maximo', () => {
    const m = new CcMapper(1);
    // -30 dB = 64 de entrada; -20 dB = 95; -40 dB = 32.
    m.setConfig(
      sanitizeCcSettings({ envelope: { on: true, controller: 7, channel: 1, outMin: 10, outMax: 110, inMin: 40, inMax: 90 } as never }),
    );
    expect(m.update({ db: -40, centroidHz: 0, voiced: true })).toEqual([{ controller: 7, value: 10, channel: 1 }]);
    expect(m.update({ db: -20, centroidHz: 0, voiced: true })).toEqual([{ controller: 7, value: 110, channel: 1 }]);
    expect(m.update({ db: -30, centroidHz: 0, voiced: true })).toEqual([{ controller: 7, value: 58, channel: 1 }]);
  });
  it('expone el nivel de cada seguidor aunque este puenteado y sin enviar nada', () => {
    const m = new CcMapper(1);
    expect(m.levels()).toEqual({ envelope: 0, timbre: 0, aaa: 0, ooo: 0, eee: 0 });
    // Ambos puenteados: hay nivel pero ningun mensaje.
    expect(m.update({ db: -10, centroidHz: 4000, voiced: true })).toEqual([]);
    expect(m.levels()).toEqual({ envelope: 127, timbre: 127, aaa: 0, ooo: 0, eee: 0 });
    m.setConfig(sanitizeCcSettings({ envelope: { on: true, controller: 7, channel: 1, outMin: 10, outMax: 110, inMin: 40, inMax: 90 } as never }));
    // -30 dB = 64 de entrada; el medidor coincide con el valor enviado.
    expect(m.update({ db: -30, centroidHz: 300, voiced: true })).toEqual([{ controller: 7, value: 58, channel: 1 }]);
    expect(m.levels()).toEqual({ envelope: 58, timbre: 0, aaa: 0, ooo: 0, eee: 0 });
    // Al callar el medidor baja al minimo del rango.
    m.update({ db: -10, centroidHz: 4000, voiced: false });
    expect(m.levels()).toEqual({ envelope: 10, timbre: 0, aaa: 0, ooo: 0, eee: 0 });
  });
  it('el medidor sigue el suavizado y no comparte el objeto interno', () => {
    const m = new CcMapper();
    m.setConfig(sanitizeCcSettings({ envelope: { smoothing: 0.9 } as never }));
    m.update({ db: -10, centroidHz: 0, voiced: true });
    const a = m.levels();
    expect(a.envelope).toBe(13);
    m.update({ db: -10, centroidHz: 0, voiced: true });
    expect(a.envelope).toBe(13);
    expect(m.levels().envelope).toBeGreaterThan(13);
  });
  it('los niveles con un fixture de seno siguen la envolvente', () => {
    const m = new CcMapper(1);
    const x = sine(440, 0.1, 0.5);
    let sum = 0;
    for (const v of x) sum += v * v;
    const db = 20 * Math.log10(Math.sqrt(sum / x.length));
    m.update({ db, centroidHz: 0, voiced: true });
    expect(m.levels().envelope).toBe(envelopeToCc(db));
  });
  it('las rutas de vocal tienen CC 1, 2 y 4 por defecto y un perfil antiguo no cambia', () => {
    const old = sanitizeCcSettings({ envelope: { on: true, controller: 7 }, timbre: { on: true, outMin: 20 } });
    expect([old.envelope.on, old.envelope.controller, old.timbre.on, old.timbre.outMin]).toEqual([true, 7, true, 20]);
    expect([old.aaa.controller, old.ooo.controller, old.eee.controller]).toEqual([1, 2, 4]);
    for (const v of ['aaa', 'ooo', 'eee'] as const) expect(old[v]).toMatchObject({ on: false, channel: 1, outMin: 0, outMax: 127, inMin: 0, inMax: 127 });
    expect(vowelsActive(old)).toBe(false);
    const s = sanitizeCcSettings({ ooo: { on: true, controller: 500, channel: 3 } });
    expect(s.ooo).toMatchObject({ on: true, controller: 127, channel: 3 });
    expect(vowelsActive(s)).toBe(true);
    expect(sanitizeCcSettings(null).eee.controller).toBe(4);
  });
  it('manda el CC de cada vocal activa, con rango, y el minimo al callar', () => {
    const m = new CcMapper(1);
    m.setConfig(sanitizeCcSettings({ aaa: { on: true }, eee: { on: true, channel: 2, outMin: 10, outMax: 110 } }));
    const base = { db: -60, centroidHz: 0 };
    expect(m.update({ ...base, voiced: true, vowels: { aaa: 100, ooo: 50, eee: 127 } })).toEqual([
      { controller: 1, value: 100, channel: 1 },
      { controller: 4, value: 110, channel: 2 },
    ]);
    // ooo esta puenteado: se mide pero no se envia.
    expect(m.levels()).toEqual({ envelope: 0, timbre: 0, aaa: 100, ooo: 50, eee: 110 });
    expect(m.update({ ...base, voiced: false, vowels: { aaa: 100, ooo: 50, eee: 127 } })).toEqual([
      { controller: 1, value: 0, channel: 1 },
      { controller: 4, value: 10, channel: 2 },
    ]);
  });
  it('sin niveles de vocal en la trama los seguidores de vocal leen 0', () => {
    const m = new CcMapper(1);
    m.update({ db: -10, centroidHz: 0, voiced: true, vowels: { aaa: 90, ooo: 0, eee: 0 } });
    m.update({ db: -10, centroidHz: 0, voiced: true, vowels: null });
    expect(m.levels().aaa).toBe(0);
  });
});
