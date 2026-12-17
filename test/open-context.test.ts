import { describe, expect, it } from 'vitest';
import { openAudioContext, withOpenedContext } from '../src/audio/open-context';

class FakeContext {
  log: string[];
  resumeResult: Promise<void>;
  constructor(log: string[], resumeResult: Promise<void> = Promise.resolve()) {
    this.log = log;
    this.resumeResult = resumeResult;
    log.push('crear');
  }
  resume(): Promise<void> {
    this.log.push('resume');
    return this.resumeResult;
  }
  close(): Promise<void> {
    this.log.push('close');
    return Promise.resolve();
  }
}

const fake = (log: string[], resumeResult?: Promise<void>): (() => AudioContext) => () => new FakeContext(log, resumeResult) as unknown as AudioContext;

describe('openAudioContext', () => {
  it('crea el contexto y pide resume de forma sincrona', () => {
    const log: string[] = [];
    const opened = openAudioContext(fake(log));
    expect(log).toEqual(['crear', 'resume']);
    expect(opened.ctx).toBeInstanceOf(FakeContext);
  });

  it('un resume rechazado sin esperar no deja rechazo sin capturar', async () => {
    const log: string[] = [];
    const opened = openAudioContext(fake(log, Promise.reject(new Error('no'))));
    await expect(opened.resumed).rejects.toThrow('no');
  });
});

describe('withOpenedContext', () => {
  it('el contexto ya esta reanudado antes de la carga diferida', async () => {
    const log: string[] = [];
    const opened = openAudioContext(fake(log));
    const result = await withOpenedContext(opened, async (o) => {
      await Promise.resolve();
      log.push('import');
      return o.ctx;
    });
    expect(log).toEqual(['crear', 'resume', 'import']);
    expect(result).toBe(opened.ctx);
  });

  it('si la carga falla cierra el contexto y relanza', async () => {
    const log: string[] = [];
    const opened = openAudioContext(fake(log));
    await expect(withOpenedContext(opened, () => Promise.reject(new Error('red')))).rejects.toThrow('red');
    expect(log).toEqual(['crear', 'resume', 'close']);
  });
});
