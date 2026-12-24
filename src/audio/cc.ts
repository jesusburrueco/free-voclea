import type { Vowel, VowelLevels } from './vowel';

export interface CcRoute {
  on: boolean;
  controller: number;
  channel: number;
  /** Rango de salida (SPEC.md 5): valor CC con la entrada al minimo y al maximo. Si min > max el control se invierte. */
  outMin: number;
  outMax: number;
  /** Suavizado 0..MAX_SMOOTHING: 0 sigue la voz al instante, mas alto responde mas lento. */
  smoothing: number;
  /** Umbral de entrada (SPEC.md 5) en la escala 0..127 del seguidor: bajo inMin sale el minimo, sobre inMax el maximo. inMin < inMax. */
  inMin: number;
  inMax: number;
}

/** Suavizado maximo; por encima el control apenas se moveria. */
export const MAX_SMOOTHING = 0.95;
/** Suavizado por defecto (equivale al coeficiente fijo 0.4 de antes). */
export const DEFAULT_SMOOTHING = 0.6;

export interface CcSettings {
  /** Volumen de la voz (envolvente). */
  envelope: CcRoute;
  /** Brillo del timbre (centroide espectral: vocales cerradas a abiertas). */
  timbre: CcRoute;
  /** Seguidores de vocal (SPEC.md 5): abierta, cerrada posterior y cerrada anterior. */
  aaa: CcRoute;
  ooo: CcRoute;
  eee: CcRoute;
}

/** Seguidores de vocal. La lista va aqui para no cargar el estimador (FFT) en el hilo principal. */
export const VOWEL_FOLLOWERS: readonly Vowel[] = ['aaa', 'ooo', 'eee'];

const vowelRoute = (controller: number): CcRoute => ({
  on: false,
  controller,
  channel: 1,
  outMin: 0,
  outMax: 127,
  smoothing: DEFAULT_SMOOTHING,
  inMin: 0,
  inMax: 127,
});

export const defaultCcSettings: CcSettings = {
  envelope: { on: false, controller: 11, channel: 1, outMin: 0, outMax: 127, smoothing: DEFAULT_SMOOTHING, inMin: 0, inMax: 127 },
  timbre: { on: false, controller: 74, channel: 1, outMin: 0, outMax: 127, smoothing: DEFAULT_SMOOTHING, inMin: 0, inMax: 127 },
  aaa: vowelRoute(1),
  ooo: vowelRoute(2),
  eee: vowelRoute(4),
};

export interface CcMessage {
  controller: number;
  value: number;
  channel: number;
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, Math.round(Number.isFinite(v) ? v : lo)));

function clampSmoothing(v: unknown, d: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return d;
  return Math.min(MAX_SMOOTHING, Math.max(0, v));
}

/** Lleva un valor 0..127 al rango de salida de la ruta (redondeado). */
export function scaleToRange(value: number, route: Pick<CcRoute, 'outMin' | 'outMax'>): number {
  const t = clamp(value, 0, 127) / 127;
  return clamp(route.outMin + t * (route.outMax - route.outMin), 0, 127);
}

/** Estira la entrada 0..127 para que inMin de 0 e inMax de 127, recortando fuera de ese tramo. */
export function applyInputThreshold(value: number, route: Pick<CcRoute, 'inMin' | 'inMax'>): number {
  if (!(route.inMax > route.inMin)) return Math.min(127, Math.max(0, value));
  const t = (value - route.inMin) / (route.inMax - route.inMin);
  return Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0)) * 127;
}

export function sanitizeCcSettings(
  raw: { [K in CcFollower]?: Partial<CcRoute> } | null | undefined,
): CcSettings {
  const route = (r: Partial<CcRoute> | undefined, d: CcRoute): CcRoute => {
    let inMin = clamp(r?.inMin ?? d.inMin, 0, 127);
    let inMax = clamp(r?.inMax ?? d.inMax, 0, 127);
    // Un umbral vacio o invertido no tiene sentido: se vuelve al de por defecto.
    if (inMax <= inMin) [inMin, inMax] = [d.inMin, d.inMax];
    return {
      on: r?.on === true,
      controller: clamp(r?.controller ?? d.controller, 0, 127),
      channel: clamp(r?.channel ?? d.channel, 1, 16),
      outMin: clamp(r?.outMin ?? d.outMin, 0, 127),
      outMax: clamp(r?.outMax ?? d.outMax, 0, 127),
      smoothing: clampSmoothing(r?.smoothing, d.smoothing),
      inMin,
      inMax,
    };
  };
  // Un perfil anterior a los seguidores de vocal no trae sus rutas: quedan las de por defecto, puenteadas.
  return {
    envelope: route(raw?.envelope, defaultCcSettings.envelope),
    timbre: route(raw?.timbre, defaultCcSettings.timbre),
    aaa: route(raw?.aaa, defaultCcSettings.aaa),
    ooo: route(raw?.ooo, defaultCcSettings.ooo),
    eee: route(raw?.eee, defaultCcSettings.eee),
  };
}

/** Indica si algun seguidor de vocal esta activo (si no, el worklet no calcula las vocales). */
export function vowelsActive(s: CcSettings): boolean {
  return VOWEL_FOLLOWERS.some((v) => s[v].on);
}

/** Nivel en dBFS a 0..127: -50 dB = 0, -10 dB = 127. */
export function envelopeToCc(db: number): number {
  return clamp(((db + 50) / 40) * 127, 0, 127);
}

/** Centroide en Hz a 0..127, en escala logaritmica entre 300 y 4000 Hz. */
export function timbreToCc(centroidHz: number): number {
  if (!(centroidHz > 0)) return 0;
  return clamp((Math.log(centroidHz / 300) / Math.log(4000 / 300)) * 127, 0, 127);
}

export type CcFollower = 'envelope' | 'timbre' | Vowel;

/** Todos los seguidores, en el orden en que se muestran. */
export const CC_FOLLOWERS: readonly CcFollower[] = ['envelope', 'timbre', ...VOWEL_FOLLOWERS];

/** Nivel actual de cada seguidor en 0..127 (tras umbral, suavizado y rango de salida), para los medidores. */
export type CcLevels = Record<CcFollower, number>;

/** El mismo valor para todos los seguidores. */
export const allFollowers = (value: number): CcLevels => ({ envelope: value, timbre: value, aaa: value, ooo: value, eee: value });

/** Convierte nivel, timbre y vocal en mensajes CC con umbral de entrada, suavizados, escalados al rango de salida y sin repeticiones. */
export class CcMapper {
  private settings: CcSettings = defaultCcSettings;
  private smooth = allFollowers(0);
  private last = allFollowers(-1);
  private level = allFollowers(0);

  /** `alphaOverride` fija el coeficiente de suavizado (1 = sin suavizar) e ignora el de cada ruta. */
  constructor(private readonly alphaOverride?: number) {}

  setConfig(s: CcSettings): void {
    this.settings = s;
    this.last = allFollowers(-1);
  }

  /**
   * Nivel de cada seguidor en la ultima trama. Se calcula tambien con el seguidor puenteado,
   * para que su medidor muestre lo que mandaria; solo los activos envian mensajes.
   */
  levels(): CcLevels {
    return { ...this.level };
  }

  /** Un paso por trama. Cuando no hay voz se manda el minimo del rango una sola vez. Sin `vowels` los seguidores de vocal leen 0. */
  update(frame: { db: number; centroidHz: number; voiced: boolean; vowels?: VowelLevels | null | undefined }): CcMessage[] {
    const out: CcMessage[] = [];
    const step = (key: CcFollower, target: number): void => {
      const route = this.settings[key];
      const alpha = this.alphaOverride ?? 1 - route.smoothing;
      this.smooth[key] += (applyInputThreshold(target, route) - this.smooth[key]) * alpha;
      const v = scaleToRange(frame.voiced ? this.smooth[key] : 0, route);
      if (!frame.voiced) this.smooth[key] = 0;
      this.level[key] = v;
      if (!route.on || v === this.last[key]) return;
      this.last[key] = v;
      out.push({ controller: route.controller, value: v, channel: route.channel });
    };
    step('envelope', envelopeToCc(frame.db));
    step('timbre', timbreToCc(frame.centroidHz));
    for (const v of VOWEL_FOLLOWERS) step(v, frame.vowels?.[v] ?? 0);
    return out;
  }
}
