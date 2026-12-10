import 'package:cafepos_mobile/core/linking/deep_link_validator.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const validator = DeepLinkValidator(approvedHttpsHosts: {'pos.example.com'});

  test('accepts valid custom scheme and approved HTTPS return links', () {
    final custom = validator.parsePaymentReturn(
      Uri.parse(
        'cafepos://payment-return?provider=khalti&outlet=out-1&tender=tnd-1&pidx=px123&status=completed',
      ),
    );
    expect(custom.provider, 'khalti');
    expect(custom.outletSlug, 'out-1');
    expect(custom.tenderSlug, 'tnd-1');

    final universal = validator.parsePaymentReturn(
      Uri.parse(
        'https://pos.example.com/payment-return?provider=esewa&outlet=out-1&tender=tnd-2',
      ),
    );
    expect(universal.provider, 'esewa');
  });

  test('rejects unknown schemes, untrusted hosts, and missing context', () {
    for (final raw in [
      'http://pos.example.com/payment-return?provider=khalti&outlet=out-1&tender=tnd-1',
      'https://evil.example.net/payment-return?provider=khalti&outlet=out-1&tender=tnd-1',
      'cafepos://other?provider=khalti&outlet=out-1&tender=tnd-1',
      'cafepos://payment-return?provider=unknown&outlet=out-1&tender=tnd-1',
      'cafepos://payment-return?provider=khalti&outlet=../bad&tender=tnd-1',
    ]) {
      expect(
        () => validator.parsePaymentReturn(Uri.parse(raw)),
        throwsA(isA<DeepLinkValidationException>()),
        reason: raw,
      );
    }
  });
}
