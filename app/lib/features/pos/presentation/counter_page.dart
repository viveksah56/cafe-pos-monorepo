import 'package:cafepos_mobile/features/pos/data/models/counter_models.dart';
import 'package:cafepos_mobile/features/pos/presentation/widgets/counter_item_form.dart';

import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';
import 'package:cafepos_mobile/features/orders/presentation/mobile_fulfillment_page.dart';
import 'package:cafepos_mobile/features/billing/presentation/mobile_billing_page.dart';
import 'package:cafepos_mobile/features/workspace/presentation/ops_screen.dart';

class MobileCounterPage extends StatefulWidget {
  const MobileCounterPage({
    super.key,
    required this.api,
    required this.outlet,
    required this.session,
  });
  final CafeApi api;
  final String outlet;
  final StaffSession session;

  @override
  State<MobileCounterPage> createState() => _MobileCounterPageState();
}

class _MobileCounterPageState extends State<MobileCounterPage> {
  final _cash = TextEditingController();
  final _cart = <CounterLine>[];
  List<CounterProduct>? _products;
  List<PosJson> _registers = [];
  String? _selected;
  String? _error;
  String? _commandError;
  bool _busy = false;
  ({String key, PosJson body})? _pendingSale;
  ({String key, PosJson body})? _pendingBill;
  String? _heldOrderSlug;
  String _channel = 'counter';
  PosJson? _lastReceipt;
  Timer? _timer;

  bool get _canSell => [
    'order.create',
    'order.send',
    'invoice.issue',
    'payment.capture_cash',
    'catalog.read',
  ].every(widget.session.can);
  int get _total => _cart.fold(0, (sum, line) => sum + line.total);

  @override
  void initState() {
    super.initState();
    unawaited(_load());
    _timer = Timer.periodic(const Duration(seconds: 12), (_) {
      if (!_busy && isForegroundScreen(context)) unawaited(_load());
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _cash.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final registers = await widget.api.operationList(
        widget.outlet,
        '/counter/registers',
      );
      final products = _canSell
          ? await widget.api.operationList(widget.outlet, '/counter/menu')
          : <PosJson>[];
      if (!mounted) return;
      setState(() {
        _registers = registers;
        if (!registers.any((register) => register['slug'] == _selected)) {
          _selected = registers.firstOrNull?['slug'] as String?;
        }
        _products = products.map(CounterProduct.fromJson).toList();
        _error = null;
      });
    } on Object catch (error) {
      if (mounted) setState(() => _error = apiError(error));
    }
  }

  Future<void> _cashDrawer(PosJson register, PosJson? drawer) async {
    final result = await showDialog<PosJson>(
      context: context,
      builder: (_) => _DrawerForm(drawer: drawer),
    );
    if (result == null || !mounted) return;
    final path = drawer == null
        ? '/counter/registers/${register['slug']}/open'
        : '/counter/drawers/${drawer['slug']}/close';
    setState(() {
      _busy = true;
      _commandError = null;
    });
    try {
      await widget.api.operationWrite(
        widget.outlet,
        path,
        result,
        key: widget.api.newCommandKey(),
      );
      await _load();
    } on Object catch (error) {
      if (mounted) setState(() => _commandError = apiError(error));
      await _load();
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _hold() async {
    final items = _cart.map((line) => line.json).toList();
    await OpsActions(
      api: widget.api,
      session: widget.session,
      outlet: widget.outlet,
      context: context,
      refresh: () {},
    ).command(
      title: 'Hold order',
      path: '/counter/holds',
      fields: const [OpsField('name', 'Order name')],
      body: (values) => {'name': values['name']!.trim(), 'items': items},
      onSuccess: (_) async {
        if (mounted) {
          setState(() {
            _cart.clear();
            _cash.clear();
          });
        }
      },
    );
  }

  Future<void> _recall() async {
    setState(() => _busy = true);
    try {
      final holds = await widget.api.operationList(
        widget.outlet,
        '/counter/holds',
      );
      if (!mounted) return;
      final selected = await showDialog<({PosJson hold, bool discard})>(
        context: context,
        builder: (context) => SimpleDialog(
          title: const Text('Held orders'),
          children: [
            if (holds.isEmpty)
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text('You have no held orders at this outlet.'),
              ),
            for (final hold in holds)
              ListTile(
                title: Text(rowText(hold, 'name')),
                onTap: () =>
                    Navigator.pop(context, (hold: hold, discard: false)),
                trailing: IconButton(
                  tooltip: 'Discard ${rowText(hold, 'name')}',
                  icon: const Icon(Icons.delete_outline),
                  onPressed: () =>
                      Navigator.pop(context, (hold: hold, discard: true)),
                ),
              ),
          ],
        ),
      );
      if (selected == null || !mounted) return;
      final hold = selected.hold;
      if (selected.discard) {
        await OpsActions(
          api: widget.api,
          session: widget.session,
          outlet: widget.outlet,
          context: context,
          refresh: () {},
        ).command(
          title: 'Discard held order',
          description: 'Discard "${rowText(hold, 'name')}"?',
          path: '/counter/holds/${Uri.encodeComponent(rowSlug(hold))}/discard',
        );
        return;
      }
      final menu = _products ?? const [];
      final lines = objectList(hold['items'])
          .map((line) => CounterLine.restore(line, menu))
          .toList();
      setState(() {
        _cart.addAll(lines);
        _heldOrderSlug = rowSlug(hold);
        _cash.clear();
        _commandError = null;
      });
    } on FormatException catch (error) {
      if (mounted) setState(() => _commandError = error.message);
    } catch (error) {
      if (mounted) setState(() => _commandError = apiError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _schedule() async {
    if (_busy ||
        _pendingSale != null ||
        _pendingBill != null ||
        _cart.isEmpty) {
      return;
    }
    final now = DateTime.now();
    final date = await showDatePicker(
      context: context,
      firstDate: now,
      lastDate: now.add(const Duration(days: 366)),
      initialDate: now,
    );
    if (!mounted || date == null) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(now.add(const Duration(hours: 1))),
    );
    if (!mounted || time == null) return;
    final service = DateTime(
      date.year,
      date.month,
      date.day,
      time.hour,
      time.minute,
    );
    if (!service.isAfter(DateTime.now())) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Choose a future service time.')),
      );
      return;
    }
    final total = _total;
    final items = _cart.map((item) => item.json).toList();
    final actions = OpsActions(
      api: widget.api,
      session: widget.session,
      outlet: widget.outlet,
      context: context,
      refresh: () {},
    );
    await actions.command(
      title: 'Schedule pickup or delivery',
      description:
          '${displaySchedule(context, service.toIso8601String())} · ${npr(total)}',
      path: '/fulfillment/scheduled',
      fields: const [
        OpsField(
          'channel',
          'Service',
          options: {'takeaway': 'Pickup', 'delivery': 'Delivery'},
        ),
        OpsField('customerName', 'Customer name'),
        OpsField('contact', 'Customer contact'),
        OpsField(
          'address',
          'Delivery address (delivery only)',
          required: false,
        ),
      ],
      body: (value) {
        final address = value['address']!;
        if (value['channel'] == 'delivery' && address.isEmpty) {
          throw const FormatException('Enter a delivery address.');
        }
        return {
          'channel': value['channel'],
          'customerName': value['customerName'],
          'contact': value['contact'],
          if (value['channel'] == 'delivery') 'address': address,
          'scheduledAt': service.toUtc().toIso8601String(),
          'expectedTotalPaisa': total,
          'items': items,
          if (_heldOrderSlug case final String slug) 'heldOrderSlug': slug,
        };
      },
      onSuccess: (_) async {
        if (!mounted) return;
        setState(() {
          _cart.clear();
          _heldOrderSlug = null;
          _cash.clear();
        });
        if (widget.session.can('order.view')) {
          await actions.open(
            MobileFulfillmentPage(
              api: widget.api,
              session: widget.session,
              outlet: widget.outlet,
            ),
          );
        } else {
          ScaffoldMessenger.of(context)
              .showSnackBar(const SnackBar(content: Text('Booking saved')));
        }
      },
    );
  }

  Future<void> _bill() async {
    if (_busy ||
        _pendingSale != null ||
        (_pendingBill == null && _cart.isEmpty)) {
      return;
    }
    if (_pendingBill == null) {
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Open bill'),
          content: Text(
            'Send the cart to preparation and open a bill for ${npr(_total)}.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Back'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Send and open bill'),
            ),
          ],
        ),
      );
      if (!mounted || confirmed != true) return;
      _pendingBill = (
        key: widget.api.newCommandKey(),
        body: {
          'channel': _channel,
          'expectedSubtotalPaisa': _total,
          'items': _cart.map((line) => line.json).toList(),
          if (_heldOrderSlug case final String slug) 'heldOrderSlug': slug,
        },
      );
    }
    final bill = _pendingBill!;
    setState(() {
      _busy = true;
      _commandError = null;
    });
    String? orderSlug;
    try {
      final result = await widget.api.operationWrite(
        widget.outlet,
        '/billing/counter-orders',
        bill.body,
        key: bill.key,
      );
      orderSlug = result['orderSlug'] as String;
      if (mounted) {
        setState(() {
          _pendingBill = null;
          _cart.clear();
          _heldOrderSlug = null;
          _cash.clear();
        });
      }
    } on Object catch (error) {
      if (mounted) {
        setState(() {
          _commandError = apiError(error);
          if (error is CafeApiException &&
              const {
                'INVALID_INPUT',
                'PRICE_CHANGED',
                'MENU_CHANGED',
                'STOCK_BALANCE',
                'STOCK_SCOPE',
                'SALE_LIMIT',
                'BILL_LIMIT',
                'PERMISSION_DENIED',
                'HELD_ORDER_RESOLVED',
              }.contains(error.code)) {
            _pendingBill = null;
          }
        });
        if (_pendingBill == null) await _load();
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
    if (!mounted || orderSlug == null) return;
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => MobileBillingPage(
          api: widget.api,
          session: widget.session,
          outlet: widget.outlet,
          orderSlug: orderSlug,
        ),
      ),
    );
  }

  Future<void> _sale(PosJson? drawer) async {
    if (_busy || _pendingBill != null) return;
    final received = parsePaisa(_cash.text);
    if (_pendingSale == null) {
      if (received == null ||
          received < _total ||
          _cart.isEmpty ||
          drawer?['status'] != 'open' ||
          _total > 2147483647) {
        return;
      }
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (context) => AlertDialog(
          title: const Text('Record cash sale'),
          content: Text(
            'Total ${npr(_total)}\nReceived ${npr(received)}\nChange ${npr(received - _total)}',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Back'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Confirm cash sale'),
            ),
          ],
        ),
      );
      if (confirmed != true || !mounted) return;
      _pendingSale = (
        key: widget.api.newCommandKey(),
        body: {
          'drawerSlug': drawer!['slug'],
          'channel': _channel,
          'expectedTotalPaisa': _total,
          'tenderedPaisa': received,
          'items': _cart.map((line) => line.json).toList(),
          if (_heldOrderSlug case final String slug) 'heldOrderSlug': slug,
        },
      );
    }
    final pending = _pendingSale!;
    setState(() {
      _busy = true;
      _commandError = null;
    });
    try {
      final receipt = await widget.api.operationWrite(
        widget.outlet,
        '/counter/sales',
        pending.body,
        key: pending.key,
      );
      if (!mounted) return;
      setState(() {
        _lastReceipt = receipt;
        _pendingSale = null;
        _cart.clear();
        _heldOrderSlug = null;
        _cash.clear();
      });
      await _load();
      if (mounted) await _showReceipt(receipt);
    } on CafeApiException catch (error) {
      const declined = {
        'INVALID_INPUT',
        'MENU_CHANGED',
        'PRICE_CHANGED',
        'DRAWER_NOT_OPEN',
        'DRAWER_NOT_FOUND',
        'STOCK_BALANCE',
        'STOCK_SCOPE',
        'INSUFFICIENT_TENDER',
        'DRAWER_LIMIT',
        'SALE_LIMIT',
        'HELD_ORDER_RESOLVED',
      };
      if (mounted) {
        setState(() {
          if (declined.contains(error.code)) _pendingSale = null;
          _commandError = error.message;
        });
      }
      await _load();
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _showReceipt(PosJson receipt) => showDialog<void>(
    context: context,
    builder: (context) => AlertDialog(
      title: const Text('Cash receipt'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SelectableText(receipt['number'] as String),
            const SizedBox(height: 10),
            for (final item in objectList(receipt['items']))
              Text('${item['quantity']} × ${item['name']}'),
            const SizedBox(height: 10),
            Text('Total ${npr(receipt['totalPaisa'] as int)}'),
            Text('Change ${npr(receipt['changePaisa'] as int)}'),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Done'),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final register = _registers
        .where((item) => item['slug'] == _selected)
        .firstOrNull;
    final drawer = register?['drawer'] as PosJson?;
    final locked = _busy || _pendingSale != null || _pendingBill != null;
    final canClose =
        widget.session.can('drawer.close') &&
        (drawer?['status'] != 'review' ||
            widget.session.can('approval.decide'));
    return PopScope(
      canPop: !locked,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Cash counter'),
          actions: [
            IconButton(
              onPressed: _busy ? null : () => unawaited(_load()),
              tooltip: 'Refresh',
              icon: const Icon(Icons.refresh),
            ),
          ],
        ),
        body: ScreenList(
          children: [
            if (_error != null)
              MessagePanel(icon: Icons.cloud_off_outlined, message: _error!),
            if (_products == null && _error == null)
              const Center(child: CircularProgressIndicator()),
            if (_products != null && register == null)
              const Text('No register configured for this outlet.'),
            if (register != null)
              SurfacePanel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (_registers.length > 1)
                      DropdownButton<String>(
                        value: _selected,
                        onChanged: locked
                            ? null
                            : (value) => setState(() => _selected = value),
                        items: [
                          for (final row in _registers)
                            DropdownMenuItem(
                              value: row['slug'] as String,
                              child: Text(row['name'] as String),
                            ),
                        ],
                      )
                    else
                      Text(
                        register['name'] as String,
                        style: Theme.of(context).textTheme.titleMedium,
                      ),
                    Text(
                      drawer == null
                          ? 'Drawer closed'
                          : '${drawer['status'] == 'review' ? 'Needs review' : 'Expected'} · ${npr(drawer['expectedPaisa'] as int)}',
                    ),
                    if ((drawer == null && widget.session.can('drawer.open')) ||
                        (drawer != null && canClose))
                      OutlinedButton(
                        onPressed: locked
                            ? null
                            : () => unawaited(_cashDrawer(register, drawer)),
                        child: Text(
                          drawer == null
                              ? 'Open drawer'
                              : 'Close or review drawer',
                        ),
                      ),
                  ],
                ),
              ),
            if (_commandError != null)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 10),
                child: MessagePanel(
                  icon: Icons.info_outline,
                  message: _commandError!,
                ),
              ),
            if (_canSell) ...[
              const SizedBox(height: 14),
              Text('Menu', style: Theme.of(context).textTheme.titleLarge),
              for (final product in _products ?? <CounterProduct>[])
                ListTile(
                  title: Text(product.name),
                  subtitle: Text(product.category),
                  trailing: Text(npr(product.price)),
                  onTap: locked || _cart.length >= 40
                      ? null
                      : () async {
                          final line = await showDialog<CounterLine>(
                            context: context,
                            builder: (_) => CounterItemForm(product: product),
                          );
                          if (line != null && mounted) {
                            setState(() => _cart.add(line));
                          }
                        },
                ),
              SurfacePanel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'Current order',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    for (final (index, line) in _cart.indexed)
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text('${line.quantity} × ${line.product.name}'),
                        subtitle: Text(npr(line.total)),
                        trailing: IconButton(
                          onPressed: locked
                              ? null
                              : () => setState(() => _cart.removeAt(index)),
                          tooltip: 'Remove item',
                          icon: const Icon(Icons.close),
                        ),
                      ),
                    Text('Total ${npr(_total)}'),
                    if (widget.session.can('order.edit'))
                      Wrap(
                        spacing: 8,
                        children: [
                          if (_heldOrderSlug == null) ...[
                            OutlinedButton(
                              onPressed: locked || _cart.isEmpty ? null : _hold,
                              child: const Text('Hold order'),
                            ),
                            OutlinedButton(
                              onPressed: locked || _cart.isNotEmpty
                                  ? null
                                  : _recall,
                              child: const Text('Recall held order'),
                            ),
                          ] else
                            TextButton(
                              onPressed: locked
                                  ? null
                                  : () => setState(() {
                                      _heldOrderSlug = null;
                                      _cart.clear();
                                      _cash.clear();
                                      _commandError = null;
                                    }),
                              child: const Text('Close recalled order'),
                            ),
                        ],
                      ),
                    if (_pendingBill != null)
                      const Text(
                        'Retry the previous bill before starting another transaction.',
                      ),
                    if (_pendingSale == null && _pendingBill == null) ...[
                      DropdownButtonFormField<String>(
                        initialValue: _channel,
                        decoration: const InputDecoration(labelText: 'Service'),
                        items: const [
                          DropdownMenuItem(
                            value: 'counter',
                            child: Text('Counter'),
                          ),
                          DropdownMenuItem(
                            value: 'takeaway',
                            child: Text('Takeaway'),
                          ),
                        ],
                        onChanged: locked
                            ? null
                            : (channel) => setState(
                                () => _channel = channel ?? 'counter',
                              ),
                      ),
                      const SizedBox(height: 8),
                      TextField(
                        controller: _cash,
                        enabled: !locked,
                        onChanged: (_) => setState(() {}),
                        keyboardType: const TextInputType.numberWithOptions(
                          decimal: true,
                        ),
                        decoration: const InputDecoration(
                          labelText: 'Cash received (NPR)',
                        ),
                      ),
                    ] else if (_pendingSale != null)
                      const Text(
                        'Retry the previous cash sale before starting another.',
                      ),
                    FilledButton(
                      onPressed:
                          _busy ||
                              _pendingBill != null ||
                              (_pendingSale == null &&
                                  (drawer?['status'] != 'open' ||
                                      _cart.isEmpty ||
                                      (parsePaisa(_cash.text) ?? -1) < _total))
                          ? null
                          : () => unawaited(_sale(drawer)),
                      child: Text(
                        _busy
                            ? 'Saving…'
                            : _pendingSale == null
                            ? 'Review cash sale'
                            : 'Retry same sale',
                      ),
                    ),
                    if (widget.session.can('bill.create') &&
                        widget.session.can('bill.view'))
                      OutlinedButton(
                        onPressed:
                            _busy ||
                                _pendingSale != null ||
                                (_pendingBill == null &&
                                    (_cart.isEmpty || _total > 2147483647))
                            ? null
                            : _bill,
                        child: Text(
                          _pendingBill == null
                              ? 'Open bill for other payment'
                              : 'Retry same bill',
                        ),
                      ),
                    OutlinedButton.icon(
                      onPressed: locked || _cart.isEmpty || _total > 2147483647
                          ? null
                          : _schedule,
                      label: const Text('Schedule pickup or delivery'),
                      icon: const Icon(Icons.event_available_outlined),
                    ),
                    if (_lastReceipt != null)
                      TextButton(
                        onPressed: _busy
                            ? null
                            : () => unawaited(_showReceipt(_lastReceipt!)),
                        child: const Text('View last receipt'),
                      ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _DrawerForm extends StatefulWidget {
  const _DrawerForm({required this.drawer});
  final PosJson? drawer;

  @override
  State<_DrawerForm> createState() => _DrawerFormState();
}

class _DrawerFormState extends State<_DrawerForm> {
  late final TextEditingController _amount;
  final _reason = TextEditingController();

  @override
  void initState() {
    super.initState();
    final count = widget.drawer?['countedPaisa'] as int?;
    _amount = TextEditingController(
      text: count == null ? '' : (count / 100).toStringAsFixed(2),
    );
    _reason.text = widget.drawer?['closeReason'] as String? ?? '';
  }

  @override
  void dispose() {
    _amount.dispose();
    _reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final drawer = widget.drawer;
    final amount = parsePaisa(_amount.text);
    final requiresReason =
        drawer != null && amount != null && amount != drawer['expectedPaisa'];
    return AlertDialog(
      title: Text(drawer == null ? 'Open drawer' : 'Close drawer'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: _amount,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              onChanged: (_) => setState(() {}),
              decoration: InputDecoration(
                labelText: drawer == null
                    ? 'Opening cash (NPR)'
                    : 'Cash counted (NPR)',
              ),
            ),
            if (requiresReason)
              TextField(
                controller: _reason,
                maxLength: 500,
                onChanged: (_) => setState(() {}),
                decoration: const InputDecoration(
                  labelText: 'Reason for difference',
                ),
              ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed:
              amount == null || (requiresReason && _reason.text.trim().isEmpty)
              ? null
              : () => Navigator.pop(
                  context,
                  drawer == null
                      ? <String, dynamic>{'openingFloatPaisa': amount}
                      : <String, dynamic>{
                          'expectedVersion': drawer['version'],
                          'countedPaisa': amount,
                          if (requiresReason) 'reason': _reason.text.trim(),
                        },
                ),
          child: const Text('Confirm'),
        ),
      ],
    );
  }
}
