import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/features/staff/data/models/access_role.dart';

class RoleEditor extends StatefulWidget {
  const RoleEditor({super.key, required this.api, this.role});
  final CafeApi api;
  final AccessRole? role;

  @override
  State<RoleEditor> createState() => _RoleEditorState();
}

class _RoleEditorState extends State<RoleEditor> {
  late final TextEditingController _name;
  late final Set<String> _selected;
  late Future<List<String>> _capabilities;
  String _search = '';
  String? _error;
  String? _fingerprint;
  String? _key;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    final role = widget.role;
    _name = TextEditingController(
      text: role == null
          ? ''
          : role.editable
          ? role.name
          : '${role.name} copy',
    );
    _selected = {...?role?.permissions};
    _capabilities = widget.api.roleCapabilities();
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save(List<String> allowed) async {
    final name = _name.text.trim();
    if (name.isEmpty || _busy) return;
    final role = widget.role;
    final editing = role != null && role.editable;
    final permissions = allowed.where(_selected.contains).toList();
    final payload = <String, dynamic>{
      'name': name,
      'permissions': permissions,
      if (editing) ...{
        'expectedName': role.name,
        'expectedPermissions': role.permissions,
      },
    };
    final fingerprint = payload.toString();
    if (_fingerprint != fingerprint) {
      _fingerprint = fingerprint;
      _key = widget.api.newCommandKey();
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.api.staffWrite(
        editing ? '/roles/${Uri.encodeComponent(role.slug)}' : '/roles',
        payload,
        key: _key!,
        method: editing ? 'PUT' : 'POST',
      );
      if (mounted) Navigator.of(context).pop(true);
    } on Object catch (error) {
      if (mounted) {
        setState(() {
          _busy = false;
          _error = apiError(error);
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: !_busy,
    child: AlertDialog(
      title: Text(
        widget.role?.editable == true
            ? 'Edit permissions'
            : 'Create custom role',
      ),
      scrollable: true,
      content: AsyncPanel(
        future: _capabilities,
        retry: () =>
            setState(() => _capabilities = widget.api.roleCapabilities()),
        builder: (allowed) {
          if (allowed.isEmpty) {
            return const Text('Permission options are unavailable.');
          }
          final visible = allowed.where((item) => item.contains(_search));
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: 10,
            children: [
              TextField(
                controller: _name,
                enabled: !_busy,
                maxLength: 160,
                decoration: const InputDecoration(labelText: 'Role name'),
                onChanged: (_) => setState(() {}),
              ),
              TextField(
                enabled: !_busy,
                onChanged: (text) =>
                    setState(() => _search = text.trim().toLowerCase()),
                decoration: const InputDecoration(
                  labelText: 'Search permissions',
                  prefixIcon: Icon(Icons.search),
                ),
              ),
              Text('${allowed.where(_selected.contains).length} selected'),
              SizedBox(
                width: 440,
                height: 220,
                child: ListView(
                  primary: false,
                  children: [
                    for (final permission in visible)
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(permission),
                        value: _selected.contains(permission),
                        onChanged: _busy
                            ? null
                            : (checked) => setState(() {
                                if (checked) {
                                  _selected.add(permission);
                                } else {
                                  _selected.remove(permission);
                                }
                              }),
                      ),
                  ],
                ),
              ),
              if (_error case final error?) ErrorBanner(message: error),
              FilledButton(
                onPressed: _busy || _name.text.trim().isEmpty
                    ? null
                    : () => _save(allowed),
                child: Text(_busy ? 'Saving…' : 'Save role'),
              ),
            ],
          );
        },
      ),
      actions: [
        TextButton(
          onPressed: _busy ? null : () => Navigator.of(context).pop(),
          child: const Text('Cancel'),
        ),
      ],
    ),
  );
}
