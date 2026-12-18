import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VOWELS, VOWEL_LEN, analyzeVowels, vowelFeatures, vowelLevelsFromFeatures, type Vowel, type VowelLevels } from '../src/audio/vowel';
import { FIXTURE_RATE, VOWEL_FORMANTS, decodeWav, noise, vowel } from './fixtures/signals';

const wav = (name: string) => decodeWav(readFileSync(join(__dirname, 'fixtures', 'wav', name)));
const zero = (): VowelLevels => ({ aaa: 0, ooo: 0, eee: 0 });

describe('estimador de vocal', () => {
  for (const v of VOWELS) {
    it(`la fixture ${v} ilumina sobre todo su seguidor`, () => {
      const { rate, samples } = wav(`vowel-${v}.wav`);
      const out = analyzeVowels(samples, rate, zero());
      expect(out[v]).toBeGreaterThanOrEqual(100);
      for (const other of VOWELS) if (other !== v) expect(out[other]).toBeLessThanOrEqual(30);
    });
  }

  it('distingue las vocales con fundamentales de 110 a 300 Hz', () => {
    for (const f0 of [110, 150, 220, 300]) {
      for (const v of Object.keys(VOWEL_FORMANTS) as Vowel[]) {
        const out = analyzeVowels(vowel(VOWEL_FORMANTS[v], 0.05, f0), FIXTURE_RATE, zero());
        const best = VOWELS.reduce((a, b) => (out[b] > out[a] ? b : a));
        expect(best, `${v} a ${f0} Hz`).toBe(v);
      }
    }
  });

  it('silencio o muestras insuficientes dan 0 en los tres seguidores', () => {
    expect(analyzeVowels(new Float32Array(VOWEL_LEN), FIXTURE_RATE, { aaa: 9, ooo: 9, eee: 9 })).toEqual(zero());
    expect(analyzeVowels(new Float32Array(VOWEL_LEN - 1).fill(0.3), FIXTURE_RATE, { aaa: 9, ooo: 9, eee: 9 })).toEqual(zero());
  });

  it('usa solo las ultimas VOWEL_LEN muestras y reutiliza el objeto de salida', () => {
    const a = vowel(VOWEL_FORMANTS.aaa, 0.05);
    const e = vowel(VOWEL_FORMANTS.eee, 0.05);
    const joined = new Float32Array(a.length + e.length);
    joined.set(a);
    joined.set(e, a.length);
    const out = zero();
    expect(analyzeVowels(joined, FIXTURE_RATE, out)).toBe(out);
    expect(out).toEqual(analyzeVowels(e, FIXTURE_RATE, zero()));
  });

  it('es determinista con ruido y da niveles en 0..127', () => {
    const x = noise(0.05, 3);
    const a = analyzeVowels(x, FIXTURE_RATE, zero());
    expect(analyzeVowels(x, FIXTURE_RATE, zero())).toEqual(a);
    for (const v of VOWELS) {
      expect(Number.isInteger(a[v])).toBe(true);
      expect(a[v]).toBeGreaterThanOrEqual(0);
      expect(a[v]).toBeLessThanOrEqual(127);
    }
  });

  it('rasgos a niveles: rampas recortadas', () => {
    expect(vowelLevelsFromFeatures({ open: 30, front: -30 }, zero())).toEqual({ aaa: 127, ooo: 0, eee: 0 });
    expect(vowelLevelsFromFeatures({ open: -30, front: 30 }, zero())).toEqual({ aaa: 0, ooo: 0, eee: 127 });
    expect(vowelLevelsFromFeatures({ open: -10, front: -10 }, zero())).toEqual({ aaa: 0, ooo: 127, eee: 0 });
    expect(vowelLevelsFromFeatures({ open: 10, front: 5 }, zero())).toEqual({ aaa: 64, ooo: 0, eee: 64 });
    const f = { open: 0, front: 0 };
    expect(vowelFeatures(new Float32Array(10), FIXTURE_RATE, f)).toBe(false);
  });
});
