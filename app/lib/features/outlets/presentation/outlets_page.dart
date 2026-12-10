import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/outlets/data/models/outlet.dart';
import 'package:cafepos_mobile/features/outlets/presentation/outlet_page.dart';

class OutletsPage extends StatefulWidget {
  const OutletsPage({super.key, required this.api});
  final CafeApi api;

  @override
  State<OutletsPage> createState() => _OutletsPageState();
}

class _OutletsPageState extends State<OutletsPage> {
  late Future<List<Outlet>> _outlets;
  late Future<BusinessProfile> _business;
  String _search = '';

  @override
  void initState() {
    super.initState();
    _outlets = widget.api.outlets();
    _business = widget.api.business();
  }

  void _reload() {
    setState(() {
      _outlets = widget.api.outlets();
      _business = widget.api.business();
    });
  }

  Future<void> _openCreateOutlet() async {
    final saved = await showDialog<bool>(
      context: context,
      builder: (_) => _OutletSettingsDialog(api: widget.api),
    );
    if (saved == true) _reload();
  }

  Future<void> _openEditOutlet(Outlet outlet) async {
    final saved = await showDialog<bool>(
      context: context,
      builder: (_) => _OutletSettingsDialog(api: widget.api, outlet: outlet),
    );
    if (saved == true) _reload();
  }

  Future<void> _openBranding(BusinessProfile business) async {
    final saved = await showDialog<bool>(
      context: context,
      builder: (_) =>
          _BusinessBrandingDialog(api: widget.api, business: business),
    );
    if (saved == true) _reload();
  }

  @override
  Widget build(BuildContext context) {
    final session = widget.api.session.value;
    final canCreate = session?.permissions.contains('outlet.create') ?? false;
    final canManage =
        session?.permissions.contains('outlet.settings.manage') ?? false;

    return ScreenList(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Outlets',
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Find and open a location assigned to your account.',
                  ),
                ],
              ),
            ),
            if (canCreate)
              FilledButton.icon(
                onPressed: _openCreateOutlet,
                icon: const Icon(Icons.add_rounded),
                label: const Text('New outlet'),
              ),
          ],
        ),
        const SizedBox(height: 16),
        AsyncPanel<BusinessProfile>(
          future: _business,
          retry: _reload,
          builder: (business) => SurfacePanel(
            child: Row(
              children: [
                const Icon(Icons.business_rounded),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        business.name,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                      if (business.tagline != null &&
                          business.tagline!.isNotEmpty)
                        Text(business.tagline!),
                    ],
                  ),
                ),
                if (canManage)
                  OutlinedButton(
                    onPressed: () => _openBranding(business),
                    child: const Text('Branding'),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        TextField(
          onChanged: (value) =>
              setState(() => _search = value.trim().toLowerCase()),
          decoration: const InputDecoration(
            labelText: 'Search outlets',
            prefixIcon: Icon(Icons.search_rounded),
          ),
        ),
        const SizedBox(height: 16),
        AsyncPanel<List<Outlet>>(
          future: _outlets,
          retry: _reload,
          builder: (outlets) {
            final visible = outlets
                .where(
                  (outlet) =>
                      '${outlet.name} ${outlet.timeZone} ${outlet.currency}'
                          .toLowerCase()
                          .contains(_search),
                )
                .toList();
            if (visible.isEmpty) {
              return MessagePanel(
                icon: Icons.storefront_outlined,
                message: outlets.isEmpty
                    ? 'No outlets are assigned to you.'
                    : 'No outlets match your search.',
              );
            }
            return SurfacePanel(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  for (final (index, outlet) in visible.indexed) ...[
                    if (index > 0)
                      const Divider(height: 1, indent: 16, endIndent: 16),
                    ListTile(
                      leading: const Icon(Icons.storefront_rounded),
                      title: Text(outlet.name),
                      subtitle: Text(
                        '${outlet.timeZone} · ${outlet.currency == defaultCurrency ? defaultCurrency : "Currency review required (${outlet.currency})"}${outlet.taxEnabled ? ' · ${outlet.taxLabel} ${(outlet.taxRateBps / 100).toStringAsFixed(0)}%' : ''}',
                      ),
                      trailing: canManage
                          ? IconButton(
                              tooltip: 'Outlet settings',
                              icon: const Icon(Icons.settings_outlined),
                              onPressed: () => _openEditOutlet(outlet),
                            )
                          : const Icon(Icons.chevron_right_rounded),
                      onTap: () => Navigator.of(context).push(
                        MaterialPageRoute<void>(
                          builder: (_) =>
                              OutletPage(api: widget.api, slug: outlet.slug),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            );
          },
        ),
      ],
    );
  }
}

class _OutletSettingsDialog extends StatefulWidget {
  const _OutletSettingsDialog({required this.api, this.outlet});
  final CafeApi api;
  final Outlet? outlet;

  @override
  State<_OutletSettingsDialog> createState() => _OutletSettingsDialogState();
}

class _OutletSettingsDialogState extends State<_OutletSettingsDialog> {
  late final TextEditingController _name;
  late final TextEditingController _tz;
  bool _confirmCurrency = false;

  bool get _needsCurrencyReview =>
      widget.outlet != null && widget.outlet!.currency != defaultCurrency;
  late final TextEditingController _taxLabel;
  late final TextEditingController _taxRate;
  late final TextEditingController _taxId;
  late final TextEditingController _header;
  late final TextEditingController _footer;
  bool _disableLegacyTax = false;
  late bool _taxInclusive;
  late bool _showTaxId;
  bool _working = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final o = widget.outlet;
    _name = TextEditingController(text: o?.name ?? '');
    _tz = TextEditingController(text: o?.timeZone ?? 'Asia/Kathmandu');
    _taxLabel = TextEditingController(text: o?.taxLabel ?? 'VAT');
    _taxRate = TextEditingController(
      text: o != null ? (o.taxRateBps / 100).toString() : '0',
    );
    _taxInclusive = o?.taxInclusive ?? true;
    _taxId = TextEditingController(text: o?.taxId ?? '');
    _header = TextEditingController(text: o?.receiptHeader ?? '');
    _footer = TextEditingController(text: o?.receiptFooter ?? '');
    _showTaxId = o?.receiptShowTaxId ?? false;
  }

  @override
  void dispose() {
    _name.dispose();
    _tz.dispose();
    _taxLabel.dispose();
    _taxRate.dispose();
    _taxId.dispose();
    _header.dispose();
    _footer.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_working) return;
    setState(() {
      _working = true;
      _error = null;
    });
    try {
      final rate = parsePaisa(_taxRate.text.trim());
      if (rate == null || rate > 10000) {
        setState(
          () => _error =
              'Enter a tax rate from 0 to 100 with up to two decimal places.',
        );
        return;
      }
      final payload = <String, dynamic>{
        'name': _name.text.trim(),
        'timeZone': _tz.text.trim(),
        if (_needsCurrencyReview && _confirmCurrency)
          'currency': defaultCurrency,
        if (_disableLegacyTax) 'taxEnabled': false,
        'taxLabel': _taxLabel.text.trim(),
        'taxRateBps': rate,
        'taxInclusive': _taxInclusive,
        'taxId': _taxId.text.trim().isEmpty ? null : _taxId.text.trim(),
        'receiptHeader': _header.text.trim().isEmpty
            ? null
            : _header.text.trim(),
        'receiptFooter': _footer.text.trim().isEmpty
            ? null
            : _footer.text.trim(),
        'receiptShowTaxId': _showTaxId,
      };
      if (widget.outlet == null) {
        await widget.api.createOutlet({
          ...payload,
          'currency': defaultCurrency,
          'seedDefaults': true,
        });
      } else {
        await widget.api.updateOutlet(widget.outlet!.slug, payload);
      }
      if (mounted) Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) setState(() => _error = apiError(error));
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text(widget.outlet == null ? 'New outlet' : 'Outlet settings'),
      content: SizedBox(
        width: 420,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (_error != null) ...[
                ErrorBanner(message: _error!),
                const SizedBox(height: 12),
              ],
              TextField(
                controller: _name,
                decoration: const InputDecoration(labelText: 'Outlet name'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _tz,
                decoration: const InputDecoration(labelText: 'Time zone'),
              ),
              const SizedBox(height: 10),
              if (_needsCurrencyReview) ...[
                Text('Configured currency: ${widget.outlet!.currency}'),
                const Text(
                  'New sales and payments are paused. Review historical records and open payments before confirming NPR.',
                ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Set outlet currency to NPR after review'),
                  value: _confirmCurrency,
                  onChanged: _working
                      ? null
                      : (value) =>
                            setState(() => _confirmCurrency = value ?? false),
                ),
              ] else
                const ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text('Currency'),
                  subtitle: Text(defaultCurrency),
                ),
              const Text(
                'Tax activation requires an approved policy. These fields store configuration for review.',
              ),
              if (widget.outlet?.taxEnabled == true) ...[
                const Text(
                  'Sales are paused. Review existing transactions before disabling the legacy setting.',
                ),
                CheckboxListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Disable legacy tax setting after review'),
                  value: _disableLegacyTax,
                  onChanged: _working
                      ? null
                      : (value) =>
                            setState(() => _disableLegacyTax = value ?? false),
                ),
              ],
              TextField(
                controller: _taxLabel,
                decoration: const InputDecoration(labelText: 'Tax label'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _taxRate,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Tax rate (%)'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _taxId,
                decoration: const InputDecoration(labelText: 'Tax / PAN ID'),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Tax inclusive prices'),
                value: _taxInclusive,
                onChanged: (v) => setState(() => _taxInclusive = v),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Show Tax ID on receipt'),
                value: _showTaxId,
                onChanged: (v) => setState(() => _showTaxId = v),
              ),
              TextField(
                controller: _header,
                decoration: const InputDecoration(labelText: 'Receipt header'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _footer,
                decoration: const InputDecoration(labelText: 'Receipt footer'),
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: _working ? null : () => Navigator.of(context).pop(false),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: _working ? null : _save,
          child: Text(_working ? 'Saving…' : 'Save'),
        ),
      ],
    );
  }
}

class _BusinessBrandingDialog extends StatefulWidget {
  const _BusinessBrandingDialog({required this.api, required this.business});
  final CafeApi api;
  final BusinessProfile business;

  @override
  State<_BusinessBrandingDialog> createState() =>
      _BusinessBrandingDialogState();
}

class _BusinessBrandingDialogState extends State<_BusinessBrandingDialog> {
  late final TextEditingController _name;
  late final TextEditingController _tagline;
  late final TextEditingController _color;
  late final TextEditingController _email;
  late final TextEditingController _phone;
  bool _working = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _name = TextEditingController(text: widget.business.name);
    _tagline = TextEditingController(text: widget.business.tagline ?? '');
    _color = TextEditingController(text: widget.business.accentColor ?? '');
    _email = TextEditingController(text: widget.business.supportEmail ?? '');
    _phone = TextEditingController(text: widget.business.supportPhone ?? '');
  }

  @override
  void dispose() {
    _name.dispose();
    _tagline.dispose();
    _color.dispose();
    _email.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_working) return;
    setState(() {
      _working = true;
      _error = null;
    });
    try {
      await widget.api.updateBusiness({
        'name': _name.text.trim(),
        'tagline': _tagline.text.trim().isEmpty ? null : _tagline.text.trim(),
        'accentColor': _color.text.trim().isEmpty ? null : _color.text.trim(),
        'supportEmail': _email.text.trim().isEmpty ? null : _email.text.trim(),
        'supportPhone': _phone.text.trim().isEmpty ? null : _phone.text.trim(),
      });
      if (mounted) Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) setState(() => _error = apiError(error));
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Business branding'),
      content: SizedBox(
        width: 400,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (_error != null) ...[
                ErrorBanner(message: _error!),
                const SizedBox(height: 12),
              ],
              TextField(
                controller: _name,
                decoration: const InputDecoration(labelText: 'Business name'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _tagline,
                decoration: const InputDecoration(labelText: 'Tagline'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _color,
                decoration: const InputDecoration(
                  labelText: 'Accent color (#RRGGBB)',
                ),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _email,
                decoration: const InputDecoration(labelText: 'Support email'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _phone,
                decoration: const InputDecoration(labelText: 'Support phone'),
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: _working ? null : () => Navigator.of(context).pop(false),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: _working ? null : _save,
          child: Text(_working ? 'Saving…' : 'Save'),
        ),
      ],
    );
  }
}
