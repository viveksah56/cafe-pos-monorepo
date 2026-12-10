import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

import 'subscription_model.dart';

class SubscriptionService {
  const SubscriptionService(this.api);

  final CafeApi api;

  String _path(String business) =>
      '/businesses/${Uri.encodeComponent(business)}/subscription';

  Future<MobileSubscription?> current(String business) async {
    final response = await api.staffRead(_path(business));
    final subscription = response['subscription'] as PosJson?;
    return subscription == null
        ? null
        : MobileSubscription.fromJson(subscription);
  }

  Future<(List<MobileSubscriptionInvoice>, String?)> invoices(
    String business, {
    String? cursor,
  }) async {
    final request = Uri(
      path: '${_path(business)}/invoices',
      queryParameters: {'limit': '30', 'cursor': ?cursor},
    );
    final response = await api.staffEnvelope(request.toString());
    return (
      objectList(response.data)
          .map(MobileSubscriptionInvoice.fromJson)
          .toList(),
      response.meta.nextCursor,
    );
  }

  Future<List<MobileCustomPlanOffer>> customOffers(String business) async {
    final response = await api.staffRead(
      '/businesses/${Uri.encodeComponent(business)}/custom-plan-offers',
    );
    return objectList(response['offers'])
        .map(MobileCustomPlanOffer.fromJson)
        .toList();
  }
}
