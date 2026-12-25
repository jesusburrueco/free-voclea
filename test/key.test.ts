import { describe, expect, it } from 'vitest';
import { KeyHistogram, MIN_SCALE_FIT, scalePreview, suggestKey, suggestScales } from '../src/key';
import { nearestNote } from '../src/notes';
import { SCALES } from '../src/scales';

const hist = (notes: number[]): number[] => {
  const w = new Array<number>(12).fill(0);
  for (const n of notes) w[n % 12] = (w[n % 12] ?? 0) + 1;
  return w;
};

describe('suggestKey', () => {
  it('sin notas no sugiere nada', () => {
    expect(suggestKey(new Array<number>(12).fill(0))).toBeNull();
  });
  it('detecta Re mayor', () => {
    const k = suggestKey(hist([62, 64, 66, 67, 69, 71, 73, 74, 62, 62]));
    expect(k).toMatchObject({ tonic: 2, scaleId: 'major', fit: 1 });
  });
  it('detecta La menor con la tonica dominante', () => {
    const k = suggestKey(hist([69, 69, 69, 72, 76, 71, 74, 77, 79]));
    expect(k).toMatchObject({ tonic: 9, scaleId: 'minor' });
  });
});

describe('nearestNote', () => {
  it('A4 exacto', () => {
    expect(nearestNote(440)).toEqual({ note: 69, cents: 0 });
  });
  it('20 cents por encima', () => {
    const r = nearestNote(440 * 2 ** (20 / 1200));
    expect(r.note).toBe(69);
    expect(r.cents).toBeCloseTo(20, 6);
  });
});

describe('suggestScales', () => {
  it('sin notas devuelve una lista vacia', () => {
    expect(suggestScales(new Array<number>(12).fill(0))).toEqual([]);
  });
  it('pone primero la escala cantada, para cada escala y cada tonica', () => {
    for (const scale of SCALES.filter((s) => s.id !== 'chromatic')) {
      for (let tonic = 0; tonic < 12; tonic++) {
        // Escala completa con la tonica repetida, como al cantar volviendo a casa.
        const w = hist([tonic, tonic, ...scale.intervals.map((i) => tonic + i)]);
        expect(suggestScales(w)[0], `${scale.id} ${tonic}`).toEqual({ tonic, scaleId: scale.id, fit: 1 });
      }
    }
  });
  it('sin tonica dominante, a igualdad ganan la mayor y su relativa menor', () => {
    const top = suggestScales(hist([60, 62, 64, 65, 67, 69, 71]));
    expect(top.slice(0, 2)).toEqual([
      { tonic: 0, scaleId: 'major', fit: 1 },
      { tonic: 9, scaleId: 'minor', fit: 1 },
    ]);
  });
  it('una nota de paso breve no cambia la primera sugerencia', () => {
    const w = hist([60, 60, 62, 64, 65, 67, 69, 71]);
    w[6] = 0.1;
    const first = suggestScales(w)[0];
    expect(first).toMatchObject({ tonic: 0, scaleId: 'major' });
    expect(first?.fit).toBeCloseTo(8 / 8.1, 6);
  });
  it('respeta el limite, no repite y no propone la cromatica', () => {
    const all = suggestScales(hist([60, 64, 67]), 1000);
    expect(new Set(all.map((s) => `${s.tonic}-${s.scaleId}`)).size).toBe(all.length);
    expect(all.some((s) => s.scaleId === 'chromatic')).toBe(false);
    expect(suggestScales(hist([60, 64, 67]))).toEqual(all.slice(0, 5));
  });
  it('descarta las escalas por debajo del ajuste minimo', () => {
    expect(suggestScales(new Array<number>(12).fill(1))).toEqual([]);
    for (const s of suggestScales(hist([60, 61, 64, 67, 69]), 1000)) expect(s.fit).toBeGreaterThanOrEqual(MIN_SCALE_FIT - 1e-9);
  });
});

describe('scalePreview', () => {
  it('sube desde la tonica hasta la octava', () => {
    expect(scalePreview(2, 'major')).toEqual([62, 64, 66, 67, 69, 71, 73, 74]);
    expect(scalePreview(9, 'minor-pentatonic')).toEqual([69, 72, 74, 76, 79, 81]);
  });
});

describe('KeyHistogram', () => {
  it('pondera por duracion y no por numero de notas', () => {
    const h = new KeyHistogram();
    h.noteOn(60, 0);
    h.noteOff(2);
    h.noteOn(74, 2.5);
    h.noteOff(2.75);
    h.noteOn(62, 3);
    h.noteOff(3.25);
    const w = h.weights();
    expect(w[0]).toBeCloseTo(2, 6);
    expect(w[2]).toBeCloseTo(0.5, 6);
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(2.5, 6);
  });
  it('una nota nueva cierra la anterior y un note off suelto no suma', () => {
    const h = new KeyHistogram();
    h.noteOff(1);
    h.noteOn(60, 1);
    h.noteOn(64, 1.5);
    h.noteOff(2.5);
    h.noteOff(9);
    expect(h.weights()[0]).toBeCloseTo(0.5, 6);
    expect(h.weights()[4]).toBeCloseTo(1, 6);
  });
  it('reset olvida lo cantado y la nota abierta', () => {
    const h = new KeyHistogram();
    h.noteOn(60, 0);
    h.noteOff(1);
    h.noteOn(62, 1);
    h.reset();
    h.noteOff(5);
    expect(h.weights()).toEqual(new Array<number>(12).fill(0));
  });
});
