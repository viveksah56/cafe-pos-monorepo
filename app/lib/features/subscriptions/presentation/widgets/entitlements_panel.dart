import 'package:material_ui/material_ui.dart';
import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';

import '../../data/entitlements_model.dart';
import '../../data/entitlements_service.dart';

class EntitlementsPanel extends StatefulWidget {
  const EntitlementsPanel({
    super.key,
    required this.api,
    required this.businessSlug,
  });

  final CafeApi api;
  final String businessSlug;

  @override
  State<EntitlementsPanel> createState() => _EntitlementsPanelState();
}

class _EntitlementsPanelState extends State<EntitlementsPanel> {
  late Future<Entitlements> _future;
  late final AppLifecycleListener _listener;

  Future<Entitlements> _load() =>
      EntitlementsService(widget.api).read(widget.businessSlug);
  void _reload() => setState(() => _future = _load());

  @override
  void initState() {
    super.initState();
    _future = _load();
    _listener = AppLifecycleListener(onResume: _reload);
    widget.api.entitlementRevision.addListener(_reload);
  }

  @override
  void didUpdateWidget(covariant EntitlementsPanel oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.api != widget.api) {
      oldWidget.api.entitlementRevision.removeListener(_reload);
      widget.api.entitlementRevision.addListener(_reload);
    }
    if (oldWidget.api != widget.api ||
        oldWidget.businessSlug != widget.businessSlug) {
      _future = _load();
    }
  }

  @override
  void dispose() {
    widget.api.entitlementRevision.removeListener(_reload);
    _listener.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AsyncPanel(
    future: _future,
    retry: _reload,
    builder: (data) => SurfacePanel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 8,
        children: [
          Text(
            'Plan access and limits',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          if (data.notice case final String notice) Text(notice),
          for (final entry in data.limits.entries) ...[
            Text(
              '${entry.key.replaceFirst('max_', '').replaceAll('_', ' ')} · ${entry.value.used} used · ${entry.value.capacity}',
            ),
            if (entry.value.overLimit)
              Text(
                '${entry.value.excess} over limit. Free capacity or review a plan change.',
              ),
          ],
          Wrap(
            spacing: 8,
            runSpacing: 4,
            children: [
              for (final feature in data.features.entries)
                Chip(
                  label: Text(
                    '${feature.key.replaceAll('_', ' ')} · ${feature.value ? 'available' : 'restricted'}',
                  ),
                ),
            ],
          ),
        ],
      ),
    ),
  );
}
