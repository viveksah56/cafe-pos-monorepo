import 'dart:async';

import 'package:flutter/services.dart';

import 'deep_link_validator.dart';

class DeepLinkService {
  DeepLinkService({required this.validator, MethodChannel? channel})
    : _channel =
          channel ??
          const MethodChannel('com.cafepos.cafepos_mobile/deep_links');

  final DeepLinkValidator validator;
  final MethodChannel _channel;
  final StreamController<PaymentReturnLink> _controller =
      StreamController<PaymentReturnLink>.broadcast();

  Stream<PaymentReturnLink> get paymentReturns => _controller.stream;

  Future<PaymentReturnLink?> getInitialPaymentReturn() async {
    try {
      final raw = await _channel.invokeMethod<String>('getInitialLink');
      if (raw == null || raw.isEmpty) return null;
      final uri = Uri.tryParse(raw);
      return uri == null ? null : validator.parsePaymentReturn(uri);
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    } on DeepLinkValidationException {
      return null;
    }
  }

  void listen() {
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'onLink' && call.arguments is String) {
        final uri = Uri.tryParse(call.arguments as String);
        if (uri != null) {
          try {
            _controller.add(validator.parsePaymentReturn(uri));
          } on DeepLinkValidationException {
            // Ignore unrecognized or malformed deep links safely.
          }
        }
      }
    });
  }

  void dispose() {
    _channel.setMethodCallHandler(null);
    _controller.close();
  }
}
