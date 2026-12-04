// -----------------------------------------------------------------------------
// Device type: PUMP. One Gladys device per DAB pump (DAB Live / DConnect),
// identified by its serial number, which the DAB cloud gives and never changes.
// All features are read-only: the integration observes the pumps.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES as CATEGORY,
  DEVICE_FEATURE_TYPES as TYPE,
  DEVICE_FEATURE_UNITS as UNIT,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'pump';

// Feature keys: stored by Gladys, never rename them.
export const FEATURE = {
  STATE: 'state',
  PRESSURE: 'pressure',
  FLOW: 'flow',
  POWER: 'power',
  ALARM: 'alarm',
  ALARM_TEXT: 'alarm_text',
  ONLINE: 'online',
};

// Every feature carries name, min, max, read_only and has_feedback (Gladys
// stores them NOT NULL): 0/0 for a text, 0/1 for a binary.
const FEATURE_SPECS = {
  [FEATURE.STATE]: { name: 'State', category: CATEGORY.TEXT, type: TYPE.TEXT.TEXT, min: 0, max: 0 },
  [FEATURE.PRESSURE]: {
    name: 'Pressure',
    category: CATEGORY.PRESSURE_SENSOR,
    type: TYPE.SENSOR.DECIMAL,
    unit: UNIT.BAR,
    min: 0,
    max: 20,
  },
  [FEATURE.FLOW]: {
    name: 'Flow',
    category: CATEGORY.UNKNOWN,
    type: TYPE.SENSOR.DECIMAL,
    unit: UNIT.CUBIC_METER_PER_HOUR,
    min: 0,
    max: 100,
  },
  [FEATURE.POWER]: {
    name: 'Power',
    category: CATEGORY.ENERGY_SENSOR,
    type: TYPE.ENERGY_SENSOR.POWER,
    unit: UNIT.WATT,
    min: 0,
    max: 5000,
  },
  [FEATURE.ALARM]: {
    name: 'Alarm',
    category: CATEGORY.UNKNOWN,
    type: TYPE.SENSOR.BINARY,
    min: 0,
    max: 1,
  },
  [FEATURE.ALARM_TEXT]: {
    name: 'Alarm message',
    category: CATEGORY.TEXT,
    type: TYPE.TEXT.TEXT,
    min: 0,
    max: 0,
  },
  [FEATURE.ONLINE]: {
    name: 'Online',
    category: CATEGORY.UNKNOWN,
    type: TYPE.SENSOR.BINARY,
    min: 0,
    max: 1,
  },
};

// Which features a pump exposes, from what its configuration can provide.
function featureKeys(capabilities) {
  return [
    capabilities.state && FEATURE.STATE,
    capabilities.pressure && FEATURE.PRESSURE,
    capabilities.flow && FEATURE.FLOW,
    capabilities.power && FEATURE.POWER,
    capabilities.alarm && FEATURE.ALARM,
    capabilities.alarm && FEATURE.ALARM_TEXT,
    FEATURE.ONLINE,
  ].filter(Boolean);
}

export const pumpDeviceExternalId = (gladys, serial) =>
  gladys.externalIds(DEVICE_TYPE, serial).device;

/** The discovery payload of one pump (see src/service.js for its shape). */
export function buildPumpDevice(gladys, pump) {
  const ids = gladys.externalIds(DEVICE_TYPE, pump.serial);
  return {
    name: pump.name,
    external_id: ids.device,
    // Gladys polls the device once a minute; the cloud read is shared and
    // paced by the `poll_frequency` config (see src/service.js).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: featureKeys(pump.capabilities).map((key) => ({
      ...FEATURE_SPECS[key],
      external_id: ids.feature(key),
      read_only: true,
      has_feedback: false,
      keep_history: true,
    })),
  };
}

/** The states to publish for one pump, only for the features it exposes. */
export function buildPumpStates(gladys, pump) {
  const ids = gladys.externalIds(DEVICE_TYPE, pump.serial);
  const { summary, capabilities } = pump;
  const at = (key) => ids.feature(key);
  const states = [{ device_feature_external_id: at(FEATURE.ONLINE), state: pump.online ? 1 : 0 }];
  // An offline pump only has its last known values: do not republish them.
  if (!pump.online) return states;
  if (capabilities.state && summary.state !== null) {
    states.push({ device_feature_external_id: at(FEATURE.STATE), text: summary.state });
  }
  for (const key of [FEATURE.PRESSURE, FEATURE.FLOW, FEATURE.POWER]) {
    if (capabilities[key] && summary[key] !== null) {
      states.push({ device_feature_external_id: at(key), state: summary[key] });
    }
  }
  if (capabilities.alarm) {
    states.push(
      { device_feature_external_id: at(FEATURE.ALARM), state: summary.alarm ? 1 : 0 },
      { device_feature_external_id: at(FEATURE.ALARM_TEXT), text: summary.alarmText || '-' },
    );
  }
  return states;
}
