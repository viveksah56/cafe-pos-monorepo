import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';

class ConnectionPage extends StatefulWidget {
  const ConnectionPage({super.key, required this.api});
  final CafeApi api;

  @override
  State<ConnectionPage> createState() => _ConnectionPageState();
}

class _ConnectionPageState extends State<ConnectionPage> {
  late Future<DateTime> _check;

  @override
  void initState() {
    super.initState();
    _check = widget.api.checkReadiness();
  }

  void _refresh() {
    final next = widget.api.checkReadiness();
    setState(() {
      _check = next;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Connection')),
      body: ScreenList(
        children: [
          Text(
            'Service connection',
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 8),
          Text(widget.api.origin.origin),
          const SizedBox(height: 18),
          AsyncPanel<DateTime>(
            future: _check,
            retry: _refresh,
            builder: (checkedAt) {
              final local = checkedAt.toLocal();
              final time = MaterialLocalizations.of(context)
                  .formatTimeOfDay(TimeOfDay.fromDateTime(local));
              return MessagePanel(
                icon: Icons.check_circle_outline_rounded,
                message: 'PostgreSQL connected',
                action: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Last checked at $time'),
                    TextButton.icon(
                      onPressed: _refresh,
                      icon: const Icon(Icons.refresh_rounded),
                      label: const Text('Check again'),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
    );
  }
}
