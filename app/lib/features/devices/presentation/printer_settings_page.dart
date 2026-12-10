import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/printing/printer_config.dart';
import 'package:cafepos_mobile/core/printing/printer_errors.dart';
import 'package:cafepos_mobile/core/printing/printer_service.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';

class PrinterSettingsPage extends StatefulWidget {
  const PrinterSettingsPage({
    super.key,
    required this.businessSlug,
    required this.outletSlug,
    this.store,
    this.printerService,
  });

  final String businessSlug;
  final String outletSlug;
  final OutletPrinterStore? store;
  final PrinterService? printerService;

  @override
  State<PrinterSettingsPage> createState() => _PrinterSettingsPageState();
}

class _PrinterSettingsPageState extends State<PrinterSettingsPage> {
  late final OutletPrinterStore _store;
  late final PrinterService _service;
  List<PrinterConfig> _printers = const [];
  bool _loading = true;
  String? _status;

  @override
  void initState() {
    super.initState();
    _store = widget.store ?? OutletPrinterStore();
    _service = widget.printerService ?? PrinterService();
    _load();
  }

  Future<void> _load() async {
    try {
      final loaded = await _store.load(widget.businessSlug, widget.outletSlug);
      if (mounted) setState(() => _printers = loaded);
    } catch (_) {
      if (mounted) setState(() => _status = 'Could not read saved printers.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _save(List<PrinterConfig> printers) async {
    setState(() => _loading = true);
    try {
      await _store.save(widget.businessSlug, widget.outletSlug, printers);
      if (mounted) {
        setState(() {
          _printers = printers;
          _status = 'Printer settings saved.';
        });
      }
    } catch (_) {
      if (mounted) setState(() => _status = 'Could not save printer settings.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _edit([PrinterConfig? existing]) async {
    final printer = await showDialog<PrinterConfig>(
      context: context,
      builder: (context) => _PrinterForm(
        existing: existing,
        onSave: (values) {
          final printer = PrinterConfig(
            id:
                existing?.id ??
                'printer-${DateTime.now().microsecondsSinceEpoch}',
            businessSlug: widget.businessSlug,
            outletSlug: widget.outletSlug,
            name: values.name.trim(),
            connectionType: PrinterConnectionType.network,
            paperWidth: values.width,
            purpose: values.purpose,
            host: values.host.trim(),
            port: int.tryParse(values.port) ?? 0,
            stationSlug: existing?.stationSlug,
            enabled: existing?.enabled ?? true,
          );
          try {
            printer.validate(
              expectedBusinessSlug: widget.businessSlug,
              expectedOutletSlug: widget.outletSlug,
            );
            Navigator.pop(context, printer);
          } on PrinterException catch (error) {
            return error.message;
          }
          return null;
        },
      ),
    );
    if (!mounted || printer == null) return;
    await _save([
      ..._printers.where((current) => current.id != printer.id),
      printer,
    ]);
  }

  Future<void> _remove(PrinterConfig printer) async {
    final remove = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('Remove ${printer.name}?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );
    if (mounted && remove == true) {
      await _save(_printers.where((p) => p.id != printer.id).toList());
    }
  }

  Future<void> _testPrint(PrinterConfig printer) async {
    setState(() => _status = 'Sending test print to ${printer.name}...');
    try {
      await _service.printTestPage(
        printer: printer,
        businessSlug: widget.businessSlug,
        outletSlug: widget.outletSlug,
      );
      if (!mounted) return;
      setState(() => _status = 'Test print data sent to ${printer.name}.');
    } on PrinterException catch (error) {
      if (!mounted) return;
      setState(() => _status = '${error.code}: ${error.message}');
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Thermal printers'),
      actions: [
        IconButton(
          tooltip: 'Add network printer',
          onPressed: _loading ? null : () => _edit(),
          icon: const Icon(Icons.add),
        ),
      ],
    ),
    body: _loading
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.all(16),
            children: [
              if (_status != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Text(_status!),
                ),
              if (_printers.isEmpty)
                const Text(
                  'No thermal printers configured for this outlet yet.',
                ),
              for (final printer in _printers)
                Card(
                  child: ListTile(
                    title: Text(printer.name),
                    subtitle: Text(
                      '${printer.connectionType.name} · '
                      '${printer.paperWidth.millimeters}mm · '
                      '${printer.purpose.name}',
                    ),
                    trailing: PopupMenuButton<String>(
                      onSelected: (action) {
                        switch (action) {
                          case 'test':
                            _testPrint(printer);
                          case 'edit':
                            _edit(printer);
                          case 'remove':
                            _remove(printer);
                        }
                      },
                      itemBuilder: (context) => [
                        if (printer.enabled)
                          const PopupMenuItem(
                            value: 'test',
                            child: Text('Test print'),
                          ),
                        if (printer.connectionType ==
                            PrinterConnectionType.network)
                          const PopupMenuItem(
                            value: 'edit',
                            child: Text('Edit'),
                          ),
                        const PopupMenuItem(
                          value: 'remove',
                          child: Text('Remove'),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
  );
}

typedef _PrinterFields = ({
  String name,
  String host,
  String port,
  PaperWidthMm width,
  PrinterPurpose purpose,
});

class _PrinterForm extends StatefulWidget {
  const _PrinterForm({this.existing, required this.onSave});
  final PrinterConfig? existing;
  final String? Function(_PrinterFields) onSave;

  @override
  State<_PrinterForm> createState() => _PrinterFormState();
}

class _PrinterFormState extends State<_PrinterForm> {
  late String _name = widget.existing?.name ?? '';
  late String _host = widget.existing?.host ?? '';
  late String _port = widget.existing?.port.toString() ?? '9100';
  late PaperWidthMm _width = widget.existing?.paperWidth ?? PaperWidthMm.mm80;
  late PrinterPurpose _purpose =
      widget.existing?.purpose ?? PrinterPurpose.customerReceipt;
  String? _error;

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Network printer'),
    scrollable: true,
    content: Column(
      spacing: 10,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextFormField(
          initialValue: _name,
          decoration: const InputDecoration(labelText: 'Printer name'),
          onChanged: (value) => _name = value,
        ),
        TextFormField(
          initialValue: _host,
          decoration: const InputDecoration(labelText: 'Local address'),
          onChanged: (value) => _host = value,
        ),
        TextFormField(
          initialValue: _port,
          keyboardType: TextInputType.number,
          decoration: const InputDecoration(labelText: 'Port'),
          onChanged: (value) => _port = value,
        ),
        DropdownButtonFormField<PaperWidthMm>(
          initialValue: _width,
          decoration: const InputDecoration(labelText: 'Paper width'),
          items: [
            for (final width in PaperWidthMm.values)
              DropdownMenuItem(
                value: width,
                child: Text('${width.millimeters} mm'),
              ),
          ],
          onChanged: (width) {
            if (width != null) _width = width;
          },
        ),
        DropdownButtonFormField<PrinterPurpose>(
          initialValue: _purpose,
          decoration: const InputDecoration(labelText: 'Printer purpose'),
          items: [
            for (final purpose in PrinterPurpose.values)
              DropdownMenuItem(
                value: purpose,
                child: Text(switch (purpose) {
                  PrinterPurpose.kitchenTicket => 'Kitchen ticket',
                  PrinterPurpose.barTicket => 'Bar ticket',
                  PrinterPurpose.customerReceipt => 'Customer receipt',
                  PrinterPurpose.fiscalReceipt => 'Fiscal receipt',
                  PrinterPurpose.creditNote => 'Credit note',
                }),
              ),
          ],
          onChanged: (purpose) {
            if (purpose != null) _purpose = purpose;
          },
        ),
        if (_error case final String error) Text(error),
      ],
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(
        onPressed: () {
          final error = widget.onSave((
            name: _name,
            host: _host,
            port: _port,
            width: _width,
            purpose: _purpose,
          ));
          if (error != null) setState(() => _error = error);
        },
        child: const Text('Save'),
      ),
    ],
  );
}
