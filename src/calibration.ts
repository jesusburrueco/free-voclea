import { freqToMidi } from './notes';

export interface CalibrationFrame {
  db: number;
  freq: number;
  clarity: number;
}

export const MIN_VOICED_FRAMES = 10;

/** Percentil p (0..1) de una lista; 0 si esta vacia. */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))] ?? 0;
}

/** Umbral de nota: 10 dB sobre el ruido de fondo (percentil 90), entre -60 y -25 dBFS. */
export function thresholdFromNoise(noiseDb: number[]): number {
  const floor = noiseDb.length ? percentile(noiseDb, 0.9) : -50;
  return Math.min(-25, Math.max(-60, Math.round(floor + 10)));
}

/** Nota MIDI mediana de los fotogramas con tono; null si hay muy pocos. */
export function medianNote(frames: readonly CalibrationFrame[], minClarity = 0.8): number | null {
  const notes = frames.filter((f) => f.freq > 0 && f.clarity >= minClarity).map((f) => freqToMidi(f.freq));
  return notes.length < MIN_VOICED_FRAMES ? null : Math.round(percentile(notes, 0.5));
}

export type CalibrationStep = 'silencio' | 'grave' | 'agudo';
export const CALIBRATION_STEPS: readonly { id: CalibrationStep; text: string }[] = [
  { id: 'silencio', text: 'Silencio: no hagas ruido durante unos segundos.' },
  { id: 'grave', text: 'Canta o tararea tu nota mas grave y sostenla.' },
  { id: 'agudo', text: 'Canta o silba tu nota mas aguda y sostenla.' },
];

export interface CalibrationResult {
  thresholdDb: number;
  /** Nota minima y maxima permitidas (con un margen de 2 semitonos), o null si no se pudo medir. */
  range: { low: number; high: number } | null;
}

export function finishCalibration(frames: Record<CalibrationStep, CalibrationFrame[]>): CalibrationResult {
  const thresholdDb = thresholdFromNoise(frames.silencio.map((f) => f.db));
  const low = medianNote(frames.grave);
  const high = medianNote(frames.agudo);
  if (low === null || high === null || high <= low) return { thresholdDb, range: null };
  return { thresholdDb, range: { low: Math.max(0, low - 2), high: Math.min(127, high + 2) } };
}

/** Clave de localStorage de las calibraciones guardadas por dispositivo de entrada. */
export const CALIBRATIONS_KEY = 'calibraciones';
/** Maximo de dispositivos recordados; al superarlo se olvida el calibrado hace mas tiempo. */
export const MAX_CALIBRATED_DEVICES = 16;
/** Clave usada cuando no hay `deviceId` (entrada por defecto del sistema). */
export const DEFAULT_DEVICE = 'default';

export interface StoredCalibration extends CalibrationResult {
  /** Marca de tiempo (ms) de la calibracion. */
  at: number;
}

export type CalibrationStore = Record<string, StoredCalibration>;

const deviceKey = (deviceId: string | undefined | null): string => (deviceId ? deviceId : DEFAULT_DEVICE);

function sanitizeEntry(raw: unknown): StoredCalibration | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const th = r.thresholdDb;
  const at = r.at;
  if (typeof th !== 'number' || !Number.isFinite(th)) return null;
  if (typeof at !== 'number' || !Number.isFinite(at) || at < 0) return null;
  let range: CalibrationResult['range'] = null;
  const rg = r.range;
  if (typeof rg === 'object' && rg !== null) {
    const { low, high } = rg as Record<string, unknown>;
    if (Number.isInteger(low) && Number.isInteger(high) && (low as number) >= 0 && (high as number) <= 127 && (low as number) < (high as number)) {
      range = { low: low as number, high: high as number };
    }
  }
  return { thresholdDb: Math.min(-25, Math.max(-60, Math.round(th))), range, at };
}

/** Limpia lo leido del almacenamiento: descarta entradas invalidas y deja como mucho MAX_CALIBRATED_DEVICES. */
export function sanitizeCalibrations(raw: unknown): CalibrationStore {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const entries: [string, StoredCalibration][] = [];
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const e = id ? sanitizeEntry(value) : null;
    if (e) entries.push([id, e]);
  }
  entries.sort((a, b) => b[1].at - a[1].at);
  return Object.fromEntries(entries.slice(0, MAX_CALIBRATED_DEVICES));
}

/** Devuelve un almacen nuevo con la calibracion del dispositivo guardada (sustituye la anterior). */
export function rememberCalibration(store: CalibrationStore, deviceId: string | undefined | null, result: CalibrationResult, at: number): CalibrationStore {
  return sanitizeCalibrations({ ...store, [deviceKey(deviceId)]: { ...result, at } });
}

/** Calibracion guardada para el dispositivo, o null si nunca se calibro. */
export function calibrationFor(store: CalibrationStore, deviceId: string | undefined | null): StoredCalibration | null {
  const key = deviceKey(deviceId);
  return Object.prototype.hasOwnProperty.call(store, key) ? (store[key] ?? null) : null;
}

/** Si el dispositivo ya tiene calibracion guardada. */
export function isCalibrated(store: CalibrationStore, deviceId: string | undefined | null): boolean {
  return calibrationFor(store, deviceId) !== null;
}

export function loadCalibrations(): CalibrationStore {
  try {
    return sanitizeCalibrations(JSON.parse(localStorage.getItem(CALIBRATIONS_KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function saveCalibrations(store: CalibrationStore): void {
  try {
    localStorage.setItem(CALIBRATIONS_KEY, JSON.stringify(store));
  } catch {
    /* sin almacenamiento: no se recuerda */
  }
}

/** Texto de la opcion del selector de entrada: marca los dispositivos que ya tienen calibracion guardada. */
export function deviceOptionLabel(label: string, calibrated: boolean): string {
  return calibrated ? `${label} (calibrado)` : label;
}

/**
 * Entrada a la que pertenece una calibracion: la que usa el motor si esta activo
 * (cambiar el selector no reinicia el motor) o, si no, la elegida en el selector.
 */
export function calibrationInput(engineInput: string | null, selected: string | undefined | null): string | undefined {
  if (engineInput !== null) return engineInput || undefined;
  return selected || undefined;
}

/**
 * Calibracion que hay que aplicar al elegir otra entrada en el selector. Con el micro activo
 * el motor sigue usando la entrada anterior, asi que no se aplica nada hasta reactivarlo.
 */
export function calibrationOnSelect(store: CalibrationStore, selected: string | undefined | null, engineActive: boolean): StoredCalibration | null {
  return engineActive ? null : calibrationFor(store, selected);
}
