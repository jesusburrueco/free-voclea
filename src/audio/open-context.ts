/** Contexto de audio abierto dentro del gesto del usuario, con su reanudacion ya pedida. */
export interface OpenedContext {
  ctx: AudioContext;
  resumed: Promise<void>;
}

/**
 * Crea el AudioContext y pide resume() de forma sincrona. Hay que llamarlo en el manejador
 * del gesto antes de cualquier await: en iOS, si el gesto se pierde, el contexto queda suspendido.
 */
export function openAudioContext(create: () => AudioContext = () => new AudioContext({ latencyHint: 'interactive' })): OpenedContext {
  const ctx = create();
  const resumed = ctx.resume();
  // Evita un rechazo sin capturar si nadie llega a esperar la promesa (por ejemplo, falla la carga).
  resumed.catch(() => {});
  return { ctx, resumed };
}

/** Ejecuta la carga diferida con el contexto ya abierto; si falla, cierra el contexto y relanza. */
export async function withOpenedContext<T>(opened: OpenedContext, load: (opened: OpenedContext) => Promise<T>): Promise<T> {
  try {
    return await load(opened);
  } catch (err) {
    await opened.ctx.close().catch(() => {});
    throw err;
  }
}
