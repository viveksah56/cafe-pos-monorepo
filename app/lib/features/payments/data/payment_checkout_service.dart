import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

typedef KhaltiCheckout = ({Uri url, DateTime? expiresAt});

class PaymentCheckoutService {
  const PaymentCheckoutService(this.api);

  final CafeApi api;

  String _path(String tender) =>
      '/billing/tenders/${Uri.encodeComponent(tender)}/checkout';

  Future<PosJson> loadEsewaLink(String outlet, String tender) =>
      api.operationRead(outlet, _path(tender));

  Future<KhaltiCheckout> startKhalti(String outlet, String tender) async {
    final data = await api.operationWrite(
      outlet,
      _path(tender),
      {},
      key: api.newCommandKey(),
    );
    final target = data['url'];
    final url = target is String ? Uri.tryParse(target) : null;
    if (data['kind'] != 'redirect' ||
        url == null ||
        url.scheme != 'https' ||
        !{'pay.khalti.com', 'test-pay.khalti.com'}.contains(url.host) ||
        url.port != 443 ||
        url.userInfo.isNotEmpty) {
      throw const CafeApiException('Khalti returned an invalid checkout link.');
    }
    final expiresAt = data['expiresAt'];
    return (
      url: url,
      expiresAt: expiresAt is String ? DateTime.tryParse(expiresAt) : null,
    );
  }
}
