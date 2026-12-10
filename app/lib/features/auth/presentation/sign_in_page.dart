import 'package:flutter/services.dart' show TextInput;
import 'package:material_ui/material_ui.dart';

import 'package:cafepos_mobile/core/api/cafe_api.dart';
import 'package:cafepos_mobile/core/config/app_constants.dart';
import 'package:cafepos_mobile/core/design/cafe_theme.dart';
import 'package:cafepos_mobile/core/design/cafe_widgets.dart';
import 'package:cafepos_mobile/features/connection/presentation/connection_page.dart';
import 'package:cafepos_mobile/features/auth/presentation/credential_page.dart';

class SignInPage extends StatefulWidget {
  const SignInPage({super.key, required this.api});
  final CafeApi api;

  @override
  State<SignInPage> createState() => _SignInPageState();
}

class _SignInPageState extends State<SignInPage> {
  final _form = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _hidden = true;
  bool _working = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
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
      await widget.api.signIn(_email.text.trim(), _password.text);
      TextInput.finishAutofillContext();
    } catch (error) {
      if (mounted) setState(() => _error = apiError(error));
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  void _open(Widget page) =>
      Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => page));

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: LayoutBuilder(
        builder: (context, constraints) {
          final wide =
              constraints.maxWidth >= 780 && constraints.maxHeight >= 480;
          final form = _buildForm(context);
          if (wide) {
            return Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Expanded(flex: 6, child: _CafeCover()),
                Expanded(
                  flex: 5,
                  child: SafeArea(
                    child: Center(child: SingleChildScrollView(child: form)),
                  ),
                ),
              ],
            );
          }
          return ListView(
            padding: EdgeInsets.zero,
            children: [
              SizedBox(
                height: (constraints.maxHeight * .28).clamp(166.0, 250.0),
                child: const _CafeCover(),
              ),
              SafeArea(top: false, child: form),
            ],
          );
        },
      ),
    );
  }

  Widget _buildForm(BuildContext context) {
    final theme = Theme.of(context);
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 460),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 26, 24, 28),
          child: AutofillGroup(
            child: Form(
              key: _form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('Staff sign-in', style: theme.textTheme.headlineMedium),
                  const SizedBox(height: 8),
                  Text(
                    'Use your work email to open your assigned outlets.',
                    style: TextStyle(color: theme.colorScheme.onSurfaceVariant),
                  ),
                  const SizedBox(height: 22),
                  TextFormField(
                    controller: _email,
                    enabled: !_working,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    autofillHints: const [AutofillHints.username],
                    decoration: const InputDecoration(
                      labelText: 'Work email',
                      prefixIcon: Icon(Icons.mail_outline),
                    ),
                    validator: (value) =>
                        value == null || !value.trim().contains('@')
                        ? 'Enter your work email.'
                        : null,
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: _password,
                    enabled: !_working,
                    obscureText: _hidden,
                    textInputAction: TextInputAction.done,
                    autofillHints: const [AutofillHints.password],
                    onFieldSubmitted: (_) => _submit(),
                    decoration: InputDecoration(
                      labelText: 'Password',
                      prefixIcon: const Icon(Icons.lock_outline),
                      suffixIcon: IconButton(
                        tooltip: _hidden ? 'Show password' : 'Hide password',
                        icon: Icon(
                          _hidden
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined,
                        ),
                        onPressed: () => setState(() => _hidden = !_hidden),
                      ),
                    ),
                    validator: (value) => value == null || value.isEmpty
                        ? 'Enter your password.'
                        : null,
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 12),
                    ErrorBanner(message: _error!),
                  ],
                  const SizedBox(height: 18),
                  FilledButton.icon(
                    onPressed: _working ? null : _submit,
                    icon: _working
                        ? const SizedBox.square(
                            dimension: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.arrow_forward_rounded),
                    label: Text(_working ? 'Signing in…' : 'Sign in'),
                  ),
                  const SizedBox(height: 9),
                  const Divider(),
                  if (widget.api.enableDiagnostics)
                    Align(
                      alignment: Alignment.centerLeft,
                      child: TextButton.icon(
                        onPressed: () => _open(ConnectionPage(api: widget.api)),
                        icon: const Icon(Icons.wifi_tethering_rounded),
                        label: const Text('Check connection'),
                      ),
                    ),
                  Wrap(
                    alignment: WrapAlignment.spaceBetween,
                    children: [
                      TextButton(
                        onPressed: _working
                            ? null
                            : () => _open(
                                CredentialPage(
                                  api: widget.api,
                                  task: CredentialTask.invite,
                                ),
                              ),
                        child: const Text('Use an invitation'),
                      ),
                      TextButton(
                        onPressed: _working
                            ? null
                            : () => _open(
                                CredentialPage(
                                  api: widget.api,
                                  task: CredentialTask.reset,
                                ),
                              ),
                        child: const Text('Reset password'),
                      ),
                      TextButton(
                        onPressed: _working
                            ? null
                            : () => _open(CreateCafePage(api: widget.api)),
                        child: const Text('Create café'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _CafeCover extends StatelessWidget {
  const _CafeCover();

  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: const BoxDecoration(color: coffee),
    child: Stack(
      fit: StackFit.expand,
      children: [
        Image.asset(
          cafePhoto,
          fit: BoxFit.cover,
          alignment: const Alignment(.15, -.15),
          excludeFromSemantics: true,
        ),
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Color(0xa6111d1e), Color(0x1a111d1e), Color(0xee0d1a1b)],
              stops: [0, .51, 1],
            ),
          ),
        ),
        SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(24, 18, 24, 23),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const CafeBrand(onPhoto: true),
                Expanded(
                  child: Align(
                    alignment: Alignment.bottomLeft,
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.bottomLeft,
                      child: Text(
                        'From the first\npour to close.',
                        style: Theme.of(context).textTheme.headlineMedium
                            ?.copyWith(
                              color: cream,
                              fontSize: 38,
                              fontWeight: FontWeight.w700,
                            ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    ),
  );
}

class CreateCafePage extends StatefulWidget {
  const CreateCafePage({super.key, required this.api});
  final CafeApi api;

  @override
  State<CreateCafePage> createState() => _CreateCafePageState();
}

class _CreateCafePageState extends State<CreateCafePage> {
  final _form = GlobalKey<FormState>();
  final _business = TextEditingController();
  final _outlet = TextEditingController(text: 'Main Branch');
  final _timeZone = TextEditingController(text: 'Asia/Kathmandu');
  final _owner = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _working = false;
  String? _error;

  @override
  void dispose() {
    _business.dispose();
    _outlet.dispose();
    _timeZone.dispose();
    _owner.dispose();
    _email.dispose();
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
      await widget.api.registerTenant(
        businessName: _business.text.trim(),
        outletName: _outlet.text.trim(),
        timeZone: _timeZone.text.trim(),
        currency: defaultCurrency,
        ownerName: _owner.text.trim(),
        email: _email.text.trim(),
        password: _password.text,
      );
      if (mounted) Navigator.of(context).pop();
    } catch (error) {
      if (mounted) setState(() => _error = apiError(error));
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Create café')),
      body: Form(
        key: _form,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            if (_error != null) ...[
              ErrorBanner(message: _error!),
              const SizedBox(height: 12),
            ],
            TextFormField(
              controller: _business,
              decoration: const InputDecoration(
                labelText: 'Café / Business name',
              ),
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Required' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _outlet,
              decoration: const InputDecoration(labelText: 'First outlet name'),
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Required' : null,
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextFormField(
                    controller: _timeZone,
                    decoration: const InputDecoration(labelText: 'Time zone'),
                    validator: (v) =>
                        (v == null || v.trim().isEmpty) ? 'Required' : null,
                  ),
                ),
                const SizedBox(width: 12),
                SizedBox(
                  width: 110,
                  child: TextFormField(
                    initialValue: defaultCurrency,
                    readOnly: true,
                    decoration: const InputDecoration(labelText: 'Currency'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _owner,
              decoration: const InputDecoration(labelText: 'Owner full name'),
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Required' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Work email'),
              validator: (v) => (v == null || !v.contains('@'))
                  ? 'Valid email required'
                  : null,
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _password,
              obscureText: true,
              decoration: const InputDecoration(
                labelText: 'Password (12+ characters)',
              ),
              validator: (v) =>
                  (v == null || v.length < 12) ? 'Min 12 characters' : null,
            ),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: _working ? null : _submit,
              child: Text(_working ? 'Creating café…' : 'Create café account'),
            ),
          ],
        ),
      ),
    );
  }
}
