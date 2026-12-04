import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capabilities, parseParams, summarize } from '../src/dab/model.js';
import { CONFIGURATION } from './fixtures.js';

const params = parseParams(CONFIGURATION);

test('summarize decodes and converts the main values', () => {
  const summary = summarize(params, {
    PumpStatus: 1,
    ErrorStatus: 0,
    PressureBar: 25,
    PressureSetpoint: 30,
    FlowLmin: 60,
    PowerW: 320,
  });
  assert.equal(summary.state, 'Running');
  assert.equal(summary.pressure, 2.5, 'weight applied, the setpoint is ignored');
  assert.equal(summary.flow, 3.6, 'l/min converted to m3/h');
  assert.equal(summary.power, 320);
  assert.equal(summary.alarm, false);
});

test('a non-zero error is an alarm with its label', () => {
  const summary = summarize(params, { ErrorStatus: '5' });
  assert.equal(summary.alarm, true);
  assert.equal(summary.alarmText, 'Dry run');
});

test('units are converted (psi, kW) and wrapped raw values are read', () => {
  const converted = parseParams({
    metadata: {
      params: [
        { name: 'Pressure', type: 'measure', unit: 'psi' },
        { name: 'Power', type: 'measure', unit: 'kW' },
      ],
    },
  });
  const summary = summarize(converted, { Pressure: { code: 10 }, Power: '0.5' });
  assert.equal(summary.pressure, 0.689);
  assert.equal(summary.power, 500);
});

test('capabilities tell what the configuration can provide', () => {
  assert.deepEqual(capabilities(params), {
    state: true,
    pressure: true,
    flow: true,
    power: true,
    alarm: true,
  });
  assert.equal(capabilities(parseParams({})).pressure, false);
});

test('a status without metadata is ignored', () => {
  assert.equal(summarize(params, { Unknown: 3 }).pressure, null);
});
