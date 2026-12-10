import 'package:material_ui/material_ui.dart';

import '../api/cafe_api.dart';
import 'cafe_theme.dart';
import '../design_system/tokens/app_radius.dart';

bool isForegroundScreen(BuildContext context) {
  final lifecycle = WidgetsBinding.instance.lifecycleState;
  return context.mounted &&
      (lifecycle == null || lifecycle == AppLifecycleState.resumed) &&
      (ModalRoute.of(context)?.isCurrent ?? true);
}

class CafeBrand extends StatelessWidget {
  const CafeBrand({super.key, this.onPhoto = false});
  final bool onPhoto;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        DecoratedBox(
          decoration: BoxDecoration(
            color: onPhoto ? const Color(0x33ffffff) : colors.primaryContainer,
            borderRadius: AppRadius.control,
          ),
          child: Padding(
            padding: const EdgeInsets.all(8),
            child: Icon(
              Icons.coffee_rounded,
              size: 20,
              color: onPhoto ? cream : colors.onPrimaryContainer,
            ),
          ),
        ),
        const SizedBox(width: 9),
        Text(
          'Cafe Pos',
          style: Theme.of(context).textTheme.titleLarge
              ?.copyWith(color: onPhoto ? cream : colors.onSurface),
        ),
      ],
    );
  }
}

class SurfacePanel extends StatelessWidget {
  const SurfacePanel({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
  });
  final Widget child;
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Material(
      color: colors.surface,
      shape: RoundedRectangleBorder(
        borderRadius: AppRadius.card,
        side: BorderSide(color: colors.outlineVariant),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(padding: padding, child: child),
    );
  }
}

class CafeActionTile extends StatelessWidget {
  const CafeActionTile({
    super.key,
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return ListTile(
      minVerticalPadding: 13,
      leading: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: colors.primaryContainer,
          borderRadius: AppRadius.control,
        ),
        child: Icon(icon, color: colors.onPrimaryContainer, size: 22),
      ),
      title: Text(title, style: Theme.of(context).textTheme.titleMedium),
      subtitle: Text(subtitle),
      trailing: const Icon(Icons.chevron_right_rounded),
      onTap: onTap,
    );
  }
}

class MessagePanel extends StatelessWidget {
  const MessagePanel({
    super.key,
    required this.icon,
    required this.message,
    this.action,
  });
  final IconData icon;
  final String message;
  final Widget? action;

  @override
  Widget build(BuildContext context) => SurfacePanel(
    child: Semantics(
      liveRegion: true,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: Theme.of(context).colorScheme.primary),
          const SizedBox(height: 10),
          Text(message, style: Theme.of(context).textTheme.titleMedium),
          if (action != null) ...[const SizedBox(height: 8), action!],
        ],
      ),
    ),
  );
}

class ErrorBanner extends StatelessWidget {
  const ErrorBanner({super.key, required this.message});
  final String message;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Semantics(
      liveRegion: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: colors.errorContainer,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              Icon(Icons.error_outline, color: colors.onErrorContainer),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  message,
                  style: TextStyle(color: colors.onErrorContainer),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class AsyncPanel<T> extends StatelessWidget {
  const AsyncPanel({
    super.key,
    required this.future,
    this.retry,
    required this.builder,
    this.retainDataWhileLoading = false,
    this.errorHint,
  });
  final Future<T> future;
  final VoidCallback? retry;
  final Widget Function(T) builder;
  final bool retainDataWhileLoading;
  final String? errorHint;

  @override
  Widget build(BuildContext context) => FutureBuilder<T>(
    future: future,
    builder: (context, snapshot) {
      if (snapshot.connectionState != ConnectionState.done &&
          !(retainDataWhileLoading && snapshot.hasData)) {
        return const Padding(
          padding: EdgeInsets.all(24),
          child: Center(
            child: CircularProgressIndicator(semanticsLabel: 'Loading'),
          ),
        );
      }
      if (snapshot.hasError) {
        final message = apiError(snapshot.error);
        return MessagePanel(
          icon: Icons.cloud_off_outlined,
          message: errorHint == null ? message : '$message $errorHint',
          action: retry != null
              ? TextButton.icon(
                  onPressed: retry,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Try again'),
                )
              : null,
        );
      }
      return builder(snapshot.data as T);
    },
  );
}

class ScreenList extends StatelessWidget {
  const ScreenList({super.key, required this.children});
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => SafeArea(
    top: false,
    child: ListView(
      padding: EdgeInsets.fromLTRB(
        MediaQuery.sizeOf(context).width >= 720 ? 28 : 16,
        16,
        MediaQuery.sizeOf(context).width >= 720 ? 28 : 16,
        32,
      ),
      children: [
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 860),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: children,
            ),
          ),
        ),
      ],
    ),
  );
}
