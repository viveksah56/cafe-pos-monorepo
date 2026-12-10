import 'dart:async';

import 'package:flutter/services.dart' show PlatformException;
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/payments/data/payment_checkout_service.dart';
import 'package:cafepos_mobile/features/payments/data/payment_recovery_model.dart';

class MobileKhaltiCheckout extends StatefulWidget {
  const MobileKhaltiCheckout({
    super.key,
    required this.service,
    required this.outlet,
    required this.tender,
    required this.amountPaisa,
  });

  final PaymentCheckoutService service;
  final String outlet;
  final String tender;
  final int amountPaisa;

  @override
  State<MobileKhaltiCheckout> createState() => _MobileKhaltiCheckoutState();
}

class _MobileKhaltiCheckoutState extends State<MobileKhaltiCheckout> {
  late Future<KhaltiCheckout> _link;
  Timer? _expiry;
  late final AppLifecycleListener _lifecycle;
  bool _launching = false;
  bool _opened = false;
  bool _returned = false;

  Future<KhaltiCheckout> _load() async {
    _expiry?.cancel();
    final link = await widget.service.startKhalti(widget.outlet, widget.tender);
    if (link.expiresAt case final DateTime expiry when mounted) {
      _expiry = Timer(expiry.difference(DateTime.now()), () {
        if (mounted) setState(() {});
      });
    }
    return link;
  }

  @override
  void dispose() {
    _expiry?.cancel();
    _lifecycle.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        if (_opened || _launching) setState(() => _returned = true);
      },
    );
    _link = _load();
  }

  Future<void> _open(Uri link) async {
    if (_launching) return;
    setState(() => _launching = true);
    var opened = false;
    try {
      opened = await launchUrl(link, mode: LaunchMode.externalApplication);
    } on PlatformException {
      // The persisted link can still be opened if a compatible browser becomes available.
    } finally {
      if (mounted) {
        setState(() {
          _launching = false;
          _opened = _opened || opened;
        });
        if (!opened) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Could not open the Khalti checkout.'),
            ),
          );
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Khalti checkout'),
    scrollable: true,
    content: AsyncPanel(
      future: _link,
      errorHint: paymentReviewGuidance,
      builder: (link) => Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 12,
        children: [
          Text(
            npr(widget.amountPaisa),
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const Text(
            'After the customer pays, return to the bill and verify the payment status.',
          ),
          FilledButton.icon(
            onPressed:
                _launching || link.expiresAt?.isAfter(DateTime.now()) == false
                ? null
                : () => _open(link.url),
            icon: const Icon(Icons.open_in_new),
            label: Text(
              link.expiresAt?.isAfter(DateTime.now()) == false
                  ? 'Link expired · verify at the bill'
                  : 'Open Khalti',
            ),
          ),
          if (_opened) ...[
            if (_returned)
              const Text('Confirm the outcome with a server status check.'),
            OutlinedButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Verify at bill'),
            ),
          ],
        ],
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Close'),
      ),
    ],
  );
}
