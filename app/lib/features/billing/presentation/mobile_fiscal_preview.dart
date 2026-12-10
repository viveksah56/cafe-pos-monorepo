import 'package:material_ui/material_ui.dart';
import 'package:printing/printing.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/design/cafe_qr.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

import 'package:cafepos_mobile/features/billing/data/fiscal_service.dart';

import 'package:cafepos_mobile/features/billing/presentation/widgets/thermal_receipt.dart';

class MobileFiscalPreview extends StatefulWidget {
  const MobileFiscalPreview({
    super.key,
    required this.service,
    required this.outlet,
    required this.slug,
  });

  final FiscalService service;
  final String outlet;
  final String slug;

  @override
  State<MobileFiscalPreview> createState() => _MobileFiscalPreviewState();
}

class _MobileFiscalPreviewState extends State<MobileFiscalPreview> {
  late Future<PosJson> _preview;
  bool _receipt = false;
  bool _exporting = false;

  @override
  void initState() {
    super.initState();
    _preview = widget.service.preview(widget.outlet, widget.slug);
  }

  void _reload() => setState(() {
    _preview = widget.service.preview(widget.outlet, widget.slug);
  });

  Future<void> _export(FiscalPaper format) async {
    if (_exporting) return;
    setState(() => _exporting = true);
    try {
      final bytes = await widget.service.pdf(
        widget.outlet,
        widget.slug,
        format,
      );
      if (!mounted) return;
      final name = '${widget.slug}-${format.name}';
      if (format == FiscalPaper.thermal) {
        await Printing.layoutPdf(
          name: name,
          dynamicLayout: false,
          onLayout: (_) async => bytes,
        );
      } else {
        await Printing.sharePdf(bytes: bytes, filename: '$name.pdf');
      }
    } on Object catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              error is CafeApiException
                  ? apiError(error)
                  : 'Could not open the device print or share menu.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _exporting = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Fiscal receipt'),
      actions: [
        IconButton(
          icon: const Icon(Icons.refresh),
          tooltip: 'Refresh fiscal receipt',
          onPressed: _reload,
        ),
      ],
    ),
    body: ScreenList(
      children: [
        AsyncPanel(
          future: _preview,
          retry: _reload,
          builder: (data) => _content(context, data),
        ),
      ],
    ),
  );

  Widget _content(BuildContext context, PosJson data) {
    final canExport = data['integrity'] == 'matched';
    final receipt = data['receipt'] as PosJson;
    final cbms = data['cbms'] as PosJson;
    final title = data['kind'] == 'credit_note' ? 'Credit note' : 'Tax invoice';
    final theme = Theme.of(context);
    final detail = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        OpsCard(
          title: 'CBMS submission',
          subtitle: '${cbms['status']}',
          body: [
            if (cbms['code'] case final int code) Text('Response code · $code'),
            if (cbms['submittedAt'] case final String time)
              Text('Submitted · ${DateTime.tryParse(time)?.toLocal() ?? time}'),
            Text('Prepared by · ${data['preparedBy']}'),
          ],
        ),
        OpsCard(
          title: 'Receipt references',
          body: [
            Text('Source receipt · ${receipt['number']}'),
            Text('Order · ${receipt['orderNumber']}'),
            if (data['original'] case final PosJson original)
              Text('Original fiscal invoice · ${original['number']}'),
            if (data['refund'] case final PosJson refund)
              Text('Refund · ${npr(rowInt(refund, 'amountPaisa'))}'),
          ],
        ),
      ],
    );
    final paper = _receipt
        ? ThermalReceipt(receipt: receipt)
        : _FiscalPaper(data: data);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 16,
      children: [
        Text('$title ${data['number']}', style: theme.textTheme.headlineSmall),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            FilledButton.icon(
              onPressed: _exporting || !canExport
                  ? null
                  : () => _export(FiscalPaper.thermal),
              icon: const Icon(Icons.print_outlined),
              label: const Text('Print 80 mm'),
            ),
            OutlinedButton.icon(
              onPressed: _exporting || !canExport
                  ? null
                  : () => _export(FiscalPaper.a4),
              icon: const Icon(Icons.ios_share_outlined),
              label: const Text('Share A4 PDF'),
            ),
          ],
        ),
        if (!canExport)
          const Text(
            'This fiscal document does not match its source records. PDF export is unavailable until reconciled.',
          ),
        if (_exporting)
          const LinearProgressIndicator(semanticsLabel: 'Preparing fiscal PDF'),
        SegmentedButton<bool>(
          segments: const [
            ButtonSegment(value: false, label: Text('Fiscal document')),
            ButtonSegment(value: true, label: Text('Source receipt')),
          ],
          selected: {_receipt},
          showSelectedIcon: false,
          onSelectionChanged: (value) =>
              setState(() => _receipt = value.single),
        ),
        LayoutBuilder(
          builder: (context, bounds) {
            if (bounds.maxWidth >= 620) {
              return Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: paper),
                  const SizedBox(width: 16),
                  Expanded(child: detail),
                ],
              );
            }
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 16,
              children: [paper, detail],
            );
          },
        ),
      ],
    );
  }
}

class _FiscalPaper extends StatelessWidget {
  const _FiscalPaper({required this.data});
  final PosJson data;

  @override
  Widget build(BuildContext context) {
    final issuer = data['issuer'] as PosJson;
    final buyer = data['buyer'] as PosJson;
    final totals = data['totals'] as PosJson;
    final receipt = data['receipt'] as PosJson;
    final refund = data['refund'] as PosJson?;
    final cbms = data['cbms'] as PosJson;
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 370),
        child: ColoredBox(
          color: const Color(0xfffffdf3),
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: DefaultTextStyle(
              style: const TextStyle(
                color: Color(0xff2b2118),
                fontFamily: 'monospace',
                fontSize: 13,
                height: 1.35,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                spacing: 7,
                children: [
                  Text(
                    '${issuer['name']}',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  Text('${issuer['outlet']}', textAlign: TextAlign.center),
                  if (issuer['header'] case final String header)
                    Text(header, textAlign: TextAlign.center),
                  Text(
                    'Seller PAN ${issuer['pan']}',
                    textAlign: TextAlign.center,
                  ),
                  const Divider(color: Color(0xffb1a391)),
                  Text(
                    refund == null ? 'TAX INVOICE' : 'CREDIT NOTE',
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  _row('Document', '${data['number']}'),
                  _row('Nepali date', '${data['date']}'),
                  _row('Fiscal year', '${data['fiscalYear']}'),
                  _row('Buyer', '${buyer['name']}'),
                  if (buyer['pan'] case final String pan)
                    _row('Buyer PAN', pan),
                  _row('Source receipt', '${receipt['number']}'),
                  _row('Order', '${receipt['orderNumber']}'),
                  if (data['original'] case final PosJson original)
                    _row('Original invoice', '${original['number']}'),
                  const Divider(color: Color(0xffb1a391)),
                  if (refund != null) ...[
                    _row(
                      'Refund method',
                      paymentMethodLabels[refund['method']] ??
                          '${refund['method']}',
                    ),
                    Text('${refund['reason']}'),
                  ] else ...[
                    for (final item in objectList(receipt['items']))
                      _row(
                        '${item['quantity']} × ${item['name']}',
                        npr(
                          rowInt(item, 'unitPaisa') * rowInt(item, 'quantity'),
                        ),
                      ),
                    if (rowInt(receipt, 'discountPaisa') > 0)
                      _row('Discount', npr(-rowInt(receipt, 'discountPaisa'))),
                    if (rowInt(receipt, 'chargePaisa') > 0)
                      _row(
                        'Service charge',
                        npr(rowInt(receipt, 'chargePaisa')),
                      ),
                  ],
                  const Divider(color: Color(0xffb1a391)),
                  _row('Taxable sales', npr(rowInt(totals, 'taxablePaisa'))),
                  _row('VAT', npr(rowInt(totals, 'vatPaisa'))),
                  _row('Exempt sales', npr(rowInt(totals, 'exemptPaisa'))),
                  _row(
                    refund == null ? 'Total' : 'Total credit',
                    npr(rowInt(totals, 'totalPaisa')),
                    bold: true,
                  ),
                  if (refund == null) ...[
                    for (final payment in objectList(receipt['tenders']))
                      _row(
                        paymentMethodLabels[payment['method']] ?? 'Payment',
                        npr(rowInt(payment, 'amountPaisa')),
                      ),
                    if (receipt['billSlug'] == null)
                      _row(
                        'Cash received',
                        npr(rowInt(receipt, 'tenderedPaisa')),
                      ),
                    if (rowInt(receipt, 'changePaisa') != 0)
                      _row('Change', npr(rowInt(receipt, 'changePaisa'))),
                  ],
                  const Divider(color: Color(0xffb1a391)),
                  Text('CBMS ${cbms['status']}', textAlign: TextAlign.center),
                  Center(
                    child: SizedBox(
                      width: 126,
                      height: 126,
                      child: CafeQr(
                        value: rowText(data, 'referenceCode'),
                        label: 'Cafe Pos document reference',
                      ),
                    ),
                  ),
                  const Text(
                    'Cafe Pos document reference',
                    textAlign: TextAlign.center,
                  ),
                  if (issuer['footer'] case final String footer)
                    Text(footer, textAlign: TextAlign.center),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _row(String label, String value, {bool bold = false}) =>
      DefaultTextStyle.merge(
        style: bold ? const TextStyle(fontWeight: FontWeight.w700) : null,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: Text(label)),
            const SizedBox(width: 8),
            Flexible(
              child: Align(
                alignment: Alignment.centerRight,
                child: Text(value, textAlign: TextAlign.right),
              ),
            ),
          ],
        ),
      );
}
