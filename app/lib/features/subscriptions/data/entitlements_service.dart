import 'package:cafepos_mobile/core/api/cafe_api.dart';

import 'entitlements_model.dart';

class EntitlementsService {
  const EntitlementsService(this.api);
  final CafeApi api;

  Future<Entitlements> read(String businessSlug) async => Entitlements.fromJson(
    await api.staffRead(
      '/businesses/${Uri.encodeComponent(businessSlug)}/subscription/entitlements',
    ),
  );
}
