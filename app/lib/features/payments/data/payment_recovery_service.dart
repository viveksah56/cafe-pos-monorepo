import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

class PaymentRecoveryService {
  const PaymentRecoveryService(this.api);

  final CafeApi api;

  Future<(List<PosJson>, String?)> reviews(
    String outlet, {
    String? cursor,
  }) async {
    final path = Uri(
      path: '/payments/reviews',
      queryParameters: {'limit': '30', 'cursor': ?cursor},
    );
    final envelope = await api.operationEnvelope(outlet, path.toString());
    return (objectList(envelope.data), envelope.meta.nextCursor);
  }

  Future<PosJson> details(String outlet, String slug) => api.operationRead(
    outlet,
    '/payments/reviews/${Uri.encodeComponent(slug)}',
  );
}
