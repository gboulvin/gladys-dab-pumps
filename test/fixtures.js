// Fake DAB cloud: the shapes of pydabpumps, no network.

export const CONFIGURATION = {
  metadata: {
    params: [
      {
        name: 'PumpStatus',
        type: 'ENUM',
        values: [
          ['0', 'Standby'],
          ['1', 'Running'],
        ],
      },
      {
        name: 'ErrorStatus',
        type: 'ENUM',
        values: [
          ['0', 'No error'],
          ['5', 'Dry run'],
        ],
      },
      { name: 'PressureBar', type: 'MEASURE', unit: 'bar', weight: 0.1 },
      { name: 'PressureSetpoint', type: 'MEASURE', unit: 'bar', weight: 0.1 },
      { name: 'FlowLmin', type: 'MEASURE', unit: 'l/min' },
      { name: 'PowerW', type: 'MEASURE', unit: 'W' },
      { name: 'Serial', type: 'LABEL' },
    ],
  },
};

export function createFakeCloud({ status, online = true } = {}) {
  const calls = [];
  const cloud = {
    calls,
    status: status ?? {
      PumpStatus: 1,
      ErrorStatus: 0,
      PressureBar: 25,
      PressureSetpoint: 30,
      FlowLmin: 60,
      PowerW: 320,
    },
    online,
    client: {
      authenticate: async () => calls.push('authenticate'),
      listInstallations: async () => [{ id: 'i1', name: 'Home' }],
      listDevices: async (installId) => [
        { serial: 'S1', name: 'Esybox', product: 'Esybox', configId: 'c1', installId },
      ],
      getConfiguration: async () => {
        calls.push('configuration');
        return CONFIGURATION;
      },
      getState: async () => {
        calls.push('state');
        return { status: cloud.status, online: cloud.online, lastReceived: null };
      },
    },
  };
  return cloud;
}
