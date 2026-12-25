import { SCALES, getScale } from './scales';

export interface KeySuggestion {
  tonic: number;
  scaleId: 'major' | 'minor';
  /** 0..1: fraccion del peso de notas que cae dentro de la escala. */
  fit: number;
}

/** Sugiere tonalidad (mayor o menor natural) a partir de notas cantadas. `weights[pc]` es el peso de cada clase de altura. */
export function suggestKey(weights: readonly number[]): KeySuggestion | null {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  let best: KeySuggestion | null = null;
  let bestScore = -Infinity;
  for (const scaleId of ['major', 'minor'] as const) {
    const scale = getScale(scaleId);
    for (let tonic = 0; tonic < 12; tonic++) {
      let inside = 0;
      for (const i of scale.intervals) inside += weights[(tonic + i) % 12] ?? 0;
      // A igualdad de ajuste gana la tonica con mas peso (la nota mas cantada suele ser la tonica).
      const score = inside / total + 0.01 * ((weights[tonic] ?? 0) / total);
      if (score > bestScore) {
        bestScore = score;
        best = { tonic, scaleId, fit: inside / total };
      }
    }
  }
  return best;
}

export interface ScaleSuggestion {
  tonic: number;
  scaleId: string;
  /** 0..1: fraccion del peso de notas que cae dentro de la escala. */
  fit: number;
}

/** Por debajo de este ajuste una escala no se considera compatible. */
export const MIN_SCALE_FIT = 0.8;
/** Peso relativo minimo para dar por cantada una clase de altura (descarta notas de paso). */
const SUNG_MIN = 0.03;

/**
 * Escalas compatibles con lo cantado, de mejor a peor (sin la cromatica, que siempre encaja).
 * Manda el ajuste; despues puntuan los grados de la escala que se han cantado y el peso de la
 * tonica, y a igualdad ganan mayor y menor natural por ser las mas habituales.
 */
export function suggestScales(weights: readonly number[], limit = 5): ScaleSuggestion[] {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return [];
  const found: (ScaleSuggestion & { score: number })[] = [];
  for (const { id, intervals } of SCALES) {
    if (id === 'chromatic') continue;
    const common = id === 'major' || id === 'minor' ? 0.01 : 0;
    for (let tonic = 0; tonic < 12; tonic++) {
      let inside = 0;
      let sung = 0;
      for (const i of intervals) {
        const w = weights[(tonic + i) % 12] ?? 0;
        inside += w;
        if (w >= SUNG_MIN * total) sung++;
      }
      const fit = Math.min(1, inside / total);
      // Tolerancia para que el redondeo de la suma no descarte un ajuste exacto en el limite.
      if (fit < MIN_SCALE_FIT - 1e-9) continue;
      const score = fit + 0.1 * (sung / intervals.length) + 0.1 * ((weights[tonic] ?? 0) / total) + common;
      found.push({ tonic, scaleId: id, fit, score });
    }
  }
  return found
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ tonic, scaleId, fit }) => ({ tonic, scaleId, fit }));
}

/** Notas MIDI para oir una escala: ascendente desde la tonica (C4..B4) hasta su octava. */
export function scalePreview(tonic: number, scaleId: string): number[] {
  const root = 60 + tonic;
  return [...getScale(scaleId).intervals.map((i) => root + i), root + 12];
}

/** Histograma de clases de altura ponderado por la duracion de cada nota (tiempos en segundos). */
export class KeyHistogram {
  private readonly acc = new Array<number>(12).fill(0);
  private held: { pc: number; start: number } | null = null;

  /** Empieza una nota; si habia otra sonando, la cierra (la voz es monofonica). */
  noteOn(note: number, time: number): void {
    this.noteOff(time);
    this.held = { pc: ((Math.round(note) % 12) + 12) % 12, start: time };
  }

  noteOff(time: number): void {
    if (!this.held) return;
    const { pc, start } = this.held;
    this.acc[pc] = (this.acc[pc] ?? 0) + Math.max(0, time - start);
    this.held = null;
  }

  /** Segundos cantados por clase de altura (0..11), solo con las notas ya cerradas. */
  weights(): number[] {
    return [...this.acc];
  }

  reset(): void {
    this.acc.fill(0);
    this.held = null;
  }
}
