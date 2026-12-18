import { fft } from '../beat/fft';

/** Muestras que analiza el estimador de vocal (potencia de 2). */
export const VOWEL_LEN = 1024;

/** Seguidores de vocal (SPEC.md 5): abierta (aaa), cerrada posterior (ooo) y cerrada anterior (eee). */
export type Vowel = 'aaa' | 'ooo' | 'eee';
export const VOWELS: readonly Vowel[] = ['aaa', 'ooo', 'eee'];

/**
 * Bandas en Hz (decision propia): la zona baja recoge el F1 de vocales cerradas, la media el F1
 * de las abiertas y el F2 de las posteriores, la alta el F2 de las anteriores.
 */
const BANDS: readonly (readonly [number, number])[] = [
  [200, 550],
  [600, 1400],
  [1800, 3400],
];

const re = new Float32Array(VOWEL_LEN);
const im = new Float32Array(VOWEL_LEN);
const hann = new Float32Array(VOWEL_LEN);
for (let i = 0; i < VOWEL_LEN; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (VOWEL_LEN - 1));
const bandDb = new Float64Array(3);

/** Rasgos de la ultima trama: apertura (media sobre baja) y anterioridad (alta sobre el resto), en dB. */
export interface VowelFeatures {
  open: number;
  front: number;
}

/** Calcula los rasgos de las ultimas VOWEL_LEN muestras sin reservar memoria. Devuelve false si no hay senal. */
export function vowelFeatures(samples: Float32Array, rate: number, out: VowelFeatures): boolean {
  const offset = samples.length - VOWEL_LEN;
  if (offset < 0) return false;
  for (let i = 0; i < VOWEL_LEN; i++) {
    re[i] = (samples[offset + i] ?? 0) * (hann[i] ?? 0);
    im[i] = 0;
  }
  fft(re, im);
  const hzPerBin = rate / VOWEL_LEN;
  let total = 0;
  for (let b = 0; b < BANDS.length; b++) {
    const band = BANDS[b];
    if (!band) continue;
    const k0 = Math.max(1, Math.ceil(band[0] / hzPerBin));
    const k1 = Math.min(VOWEL_LEN / 2 - 1, Math.floor(band[1] / hzPerBin));
    let p = 0;
    for (let k = k0; k <= k1; k++) p += (re[k] ?? 0) ** 2 + (im[k] ?? 0) ** 2;
    total += p;
    bandDb[b] = 10 * Math.log10(p + 1e-12);
  }
  if (!(total > 1e-9)) return false;
  const low = bandDb[0] ?? 0;
  const mid = bandDb[1] ?? 0;
  const high = bandDb[2] ?? 0;
  out.open = mid - low;
  out.front = high - mid;
  return true;
}

/** Nivel 0..127 de cada seguidor de vocal. */
export type VowelLevels = Record<Vowel, number>;

/** Rampa lineal de lo..hi a 0..127, recortada y redondeada. */
function ramp(x: number, lo: number, hi: number): number {
  const t = (x - lo) / (hi - lo);
  return Math.round(Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0)) * 127);
}

/**
 * Rasgos a niveles (decision propia, ajustada con vocales sinteticas de 110 a 300 Hz):
 * aaa sube con la apertura, eee con la anterioridad y ooo cuando ambas son bajas.
 */
export function vowelLevelsFromFeatures(f: VowelFeatures, out: VowelLevels): VowelLevels {
  out.aaa = ramp(f.open, 0, 20);
  out.eee = ramp(f.front, -5, 15);
  out.ooo = ramp(-Math.max(f.open, f.front), -5, 5);
  return out;
}

const scratch: VowelFeatures = { open: 0, front: 0 };

/** Niveles de vocal de las ultimas VOWEL_LEN muestras; todo a 0 si no hay senal o faltan muestras. Sin reservas de memoria. */
export function analyzeVowels(samples: Float32Array, rate: number, out: VowelLevels): VowelLevels {
  if (!vowelFeatures(samples, rate, scratch)) {
    out.aaa = 0;
    out.ooo = 0;
    out.eee = 0;
    return out;
  }
  return vowelLevelsFromFeatures(scratch, out);
}
