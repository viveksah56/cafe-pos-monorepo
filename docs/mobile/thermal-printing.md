# Thermal Printing Architecture

Cafe POS uses a unified ESC/POS printing pipeline under `app/lib/core/printing/`:

- `EscPosEncoder` (`esc_pos_encoder.dart`): Formats 58 mm (32-column) and 80 mm (48-column) receipts and kitchen tickets with UTF-8 encoding, word wrapping, alignment, bold/double-size banners, dividers, and paper cut commands.
- `NetworkPrinterConnection` (`adapters/network_printer.dart`): Connects via `dart:io` `Socket` (default port `9100`) with explicit connection and write timeouts.
- `BluetoothPrinterConnection` (`adapters/bluetooth_printer.dart`): Platform-channel bridge (`com.cafepos.cafepos_mobile/bluetooth_printer`) for Android Bluetooth Classic / iOS BLE & ExternalAccessory transports.
- `PrintQueue` (`print_queue.dart`): Sequential per-printer execution, duplicate-job protection, cancellation, and `requiresReview` (`PRINT_DELIVERY_UNCERTAIN`) state when a write is interrupted.
