# IoT Light Control dashboard

Frontend built by Ayoub Nassih for a collaborative IoT light-control prototype with Saad. This repository contains the dashboard, not the Azure Function or device scripts in the [team repository](https://github.com/saadas09/IOT-LED-CONTROL).

The interface displays light level and LED state, switches between automatic and manual views, and charts recent readings. It polls the Azure Function endpoint every two seconds and sends manual ON/OFF requests. Connection errors are shown in the UI instead of being treated as valid device readings.

## System context

```mermaid
flowchart LR
  Sensor[Simulated light sensor] --> Hub[Azure IoT Hub]
  Hub --> Grid[Event Grid]
  Grid --> Function[HTTP Azure Function]
  Function --> State[In-memory state]
  Dashboard[This dashboard] -->|GET every 2 seconds| Function
  Dashboard -->|POST manual ON/OFF| Function
```

The code in this repository implements the dashboard and local static server. The team backend parses telemetry and updates process-local state. Its manual endpoint changes that state; the checked-in code does not prove physical LED actuation, persistence across restarts, or a production deployment. The API URL in `dashboard/script.js` is a project endpoint, not a credential.

## Run the frontend

```bash
python start_server.py
```

Open `http://localhost:8000/index.html`. The UI needs a reachable API to show live data. Chart.js is loaded from a CDN. To use a different backend, change `API_BASE_URL` in `dashboard/script.js`.

## Contribution scope

The single commit in this repository is authored by Ayoub and contains the dashboard HTML, CSS, JavaScript, and local server. The broader IoT system was collaborative. Backend, sensor simulation, and Azure configuration should be credited to the team unless individual ownership is documented separately.
