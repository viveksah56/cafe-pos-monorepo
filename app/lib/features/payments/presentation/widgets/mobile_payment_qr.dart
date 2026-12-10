import 'dart:async';

import 'package:flutter/services.dart'
    show Clipboard, ClipboardData, PlatformException;
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/design/cafe_qr.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/payments/data/payment_checkout_service.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_model.dart';

class MobilePaymentQr extends StatefulWidget {
  const MobilePaymentQr({
    super.key,
    required this.api,
    required this.outlet,
    required this.tender,
    required this.amountPaisa,
  });
  final CafeApi api;
  final String outlet;
  final String tender;
  final int amountPaisa;

  @override
  State<MobilePaymentQr> createState() => _MobilePaymentQrState();
}

class _MobilePaymentQrState extends State<MobilePaymentQr> {
  late Future<(Uri, DateTime)> _link;
  Timer? _timer;
  bool _expired = false;

  @override
  void initState() {
    super.initState();
    _link = _load();
  }

  Future<(Uri, DateTime)> _load() async {
    final data = await PaymentCheckoutService(widget.api)
        .loadEsewaLink(widget.outlet, widget.tender);
    final link = data['paymentLink'];
    if (link is! PosJson) {
      throw const CafeApiException(
        'A payment QR is unavailable for this tender.',
      );
    }
    final url = Uri.tryParse(link['url'] as String? ?? '');
    final expires = DateTime.tryParse(link['expiresAt'] as String? ?? '');
    if (url == null ||
        !['http', 'https'].contains(url.scheme) ||
        url.host.isEmpty ||
        expires == null) {
      throw const CafeApiException(
        'The payment link returned by Cafe Pos is invalid.',
      );
    }
    if (mounted) {
      _timer?.cancel();
      _timer = Timer(expires.difference(DateTime.now()), () {
        if (mounted) setState(() => _expired = true);
      });
    }
    return (url, expires);
  }

  Future<void> _open(Uri uri) async {
    try {
      if (await launchUrl(uri, mode: LaunchMode.externalApplication)) return;
    } on PlatformException {
      // Keep the copy action available when the device cannot open a browser.
    }
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Could not open a browser. Copy the payment link instead.',
          ),
        ),
      );
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('eSewa payment QR'),
    scrollable: true,
    content: AsyncPanel(
      future: _link,
      errorHint: paymentReviewGuidance,
      builder: (link) {
        final (url, expires) = link;
        if (_expired || !expires.isAfter(DateTime.now())) {
          return MessagePanel(
            icon: Icons.timer_off_outlined,
            message: 'This payment link expired. $paymentReviewGuidance',
          );
        }
        return Column(
          mainAxisSize: MainAxisSize.min,
          spacing: 12,
          children: [
            Text(
              npr(widget.amountPaisa),
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            CafeQr(
              value: url.toString(),
              label: 'Scan to pay ${npr(widget.amountPaisa)} via eSewa',
            ),
            Text(
              ['localhost', '127.0.0.1', '::1'].contains(url.host)
                  ? 'Phone scanning requires an address the phone can reach.'
                  : 'Scan with a phone camera, then verify the payment on the bill.',
            ),
            Wrap(
              spacing: 8,
              children: [
                OutlinedButton(
                  onPressed: () => _open(url),
                  child: const Text('Open checkout'),
                ),
                TextButton(
                  onPressed: () async {
                    await Clipboard.setData(
                      ClipboardData(text: url.toString()),
                    );
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Payment link copied')),
                      );
                    }
                  },
                  child: const Text('Copy link'),
                ),
              ],
            ),
          ],
        );
      },
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Done'),
      ),
    ],
  );
}
