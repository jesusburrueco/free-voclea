import { CHORD_MAPPINGS, CHORD_VARIANTS, VOICINGS, type ChordMapping, type ChordVariant, type Voicing } from '../audio/chords';
import { CC_FOLLOWERS, MAX_SMOOTHING, VOWEL_FOLLOWERS, allFollowers, sanitizeCcSettings, type CcFollower, type CcLevels, type CcRoute, type CcSettings } from '../audio/cc';
import { sanitizeOutputSettings, type OutputSettings } from '../audio/router';
import { SYNTH_PRESETS } from '../audio/synth';

const KEY = 'salida';
const DEGREES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

interface Stored {
  output?: Partial<OutputSettings>;
  cc?: Partial<CcSettings>;
  presets?: { melody?: string; chord?: string };
}

export interface PanelState {
  output: OutputSettings;
  cc: CcSettings;
  presets: { melody: string; chord: string };
}

const presetOptions = SYNTH_PRESETS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
const mappingOptions = CHORD_MAPPINGS.map((m) => `<option value="${m.id}">${m.name}</option>`).join('');
const voicingOptions = VOICINGS.map((v) => `<option value="${v.id}">${v.name}</option>`).join('');
const variantOptions = CHORD_VARIANTS.map((v) => `<option value="${v.id}">${v.name}</option>`).join('');

function load(): PanelState {
  let raw: Stored = {};
  try {
    raw = (JSON.parse(localStorage.getItem(KEY) ?? 'null') as Stored | null) ?? {};
  } catch {
    /* sin datos validos */
  }
  const has = (id: string | undefined): string | undefined => (SYNTH_PRESETS.some((p) => p.id === id) ? id : undefined);
  return {
    output: sanitizeOutputSettings(raw.output),
    cc: sanitizeCcSettings(raw.cc),
    presets: { melody: has(raw.presets?.melody) ?? 'suave', chord: has(raw.presets?.chord) ?? 'puro' },
  };
}

const num = (label: string, id: string, min: number, max: number): string =>
  `<div><label for="${id}">${label}</label><input id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" /></div>`;

/**
 * Interruptor de un seguidor de CC con su medidor (SPEC.md 5): la barra muestra el nivel actual
 * y pulsarla (todo el bloque es el interruptor) activa o puentea el seguidor.
 */
const ccFollowerSwitch = (p: string, label: string, name: string): string => `
    <label class="interruptor seguidor-cc"><input id="${p}-on" type="checkbox" /><span>${label}</span>
      <span class="medidor-cc" id="${p}-nivel" role="meter" aria-label="Nivel ${name}" aria-valuemin="0" aria-valuemax="127" aria-valuenow="0"><span class="relleno"></span></span>
    </label>`;

/** Prefijo de los ids, texto del interruptor y nombre (con su preposicion) de cada seguidor de CC. */
const CC_UI: Record<CcFollower, { p: string; label: string; name: string }> = {
  envelope: { p: 'cc-env', label: 'Volumen de la voz', name: 'del volumen' },
  timbre: { p: 'cc-tim', label: 'Timbre (brillo de la vocal)', name: 'del timbre' },
  aaa: { p: 'cc-aaa', label: 'Vocal aaa (abierta)', name: 'de la vocal aaa' },
  ooo: { p: 'cc-ooo', label: 'Vocal ooo (redondeada)', name: 'de la vocal ooo' },
  eee: { p: 'cc-eee', label: 'Vocal eee (cerrada)', name: 'de la vocal eee' },
};

const MAX_SMOOTHING_PCT = Math.round(MAX_SMOOTHING * 100);

/** Controles de una ruta de CC: numero de CC, canal, umbral de entrada, rango de salida y suavizado (SPEC.md 5). */
const ccRouteFields = (p: string, name: string): string => `
    <div class="rejilla">
      ${num(`CC ${name}`, `${p}-cc`, 0, 127)}
      ${num(`Canal ${name}`, `${p}-ch`, 1, 16)}
      ${num(`Entrada minima ${name}`, `${p}-inmin`, 0, 126)}
      ${num(`Entrada maxima ${name}`, `${p}-inmax`, 1, 127)}
      ${num(`Salida minima ${name}`, `${p}-min`, 0, 127)}
      ${num(`Salida maxima ${name}`, `${p}-max`, 0, 127)}
      ${num(`Suavizado ${name} (%)`, `${p}-suave`, 0, MAX_SMOOTHING_PCT)}
    </div>`;

/** Interruptor con medidor y ajustes de un seguidor. Los de vocal van plegados para no alargar la pantalla del movil. */
const ccFollowerBlock = (key: CcFollower): string => {
  const { p, label, name } = CC_UI[key];
  const fields = ccRouteFields(p, name);
  const plegado = (VOWEL_FOLLOWERS as readonly CcFollower[]).includes(key);
  return ccFollowerSwitch(p, label, name) + (plegado ? `<details class="avanzado"><summary>Ajustes ${name}</summary>${fields}</details>` : fields);
};

/** Panel de melodia, acordes, rango, canales, presets y CC. Devuelve el estado vivo y avisa de cada cambio. */
export interface PanelHosts {
  /** Interruptores rapidos de melodia y acordes. */
  quick: HTMLElement;
  melodia: HTMLElement;
  acordes: HTMLElement;
  cc: HTMLElement;
}

export interface OutputPanel {
  state: () => PanelState;
  setRange(low: number, high: number): void;
  /** Pinta el nivel 0..127 de cada seguidor de CC en su medidor; los que falten no cambian. */
  setCcLevels(levels: Partial<CcLevels>): void;
}

export function mountOutputPanel(hosts: PanelHosts, onChange: (state: PanelState) => void): OutputPanel {
  const state = load();
  hosts.quick.innerHTML = `
    <label class="chip"><input id="o-melodia" type="checkbox" /><span>Melodia</span></label>
    <label class="chip"><input id="o-acordes" type="checkbox" /><span>Acordes</span></label>`;
  hosts.melodia.innerHTML = `
    <div class="rejilla">
      ${num('Octava de la melodia', 'o-octava', -3, 3)}
      ${num('Transposicion (semitonos)', 'o-transp', -12, 12)}
      ${num('Nota minima (MIDI)', 'o-min', 0, 127)}
      ${num('Nota maxima (MIDI)', 'o-max', 0, 127)}
      ${num('Canal MIDI de la melodia', 'o-canal-mel', 1, 16)}
    </div>
    <label for="o-preset-mel">Sonido interno de la melodia</label>
    <select id="o-preset-mel">${presetOptions}</select>`;
  hosts.acordes.innerHTML = `
    <div class="rejilla">
      ${num('Octava de los acordes', 'o-octacordes', -2, 1)}
      ${num('Canal MIDI de los acordes', 'o-canal-ac', 1, 16)}
    </div>
    <label for="o-preset-ac">Sonido interno de los acordes</label>
    <select id="o-preset-ac">${presetOptions}</select>
    <label for="o-mapeo">Mapeo de acordes</label>
    <select id="o-mapeo" aria-describedby="o-mapeo-pista">${mappingOptions}</select>
    <p id="o-mapeo-pista" class="pista">Pop y Pop avanzado eligen acordes comunes que contienen la nota cantada. Solo cambian algo en Mayor y Menor natural.</p>
    <label for="o-inv">Inversion</label>
    <select id="o-inv"><option value="0">Fundamental</option><option value="1">Primera</option><option value="2">Segunda</option></select>
    <label for="o-ap">Apertura</label>
    <select id="o-ap" aria-describedby="o-ap-pista">${voicingOptions}</select>
    <p id="o-ap-pista" class="pista">Muy abierta reparte el acorde en varias octavas. Agrupada anade la segunda junto a la raiz.</p>
    <label for="o-bajo">Bajo</label>
    <select id="o-bajo"><option value="off">Sin bajo</option><option value="follow">Una octava bajo la raiz</option><option value="fixed">Octava fija</option></select>
    ${num('Octavas del bajo bajo la raiz', 'o-bajo-oct', 1, 4)}
    <details class="avanzado"><summary>Variante de cada grado</summary>
      <div class="rejilla">${DEGREES.map((d, i) => `<div><label for="o-grado-${i}">Grado ${d}</label><select id="o-grado-${i}">${variantOptions}</select></div>`).join('')}</div>
    </details>`;
  hosts.cc.innerHTML = `
    <p class="pista">Bajo la entrada minima el control queda al minimo y sobre la entrada maxima, al maximo. La entrada minima debe ser menor que la maxima.</p>
    <p class="pista">Si la salida minima es mayor que la maxima, el control se invierte. Mas suavizado responde mas lento.</p>
    <p class="pista">Cada barra muestra el nivel del seguidor. Pulsala para activarlo o puentearlo: puenteado se sigue midiendo pero no envia CC.</p>
    ${ccFollowerBlock('envelope')}
    ${ccFollowerBlock('timbre')}
    <p class="pista">Los seguidores de vocal suben cuanto mas se parece tu voz a cada vocal: aaa, ooo o eee.</p>
    ${VOWEL_FOLLOWERS.map(ccFollowerBlock).join('')}`;
  const all = Object.values(hosts);
  const el = <T extends HTMLElement>(id: string): T => document.querySelector<T>(`#${id}`) as T;
  // Un campo numerico vacio o no numerico (value '') conserva el valor anterior en vez de leerse como 0.
  const nOr = (id: string, prev: number): number => {
    const raw = el<HTMLInputElement>(id).value.trim();
    const v = raw === '' ? NaN : Number(raw);
    return Number.isFinite(v) ? v : prev;
  };

  const writeRoute = (p: string, r: CcRoute): void => {
    el<HTMLInputElement>(`${p}-on`).checked = r.on;
    el<HTMLInputElement>(`${p}-cc`).value = String(r.controller);
    el<HTMLInputElement>(`${p}-ch`).value = String(r.channel);
    el<HTMLInputElement>(`${p}-inmin`).value = String(r.inMin);
    el<HTMLInputElement>(`${p}-inmax`).value = String(r.inMax);
    el<HTMLInputElement>(`${p}-min`).value = String(r.outMin);
    el<HTMLInputElement>(`${p}-max`).value = String(r.outMax);
    el<HTMLInputElement>(`${p}-suave`).value = String(Math.round(r.smoothing * 100));
  };
  // Un umbral de entrada vacio o invertido no se aplica: se conserva el anterior en vez de volver a 0..127.
  const readThreshold = (p: string, prev: CcRoute): Pick<CcRoute, 'inMin' | 'inMax'> => {
    const lim = (v: number): number => Math.min(127, Math.max(0, Math.round(Number.isFinite(v) ? v : -1)));
    const inMin = lim(nOr(`${p}-inmin`, prev.inMin));
    const inMax = lim(nOr(`${p}-inmax`, prev.inMax));
    return inMax > inMin ? { inMin, inMax } : { inMin: prev.inMin, inMax: prev.inMax };
  };
  const readRoute = (p: string, prev: CcRoute): CcRoute => ({
    ...prev,
    on: el<HTMLInputElement>(`${p}-on`).checked,
    controller: nOr(`${p}-cc`, prev.controller),
    channel: nOr(`${p}-ch`, prev.channel),
    outMin: nOr(`${p}-min`, prev.outMin),
    outMax: nOr(`${p}-max`, prev.outMax),
    smoothing: nOr(`${p}-suave`, prev.smoothing * 100) / 100,
    ...readThreshold(p, prev),
  });

  const write = (): void => {
    const o = state.output;
    el<HTMLInputElement>('o-melodia').checked = o.melody;
    el<HTMLInputElement>('o-acordes').checked = o.chords;
    el<HTMLInputElement>('o-octava').value = String(o.octave);
    el<HTMLInputElement>('o-transp').value = String(o.transpose);
    el<HTMLInputElement>('o-octacordes').value = String(o.chordOctave);
    el<HTMLInputElement>('o-min').value = String(o.rangeLow);
    el<HTMLInputElement>('o-max').value = String(o.rangeHigh);
    el<HTMLInputElement>('o-canal-mel').value = String(o.melodyChannel);
    el<HTMLInputElement>('o-canal-ac').value = String(o.chordChannel);
    el<HTMLSelectElement>('o-preset-mel').value = state.presets.melody;
    el<HTMLSelectElement>('o-preset-ac').value = state.presets.chord;
    el<HTMLSelectElement>('o-mapeo').value = o.chord.mapping;
    el<HTMLSelectElement>('o-inv').value = String(o.chord.inversion);
    el<HTMLSelectElement>('o-ap').value = o.chord.voicing;
    el<HTMLSelectElement>('o-bajo').value = o.chord.bass;
    el<HTMLInputElement>('o-bajo-oct').value = String(o.chord.bassOctaves);
    o.chord.variants.forEach((v, i) => (el<HTMLSelectElement>(`o-grado-${i}`).value = v));
    for (const key of CC_FOLLOWERS) writeRoute(CC_UI[key].p, state.cc[key]);
  };

  const read = (): void => {
    const o = state.output;
    state.output = sanitizeOutputSettings({
      melody: el<HTMLInputElement>('o-melodia').checked,
      chords: el<HTMLInputElement>('o-acordes').checked,
      octave: nOr('o-octava', o.octave),
      transpose: nOr('o-transp', o.transpose),
      chordOctave: nOr('o-octacordes', o.chordOctave),
      rangeLow: nOr('o-min', o.rangeLow),
      rangeHigh: nOr('o-max', o.rangeHigh),
      melodyChannel: nOr('o-canal-mel', o.melodyChannel),
      chordChannel: nOr('o-canal-ac', o.chordChannel),
      chord: {
        mapping: el<HTMLSelectElement>('o-mapeo').value as ChordMapping,
        inversion: Number(el<HTMLSelectElement>('o-inv').value) as 0 | 1 | 2,
        voicing: el<HTMLSelectElement>('o-ap').value as Voicing,
        bass: el<HTMLSelectElement>('o-bajo').value as 'off' | 'follow' | 'fixed',
        bassOctaves: nOr('o-bajo-oct', o.chord.bassOctaves),
        variants: DEGREES.map((_, i) => el<HTMLSelectElement>(`o-grado-${i}`).value as ChordVariant),
      },
    });
    state.presets = { melody: el<HTMLSelectElement>('o-preset-mel').value, chord: el<HTMLSelectElement>('o-preset-ac').value };
    const cc = { ...state.cc };
    for (const key of CC_FOLLOWERS) cc[key] = readRoute(CC_UI[key].p, state.cc[key]);
    state.cc = sanitizeCcSettings(cc);
    write();
    try {
      localStorage.setItem(KEY, JSON.stringify({ output: state.output, cc: state.cc, presets: state.presets }));
    } catch {
      /* sin almacenamiento: no se recuerda */
    }
    onChange(state);
  };

  const meters = CC_FOLLOWERS.map((key) => {
    const bar = el(`${CC_UI[key].p}-nivel`);
    return { key, el: bar, fill: bar.firstElementChild as HTMLElement, value: -1 };
  });
  const setCcLevels = (levels: Partial<CcLevels>): void => {
    for (const m of meters) {
      const level = levels[m.key];
      if (level === undefined) continue;
      const v = Math.min(127, Math.max(0, Math.round(Number.isFinite(level) ? level : 0)));
      if (v === m.value) continue;
      m.value = v;
      m.el.setAttribute('aria-valuenow', String(v));
      m.fill.style.transform = `scaleX(${v / 127})`;
    }
  };

  write();
  setCcLevels(allFollowers(0));
  for (const h of all) h.addEventListener('change', read);
  return {
    state: () => state,
    setRange(low, high) {
      el<HTMLInputElement>('o-min').value = String(low);
      el<HTMLInputElement>('o-max').value = String(high);
      read();
    },
    setCcLevels,
  };
}
