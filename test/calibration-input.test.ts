import { describe, expect, it } from 'vitest';
import { DEFAULT_DEVICE, calibrationInput, calibrationOnSelect, rememberCalibration, type CalibrationStore } from '../src/calibration';

const store: CalibrationStore = rememberCalibration(rememberCalibration({}, 'mic-a', { thresholdDb: -50, range: null }, 1), 'mic-b', { thresholdDb: -42, range: { low: 50, high: 70 } }, 2);

describe('calibracion ligada a la entrada en uso', () => {
  it('con el micro activo usa la entrada del motor aunque el selector marque otra', () => {
    expect(calibrationInput('mic-a', 'mic-b')).toBe('mic-a');
    expect(calibrationInput('', 'mic-b')).toBeUndefined();
    const saved = rememberCalibration({}, calibrationInput('', 'mic-b'), { thresholdDb: -48, range: null }, 3);
    expect(Object.keys(saved)).toEqual([DEFAULT_DEVICE]);
  });

  it('con el micro apagado usa la entrada del selector', () => {
    expect(calibrationInput(null, 'mic-b')).toBe('mic-b');
    expect(calibrationInput(null, '')).toBeUndefined();
    expect(calibrationInput(null, undefined)).toBeUndefined();
  });

  it('al elegir otra entrada con el micro activo no aplica su calibracion', () => {
    expect(calibrationOnSelect(store, 'mic-b', true)).toBeNull();
  });

  it('al elegir otra entrada con el micro apagado aplica la suya si existe', () => {
    expect(calibrationOnSelect(store, 'mic-b', false)?.thresholdDb).toBe(-42);
    expect(calibrationOnSelect(store, 'mic-c', false)).toBeNull();
  });
});
