// -----------------------------------------------------------------------------
// Client of the DAB DConnect / DAB Live cloud (there is no local API: the pumps
// talk to the DAB servers only).
//
// Login is an OAuth2 "password" grant against the DAB single sign-on, as the
// DConnect mobile app does; every later call carries the bearer token. The
// endpoints and the app credentials below are the ones documented by the open
// source `pydabpumps` library, the base of the Home Assistant integration.
//
// Never log the username, the password or the tokens.
// -----------------------------------------------------------------------------

const SSO_URL = 'https://dabsso.dabpumps.com';
const TOKEN_PATH = '/auth/realms/dwt-group/protocol/openid-connect/token';
const API_URL = 'https://dconnect.dabpumps.com';

// Public identifiers of the DConnect mobile app (not a secret of the user),
// published by pydabpumps.
const APP_CLIENT_ID = 'DWT-Dconnect-Mobile';
const APP_CLIENT_SECRET = 'ce2713d8-4974-4e0c-a92e-8b942dffd561';

const REQUEST_TIMEOUT_MS = 20_000;
// Renew a token slightly before it expires.
const EXPIRY_MARGIN_MS = 60_000;

export class DabApiError extends Error {
  constructor(message, { status, kind } = {}) {
    super(message);
    this.name = 'DabApiError';
    this.status = status;
    // 'auth' (wrong credentials), 'http' or 'network'.
    this.kind = kind ?? 'http';
  }
}

export function createDabClient({
  username,
  password,
  fetchImpl = globalThis.fetch,
  now = Date.now,
}) {
  let token = null; // { access, refresh, expiresAt }

  async function send(url, init) {
    try {
      return await fetchImpl(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch {
      throw new DabApiError('The DAB cloud is unreachable', { kind: 'network' });
    }
  }

  async function requestToken(form) {
    const response = await send(SSO_URL + TOKEN_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: APP_CLIENT_ID,
        client_secret: APP_CLIENT_SECRET,
        ...form,
      }),
    });
    if (!response.ok) {
      const kind = response.status === 400 || response.status === 401 ? 'auth' : 'http';
      throw new DabApiError(`DAB login refused (HTTP ${response.status})`, {
        status: response.status,
        kind,
      });
    }
    const body = await response.json();
    if (!body.access_token) {
      throw new DabApiError('DAB login answered without an access token', { kind: 'auth' });
    }
    token = {
      access: body.access_token,
      refresh: body.refresh_token ?? null,
      expiresAt: now() + Number(body.expires_in ?? 300) * 1000,
    };
  }

  async function login() {
    if (token?.refresh) {
      try {
        await requestToken({ grant_type: 'refresh_token', refresh_token: token.refresh });
        return;
      } catch (err) {
        if (err.kind === 'network') throw err;
        // The refresh token is spent: fall back to the password.
      }
    }
    await requestToken({ grant_type: 'password', scope: 'openid', username, password });
  }

  async function ensureToken() {
    if (!token || now() >= token.expiresAt - EXPIRY_MARGIN_MS) {
      await login();
    }
  }

  async function get(path, retry = true) {
    await ensureToken();
    const response = await send(API_URL + path, {
      headers: {
        Authorization: `Bearer ${token.access}`,
        'Cache-Control': 'no-store, no-cache, max-age=0',
      },
    });
    if (response.status === 401 && retry) {
      token = null;
      return get(path, false);
    }
    if (!response.ok) {
      throw new DabApiError(`DAB request failed (HTTP ${response.status})`, {
        status: response.status,
        kind: response.status === 401 ? 'auth' : 'http',
      });
    }
    return response.json();
  }

  return {
    /** Check the credentials. */
    async authenticate() {
      token = null;
      await login();
    },

    /** [{ id, name }] */
    async listInstallations() {
      const body = await get('/api/v1/installation');
      const rows = body.values ?? body.rows ?? [];
      return rows.map((row) => ({ id: String(row.installation_id), name: row.name ?? '' }));
    },

    /** [{ serial, name, product, configId, installId }] */
    async listDevices(installId) {
      const body = await get(`/api/v1/installation/${encodeURIComponent(installId)}`);
      return (body.dums ?? [])
        .filter((dum) => dum.serial && dum.configuration_id)
        .map((dum) => ({
          serial: String(dum.serial),
          name: dum.name || dum.ProductName || String(dum.serial),
          product: dum.ProductName ?? dum.configuration_name ?? '',
          configId: String(dum.configuration_id),
          installId,
        }));
    },

    /** The raw configuration: its `metadata.params` describe the status keys. */
    getConfiguration(configId) {
      return get(`/api/v1/configuration/${encodeURIComponent(configId)}`);
    },

    /** { status: { key: raw }, online, lastReceived } */
    async getState(serial) {
      const body = await get(`/dumstate/${encodeURIComponent(serial)}`);
      let status = body.status ?? {};
      if (typeof status === 'string') {
        try {
          status = JSON.parse(status);
        } catch {
          status = {};
        }
      }
      return {
        status,
        online: body.online === undefined ? true : Boolean(body.online),
        lastReceived: body.lastreceived ?? body.statusts ?? null,
      };
    },
  };
}
