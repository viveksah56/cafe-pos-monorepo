import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/printing/print_queue.dart';
import 'package:cafepos_mobile/core/printing/printer_config.dart';
import 'package:cafepos_mobile/core/printing/printer_errors.dart';
import 'package:cafepos_mobile/core/printing/printer_service.dart';
import 'package:cafepos_mobile/core/printing/printer_types.dart';

class OutletPrintButton extends StatefulWidget {
  const OutletPrintButton({
    super.key,
    required this.businessSlug,
    required this.outlet,
    required this.label,
    required this.purposes,
    required this.send,
    this.stationSlug,
  });

  final String businessSlug;
  final String outlet;
  final String label;
  final Set<PrinterPurpose> purposes;
  final String? stationSlug;
  final Future<PrintJob> Function(PrinterService, PrinterConfig) send;

  @override
  State<OutletPrintButton> createState() => _OutletPrintButtonState();
}

class _OutletPrintButtonState extends State<OutletPrintButton> {
  static final _service = PrinterService();
  bool _busy = false;

  Future<void> _print() async {
    setState(() => _busy = true);
    try {
      final printers = await OutletPrinterStore().load(
        widget.businessSlug,
        widget.outlet,
      );
      final choices = printers
          .where(
            (printer) =>
                printer.enabled &&
                widget.purposes.contains(printer.purpose) &&
                (printer.stationSlug == null ||
                    printer.stationSlug == widget.stationSlug),
          )
          .toList();
      if (!mounted) return;
      if (choices.isEmpty) {
        _message(
          'No matching printer. Ask an outlet manager to configure one in Equipment.',
        );
        return;
      }
      final printer = await showDialog<PrinterConfig>(
        context: context,
        builder: (context) => SimpleDialog(
          title: Text(widget.label),
          children: [
            for (final printer in choices)
              SimpleDialogOption(
                onPressed: () => Navigator.pop(context, printer),
                child: Text(
                  '${printer.name} · ${printer.paperWidth.millimeters} mm',
                ),
              ),
          ],
        ),
      );
      if (printer == null || !mounted) return;
      await widget.send(_service, printer);
      _message('Print data sent to ${printer.name}.');
    } on PrinterException catch (error) {
      _message(error.message);
    } catch (_) {
      _message(
        'Printing could not be completed. Check the printer before retrying.',
      );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _message(String message) {
    if (mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(message)));
    }
  }

  @override
  Widget build(BuildContext context) => OutlinedButton.icon(
    onPressed: _busy ? null : _print,
    icon: const Icon(Icons.print_outlined),
    label: Text(widget.label),
  );
}
