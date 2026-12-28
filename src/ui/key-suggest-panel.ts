import { KeyHistogram, scalePreview, suggestScales, type ScaleSuggestion } from '../key';
import { NOTE_NAMES } from '../notes';
import { getScale } from '../scales';

/** Notas cantadas necesarias antes de sugerir nada. */
export const MIN_KEY_NOTES = 5;
/** Tras una preescucha se siguen ignorando notas este tiempo (s): el micro aun puede oir el altavoz. */
export const PREVIEW_GUARD = 0.4;

export interface KeySuggestDeps {
  apply(tonic: number, scaleId: string): void;
  /** Toca las notas, avisa con `onEnd` al acabar o parar y devuelve la funcion que la para. */
  play(notes: readonly number[], onEnd: () => void): () => void;
  /** Reloj en segundos. */
  now?: () => number;
}

export interface KeySuggestPanel {
  /** Nota cantada (altura real, antes de cuantizar). */
  noteOn(note: number): void;
  noteOff(): void;
}

const nameOf = (s: ScaleSuggestion): string => `${NOTE_NAMES[s.tonic]} ${getScale(s.scaleId).name}`;

/** Lista de escalas compatibles con lo cantado: cada una se puede oir y aplicar. */
export function mountKeySuggest(root: HTMLElement, deps: KeySuggestDeps): KeySuggestPanel {
  const now = deps.now ?? (() => performance.now() / 1000);
  const status = document.createElement('p');
  status.id = 'sugerencia';
  status.className = 'pista';
  status.setAttribute('aria-live', 'polite');
  const list = document.createElement('ul');
  list.className = 'escalas-sugeridas';
  list.setAttribute('aria-label', 'Escalas sugeridas');
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Empezar de nuevo';
  root.replaceChildren(status, list, reset);

  const hist = new KeyHistogram();
  let count = 0;
  let shown = '';
  let playing: { button: HTMLButtonElement; stop: () => void } | null = null;
  let deafUntil = -Infinity;

  const preview = (s: ScaleSuggestion, button: HTMLButtonElement): void => {
    const same = playing?.button === button;
    playing?.stop();
    if (same) return;
    hist.noteOff(now());
    button.textContent = 'Parar';
    button.setAttribute('aria-label', `Parar ${nameOf(s)}`);
    const stop = deps.play(scalePreview(s.tonic, s.scaleId), () => {
      playing = null;
      deafUntil = now() + PREVIEW_GUARD;
      button.textContent = 'Oir';
      button.setAttribute('aria-label', `Oir ${nameOf(s)}`);
    });
    playing = { button, stop };
  };

  const row = (s: ScaleSuggestion): HTMLLIElement => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = nameOf(s);
    const hear = document.createElement('button');
    hear.type = 'button';
    hear.textContent = 'Oir';
    hear.setAttribute('aria-label', `Oir ${nameOf(s)}`);
    hear.addEventListener('click', () => preview(s, hear));
    const use = document.createElement('button');
    use.type = 'button';
    use.textContent = 'Aplicar';
    use.setAttribute('aria-label', `Aplicar ${nameOf(s)}`);
    use.addEventListener('click', () => {
      deps.apply(s.tonic, s.scaleId);
      status.textContent = `Aplicada: ${nameOf(s)}.`;
    });
    li.append(name, hear, use);
    return li;
  };

  const render = (): void => {
    const found = count >= MIN_KEY_NOTES ? suggestScales(hist.weights()) : [];
    const key = found.map((s) => `${s.tonic}:${s.scaleId}`).join();
    reset.hidden = count === 0;
    // Solo se rehace si cambia la lista, para no quitar los botones de debajo del dedo.
    if (key === shown && status.textContent) return;
    shown = key;
    list.replaceChildren(...found.map(row));
    list.hidden = found.length === 0;
    if (found.length > 0) status.textContent = 'Escalas que encajan con lo que has cantado:';
    else if (count >= MIN_KEY_NOTES) status.textContent = 'Ninguna escala encaja con lo cantado. Sigue cantando o empieza de nuevo.';
    else status.textContent = 'Canta unas notas para sugerir una tonalidad.';
  };

  reset.addEventListener('click', () => {
    playing?.stop();
    hist.reset();
    count = 0;
    status.textContent = '';
    render();
  });
  render();

  return {
    noteOn(note) {
      if (playing || now() < deafUntil) return;
      hist.noteOn(note, now());
      count++;
      render();
    },
    noteOff() {
      if (playing) return;
      hist.noteOff(now());
      render();
    },
  };
}
