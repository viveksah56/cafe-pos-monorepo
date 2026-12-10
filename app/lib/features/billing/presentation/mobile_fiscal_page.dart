import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_fiscal_preview.dart';

import 'package:cafepos_mobile/features/billing/data/fiscal_service.dart';

import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileFiscalPage extends StatelessWidget {
  const MobileFiscalPage({
    super.key,
    required this.api,
    required this.session,
    required this.outlet,
  });
  final CafeApi api;
  final StaffSession session;
  final String outlet;

  @override
  Widget build(BuildContext context) => OpsScreen(
    api: api,
    session: session,
    outlet: outlet,
    title: 'Fiscal documents',
    load: () async {
      final response = await FiscalService(api).list(outlet);
      return [
        {
          'data': response.data,
          'liveEnabled': response.meta.details['liveEnabled'],
          'preparationEnabled': response.meta.details['preparationEnabled'],
        },
      ];
    },
    buildRecords: (actions, rows) {
      final documents = objectList(rows.single['data']);
      final live = rows.single['liveEnabled'] == true;
      final canPrepare =
          rows.single['preparationEnabled'] == true &&
          actions.can('fiscal.prepare');
      return [
        OpsCard(
          title: live ? 'CBMS submission enabled' : 'CBMS submission disabled',
          subtitle: canPrepare
              ? null
              : 'New fiscal documents require approved financial snapshots.',
          actions: [
            if (canPrepare)
              FilledButton.tonal(
                onPressed: () => stage(actions),
                child: const Text('Prepare fiscal document'),
              ),
          ],
        ),
        if (documents.isEmpty)
          const OpsCard(title: 'No fiscal documents prepared'),
        for (final row in documents)
          OpsCard(
            title: rowText(row, 'number'),
            subtitle: '${row['receipt']} • ${rowStatus(row)}',
            body: [
              Text(
                '${row['date']} · ${row['kind'] == 'credit_note' ? 'Credit note' : 'Invoice'}',
              ),
              if (row['taxablePaisa'] case final int taxable)
                Text('Taxable sales · ${npr(taxable)}'),
              if (row['vatPaisa'] case final int vat) Text('VAT · ${npr(vat)}'),
              if (row['exemptPaisa'] case final int exempt)
                Text('Exempt sales · ${npr(exempt)}'),
              if (row['cbmsCode'] case final int code)
                Text('CBMS response · $code'),
              if (row['submittedAt'] case final String date)
                Text(
                  'Submitted · ${DateTime.tryParse(date)?.toLocal() ?? date}',
                ),
              if (row['status'] == 'review')
                const Text(
                  'Review the provider response and the source receipt.',
                ),
            ],
            actions: [
              if (actions.can('invoice.view'))
                FilledButton.tonal(
                  onPressed: () => actions.open(
                    MobileFiscalPreview(
                      service: FiscalService(api),
                      outlet: outlet,
                      slug: rowSlug(row),
                    ),
                  ),
                  child: const Text('Preview invoice and receipt'),
                ),
              if (live &&
                  row['status'] == 'queued' &&
                  actions.can('fiscal.submit'))
                OutlinedButton(
                  onPressed: () => actions.command(
                    title: 'Submit to CBMS',
                    path: "/billing/fiscal/${rowSlug(row)}/submit",
                    description: 'Submit this approved taxpayer document.',
                  ),
                  child: const Text('Submit to CBMS'),
                ),
            ],
          ),
      ];
    },
  );

  void stage(OpsActions actions) {
    actions.command(
      title: 'Prepare fiscal document',
      path: '/billing/fiscal',
      fields: const [
        OpsField('receipt', 'Receipt slug'),
        OpsField('refund', 'Refund slug for credit note', required: false),
        OpsField('seller', 'Seller PAN'),
        OpsField('buyer', 'Buyer PAN', required: false),
        OpsField('name', 'Buyer name'),
        OpsField('year', 'Fiscal year YYYY.YYY'),
        OpsField('date', 'Nepali date YYYY.MM.DD'),
        OpsField('number', 'Document number'),
        OpsField('taxable', 'Taxable base (NPR)', money: true, initial: '0.00'),
        OpsField('vat', 'VAT (NPR)', money: true, initial: '0.00'),
        OpsField('exempt', 'Exempt sales (NPR)', money: true, initial: '0.00'),
      ],
      body: (form) => {
        'receiptSlug': form['receipt'],
        if (form['refund']!.isNotEmpty) 'refundSlug': form['refund'],
        'sellerPan': form['seller'],
        'buyerPan': form['buyer'],
        'buyerName': form['name'],
        'fiscalYear': form['year'],
        'documentNumber': form['number'],
        'documentDate': form['date'],
        'taxablePaisa': parsePaisa(form['taxable']!),
        'vatPaisa': parsePaisa(form['vat']!),
        'exemptPaisa': parsePaisa(form['exempt']!),
      },
    );
  }
}
