import { describe, expect, it, vi } from 'vitest';
import { DRUM_IDS, velocityGain } from '../src/audio/drums';
import { FEATURE_DIM } from '../src/beat/features';
import { MAX_EXAMPLES_PER_SLOT, MAX_SLOTS, MIN_SLOTS, READY_HOLD_MS, addExample, addSlot, exampleLights, armedAfterRemove, removeSlot, slotDefault, clampChannel, defaultSlots, hitMayOverwriteStatus, sanitizeSettings, sanitizeSlots, toExamples } from '../src/beat/slots';
import { MidiOutput } from '../src/midi/output';

const vec = (v = 0): number[] => new Array<number>(FEATURE_DIM).fill(v);

describe('slots', () => {
  it('quitar un slot ajusta el slot armado', () => {
    expect(armedAfterRemove(null, 2)).toBeNull();
    expect(armedAfterRemove(2, 2)).toBeNull();
    expect(armedAfterRemove(1, 2)).toBe(1);
    expect(armedAfterRemove(5, 2)).toBe(4);
  });
  it('el aviso Listo. se protege de los golpes durante READY_HOLD_MS', () => {
    const t0 = 1000;
    const until = t0 + READY_HOLD_MS;
    expect(READY_HOLD_MS).toBeGreaterThanOrEqual(2000);
    expect(hitMayOverwriteStatus(t0, until)).toBe(false);
    expect(hitMayOverwriteStatus(until - 1, until)).toBe(false);
    expect(hitMayOverwriteStatus(until, until)).toBe(true);
    expect(hitMayOverwriteStatus(0, 0)).toBe(true);
  });
  it('datos invalidos dan los valores por defecto', () => {
    expect(sanitizeSlots(null, DRUM_IDS)).toEqual(defaultSlots());
    expect(sanitizeSlots('x', DRUM_IDS)).toEqual(defaultSlots());
  });
  it('sanea nombre, nota, voz y ejemplos', () => {
    const slots = sanitizeSlots(
      [{ name: '  Mi golpe muy largo de verdad que no cabe  ', note: 300, voice: 'inexistente', examples: [vec(1), [1, 2], 'x'] }],
      DRUM_IDS,
    );
    expect(slots[0]?.name).toHaveLength(24);
    expect(slots[0]?.note).toBe(127);
    expect(slots[0]?.voice).toBe('kick');
    expect(slots[0]?.examples).toEqual([vec(1)]);
    expect(slots).toHaveLength(4);
  });
  it('anade slots hasta MAX_SLOTS con valores por defecto propios y voces del kit', () => {
    const slots = defaultSlots();
    expect(slots).toHaveLength(MIN_SLOTS);
    expect(MAX_SLOTS).toBe(8);
    for (let i = MIN_SLOTS; i < MAX_SLOTS; i++) expect(addSlot(slots)).toBe(i);
    expect(addSlot(slots)).toBe(-1);
    expect(slots).toHaveLength(MAX_SLOTS);
    expect(slots[4]).toEqual({ name: 'Palmada', note: 39, voice: 'clap', dest: 'ambos', velocity: true, examples: [] });
    expect(slots.every((s) => DRUM_IDS.includes(s.voice) && s.examples.length === 0)).toBe(true);
    expect(new Set(slots.map((s) => s.name)).size).toBe(MAX_SLOTS);
    expect(new Set(slots.map((s) => s.note)).size).toBe(MAX_SLOTS);
    expect(slotDefault(99)).toEqual(slotDefault(MAX_SLOTS - 1));
    expect(slotDefault(-3)).toEqual(slotDefault(0));
  });
  it('quita slots sin bajar de MIN_SLOTS y reindexa los ejemplos', () => {
    const slots = defaultSlots();
    addSlot(slots);
    addSlot(slots);
    addExample(slots, 5, vec(7));
    expect(removeSlot(slots, 9)).toBe(false);
    expect(removeSlot(slots, -1)).toBe(false);
    expect(removeSlot(slots, 1.5)).toBe(false);
    expect(removeSlot(slots, 1)).toBe(true);
    expect(slots.map((s) => s.name)).toEqual(['Bombo', 'Charles', 'Tom', 'Palmada', 'Charles abierto']);
    expect(toExamples(slots)).toEqual([{ slot: 4, vec: vec(7) }]);
    expect(removeSlot(slots, 0)).toBe(true);
    expect(slots).toHaveLength(MIN_SLOTS);
    expect(removeSlot(slots, 0)).toBe(false);
    expect(slots).toHaveLength(MIN_SLOTS);
  });
  it('sanea perfiles con mas de 4 slots y recorta a MAX_SLOTS', () => {
    const six = sanitizeSlots([{}, {}, {}, {}, { name: 'Chasquido', note: 60, voice: 'rim', examples: [vec(2)] }, { note: 'x' }], DRUM_IDS);
    expect(six).toHaveLength(6);
    expect(six[4]).toMatchObject({ name: 'Chasquido', note: 60, voice: 'rim', examples: [vec(2)] });
    expect(six[5]).toEqual(slotDefault(5));
    expect(sanitizeSlots(new Array(20).fill({}), DRUM_IDS)).toHaveLength(MAX_SLOTS);
    expect(sanitizeSlots([], DRUM_IDS)).toEqual(defaultSlots());
  });
  it('anade ejemplos con tope y los convierte para el clasificador', () => {
    const slots = defaultSlots();
    for (let i = 0; i < MAX_EXAMPLES_PER_SLOT + 3; i++) addExample(slots, 1, vec(i));
    addExample(slots, 1, [1, 2]);
    expect(slots[1]?.examples).toHaveLength(MAX_EXAMPLES_PER_SLOT);
    expect(slots[1]?.examples[0]?.[0]).toBe(3);
    expect(toExamples(slots).every((e) => e.slot === 1)).toBe(true);
  });
  it('guarda como maximo 12 ejemplos por sonido (SPEC.md 3) y el saneado conserva los mas recientes', () => {
    expect(MAX_EXAMPLES_PER_SLOT).toBe(12);
    const examples = Array.from({ length: 20 }, (_, i) => vec(i));
    const s = sanitizeSlots([{ examples }], DRUM_IDS);
    expect(s[0]?.examples).toHaveLength(12);
    expect(s[0]?.examples[0]?.[0]).toBe(8);
    expect(s[0]?.examples[11]?.[0]).toBe(19);
  });
  it('enciende un indicador por ejemplo, con 12 huecos fijos', () => {
    expect(exampleLights(0)).toEqual(new Array(12).fill(false));
    const five = exampleLights(5);
    expect(five).toHaveLength(12);
    expect(five.filter(Boolean)).toHaveLength(5);
    expect(five.slice(0, 5).every(Boolean)).toBe(true);
    expect(exampleLights(30).every(Boolean)).toBe(true);
    expect(exampleLights(-2).some(Boolean)).toBe(false);
    expect(exampleLights(NaN).some(Boolean)).toBe(false);
  });
  it('ajustes por defecto y limites', () => {
    expect(sanitizeSettings(undefined)).toEqual({ enabled: true, sensitivity: 0.5, channel: 10 });
    expect(sanitizeSettings({ enabled: false, sensitivity: 4, channel: 99 })).toEqual({ enabled: false, sensitivity: 1, channel: 16 });
    expect(clampChannel(NaN)).toBe(10);
  });
  it('la ganancia por velocidad es monotona y acotada', () => {
    expect(velocityGain(0)).toBe(0);
    expect(velocityGain(127)).toBe(1);
    expect(velocityGain(64)).toBeLessThan(velocityGain(100));
  });
});

describe('sendTrigger', () => {
  it('envia note on en el canal de triggers y note off despues', () => {
    vi.useFakeTimers();
    const sent: number[][] = [];
    const out = { id: 'a', name: 'A', send: (d: number[]) => void sent.push(d) };
    const m = new MidiOutput({ outputs: { values: () => [out] }, onstatechange: null });
    m.select('a');
    m.sendTrigger(38, 90);
    expect(sent).toEqual([[0x99, 38, 90]]);
    vi.advanceTimersByTime(100);
    expect(sent[1]).toEqual([0x89, 38, 0]);
    vi.useRealTimers();
  });
});
