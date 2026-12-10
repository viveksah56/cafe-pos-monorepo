# Supported Thermal Printers

Cafe POS targets ESC/POS-compatible 58 mm and 80 mm thermal printers:

- **Network (Wi-Fi / Ethernet, TCP port 9100):** Supported on both Android and iOS via `NetworkPrinterConnection`.
- **Bluetooth:**
  - Android: Bluetooth Classic (SPP) and BLE via `BLUETOOTH_SCAN` / `BLUETOOTH_CONNECT` runtime permissions.
  - iOS: BLE or MFi ExternalAccessory transports (Bluetooth Classic SPP is not supported on iOS without MFi).

> Physical printer hardware qualification remains pending under `MOB-002` until representative 58 mm and 80 mm units are tested with signed builds.
