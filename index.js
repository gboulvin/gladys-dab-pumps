// -----------------------------------------------------------------------------
// Entry point of the DAB Pumps integration: SDK wiring only. The work lives in
// src/service.js (DAB cloud reads, states, scene triggers), src/scenes.js and
// src/widgets.js. Handlers are registered BEFORE connect().
//
// The supervisor provides GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR: `new GladysIntegration()` reads them.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { createService } from './src/service.js';
import { MESSAGES } from './src/messages.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);

// Application-level status shown in the Configuration screen.
async function reportStatus() {
  if (!service.hasCredentials()) {
    await gladys.setConnectionStatus(false, MESSAGES.notConfigured);
  } else if (service.lastError()) {
    await gladys.setConnectionStatus(false, MESSAGES.cloudError(service.lastError()));
  } else {
    await gladys.setConnectionStatus(true);
  }
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the DAB cloud');
  if (!service.hasCredentials()) {
    await gladys.publishDiscoveredDevices([]);
    return;
  }
  try {
    await service.refresh();
  } finally {
    await reportStatus().catch(() => {});
  }
  await gladys.publishDiscoveredDevices(service.discoveredDevices());
});

// --- Polling: Gladys polls each created pump once a minute --------------------
gladys.onPoll(async (device) => {
  if (!service.hasCredentials()) return;
  try {
    await service.ensureFresh();
  } finally {
    await reportStatus().catch(() => {});
  }
  const pump = service.findByDevice(device.external_id);
  if (pump) await service.publishPump(pump.serial);
});

// --- Manifest action: "Test the connection" button ----------------------------
gladys.onAction('test_connection', async () => {
  if (!service.hasCredentials()) return MESSAGES.notConfigured;
  try {
    const count = await service.test();
    return MESSAGES.connected(count);
  } finally {
    await reportStatus().catch(() => {});
  }
});

// --- Scene actions and dashboard widgets --------------------------------------
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, service }));
}
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, service }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, service }),
    );
  }
}

// --- Configuration updated by the user ----------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  service.setConfig(newConfig);
  await reportStatus().catch(() => {});
  refreshWidgets(gladys);
});

// --- Connection lifecycle ------------------------------------------------------
gladys.on('connected', async () => {
  try {
    service.setConfig(await gladys.getConfig());
    if (service.hasCredentials()) {
      await service.refresh().catch((err) => logger.error('First DAB cloud read failed', err));
    }
    await reportStatus();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the DAB Pumps integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
