import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'core/api/cafe_api.dart';
import 'core/design/cafe_theme.dart';
import 'core/linking/deep_link_service.dart';
import 'core/linking/deep_link_validator.dart';
import 'features/auth/data/models/staff_session.dart';
import 'features/auth/presentation/sign_in_page.dart';
import 'features/billing/presentation/mobile_billing_page.dart';
import 'features/payments/data/payment_return_service.dart';
import 'features/payments/presentation/payment_return_page.dart';
import 'features/workspace/presentation/workspace_page.dart';

class CafePosApp extends StatefulWidget {
  const CafePosApp({super.key, required this.api, this.paymentLinks});
  final CafeApi api;
  final DeepLinkService? paymentLinks;

  @override
  State<CafePosApp> createState() => _CafePosAppState();
}

class _CafePosAppState extends State<CafePosApp> {
  CafeApi get api => widget.api;
  late final PaymentReturnService _paymentReturns = PaymentReturnService(api);
  StreamSubscription<PaymentReturnLink>? _links;
  PaymentReturnLink? _pendingLink;
  GlobalKey<NavigatorState> _navigator = GlobalKey<NavigatorState>();
  Object? _workspaceIdentity;
  bool _paymentPageOpen = false;

  @override
  void initState() {
    super.initState();
    final links = widget.paymentLinks;
    if (links != null) {
      _links = links.paymentReturns.listen(_receiveLink);
      links.listen();
      unawaited(
        links.getInitialPaymentReturn().then((link) {
          if (link != null && _pendingLink == null) _receiveLink(link);
        }),
      );
    }
  }

  void _receiveLink(PaymentReturnLink link) {
    if (!mounted || _paymentPageOpen) return;
    setState(() => _pendingLink = link);
  }

  Future<void> _openPendingReturn(StaffSession session, Object identity) async {
    final link = _pendingLink;
    final navigator = _navigator.currentState;
    if (!mounted ||
        _workspaceIdentity != identity ||
        link == null ||
        navigator == null ||
        _paymentPageOpen ||
        !identical(api.session.value, session)) {
      return;
    }
    _pendingLink = null;
    if (!session.can('payment.create') ||
        !session.outletSlugs.contains(link.outletSlug)) {
      return;
    }

    _paymentPageOpen = true;
    try {
      await navigator.push(
        MaterialPageRoute<void>(
          builder: (_) => PaymentReturnPage(
            service: _paymentReturns,
            link: link,
            authorizedOutletSlugs: session.outletSlugs.toSet(),
            onOpenBill: session.can('bill.view')
                ? (slug) {
                    if (_workspaceIdentity != identity || !navigator.mounted) {
                      return;
                    }
                    navigator.pushReplacement(
                      MaterialPageRoute<void>(
                        builder: (_) => MobileBillingPage(
                          api: api,
                          session: session,
                          outlet: link.outletSlug,
                          billSlug: slug,
                        ),
                      ),
                    );
                  }
                : null,
          ),
        ),
      );
    } finally {
      _paymentPageOpen = false;
    }
  }

  @override
  void dispose() {
    unawaited(_links?.cancel());
    widget.paymentLinks?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<StaffSession?>(
    valueListenable: api.session,
    builder: (context, session, _) {
      final identity = (
        session?.userSlug,
        session?.businessSlug,
        session?.roleSlug,
        session?.permissions.join(' '),
        session?.outletSlugs.join(' '),
      );
      if (_workspaceIdentity != identity) {
        if (_workspaceIdentity != null && session == null) _pendingLink = null;
        _workspaceIdentity = identity;
        _navigator = GlobalKey<NavigatorState>();
      }
      if (session != null && _pendingLink != null) {
        WidgetsBinding.instance.addPostFrameCallback(
          (_) => unawaited(_openPendingReturn(session, identity)),
        );
      }
      return MaterialApp(
        key: ValueKey(identity),
        navigatorKey: _navigator,
        title: 'Cafe Pos',
        debugShowCheckedModeBanner: false,
        theme: cafeTheme(),
        darkTheme: cafeTheme(brightness: Brightness.dark),
        home: session == null
            ? SignInPage(api: api)
            : WorkspacePage(api: api, session: session),
      );
    },
  );
}
