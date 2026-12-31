import { DRUM_IDS, DRUM_VOICES } from '../audio/drums';
import type { Engine } from '../audio/engine';
import type { MidiOutput } from '../midi/output';
import {
  EXAMPLES_PER_TRAINING,
  MAX_EXAMPLES_PER_SLOT,
  exampleLights,
  FIXED_VELOCITY,
  MAX_NAME_LENGTH,
  MAX_SLOTS,
  MIN_SLOTS,
  READY_HOLD_MS,
  addExample,
  addSlot,
  armedAfterRemove,
  clampChannel,
  clampNote,
  clearExamples,
  countExamples,
  defaultSettings,
  hitMayOverwriteStatus,
  removeSlot,
  sanitizeSettings,
  sanitizeSlots,
  toExamples,
  type Slot,
  type TriggerSettings,
} from '../beat/slots';

const STORAGE_KEY = 'triggers';

interface Deps {
  /** Contenedor de los pads tactiles de la pantalla principal. */
  pads: HTMLElement;
  engine: () => Engine | null;
  midi: () => MidiOutput | null;
}

function load(): { slots: Slot[]; settings: TriggerSettings } {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as { slots?: unknown; settings?: unknown } | null;
    return { slots: sanitizeSlots(raw?.slots, DRUM_IDS), settings: sanitizeSettings(raw?.settings) };
  } catch {
    return { slots: sanitizeSlots(null, DRUM_IDS), settings: { ...defaultSettings } };
  }
}

/** Seccion de triggers de beatbox: entrenamiento por slot, mapeo a nota y a voz interna, sensibilidad y canal. */
export function mountTriggers(host: HTMLElement, deps: Deps) {
  const state = load();
  let armed: number | null = null;
  let collected = 0;
  /** Hasta cuando (performance.now) se protege el aviso "Listo." de los golpes. */
  let holdUntil = 0;

  const save = (): void => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* sin almacenamiento: no se recuerda */
    }
  };
  const syncEngine = (): void => {
    const e = deps.engine();
    if (!e) return;
    e.setExamples(toExamples(state.slots));
    e.setVoices(state.slots.map((s) => (s.dest === 'midi' ? '' : s.voice)));
    e.setSensitivity(state.settings.sensitivity);
    e.setTriggersEnabled(state.settings.enabled);
    e.arm(armed);
  };

  host.innerHTML = `
    <label class="sonido"><input id="trig-on" type="checkbox" /> Triggers de beatbox</label>
    <label for="trig-sens">Sensibilidad</label>
    <input id="trig-sens" type="range" min="0" max="1" step="0.05" aria-label="Sensibilidad de los triggers" />
    <label for="trig-canal">Canal MIDI de triggers</label>
    <input id="trig-canal" type="number" inputmode="numeric" min="1" max="16" step="1" />
    <p>Pulsa Grabar y haz el mismo sonido ${EXAMPLES_PER_TRAINING} veces con el micro activo.</p>
    <p id="trig-estado" aria-live="polite"></p>
    <div id="trig-slots"></div>
    <button type="button" id="trig-anadir">Anadir trigger</button>
    <p id="trig-cuenta"></p>
    <button type="button" id="trig-borrar-todo">Borrar todos los ejemplos</button>
    <div id="trig-confirmar" role="group" aria-labelledby="trig-pregunta" hidden>
      <p id="trig-pregunta"></p>
      <button type="button" id="trig-borrar-si">Si, borrar todo</button>
      <button type="button" id="trig-borrar-no">Cancelar</button>
    </div>`;
  const q = <T extends HTMLElement>(sel: string): T => host.querySelector<T>(sel) as T;
  const on = q<HTMLInputElement>('#trig-on');
  const sens = q<HTMLInputElement>('#trig-sens');
  const chan = q<HTMLInputElement>('#trig-canal');
  const status = q<HTMLParagraphElement>('#trig-estado');
  const list = q<HTMLDivElement>('#trig-slots');
  const addBtn = q<HTMLButtonElement>('#trig-anadir');
  const countText = q<HTMLParagraphElement>('#trig-cuenta');
  const clearBtn = q<HTMLButtonElement>('#trig-borrar-todo');
  const confirmBox = q<HTMLDivElement>('#trig-confirmar');
  const confirmText = q<HTMLParagraphElement>('#trig-pregunta');
  const confirmYes = q<HTMLButtonElement>('#trig-borrar-si');
  const confirmNo = q<HTMLButtonElement>('#trig-borrar-no');
  let confirming = false;
  on.checked = state.settings.enabled;
  sens.value = String(state.settings.sensitivity);
  chan.value = String(state.settings.channel);

  const applyChannel = (): void => {
    const m = deps.midi();
    if (m) m.triggerChannel = state.settings.channel;
  };

  on.addEventListener('change', () => {
    state.settings.enabled = on.checked;
    save();
    syncEngine();
  });
  sens.addEventListener('input', () => {
    state.settings.sensitivity = Number(sens.value);
    save();
    deps.engine()?.setSensitivity(state.settings.sensitivity);
  });
  chan.addEventListener('change', () => {
    state.settings.channel = clampChannel(Number(chan.value));
    chan.value = String(state.settings.channel);
    save();
    applyChannel();
  });

  const pads: HTMLButtonElement[] = [];
  const renderPads = (): void => {
    deps.pads.replaceChildren();
    pads.length = 0;
    state.slots.forEach((slot, i) => {
      const pad = document.createElement('button');
      pad.type = 'button';
      pad.className = 'pad';
      pad.setAttribute('aria-label', `Pad ${slot.name}`);
      pad.innerHTML = `<span class="pad-num">${i + 1}</span><span class="pad-nombre"></span>`;
      (pad.querySelector('.pad-nombre') as HTMLElement).textContent = slot.name;
      pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (slot.dest !== 'midi') deps.engine()?.preview(slot.voice, 100);
        if (slot.dest !== 'interno') deps.midi()?.sendTrigger(slot.note, FIXED_VELOCITY);
        flash(i);
      });
      pads.push(pad);
      deps.pads.append(pad);
    });
  };
  const flash = (i: number): void => {
    const pad = pads[i];
    if (!pad) return;
    pad.classList.add('golpe');
    setTimeout(() => pad.classList.remove('golpe'), 160);
  };

  const render = (): void => {
    renderPads();
    list.replaceChildren();
    state.slots.forEach((slot, i) => {
      const box = document.createElement('fieldset');
      box.className = 'slot';
      box.innerHTML = `
        <legend>Sonido ${i + 1}</legend>
        <div class="rejilla">
        <label>Nombre <input data-f="name" type="text" maxlength="${MAX_NAME_LENGTH}" aria-label="Nombre del sonido ${i + 1}" /></label>
        <label>Nota MIDI <input data-f="note" type="number" inputmode="numeric" min="0" max="127" aria-label="Nota MIDI del sonido ${i + 1}" /></label>
        <label>Voz interna <select data-f="voice" aria-label="Voz interna del sonido ${i + 1}">${DRUM_VOICES.map((v) => `<option value="${v.id}">${v.name}</option>`).join('')}</select></label>
        <label>Destino <select data-f="dest" aria-label="Destino del sonido ${i + 1}"><option value="ambos">MIDI e interno</option><option value="midi">Solo MIDI</option><option value="interno">Solo interno</option></select></label>
        </div>
        <label class="sonido"><input data-f="vel" type="checkbox" aria-label="Velocidad segun la fuerza del sonido ${i + 1}" /> Velocidad segun la fuerza</label>
        <p data-f="count">${slot.examples.length} de ${MAX_EXAMPLES_PER_SLOT} ejemplos</p>
        <div class="luces" data-f="luces" role="img" aria-label="${slot.examples.length} de ${MAX_EXAMPLES_PER_SLOT} ejemplos del sonido ${i + 1}">${exampleLights(slot.examples.length).map((on) => `<span class="luz${on ? ' encendida' : ''}"></span>`).join('')}</div>
        <button type="button" data-f="rec" aria-label="Grabar sonido ${i + 1}">${armed === i ? `Grabando ${collected}/${EXAMPLES_PER_TRAINING}` : 'Grabar'}</button>
        <button type="button" data-f="del" aria-label="Borrar ejemplos del sonido ${i + 1}">Borrar</button>
        <button type="button" data-f="quitar" aria-label="Quitar sonido ${i + 1}"${state.slots.length <= MIN_SLOTS ? ' disabled' : ''}>Quitar</button>`;
      const f = <T extends HTMLElement>(n: string): T => box.querySelector<T>(`[data-f="${n}"]`) as T;
      const name = f<HTMLInputElement>('name');
      const note = f<HTMLInputElement>('note');
      const voice = f<HTMLSelectElement>('voice');
      name.value = slot.name;
      note.value = String(slot.note);
      voice.value = slot.voice;
      const dest = f<HTMLSelectElement>('dest');
      const vel = f<HTMLInputElement>('vel');
      dest.value = slot.dest;
      vel.checked = slot.velocity;
      dest.addEventListener('change', () => {
        slot.dest = dest.value as Slot['dest'];
        save();
        renderPads();
        syncEngine();
      });
      vel.addEventListener('change', () => {
        slot.velocity = vel.checked;
        save();
      });
      name.addEventListener('change', () => {
        slot.name = name.value.trim().slice(0, MAX_NAME_LENGTH) || slot.name;
        name.value = slot.name;
        save();
        renderPads();
      });
      note.addEventListener('change', () => {
        slot.note = clampNote(Number(note.value), slot.note);
        note.value = String(slot.note);
        save();
      });
      voice.addEventListener('change', () => {
        slot.voice = voice.value;
        save();
        syncEngine();
      });
      f<HTMLButtonElement>('rec').addEventListener('click', () => {
        if (!deps.engine()) {
          status.textContent = 'Activa el micro para grabar.';
          return;
        }
        armed = armed === i ? null : i;
        collected = 0;
        holdUntil = 0;
        status.textContent = armed === null ? '' : `Haz el sonido ${EXAMPLES_PER_TRAINING} veces.`;
        deps.engine()?.arm(armed);
        render();
      });
      f<HTMLButtonElement>('del').addEventListener('click', () => {
        slot.examples = [];
        if (armed === i) armed = null;
        save();
        syncEngine();
        render();
      });
      f<HTMLButtonElement>('quitar').addEventListener('click', () => {
        if (!removeSlot(state.slots, i)) return;
        armed = armedAfterRemove(armed, i);
        if (armed === null) collected = 0;
        save();
        syncEngine();
        render();
      });
      list.append(box);
    });
    addBtn.disabled = state.slots.length >= MAX_SLOTS;
    countText.textContent = `${state.slots.length} de ${MAX_SLOTS} triggers (minimo ${MIN_SLOTS}).`;
    const total = countExamples(state.slots);
    if (total === 0) confirming = false;
    clearBtn.disabled = total === 0;
    clearBtn.hidden = confirming;
    confirmBox.hidden = !confirming;
    confirmText.textContent = `Se borraran los ejemplos de todos los sonidos (${total}). Los nombres, notas y voces se conservan.`;
  };
  addBtn.addEventListener('click', () => {
    const i = addSlot(state.slots);
    if (i < 0) return;
    save();
    syncEngine();
    render();
    list.querySelector<HTMLInputElement>(`[aria-label="Nombre del sonido ${i + 1}"]`)?.focus();
  });
  clearBtn.addEventListener('click', () => {
    confirming = true;
    render();
    confirmNo.focus();
  });
  confirmNo.addEventListener('click', () => {
    confirming = false;
    render();
    clearBtn.focus();
  });
  confirmYes.addEventListener('click', () => {
    clearExamples(state.slots);
    armed = null;
    collected = 0;
    confirming = false;
    status.textContent = 'Ejemplos borrados. Graba de nuevo cada sonido.';
    holdUntil = performance.now() + READY_HOLD_MS;
    save();
    syncEngine();
    render();
    list.querySelector<HTMLButtonElement>('[data-f="rec"]')?.focus();
  });
  render();

  return {
    /** Llamar al arrancar el motor: le pasa la configuracion actual. */
    onEngineStart(): void {
      syncEngine();
      applyChannel();
    },
    onEngineStop(): void {
      armed = null;
      collected = 0;
      holdUntil = 0;
      status.textContent = '';
      render();
    },
    onMidi(): void {
      applyChannel();
    },
    onHit(slot: number, velocity: number): void {
      const s = state.slots[slot];
      if (!s) return;
      const midi = deps.midi();
      if (s.dest !== 'interno' && midi && !midi.voicePaused) midi.sendTrigger(s.note, s.velocity ? velocity : FIXED_VELOCITY);
      if (hitMayOverwriteStatus(performance.now(), holdUntil)) status.textContent = `${s.name} (${velocity})`;
      flash(slot);
    },
    onExample(slot: number, vec: number[]): void {
      if (armed !== slot) return;
      addExample(state.slots, slot, vec);
      collected++;
      if (collected >= EXAMPLES_PER_TRAINING) {
        armed = null;
        collected = 0;
        status.textContent = 'Listo.';
        holdUntil = performance.now() + READY_HOLD_MS;
        deps.engine()?.arm(null);
      }
      save();
      syncEngine();
      render();
    },
  };
}
