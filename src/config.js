// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from Gladys, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the DAB cloud. Gladys polls at most once a
  // minute: slower intervals are applied by sharing one cloud read between
  // the polls (see src/service.js).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    // A form can send a string, or something out of the manifest range.
    poll_frequency: Number.isFinite(frequency)
      ? Math.min(3600, Math.max(60, frequency))
      : DEFAULT_CONFIG.poll_frequency,
  };
}

export const hasCredentials = (config) => config.username !== '' && config.password !== '';
