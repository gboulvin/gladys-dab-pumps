// -----------------------------------------------------------------------------
// Decoding of the pump data.
//
// A DAB pump reports a flat `status` object (key -> raw code). The matching
// configuration describes every key (type, unit, weight, labels): this module
// decodes the raw codes with it, then finds the few values Gladys cares about
// (state, pressure, flow, power, alarm). Pump models name their keys
// differently, so the lookup goes by key name AND unit, never by one fixed key.
// -----------------------------------------------------------------------------

const PRESSURE_TO_BAR = { bar: 1, mbar: 0.001, kpa: 0.01, pa: 0.00001, psi: 0.0689476 };
// To cubic metres per hour.
const FLOW_TO_M3H = {
  'm3/h': 1,
  'm³/h': 1,
  'l/min': 0.06,
  lpm: 0.06,
  'l/h': 0.001,
  'l/s': 3.6,
  gpm: 0.2271247,
};
const POWER_TO_W = { w: 1, kw: 1000 };

// Words of a camelCase key that mark a setting rather than a live measure.
const SETTING_WORDS = new Set(
  'setpoint limit max min nominal rated target threshold delta start stop offset'.split(' '),
);
const isSetting = (key) =>
  key.split(/(?=[A-Z])|[_\s]+/).some((word) => SETTING_WORDS.has(word.toLowerCase()));
const STATE_NAMES =
  /^(PumpStatus|PumpState|SystemStatus|SystemState|OperatingMode|RunStatus|Status)$/i;
const ALARM_NAMES =
  /^(ErrorStatus|ErrorCode|ActiveError|CurrentError|Error|AlarmStatus|Alarm|FaultStatus|Fault)$/i;
const NO_ALARM_LABEL = /^(|-|none|no ?(error|alarm|fault)s?|ok|normal)$/i;

const normUnit = (unit) =>
  String(unit ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');

/** Index the `metadata.params` of a configuration by key. */
export function parseParams(configuration) {
  const params = new Map();
  for (const param of configuration?.metadata?.params ?? []) {
    if (!param?.name) continue;
    const values = new Map();
    const list = Array.isArray(param.values) ? param.values : Object.entries(param.values ?? {});
    for (const [code, label] of list) values.set(String(code), String(label));
    params.set(param.name, {
      name: param.name,
      type: String(param.type ?? '').toLowerCase(),
      unit: normUnit(param.unit),
      weight: param.weight === undefined || param.weight === null ? null : Number(param.weight),
      values,
    });
  }
  return params;
}

/** Raw status values may be wrapped as { code, value }. */
function unwrap(raw) {
  if (raw && typeof raw === 'object') return raw.code ?? raw.value ?? null;
  return raw;
}

/** Decode every status key found in the params: { key: { number?, label?, unit } }. */
export function decodeStatus(params, status) {
  const decoded = {};
  for (const [key, rawValue] of Object.entries(status ?? {})) {
    const param = params.get(key);
    const raw = unwrap(rawValue);
    if (!param || raw === null || raw === undefined) continue;
    if (param.type === 'enum') {
      decoded[key] = { code: String(raw), label: param.values.get(String(raw)) ?? String(raw) };
    } else if (param.type === 'measure') {
      const number = Number(raw);
      if (Number.isFinite(number)) {
        const scaled = param.weight ? number * param.weight : number;
        decoded[key] = { number: Math.round(scaled * 1000) / 1000, unit: param.unit };
      }
    }
  }
  return decoded;
}

function findMeasure(params, decoded, nameHint, factors) {
  const candidates = Object.keys(decoded).filter(
    (key) => decoded[key].number !== undefined && factors[decoded[key].unit] !== undefined,
  );
  const usable = candidates.filter((key) => !isSetting(key));
  const ranked = [...usable.filter((key) => nameHint.test(key)), ...usable];
  const key = ranked[0];
  if (!key) return null;
  const { number, unit } = decoded[key];
  return Math.round(number * factors[unit] * 1000) / 1000;
}

/**
 * The values Gladys publishes, in fixed units (bar, m3/h, W). A value the pump
 * does not report is `null`.
 */
export function summarize(params, status) {
  const decoded = decodeStatus(params, status);
  const pressure = findMeasure(params, decoded, /pressure/i, PRESSURE_TO_BAR);
  const flow = findMeasure(params, decoded, /flow/i, FLOW_TO_M3H);
  const power = findMeasure(params, decoded, /power/i, POWER_TO_W);

  const stateKey = Object.keys(decoded).find((key) => decoded[key].label && STATE_NAMES.test(key));
  const alarmKey = Object.keys(decoded).find((key) => decoded[key].label && ALARM_NAMES.test(key));
  const alarmLabel = alarmKey ? decoded[alarmKey].label : null;
  const alarmActive =
    alarmKey !== undefined &&
    decoded[alarmKey].code !== '0' &&
    !NO_ALARM_LABEL.test(alarmLabel.trim());

  return {
    state: stateKey ? decoded[stateKey].label : null,
    pressure,
    flow,
    power,
    hasAlarmData: alarmKey !== undefined,
    alarm: alarmActive,
    alarmText: alarmActive ? alarmLabel : '',
  };
}

/** Which of the published metrics a pump's configuration can provide. */
export function capabilities(params) {
  // The live status is needed to decode units reliably, but the declared
  // params are enough to know which metrics exist.
  const fake = {};
  for (const [key, param] of params) {
    if (param.type === 'measure') fake[key] = 1;
    if (param.type === 'enum') fake[key] = [...param.values.keys()][0] ?? '0';
  }
  const summary = summarize(params, fake);
  return {
    state: summary.state !== null,
    pressure: summary.pressure !== null,
    flow: summary.flow !== null,
    power: summary.power !== null,
    alarm: summary.hasAlarmData,
  };
}
