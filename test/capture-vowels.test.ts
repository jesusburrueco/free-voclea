import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Level } from '../src/audio/level';
import { VOWELS } from '../src/audio/vowel';
import { FIXTURE_RATE, decodeWav } from './fixtures/signals';

interface Processor {
  port: { onmessage: ((e: { data: unknown }) => void) | null };
  process(inputs: Float32Array[][]): boolean;
}

const posted: Level[] = [];
let Ctor: new () => Processor;

// Carga el worklet real con los globales de AudioWorkletGlobalScope simulados.
beforeAll(async () => {
  vi.stubGlobal('sampleRate', FIXTURE_RATE);
  vi.stubGlobal(
    'AudioWorkletProcessor',
    class {
      port = { onmessage: null, postMessage: (m: unknown) => void posted.push(structuredClone(m) as Level) };
    },
  );
  vi.stubGlobal('registerProcessor', (_name: string, c: new () => Processor) => {
    Ctor = c;
  });
  await import('../src/audio/capture-processor');
});
afterAll(() => vi.unstubAllGlobals());

/** Pasa la senal por un procesador nuevo en bloques de 128 y devuelve los informes de nivel. */
function run(samples: Float32Array, vowelsOn: boolean): Level[] {
  posted.length = 0;
  const p = new Ctor();
  if (vowelsOn) p.port.onmessage?.({ data: { type: 'vowels', value: true } });
  for (let i = 0; i + 128 <= samples.length; i += 128) p.process([[samples.subarray(i, i + 128)]]);
  return posted.filter((m) => !('kind' in m));
}

describe('niveles de vocal en el worklet', () => {
  for (const v of VOWELS) {
    it(`con los seguidores activos, la fixture ${v} informa sobre todo de su vocal`, () => {
      const { samples } = decodeWav(readFileSync(join(__dirname, 'fixtures', 'wav', `vowel-${v}.wav`)));
      const last = run(samples, true).at(-1)?.vowels;
      expect(last?.[v]).toBeGreaterThanOrEqual(100);
      for (const other of VOWELS) if (other !== v) expect(last?.[other]).toBeLessThanOrEqual(30);
    });
  }

  it('sin seguidores de vocal activos o en silencio no hay niveles', () => {
    const { samples } = decodeWav(readFileSync(join(__dirname, 'fixtures', 'wav', 'vowel-aaa.wav')));
    const off = run(samples, false);
    expect(off.length).toBeGreaterThan(0);
    expect(off.every((m) => m.vowels === null)).toBe(true);
    const quiet = run(new Float32Array(FIXTURE_RATE / 5), true);
    expect(quiet.length).toBeGreaterThan(0);
    expect(quiet.every((m) => m.vowels === null)).toBe(true);
  });
});
