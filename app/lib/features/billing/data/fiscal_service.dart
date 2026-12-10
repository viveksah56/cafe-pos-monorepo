import 'dart:typed_data';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';

enum FiscalPaper { thermal, a4 }

class FiscalService {
  const FiscalService(this.api);

  final CafeApi api;
  static const route = '/billing/fiscal';

  Future<ApiResponse<Object?>> list(String outlet) =>
      api.operationEnvelope(outlet, route);

  Future<PosJson> preview(String outlet, String slug) =>
      api.operationRead(outlet, '$route/${Uri.encodeComponent(slug)}');

  Future<Uint8List> pdf(String outlet, String slug, FiscalPaper paper) =>
      api.operationPdf(
        outlet,
        '$route/${Uri.encodeComponent(slug)}/pdf?format=${paper.name}',
      );
}
