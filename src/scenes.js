// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key` and
// registered by index.js with `gladys.onSceneAction`. Scene TRIGGERS are fired
// by the service (src/service.js) when a read of the DAB cloud shows a change.
//
// A handler resolves the declared scalar `outputs`; throwing fails this action
// only. Never fire a scene event as a consequence of an action received here:
// a scene bound to that event would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the DAB cloud now instead of waiting for the next refresh.
  async refresh_pumps(gladys, { service }) {
    logger.info('Scene action refresh_pumps');
    await service.refresh();
    const pumps = service.pumps();
    return {
      pumps: pumps.length,
      alarms: pumps.filter((pump) => pump.summary.alarm).length,
    };
  },
};
