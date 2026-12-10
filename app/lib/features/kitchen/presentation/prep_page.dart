import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/devices/presentation/widgets/outlet_print_button.dart';

import 'printing/kitchen_print_service.dart';
import 'printing/kitchen_ticket_template.dart';

class PrepPage extends StatefulWidget {
  const PrepPage({
    super.key,
    required this.api,
    required this.outlet,
    required this.session,
  });
  final CafeApi api;
  final String outlet;
  final StaffSession session;

  @override
  State<PrepPage> createState() => _PrepPageState();
}

class _PrepPageState extends State<PrepPage> {
  List<PosJson>? _stations;
  List<PosJson>? _tickets;
  String? _station;
  String? _error;
  Timer? _refresh;
  bool _loading = false;
  bool _writing = false;
  final Map<String, String> _commands = {};

  @override
  void initState() {
    super.initState();
    unawaited(_load());
    _refresh = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!_writing && isForegroundScreen(context)) unawaited(_load());
    });
  }

  @override
  void dispose() {
    _refresh?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    if (_loading || !mounted) return;
    _loading = true;
    try {
      final stations = await widget.api.operationList(
        widget.outlet,
        '/prep/stations',
      );
      final selected = _station;
      final matching = stations.where((row) => row['slug'] == selected);
      final slug =
          (matching.firstOrNull ?? stations.firstOrNull)?['slug'] as String?;
      final tickets = slug == null
          ? <PosJson>[]
          : await widget.api.operationList(
              widget.outlet,
              '/prep/stations/$slug/tickets',
            );
      if (!mounted || _station != selected) return;
      final currentVersions = tickets
          .map((ticket) => '${ticket['slug']}:${ticket['version']}:')
          .toList();
      _commands.removeWhere((key, _) => !currentVersions.any(key.startsWith));
      setState(() {
        _stations = stations;
        _station = slug;
        _tickets = tickets;
        _error = null;
      });
    } on Object catch (error) {
      if (mounted) setState(() => _error = apiError(error));
    } finally {
      _loading = false;
    }
  }

  Future<void> _advance(PosJson ticket, String action) async {
    if (_writing) return;
    final fingerprint = '${ticket['slug']}:${ticket['version']}:$action';
    final key = _commands.putIfAbsent(fingerprint, widget.api.newCommandKey);
    setState(() => _writing = true);
    try {
      await widget.api.operationWrite(
        widget.outlet,
        '/prep/tickets/${ticket['slug']}/advance',
        {'expectedVersion': ticket['version'], 'action': action},
        key: key,
      );
      _commands.remove(fingerprint);
      await _load();
    } on Object catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(apiError(error))));
      }
      await _load();
    } finally {
      if (mounted) setState(() => _writing = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Preparation board'),
      actions: [
        IconButton(
          onPressed: () => unawaited(_load()),
          tooltip: 'Refresh',
          icon: const Icon(Icons.refresh),
        ),
      ],
    ),
    body: ScreenList(
      children: [
        if (_error != null)
          MessagePanel(icon: Icons.cloud_off_outlined, message: _error!),
        if (_stations == null && _error == null)
          const Center(child: CircularProgressIndicator()),
        if (_stations?.isEmpty == true)
          const MessagePanel(
            icon: Icons.room_service_outlined,
            message: 'No stations are assigned to you.',
          ),
        if (_stations?.isNotEmpty == true)
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final station in _stations!)
                ChoiceChip(
                  label: Text(station['name'] as String),
                  selected: _station == station['slug'],
                  onSelected: (_) {
                    if (_loading || _writing || _station == station['slug']) {
                      return;
                    }
                    setState(() {
                      _station = station['slug'] as String;
                      _tickets = null;
                    });
                    unawaited(_load());
                  },
                ),
            ],
          ),
        if (_stations?.isNotEmpty == true && _tickets == null && _error == null)
          const Center(child: CircularProgressIndicator()),
        if (_stations?.isNotEmpty == true && _tickets?.isEmpty == true)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 20),
            child: Text('No active tickets at this station.'),
          ),
        for (final ticket in _tickets ?? <PosJson>[])
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: _ticket(ticket),
          ),
      ],
    ),
  );

  Widget _ticket(PosJson ticket) {
    final (label, action, button) = switch (ticket['status']) {
      'queued' => ('Queued', 'start', 'Start preparation'),
      'preparing' => ('Preparing', 'mark_ready', 'Mark ready'),
      'ready' => ('Ready', 'handoff', 'Hand over'),
      _ => ('Complete', '', ''),
    };
    final canAct =
        widget.session.can('ticket.advance') &&
        (action != 'handoff' || widget.session.can('order.fulfill'));
    return SurfacePanel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Order ${ticket['orderNumber']}'),
              Chip(label: Text(label)),
            ],
          ),
          for (final item in objectList(ticket['items'])) ...[
            Text(
              '${item['quantity']} × ${item['name']}',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            if (item['variant'] != null) Text(item['variant'] as String),
            if ((item['modifierNames'] as List).isNotEmpty)
              Text((item['modifierNames'] as List).join(', ')),
            if (item['notes'] != null) Text(item['notes'] as String),
            const SizedBox(height: 7),
          ],
          if (action.isNotEmpty && canAct)
            FilledButton(
              onPressed: _writing || _error != null
                  ? null
                  : () => unawaited(_advance(ticket, action)),
              child: Text(button),
            ),
          if (widget.session.businessSlug case final String businessSlug)
            OutletPrintButton(
              businessSlug: businessSlug,
              outlet: widget.outlet,
              label: 'Print ticket copy',
              purposes: const {
                PrinterPurpose.kitchenTicket,
                PrinterPurpose.barTicket,
              },
              stationSlug: ticket['stationSlug'] as String?,
              send: (service, printer) =>
                  KitchenPrintService(service).printTicket(
                    printer: printer,
                    businessSlug: businessSlug,
                    outletSlug: widget.outlet,
                    ticket: {
                      ...ticket,
                      'stationName': _stations
                          ?.where(
                            (station) =>
                                station['slug'] == ticket['stationSlug'],
                          )
                          .firstOrNull?['name'],
                    },
                    kind: KitchenTicketKind.reprint,
                  ),
            ),
        ],
      ),
    );
  }
}
