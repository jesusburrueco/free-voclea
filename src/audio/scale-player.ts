import { openAudioContext, type OpenedContext } from './open-context';
import { Synth } from './synth';

/** Segundos que dura cada nota de la preescucha. */
export const PREVIEW_STEP = 0.24;
/** Margen para que termine la liberacion de la ultima nota antes de cerrar el contexto. */
const TAIL = 0.3;

type Voice = Pick<Synth, 'noteOn' | 'noteOff'>;

/**
 * Toca una secuencia de notas con el sinte interno en un contexto propio, para que se pueda oir
 * tambien con el micro parado. Hay que llamarla de forma sincrona desde un gesto (requisito de iOS).
 * `onEnd` se llama una sola vez, al acabar o al parar. Devuelve la funcion que la para.
 */
export function playNotes(
  notes: readonly number[],
  onEnd: () => void,
  open: () => OpenedContext = openAudioContext,
  makeSynth: (ctx: AudioContext) => Voice = (ctx) => new Synth(ctx),
): () => void {
  const { ctx, resumed } = open();
  resumed.catch(() => {});
  const synth = makeSynth(ctx);
  let i = 0;
  let ended = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const end = (): void => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    synth.noteOff();
    setTimeout(() => void ctx.close().catch(() => {}), TAIL * 1000);
    onEnd();
  };
  const step = (): void => {
    const note = notes[i++];
    if (note === undefined) return end();
    synth.noteOn(note);
    timer = setTimeout(step, PREVIEW_STEP * 1000);
  };
  step();
  return end;
}
