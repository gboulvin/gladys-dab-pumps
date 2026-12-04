// -----------------------------------------------------------------------------
// Dashboard widgets (manifest `widgets`), keyed by the widget `key`:
//   - get(gladys, { settings, service }): the declarative content, registered
//     with `gladys.onWidgetGet`;
//   - action(gladys, { actionKey, service }): a tapped `button`, registered
//     with `gladys.onWidgetAction`.
// Check the contents with `validateWidgetContent` in the tests.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, DEVICE_TYPE } from './devices/pump.js';

export const PUMPS_STATUS_WIDGET = 'pumps_status';
const ACTIONS = { REFRESH: 'refresh' };

const LIVE_TILES = [
  {
    feature: FEATURE.PRESSURE,
    capability: 'pressure',
    icon: 'activity',
    label: { en: 'Pressure', fr: 'Pression', de: 'Druck', es: 'Presión' },
  },
  {
    feature: FEATURE.FLOW,
    capability: 'flow',
    icon: 'droplet',
    label: { en: 'Flow', fr: 'Débit', de: 'Durchfluss', es: 'Caudal' },
  },
  {
    feature: FEATURE.POWER,
    capability: 'power',
    icon: 'zap',
    label: { en: 'Power', fr: 'Puissance', de: 'Leistung', es: 'Potencia' },
  },
];

const TEXTS = {
  none: {
    en: 'No pump yet. Fill in your DAB account in the integration configuration.',
    fr: "Aucune pompe pour l'instant. Renseignez votre compte DAB dans la configuration.",
    de: 'Noch keine Pumpe. Tragen Sie Ihr DAB-Konto in der Konfiguration ein.',
    es: 'Aún no hay bombas. Introduzca su cuenta DAB en la configuración.',
  },
  offline: { en: 'Offline', fr: 'Hors ligne', de: 'Offline', es: 'Sin conexión' },
  alarm: { en: 'Alarm', fr: 'Alarme', de: 'Alarm', es: 'Alarma' },
  ok: { en: 'OK', fr: 'OK', de: 'OK', es: 'OK' },
  refresh: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
  refreshed: {
    en: 'DAB cloud read again.',
    fr: 'Cloud DAB relu.',
    de: 'DAB-Cloud neu gelesen.',
    es: 'Nube DAB leída de nuevo.',
  },
};

function pumpRow(pump) {
  if (!pump.online) return { value: TEXTS.offline, color: WIDGET_COLORS.NEUTRAL };
  if (pump.summary.alarm) {
    return {
      value: pump.summary.alarmText.slice(0, 40) || TEXTS.alarm,
      color: WIDGET_COLORS.DANGER,
    };
  }
  return { value: (pump.summary.state ?? TEXTS.ok).slice(0, 40), color: WIDGET_COLORS.SUCCESS };
}

export const WIDGETS = {
  [PUMPS_STATUS_WIDGET]: {
    async get(gladys, { settings = {}, service }) {
      const pumps = service.pumps();
      if (pumps.length === 0) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: TEXTS.none }] };
      }
      const chosen = (settings.pump && service.findByDevice(settings.pump)) || pumps[0];
      const ids = gladys.externalIds(DEVICE_TYPE, chosen.serial);
      return {
        ttl_seconds: 60,
        components: [
          // Live tiles: they follow the states published by the integration.
          ...LIVE_TILES.filter((tile) => chosen.capabilities[tile.capability]).map((tile) => ({
            type: 'value',
            label: tile.label,
            icon: tile.icon,
            device_feature: ids.feature(tile.feature),
          })),
          {
            type: 'status',
            items: pumps.slice(0, 10).map((pump) => ({
              label: pump.name.slice(0, 40),
              icon: 'droplet',
              ...pumpRow(pump),
            })),
          },
          {
            type: 'button',
            label: TEXTS.refresh,
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, service }) {
      if (actionKey === ACTIONS.REFRESH) {
        await service.refresh();
        return TEXTS.refreshed;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
