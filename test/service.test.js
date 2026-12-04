import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService, ALARM_TRIGGER, CONNECTION_TRIGGER } from '../src/service.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { PUMPS_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { pumpDeviceExternalId } from '../src/devices/pump.js';
import { createFakeCloud } from './fixtures.js';

const CONFIG = { username: 'a@b.c', password: 'pw', poll_frequency: 300 };

function setup(cloud = createFakeCloud(), clock = { t: 1_000_000 }) {
  const gladys = createFakeGladys();
  const service = createService(gladys, { clientFactory: () => cloud.client, now: () => clock.t });
  service.setConfig(CONFIG);
  return { gladys, service, cloud, clock };
}

test('discovery publishes one valid device per pump, with the expected features', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  const devices = service.discoveredDevices();
  assert.equal(devices.length, 1);
  assert.equal(devices[0].external_id, pumpDeviceExternalId(gladys, 'S1'));
  // The SDK fake refuses a malformed payload like the host API does.
  await gladys.publishDiscoveredDevices(devices);
  for (const feature of devices[0].features) {
    for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[column], undefined, `${feature.name}.${column}`);
    }
  }
  assert.deepEqual(
    devices[0].features.map((f) => f.name),
    ['State', 'Pressure', 'Flow', 'Power', 'Alarm', 'Alarm message', 'Online'],
  );
});

test('publishPump sends the decoded values of the pump', async () => {
  const { gladys, service } = setup();
  await service.refresh();
  await service.publishPump('S1');
  const byFeature = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id.split(':').pop(), s]),
  );
  assert.equal(byFeature.pressure.state, 2.5);
  assert.equal(byFeature.flow.state, 3.6);
  assert.equal(byFeature.power.state, 320);
  assert.equal(byFeature.state.text, 'Running');
  assert.equal(byFeature.alarm.state, 0);
  assert.equal(byFeature.online.state, 1);
});

test('ensureFresh shares one cloud read until the refresh interval has passed', async () => {
  const { service, cloud, clock } = setup();
  assert.equal(await service.ensureFresh(), true);
  clock.t += 120_000;
  assert.equal(await service.ensureFresh(), false);
  clock.t += 180_000;
  assert.equal(await service.ensureFresh(), true);
  assert.equal(cloud.calls.filter((c) => c === 'state').length, 2);
});

test('an alarm raised fires pump_alarm once, with its declared data', async () => {
  const { gladys, service, cloud } = setup();
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is not a change');
  cloud.status = { ...cloud.status, ErrorStatus: 5 };
  await service.refresh();
  await service.refresh();
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, ALARM_TRIGGER);
  assert.deepEqual(event.data, {
    device: pumpDeviceExternalId(gladys, 'S1'),
    pump: 'Esybox',
    alarm: 'Dry run',
  });
});

test('going offline fires pump_connection', async () => {
  const { gladys, service, cloud } = setup();
  await service.refresh();
  cloud.online = false;
  await service.refresh();
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, CONNECTION_TRIGGER);
  assert.equal(event.data.status, 'offline');
});

test('without credentials nothing is read', async () => {
  const { service } = setup();
  service.setConfig({});
  assert.equal(service.hasCredentials(), false);
  await assert.rejects(service.refresh(), /not configured/);
});

test('refresh_pumps reads the cloud and returns the declared outputs', async () => {
  const { gladys, service, cloud } = setup();
  cloud.status = { ...cloud.status, ErrorStatus: 5 };
  const outputs = await SCENE_ACTIONS.refresh_pumps(gladys, { fields: {}, service });
  assert.deepEqual(outputs, { pumps: 1, alarms: 1 });
});

test('the widget content is valid, live tiles point at published features', async () => {
  const { gladys, service } = setup();
  const empty = await WIDGETS[PUMPS_STATUS_WIDGET].get(gladys, { settings: {}, service });
  assert.deepEqual(validateWidgetContent(empty), []);

  await service.refresh();
  const content = await WIDGETS[PUMPS_STATUS_WIDGET].get(gladys, { settings: {}, service });
  assert.deepEqual(validateWidgetContent(content), []);
  const published = new Set(
    service.discoveredDevices().flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) assert.ok(published.has(tile.device_feature));
});

test('the widget refresh button reads the cloud, an unknown action fails', async () => {
  const { gladys, service, cloud } = setup();
  const widget = WIDGETS[PUMPS_STATUS_WIDGET];
  const toast = await widget.action(gladys, { actionKey: 'refresh', service });
  assert.ok(toast.en.length <= 200);
  assert.ok(cloud.calls.includes('state'));
  await assert.rejects(widget.action(gladys, { actionKey: 'x', service }), /Unknown widget action/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
