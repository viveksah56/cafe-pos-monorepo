import 'dart:async';
import 'dart:convert';

import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/core/models/operation_models.dart';
import 'package:cafepos_mobile/features/auth/data/models/staff_session.dart';

typedef OpsBuilder = List<Widget> Function(
  OpsActions actions,
  List<PosJson> rows,
);

class OpsScreen extends StatefulWidget {
  const OpsScreen({
    super.key,
    required this.api,
    required this.session,
    this.outlet,
    required this.title,
    required this.load,
    required this.buildRecords,
    this.pollEvery,
  });

  final CafeApi api;
  final StaffSession session;
  final String? outlet;
  final String title;
  final Future<List<PosJson>> Function() load;
  final OpsBuilder buildRecords;
  final Duration? pollEvery;

  @override
  State<OpsScreen> createState() => _OpsScreenState();
}

class _OpsScreenState extends State<OpsScreen> {
  late Future<List<PosJson>> _records;
  Timer? _poll;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _records = _request();
    if (widget.pollEvery case final interval?) {
      _poll = Timer.periodic(interval, (_) {
        if (!_loading && isForegroundScreen(context)) refresh();
      });
    }
  }

  Future<List<PosJson>> _request() {
    final pending = widget.load();
    _loading = true;
    void finished() {
      if (identical(_records, pending)) _loading = false;
    }

    unawaited(
      pending.then((_) => finished(), onError: (Object _) => finished()),
    );
    return pending;
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  void refresh() {
    if (!mounted) return;
    final records = _request();
    setState(() {
      _records = records;
    });
  }

  @override
  Widget build(BuildContext context) {
    final actions = OpsActions(
      api: widget.api,
      session: widget.session,
      outlet: widget.outlet,
      context: context,
      refresh: refresh,
    );
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.title),
        actions: [
          IconButton(
            tooltip: 'Refresh',
            icon: const Icon(Icons.refresh),
            onPressed: refresh,
          ),
        ],
      ),
      body: ScreenList(
        children: [
          AsyncPanel(
            future: _records,
            retry: refresh,
            retainDataWhileLoading: widget.pollEvery != null,
            builder: (rows) => Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 10,
              children: widget.buildRecords(actions, rows),
            ),
          ),
        ],
      ),
    );
  }
}

final class OpsActions {
  const OpsActions({
    required this.api,
    required this.session,
    this.outlet,
    required this.context,
    required this.refresh,
  });
  final CafeApi api;
  final StaffSession session;
  final String? outlet;
  final BuildContext context;
  final VoidCallback refresh;

  bool can(String permission) => session.can(permission);

  Future<void> open(Widget page, {bool reload = false}) async {
    if (!context.mounted) return;
    await Navigator.of(context)
        .push(MaterialPageRoute<void>(builder: (_) => page));
    if (reload && context.mounted) refresh();
  }

  Future<void> info(String title, Widget content) async {
    if (!context.mounted) return;
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(title),
        content: SingleChildScrollView(child: content),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Done'),
          ),
        ],
      ),
    );
  }

  Future<void> command({
    required String title,
    required String path,
    String? description,
    String method = 'POST',
    List<OpsField> fields = const [],
    PosJson Function(Map<String, String>)? body,
    Future<void> Function(PosJson)? onSuccess,
  }) async {
    if (!context.mounted) return;
    final data = await showDialog<PosJson>(
      context: context,
      barrierDismissible: false,
      builder: (_) => _CommandDialog(
        title: title,
        description: description,
        fields: fields,
        body: body,
        run: (payload, key) => outlet == null
            ? api.staffWrite(path, payload, key: key, method: method)
            : api.operationWrite(
                outlet!,
                path,
                payload,
                key: key,
                method: method,
              ),
        newKey: api.newCommandKey,
      ),
    );
    if (data == null || !context.mounted) return;
    refresh();
    if (onSuccess != null) {
      try {
        await onSuccess(data);
      } on Object catch (error) {
        if (context.mounted) {
          ScaffoldMessenger.of(context)
              .showSnackBar(SnackBar(content: Text(apiError(error))));
        }
      }
    } else {
      ScaffoldMessenger.of(context)
          .showSnackBar(const SnackBar(content: Text('Saved')));
    }
  }
}

class OpsField {
  const OpsField(
    this.key,
    this.label, {
    this.initial = '',
    this.required = true,
    this.integer = false,
    this.money = false,
    this.secret = false,
    this.options,
    this.apiPath,
  });
  final String key;
  final String label;
  final String initial;
  final bool required;
  final bool integer;
  final bool money;
  final bool secret;
  final Map<String, String>? options;
  final String? apiPath;
}

class _CommandDialog extends StatefulWidget {
  const _CommandDialog({
    required this.title,
    required this.description,
    required this.fields,
    required this.body,
    required this.run,
    required this.newKey,
  });
  final String title;
  final String? description;
  final List<OpsField> fields;
  final PosJson Function(Map<String, String>)? body;
  final Future<PosJson> Function(PosJson, String) run;
  final String Function() newKey;

  @override
  State<_CommandDialog> createState() => _CommandDialogState();
}

class _CommandDialogState extends State<_CommandDialog> {
  final _form = GlobalKey<FormState>();
  final _values = <String, String>{};
  String? _fingerprint;
  String? _key;
  String? _error;
  CafeApiException? _fieldErrors;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    for (final field in widget.fields) {
      _values[field.key] = field.initial.isNotEmpty
          ? field.initial
          : field.options?.keys.firstOrNull ?? '';
    }
  }

  Future<void> _submit() async {
    if (_busy || !_form.currentState!.validate()) return;
    setState(() {
      _busy = true;
      _error = null;
      _fieldErrors = null;
    });
    try {
      final body = widget.body?.call(_values) ?? <String, dynamic>{};
      final snapshot = jsonEncode(body);
      if (snapshot != _fingerprint) {
        _fingerprint = snapshot;
        _key = widget.newKey();
      }
      final response = await widget.run(body, _key!);
      if (mounted) Navigator.pop(context, response);
    } on Object catch (error) {
      if (mounted) {
        setState(() {
          _error = error is FormatException ? error.message : apiError(error);
          _fieldErrors = error is CafeApiException ? error : null;
        });
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Widget _field(OpsField field) {
    final options = field.options;
    final fieldIssue = _fieldErrors?.fieldMessage(field.apiPath ?? field.key);
    void change(String value) {
      _values[field.key] = value;
      if (fieldIssue != null) setState(() => _fieldErrors = null);
    }

    if (options != null) {
      return DropdownButtonFormField<String>(
        initialValue: options.containsKey(_values[field.key])
            ? _values[field.key]
            : null,
        isExpanded: true,
        decoration: InputDecoration(
          labelText: field.label,
          errorText: fieldIssue,
        ),
        items: options.entries
            .map(
              (entry) => DropdownMenuItem(
                value: entry.key,
                child: Text(entry.value, overflow: TextOverflow.ellipsis),
              ),
            )
            .toList(),
        onChanged: _busy ? null : (value) => change(value ?? ''),
        validator: (value) =>
            value == null && field.required ? 'Select an option' : null,
      );
    }
    return TextFormField(
      initialValue: _values[field.key],
      enabled: !_busy,
      obscureText: field.secret,
      autocorrect: !field.secret,
      enableSuggestions: !field.secret,
      keyboardType: field.integer || field.money
          ? TextInputType.numberWithOptions(decimal: field.money)
          : TextInputType.text,
      decoration: InputDecoration(
        labelText: field.label,
        errorText: fieldIssue,
      ),
      onChanged: (value) => change(value.trim()),
      validator: (raw) {
        final value = raw?.trim() ?? '';
        if (value.isEmpty) return field.required ? 'Enter a value' : null;
        if (field.money && parsePaisa(value) == null) {
          return 'Enter a valid NPR amount';
        }
        if (field.integer &&
            (!RegExp(r'^\d{1,10}$').hasMatch(value) ||
                (int.tryParse(value) ?? 2147483648) > 2147483647)) {
          return 'Enter a non-negative whole number';
        }
        return null;
      },
    );
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_busy,
    child: AlertDialog(
      title: Text(widget.title),
      content: SingleChildScrollView(
        child: Form(
          key: _form,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 12,
            children: [
              if (widget.description case final description?) Text(description),
              ...widget.fields.map(_field),
              if (_error case final message?)
                Semantics(
                  liveRegion: true,
                  child: Text(
                    message,
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.error,
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: _busy ? null : () => Navigator.pop(context),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: _busy ? null : _submit,
          child: Text(_busy ? 'Saving…' : widget.title),
        ),
      ],
    ),
  );
}

class OpsCard extends StatelessWidget {
  const OpsCard({
    super.key,
    required this.title,
    this.subtitle,
    this.body = const [],
    this.actions = const [],
  });
  final String title;
  final String? subtitle;
  final List<Widget> body;
  final List<Widget> actions;

  @override
  Widget build(BuildContext context) => SurfacePanel(
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 8,
      children: [
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        if (subtitle case final value?)
          Text(value, style: Theme.of(context).textTheme.bodySmall),
        ...body,
        if (actions.isNotEmpty)
          Wrap(spacing: 8, runSpacing: 6, children: actions),
      ],
    ),
  );
}

String rowStatus(PosJson row) => (row['status'] as String).replaceAll('_', ' ');
String cashField(int value) => (value / 100).toStringAsFixed(2);

Map<String, String> choices(List<PosJson> rows, String label) => {
  for (final row in rows) rowSlug(row): rowText(row, label),
};

Future<List<PosJson>> openDrawers(CafeApi api, String outlet) async {
  final rows = await api.operationList(outlet, '/counter/registers');
  return [
    for (final row in rows)
      if (row['drawer'] case final PosJson drawer
          when drawer['status'] == 'open')
        {...drawer, 'name': row['name']},
  ];
}
