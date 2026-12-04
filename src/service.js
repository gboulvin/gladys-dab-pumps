// -----------------------------------------------------------------------------
// The pump service: reads the DAB cloud, keeps the last known state of every
// pump, publishes it to Gladys and fires the scene triggers.
//
// One cloud read serves all the pumps and every poll of Gladys (it polls each
// device once a minute): `ensureFresh` skips the read while the last one is
// younger than the `poll_frequency` the user chose.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createDabClient } from './dab/client.js';
import { capabilities, parseParams, summarize } from './dab/model.js';
import { buildPumpDevice, buildPumpStates, pumpDeviceExternalId } from './devices/pump.js';
import { hasCredentials, normalizeConfig } from './config.js';

const logger = createLogger({ name: 'service' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

// Scene trigger keys, as declared in the manifest.
export const ALARM_TRIGGER = 'pump_alarm';
export const CONNECTION_TRIGGER = 'pump_connection';
export const SCENE_TRIGGER_KEYS = [ALARM_TRIGGER, CONNECTION_TRIGGER];

export function createService(gladys, { clientFactory = createDabClient, now = Date.now } = {}) {
  let config = normalizeConfig();
  let client = null;
  let pumps = new Map(); // serial -> pump
  let lastRead = 0;
  let inflight = null;
  let lastError = null;

  async function readCloud() {
    const result = new Map();
    const configurations = new Map();
    for (const install of await client.listInstallations()) {
      for (const dum of await client.listDevices(install.id)) {
        if (!configurations.has(dum.configId)) {
          configurations.set(
            dum.configId,
            parseParams(await client.getConfiguration(dum.configId)),
          );
        }
        const params = configurations.get(dum.configId);
        const state = await client.getState(dum.serial);
        result.set(dum.serial, {
          serial: dum.serial,
          name: dum.name,
          product: dum.product,
          installation: install.name,
          capabilities: capabilities(params),
          online: state.online,
          lastReceived: state.lastReceived,
          summary: summarize(params, state.status),
        });
      }
    }
    return result;
  }

  async function fireEvents(previous, next) {
    // Nothing to compare on the first read: it is not a change.
    if (previous.size === 0) return;
    for (const pump of next.values()) {
      const before = previous.get(pump.serial);
      if (!before) continue;
      const device = pumpDeviceExternalId(gladys, pump.serial);
      if (pump.summary.alarm && !before.summary.alarm) {
        await gladys.publishSceneEvent(ALARM_TRIGGER, {
          device,
          pump: pump.name,
          alarm: pump.summary.alarmText,
        });
      }
      if (pump.online !== before.online) {
        await gladys.publishSceneEvent(CONNECTION_TRIGGER, {
          device,
          pump: pump.name,
          status: pump.online ? 'online' : 'offline',
        });
      }
    }
  }

  async function refresh() {
    if (!hasCredentials(config)) {
      throw new Error('DAB account not configured');
    }
    if (!inflight) {
      inflight = (async () => {
        try {
          const next = await readCloud();
          const previous = pumps;
          pumps = next;
          lastRead = now();
          lastError = null;
          // Only the pumps the user created in Gladys have features to feed.
          const created = new Set((await gladys.getDevices()).map((d) => d.external_id));
          const batch = [...next.values()]
            .filter((pump) => created.has(pumpDeviceExternalId(gladys, pump.serial)))
            .flatMap((pump) => buildPumpStates(gladys, pump));
          for (let i = 0; i < batch.length; i += 100) {
            await gladys.publishStates(batch.slice(i, i + 100));
          }
          await fireEvents(previous, next).catch((err) =>
            logger.error('Publishing the scene events failed', err),
          );
        } catch (err) {
          lastError = err;
          throw err;
        } finally {
          inflight = null;
        }
      })();
    }
    return inflight;
  }

  return {
    setConfig(raw) {
      const next = normalizeConfig(raw);
      const changed = next.username !== config.username || next.password !== config.password;
      config = next;
      if (changed || !client) {
        client = hasCredentials(next)
          ? clientFactory({ username: next.username, password: next.password })
          : null;
        pumps = new Map();
        lastRead = 0;
      }
    },

    hasCredentials: () => hasCredentials(config),
    pumps: () => [...pumps.values()],
    findByDevice: (externalId) =>
      [...pumps.values()].find((pump) => pumpDeviceExternalId(gladys, pump.serial) === externalId),
    lastError: () => lastError,

    /** Read the cloud now (scene action, widget button, scan). */
    refresh,

    /** Read the cloud unless the last read is recent enough. */
    async ensureFresh() {
      if (lastRead && now() - lastRead < config.poll_frequency * 1000 - TOLERANCE_MS) {
        return false;
      }
      await refresh();
      return true;
    },

    /** Check the credentials and count what the account sees. */
    async test() {
      if (!hasCredentials(config)) {
        throw new Error('DAB account not configured');
      }
      await client.authenticate();
      await refresh();
      return pumps.size;
    },

    discoveredDevices() {
      return [...pumps.values()].map((pump) => buildPumpDevice(gladys, pump));
    },

    async publishPump(serial) {
      const pump = pumps.get(serial);
      if (pump) await gladys.publishStates(buildPumpStates(gladys, pump));
    },
  };
}
