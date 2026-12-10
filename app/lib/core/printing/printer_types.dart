enum PrinterConnectionType { network, bluetoothClassic, ble }

enum PrinterPurpose {
  customerReceipt,
  kitchenTicket,
  barTicket,
  fiscalReceipt,
  creditNote,
}

enum PaperWidthMm {
  mm58(58, 32),
  mm80(80, 48);

  const PaperWidthMm(this.millimeters, this.columns);

  final int millimeters;
  final int columns;

  static PaperWidthMm fromMillimeters(int mm) => switch (mm) {
    58 => PaperWidthMm.mm58,
    80 => PaperWidthMm.mm80,
    _ => throw FormatException('Unsupported thermal paper width: $mm mm.'),
  };
}

enum PrintJobStatus {
  queued,
  connecting,
  sending,
  sentToPrinter,
  failed,
  requiresReview,
}
