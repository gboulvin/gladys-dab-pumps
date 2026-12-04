# DAB Pumps

DAB pumps (DAB Live, DConnect): state, pressure, flow, power, alarms

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **DAB Pumps** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your DAB DConnect or DAB Live account, then save and click **Test the connection**. A separate account invited to your installation is recommended: signing in elsewhere with the same account can disconnect it. The integration only talks to the DAB cloud (there is no local connection), and the password is only sent to DAB. The refresh interval (60 s to 1 h, 5 min by default) sets how often the cloud is read.

## Usage

In **Discovery**, scan: each pump of your account is offered as a device. It exposes, when the pump reports them: state, pressure (bar), flow (m³/h), power (W), alarm (on/off) and alarm message, and whether the pump is online. All values are read-only. Pump models name their values differently: the integration finds them by name and unit, so a value your model does not report simply is not offered.

## Scenes and dashboards

- **Triggers**: _Pump alarm_ (a new alarm or error, with variables `pump` and `alarm`) and _Pump connection changed_ (online or offline, with variables `pump` and `status`). Both can be filtered on one pump.
- **Action**: _Refresh the pumps_ reads the DAB cloud now; its outputs are `pumps` (pumps found) and `alarms` (pumps in alarm).
- **Widget** _DAB pumps_: live pressure, flow and power tiles for one pump (choose it in the widget settings), the status of all pumps, and a _Refresh_ button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-dab-pumps/issues).
