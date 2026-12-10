import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';

enum CredentialTask {
  invite(
    'Accept invitation',
    'Enter the code from your Cafe Pos administrator.',
  ),
  reset(
    'Reset password',
    'Enter the reset code provided by your administrator.',
  ),
  change(
    'Change password',
    'Changing your password signs you out on all devices.',
  );

  const CredentialTask(this.title, this.description);
  final String title;
  final String description;
}

class CredentialPage extends StatefulWidget {
  const CredentialPage({super.key, required this.api, required this.task});
  final CafeApi api;
  final CredentialTask task;

  @override
  State<CredentialPage> createState() => _CredentialPageState();
}

class _CredentialPageState extends State<CredentialPage> {
  final _form = GlobalKey<FormState>();
  final _tokenOrCurrent = TextEditingController();
  final _name = TextEditingController();
  final _password = TextEditingController();
  bool _working = false;
  String? _error;

  @override
  void dispose() {
    _tokenOrCurrent.dispose();
    _name.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_working || !_form.currentState!.validate()) return;
    setState(() {
      _working = true;
      _error = null;
    });
    try {
      switch (widget.task) {
        case CredentialTask.invite:
          await widget.api.acceptInvitation(
            _tokenOrCurrent.text.trim(),
            _name.text.trim(),
            _password.text,
          );
        case CredentialTask.reset:
          await widget.api.resetPassword(
            _tokenOrCurrent.text.trim(),
            _password.text,
          );
        case CredentialTask.change:
          await widget.api.changePassword(_tokenOrCurrent.text, _password.text);
      }
      if (!mounted || widget.task == CredentialTask.change) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.task == CredentialTask.invite
                ? 'Invitation accepted. Sign in to continue.'
                : 'Password reset. Sign in to continue.',
          ),
        ),
      );
      Navigator.of(context).pop();
    } catch (error) {
      if (mounted) setState(() => _error = apiError(error));
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final task = widget.task;
    final changesPassword = task == CredentialTask.change;
    return Scaffold(
      appBar: AppBar(title: Text(task.title)),
      body: ScreenList(
        children: [
          Text(task.description),
          const SizedBox(height: 18),
          SurfacePanel(
            child: Form(
              key: _form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextFormField(
                    controller: _tokenOrCurrent,
                    enabled: !_working,
                    obscureText: true,
                    enableSuggestions: false,
                    autocorrect: false,
                    decoration: InputDecoration(
                      labelText: switch (task) {
                        CredentialTask.invite => 'Invitation code',
                        CredentialTask.reset => 'Reset code',
                        CredentialTask.change => 'Current password',
                      },
                    ),
                    validator: (value) {
                      if (value == null || value.isEmpty) {
                        return 'This field is required.';
                      }
                      if (!changesPassword &&
                          !RegExp(r'^[A-Za-z0-9_-]{43}$')
                              .hasMatch(value.trim())) {
                        return 'Enter the complete code from your administrator.';
                      }
                      return null;
                    },
                    textInputAction: TextInputAction.next,
                  ),
                  if (task == CredentialTask.invite) ...[
                    const SizedBox(height: 14),
                    TextFormField(
                      controller: _name,
                      enabled: !_working,
                      textCapitalization: TextCapitalization.words,
                      maxLength: 160,
                      decoration: const InputDecoration(labelText: 'Full name'),
                      validator: (value) =>
                          value == null || value.trim().isEmpty
                          ? 'Enter your name.'
                          : null,
                      textInputAction: TextInputAction.next,
                    ),
                  ],
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: _password,
                    enabled: !_working,
                    obscureText: true,
                    autofillHints: const [AutofillHints.newPassword],
                    decoration: const InputDecoration(
                      labelText: 'New password',
                      helperText: 'Use at least 12 characters.',
                    ),
                    validator: (value) =>
                        value == null || value.length < 12 || value.length > 512
                        ? 'Use 12 to 512 characters.'
                        : null,
                    textInputAction: TextInputAction.next,
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    enabled: !_working,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'Confirm new password',
                    ),
                    validator: (value) => value == _password.text
                        ? null
                        : 'The passwords do not match.',
                    onFieldSubmitted: (_) => _submit(),
                    textInputAction: TextInputAction.done,
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 14),
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        _error!,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: 18),
                  FilledButton(
                    onPressed: _working ? null : _submit,
                    child: Text(_working ? 'Saving…' : task.title),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
