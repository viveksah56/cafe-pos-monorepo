import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/design/cafe_qr.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

class DynamicQrDialog extends StatelessWidget {
  const DynamicQrDialog({
    super.key,
    required this.providerLabel,
    required this.amountPaisa,
    required this.qrPayload,
    required this.onVerify,
    this.reference,
    this.expiresAt,
    this.verifying = false,
  });

  final String providerLabel;
  final int amountPaisa;
  final String qrPayload;
  final VoidCallback onVerify;
  final String? reference;
  final DateTime? expiresAt;
  final bool verifying;

  @override
  Widget build(BuildContext context) {
    final expired = expiresAt?.isBefore(DateTime.now()) ?? false;
    return AlertDialog(
      title: Text('$providerLabel Dynamic QR'),
      scrollable: true,
      content: Column(
        mainAxisSize: MainAxisSize.min,
        spacing: 12,
        children: [
          CafeQr(value: qrPayload, label: '$providerLabel payment QR code'),
          Text(
            npr(amountPaisa),
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          if (reference != null && reference!.isNotEmpty)
            Text(
              'Ref: $reference',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          Text(
            expired
                ? 'QR window elapsed. Verify payment status before retrying.'
                : 'Scan with $providerLabel, then verify payment status.',
            textAlign: TextAlign.center,
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Close'),
        ),
        FilledButton(
          onPressed: verifying ? null : onVerify,
          child: Text(verifying ? 'Verifying...' : 'Verify payment'),
        ),
      ],
    );
  }
}
