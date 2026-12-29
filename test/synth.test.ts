import { describe, expect, it, vi } from 'vitest';
import { defaultEnvelope as env, envelopeGain, Synth } from '../src/audio/synth';

describe('envelopeGain', () => {
  it('empieza en 0 y llega a 1 al final del ataque', () => {
    expect(envelopeGain(env, 0)).toBe(0);
    expect(envelopeGain(env, env.attack)).toBeCloseTo(1, 6);
  });
  it('decae hasta el nivel de sostenimiento y lo mantiene', () => {
    expect(envelopeGain(env, env.attack + env.decay)).toBeCloseTo(env.sustain, 6);
    expect(envelopeGain(env, 5)).toBeCloseTo(env.sustain, 6);
  });
  it('la liberacion baja linealmente a 0 desde el nivel actual', () => {
    expect(envelopeGain(env, 1 + env.release / 2, 1)).toBeCloseTo(env.sustain / 2, 6);
    expect(envelopeGain(env, 1 + env.release, 1)).toBe(0);
  });
  it('liberar durante el ataque parte del nivel alcanzado', () => {
    const at = env.attack / 2;
    expect(envelopeGain(env, at, at)).toBeCloseTo(0.5, 6);
  });
});

describe('Synth sin cancelAndHoldAtTime (Firefox)', () => {
  it('noteOff no falla y libera desde el nivel alcanzado', () => {
    const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(), setTargetAtTime: vi.fn() });
    const gains: ReturnType<typeof param>[] = [];
    const node = (extra: object): object => ({ connect: (n: unknown) => n, disconnect: vi.fn(), ...extra });
    const stop = vi.fn();
    const ctx = {
      currentTime: 0,
      destination: {},
      createGain: () => {
        const gain = param();
        gains.push(gain);
        return node({ gain });
      },
      createBiquadFilter: () => node({ frequency: param() }),
      createOscillator: () => node({ frequency: param(), detune: param(), start: vi.fn(), stop }),
    };
    const synth = new Synth(ctx as unknown as AudioContext);
    synth.noteOn(60);
    ctx.currentTime = env.attack / 2;
    synth.noteOff();
    const voice = gains.at(-1);
    expect(voice?.cancelScheduledValues).toHaveBeenCalledWith(env.attack / 2);
    // A mitad del ataque la ganancia va por 0,5: ni salto a 1 ni corte a 0.
    expect(voice?.setValueAtTime.mock.lastCall?.[0]).toBeCloseTo(0.5, 6);
    expect(voice?.linearRampToValueAtTime.mock.lastCall).toEqual([0, env.attack / 2 + env.release]);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(synth.playing).toBe(false);
  });
});
