part of 'package:cafepos_mobile/core/api/cafe_api.dart';

extension OutletsApi on CafeApi {
  Future<List<Outlet>> outlets() =>
      _list('/outlets?compact=true', Outlet.fromJson);

  Future<Outlet> outlet(String slug) async => Outlet.fromJson(
    _data(
      await _send(
        '/outlets/${Uri.encodeComponent(slug)}?compact=true',
        authenticated: true,
      ),
    ),
  );

  Future<BusinessProfile> business() async => BusinessProfile.fromJson(
    _data(await _send('/business', authenticated: true)),
  );

  Future<BusinessProfile> updateBusiness(Map<String, dynamic> body) async =>
      BusinessProfile.fromJson(
        _data(
          await _send(
            '/business',
            method: 'PATCH',
            authenticated: true,
            commandKey: 'biz-${DateTime.now().microsecondsSinceEpoch}',
            body: body,
          ),
        ),
      );

  Future<Outlet> createOutlet(Map<String, dynamic> body) async {
    final created = Outlet.fromJson(
      _data(
        await _send(
          '/outlets',
          method: 'POST',
          authenticated: true,
          commandKey: 'outlet-${DateTime.now().microsecondsSinceEpoch}',
          body: body,
        ),
      ),
    );
    try {
      await refreshSession();
    } on CafeApiException {
      // The outlet has been saved even if the next session read fails.
    }
    return created;
  }

  Future<Outlet> updateOutlet(String slug, Map<String, dynamic> body) async =>
      Outlet.fromJson(
        _data(
          await _send(
            '/outlets/${Uri.encodeComponent(slug)}',
            method: 'PATCH',
            authenticated: true,
            commandKey: 'outlet-${DateTime.now().microsecondsSinceEpoch}',
            body: body,
          ),
        ),
      );
}
