import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileGatewaysPage extends StatelessWidget {
  const MobileGatewaysPage({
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
    title: 'Payment gateways',
    load: () async {
      final response = await api.operationEnvelope(outlet, '/billing/gateways');
      return [
        {
          'data': response.data,
          'providers': response.meta.details['supportedProviders'],
        },
      ];
    },
    buildRecords: (actions, rows) {
      final current = {
        for (final row in objectList(rows.single['data']))
          rowText(row, 'provider'): row,
      };
      final providers = List<String>.from(rows.single['providers'] as List);
      return [
        if (providers.isEmpty) const OpsCard(title: 'No supported gateways'),
        for (final provider in providers)
          OpsCard(
            title: paymentMethodLabels[provider] ?? provider,
            subtitle: current[provider]?['configurationStatus'] == 'blocked'
                ? 'Unavailable'
                : current[provider]?['enabled'] == true
                ? '${current[provider]?['mode']} · Enabled'
                : current.containsKey(provider)
                ? 'Disabled'
                : 'Merchant profile needed',
            body: [
              if (current[provider]?['merchantId'] case final String merchant)
                Text('Merchant ID · $merchant'),
              if (current[provider]?['credentialVersion']
                  case final int revision)
                Text('Credential v$revision'),
            ],
            actions: [
              if (actions.can('outlet.settings.manage'))
                OutlinedButton(
                  onPressed: () => actions.command(
                    title: 'Save merchant profile',
                    description: 'Use the credentials issued by the provider for this outlet.',
                    path: '/billing/gateways/$provider',
                    method: 'PUT',
                    fields: [
                      OpsField(
                        'mode',
                        'Mode',
                        initial:
                            current[provider]?['mode'] as String? ?? 'sandbox',
                        options: const {'sandbox': 'Sandbox', 'live': 'Live'},
                      ),
                      OpsField(
                        'enabled',
                        'Availability',
                        initial: current[provider]?['enabled'] == true
                            ? 'yes'
                            : 'no',
                        options: const {'yes': 'Enabled', 'no': 'Disabled'},
                      ),
                      OpsField(
                        'merchant',
                        'Merchant ID',
                        apiPath: 'merchantId',
                        initial:
                            current[provider]?['merchantId'] as String? ?? '',
                      ),
                      OpsField(
                        'secret',
                        current.containsKey(provider)
                            ? 'Replacement secret (leave blank to keep current)'
                            : 'Merchant secret',
                        secret: true,
                        apiPath: 'secretKey',
                        required: !current.containsKey(provider),
                      ),
                    ],
                    body: (values) => {
                      'mode': values['mode'],
                      'enabled': values['enabled'] == 'yes',
                      'merchantId': values['merchant'],
                      if (values['secret']?.trim().isNotEmpty == true)
                        'secretKey': values['secret']!.trim(),
                    },
                  ),
                  child: const Text('Configure'),
                ),
            ],
          ),
      ];
    },
  );
}
