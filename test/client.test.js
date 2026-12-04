import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDabClient } from '../src/dab/client.js';

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url, init });
    const route = routes.find((r) => url.includes(r.match));
    const status = route?.status ?? 200;
    return { ok: status < 400, status, json: async () => route?.body ?? {} };
  };
  return { impl, calls };
}

const TOKEN = { match: '/openid-connect/token', body: { access_token: 'tok', expires_in: 300 } };

test('logs in with the password grant, then reuses the token', async () => {
  const { impl, calls } = fakeFetch([
    TOKEN,
    { match: '/api/v1/installation', body: { values: [{ installation_id: 7, name: 'Home' }] } },
  ]);
  const client = createDabClient({ username: 'a@b.c', password: 'pw', fetchImpl: impl });
  assert.deepEqual(await client.listInstallations(), [{ id: '7', name: 'Home' }]);
  await client.listInstallations();
  const logins = calls.filter((c) => c.url.includes('openid-connect'));
  assert.equal(logins.length, 1);
  assert.equal(logins[0].init.body.get('grant_type'), 'password');
  assert.equal(calls.at(-1).init.headers.Authorization, 'Bearer tok');
});

test('a refused login is an auth error that never echoes the credentials', async () => {
  const { impl } = fakeFetch([{ ...TOKEN, status: 400 }]);
  const client = createDabClient({ username: 'a@b.c', password: 'secret-pw', fetchImpl: impl });
  await assert.rejects(client.authenticate(), (err) => {
    assert.equal(err.kind, 'auth');
    assert.ok(!err.message.includes('secret-pw') && !err.message.includes('a@b.c'));
    return true;
  });
});

test('devices and the JSON-encoded status are parsed', async () => {
  const { impl } = fakeFetch([
    TOKEN,
    { match: '/dumstate/', body: { status: '{"PressureBar":25}', online: false } },
    {
      match: '/api/v1/installation/7',
      body: {
        dums: [{ serial: 'S1', configuration_id: 'c1', ProductName: 'Esybox' }, { serial: 'x' }],
      },
    },
  ]);
  const client = createDabClient({ username: 'u', password: 'p', fetchImpl: impl });
  const devices = await client.listDevices('7');
  assert.deepEqual(
    devices.map((d) => [d.serial, d.name, d.configId]),
    [['S1', 'Esybox', 'c1']],
  );
  const state = await client.getState('S1');
  assert.deepEqual(state.status, { PressureBar: 25 });
  assert.equal(state.online, false);
});

test('an unreachable cloud is a network error', async () => {
  const client = createDabClient({
    username: 'u',
    password: 'p',
    fetchImpl: async () => {
      throw new Error('down');
    },
  });
  await assert.rejects(client.authenticate(), { kind: 'network' });
});
