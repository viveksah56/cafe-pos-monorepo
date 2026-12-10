import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/features/outlets/data/models/outlet.dart';
import 'package:cafepos_mobile/features/workspace/navigation/outlet_modules.dart';

class OutletPage extends StatefulWidget {
  const OutletPage({super.key, required this.api, required this.slug});
  final CafeApi api;
  final String slug;

  @override
  State<OutletPage> createState() => _OutletPageState();
}

class _OutletPageState extends State<OutletPage> {
  late Future<Outlet> _outlet;

  @override
  void initState() {
    super.initState();
    _outlet = widget.api.outlet(widget.slug);
  }

  void _reload() => setState(() => _outlet = widget.api.outlet(widget.slug));

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Outlet details'),
      actions: [
        IconButton(
          onPressed: _reload,
          icon: const Icon(Icons.refresh),
          tooltip: 'Refresh outlet',
        ),
      ],
    ),
    body: ScreenList(
      children: [
        AsyncPanel(
          future: _outlet,
          retry: _reload,
          builder: (outlet) {
            final staff = widget.api.session.value;
            final visible = staff == null
                ? const <OutletModule>[]
                : OutletModule.values
                      .where((module) => module.allows(staff, outlet.slug))
                      .toList();
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 16,
              children: [
                SurfacePanel(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    spacing: 6,
                    children: [
                      Text(
                        outlet.name,
                        style: Theme.of(context).textTheme.headlineMedium,
                      ),
                      Text(outlet.businessDate),
                      Text('${outlet.currency} · ${outlet.timeZone}'),
                    ],
                  ),
                ),
                for (final group in ['Service', 'Finance', 'Stock and setup'])
                  if (visible.any((module) => module.group == group)) ...[
                    Text(group, style: Theme.of(context).textTheme.titleLarge),
                    SurfacePanel(
                      padding: EdgeInsets.zero,
                      child: Column(
                        children: [
                          for (final module in visible.where(
                            (module) => module.group == group,
                          ))
                            CafeActionTile(
                              icon: module.icon,
                              title: module.title,
                              subtitle: module.subtitle,
                              onTap: () => module.open(
                                context,
                                widget.api,
                                staff!,
                                outlet.slug,
                                businessDate: outlet.businessDate,
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                SurfacePanel(
                  child: ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Icon(Icons.tag_outlined),
                    title: const Text('Outlet slug'),
                    subtitle: SelectableText(outlet.slug),
                  ),
                ),
              ],
            );
          },
        ),
      ],
    ),
  );
}
