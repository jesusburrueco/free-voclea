import type { Example } from './knn';
import { FEATURE_DIM } from './features';

export const EXAMPLES_PER_TRAINING = 5;
/** Maximo de ejemplos guardados por sonido (SPEC.md 3). */
export const MAX_EXAMPLES_PER_SLOT = 12;
export const MAX_NAME_LENGTH = 24;

export type SlotDest = 'ambos' | 'midi' | 'interno';
export const FIXED_VELOCITY = 100;

export interface Slot {
  name: string;
  /** Nota MIDI que se envia al disparar. */
  note: number;
  /** Id de voz del kit interno. */
  voice: string;
  /** Destino del golpe: MIDI, sonido interno o ambos. */
  dest: SlotDest;
  /** Si es false se envia siempre velocidad fija. */
  velocity: boolean;
  examples: number[][];
}

export interface TriggerSettings {
  enabled: boolean;
  /** 0..1, mayor = mas sensible. */
  sensitivity: number;
  /** Canal MIDI 1..16 (10 = percusion en General MIDI). */
  channel: number;
}

export const defaultSettings: TriggerSettings = { enabled: true, sensitivity: 0.5, channel: 10 };

/** Numero de triggers por defecto y minimo; el maximo sigue a SPEC.md 3 (hasta 8 por perfil). */
export const MIN_SLOTS = 4;
export const MAX_SLOTS = 8;

/** Valores por defecto propios de cada posicion (las 4 primeras forman el kit inicial). */
const SLOT_DEFAULTS: readonly Omit<Slot, 'dest' | 'velocity' | 'examples'>[] = [
  { name: 'Bombo', note: 36, voice: 'kick' },
  { name: 'Caja', note: 38, voice: 'snare' },
  { name: 'Charles', note: 42, voice: 'hat' },
  { name: 'Tom', note: 45, voice: 'tom' },
  { name: 'Palmada', note: 39, voice: 'clap' },
  { name: 'Charles abierto', note: 46, voice: 'open-hat' },
  { name: 'Aro', note: 37, voice: 'rim' },
  { name: 'Tom agudo', note: 48, voice: 'tom' },
];

/** Slot nuevo y vacio para la posicion indicada (0..MAX_SLOTS-1). */
export function slotDefault(index: number): Slot {
  const d = SLOT_DEFAULTS[Math.min(SLOT_DEFAULTS.length - 1, Math.max(0, Math.floor(index)))] ?? SLOT_DEFAULTS[0];
  return { name: 'Golpe', note: 36, voice: 'kick', ...d, dest: 'ambos', velocity: true, examples: [] };
}

export function defaultSlots(): Slot[] {
  return Array.from({ length: MIN_SLOTS }, (_, i) => slotDefault(i));
}

/** Anade un slot vacio al final. Devuelve su indice, o -1 si ya hay MAX_SLOTS. */
export function addSlot(slots: Slot[]): number {
  if (slots.length >= MAX_SLOTS) return -1;
  slots.push(slotDefault(slots.length));
  return slots.length - 1;
}

/** Quita el slot indicado (y sus ejemplos) si quedan mas de MIN_SLOTS. Los siguientes suben una posicion. */
export function removeSlot(slots: Slot[], index: number): boolean {
  if (slots.length <= MIN_SLOTS || !Number.isInteger(index) || index < 0 || index >= slots.length) return false;
  slots.splice(index, 1);
  return true;
}

/** Slot armado tras quitar `removed`: null si era el quitado; los posteriores suben una posicion. */
export function armedAfterRemove(armed: number | null, removed: number): number | null {
  if (armed === null || armed === removed) return null;
  return armed > removed ? armed - 1 : armed;
}

const clampInt = (v: unknown, lo: number, hi: number, fallback: number): number => {
  const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fallback;
  return Math.min(hi, Math.max(lo, n));
};

export function clampNote(v: unknown, fallback = 36): number {
  return clampInt(v, 0, 127, fallback);
}
export function clampChannel(v: unknown): number {
  return clampInt(v, 1, 16, defaultSettings.channel);
}

/** Valida datos leidos del almacenamiento; lo invalido se sustituye por los valores por defecto. */
export function sanitizeSlots(raw: unknown, voices: readonly string[]): Slot[] {
  if (!Array.isArray(raw)) return defaultSlots();
  const count = Math.min(MAX_SLOTS, Math.max(MIN_SLOTS, raw.length));
  return Array.from({ length: count }, (_, i) => {
    const def = slotDefault(i);
    const r = (raw[i] ?? {}) as Record<string, unknown>;
    const name = typeof r['name'] === 'string' && r['name'].trim() ? r['name'].trim().slice(0, MAX_NAME_LENGTH) : def.name;
    const voice = typeof r['voice'] === 'string' && voices.includes(r['voice']) ? r['voice'] : def.voice;
    const examples = Array.isArray(r['examples'])
      ? r['examples']
          .filter((v): v is number[] => Array.isArray(v) && v.length === FEATURE_DIM && v.every((x) => typeof x === 'number' && Number.isFinite(x)))
          .slice(-MAX_EXAMPLES_PER_SLOT)
      : [];
    const dest = r['dest'] === 'midi' || r['dest'] === 'interno' ? r['dest'] : 'ambos';
    return { name, note: clampNote(r['note'], def.note), voice, dest, velocity: r['velocity'] !== false, examples };
  });
}

export function sanitizeSettings(raw: unknown): TriggerSettings {
  const r = (raw ?? {}) as Record<string, unknown>;
  const s = typeof r['sensitivity'] === 'number' && Number.isFinite(r['sensitivity']) ? Math.min(1, Math.max(0, r['sensitivity'])) : defaultSettings.sensitivity;
  return { enabled: r['enabled'] !== false, sensitivity: s, channel: clampChannel(r['channel']) };
}

export function toExamples(slots: readonly Slot[]): Example[] {
  return slots.flatMap((s, slot) => s.examples.map((vec) => ({ slot, vec })));
}

/** Anade un ejemplo al slot, descartando el mas antiguo si se supera el maximo. */
export function addExample(slots: Slot[], slot: number, vec: number[]): void {
  const s = slots[slot];
  if (!s || vec.length !== FEATURE_DIM) return;
  s.examples.push(vec);
  if (s.examples.length > MAX_EXAMPLES_PER_SLOT) s.examples.shift();
}

/** Numero total de ejemplos guardados en el banco. */
export function countExamples(slots: readonly Slot[]): number {
  return slots.reduce((n, s) => n + s.examples.length, 0);
}

/** Borra los ejemplos de todos los sonidos; conserva nombre, nota, voz, destino y velocidad. */
export function clearExamples(slots: Slot[]): void {
  for (const s of slots) s.examples = [];
}

/** Estado de los indicadores de ejemplos de un sonido: uno por hueco, encendido si hay ejemplo. */
export function exampleLights(count: number): boolean[] {
  const n = Number.isFinite(count) ? Math.max(0, Math.min(MAX_EXAMPLES_PER_SLOT, Math.floor(count))) : 0;
  return Array.from({ length: MAX_EXAMPLES_PER_SLOT }, (_, i) => i < n);
}

/** Tiempo que el aviso "Listo." se mantiene antes de que un golpe pueda sustituirlo. */
export const READY_HOLD_MS = 2500;

/** Un golpe solo puede sobrescribir el aviso de estado si ya paso el tiempo de retencion. */
export function hitMayOverwriteStatus(now: number, holdUntil: number): boolean {
  return now >= holdUntil;
}
