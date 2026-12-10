class PaymentReturnLink {
  const PaymentReturnLink({
    required this.provider,
    required this.outletSlug,
    required this.tenderSlug,
    required this.rawUri,
    this.hintStatus,
    this.providerRef,
  });

  final String provider;
  final String outletSlug;
  final String tenderSlug;
  final Uri rawUri;
  final String? hintStatus;
  final String? providerRef;
}

class DeepLinkValidationException implements Exception {
  const DeepLinkValidationException(this.code, this.message);

  final String code;
  final String message;

  @override
  String toString() => 'DeepLinkValidationException($code): $message';
}

class DeepLinkValidator {
  const DeepLinkValidator({
    this.approvedScheme = 'cafepos',
    this.approvedHttpsHosts = const {},
  });

  final String approvedScheme;
  final Set<String> approvedHttpsHosts;

  PaymentReturnLink parsePaymentReturn(Uri uri) {
    final isCustomScheme =
        uri.scheme == approvedScheme && uri.host == 'payment-return';
    final isApprovedHttps =
        uri.scheme == 'https' &&
        approvedHttpsHosts.contains(uri.host.toLowerCase()) &&
        (uri.path == '/payment-return' ||
            uri.path.startsWith('/payment-return/'));

    if (!isCustomScheme && !isApprovedHttps) {
      throw const DeepLinkValidationException(
        'PAYMENT_RETURN_INVALID',
        'Unrecognized payment return link.',
      );
    }

    final provider =
        uri.queryParameters['provider']?.trim().toLowerCase() ?? '';
    final outlet = uri.queryParameters['outlet']?.trim() ?? '';
    final tender = uri.queryParameters['tender']?.trim() ?? '';
    if (!const {'khalti', 'esewa'}.contains(provider) ||
        !_safeSlug(outlet) ||
        !_safeSlug(tender)) {
      throw const DeepLinkValidationException(
        'PAYMENT_RETURN_INVALID',
        'Payment return link is missing valid outlet or tender context.',
      );
    }

    return PaymentReturnLink(
      provider: provider,
      outletSlug: outlet,
      tenderSlug: tender,
      rawUri: uri,
      hintStatus: uri.queryParameters['status']?.trim().toLowerCase(),
      providerRef:
          uri.queryParameters['pidx']?.trim() ??
          uri.queryParameters['transaction_uuid']?.trim(),
    );
  }

  static bool _safeSlug(String value) =>
      RegExp(r'^[a-zA-Z0-9_-]{3,80}$').hasMatch(value);
}
