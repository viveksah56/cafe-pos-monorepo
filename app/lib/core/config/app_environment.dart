enum AppEnvironment { development, staging, production }

class AppConfig {
  const AppConfig({
    required this.environment,
    required this.api,
    required this.publicOrigin,
  });

  final AppEnvironment environment;
  final Uri api;
  final String publicOrigin;

  factory AppConfig.resolve({
    required String environment,
    required String apiOrigin,
    required String publicOrigin,
    required bool debug,
    String developmentHost = '127.0.0.1',
  }) {
    final name = environment.isEmpty && debug ? 'development' : environment;
    final selected = AppEnvironment.values
        .where((item) => item.name == name)
        .firstOrNull;
    if (selected == null ||
        (selected == AppEnvironment.development && !debug)) {
      throw const FormatException(
        'Configure an explicit staging or production release environment.',
      );
    }
    final development = selected == AppEnvironment.development;
    final api = validateAppOrigin(
      apiOrigin.isEmpty && development
          ? 'http://$developmentHost:3001'
          : apiOrigin,
      secure: !development,
    );
    final website = publicOrigin.isNotEmpty
        ? validateAppOrigin(publicOrigin, secure: !development)
        : development
        ? Uri.parse('http://127.0.0.1:5173')
        : api;
    return AppConfig(
      environment: selected,
      api: api,
      publicOrigin: website.origin,
    );
  }
}

bool _developmentHost(String host) {
  if (host == 'localhost' || host == '::1' || host.endsWith('.local')) {
    return true;
  }
  final octets = host.split('.').map(int.tryParse).toList();
  if (octets.length != 4 ||
      octets.any((value) => value == null || value < 0 || value > 255)) {
    return false;
  }
  final a = octets[0]!;
  final b = octets[1]!;
  return a == 127 ||
      a == 10 ||
      (a == 192 && b == 168) ||
      (a == 172 && b >= 16 && b <= 31);
}

bool _qualifiedHost(String host) {
  if (RegExp(r'^\d+(?:\.\d+)*$').hasMatch(host)) return false;
  final labels = host.split('.');
  final label = RegExp(r'^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$');
  return labels.length >= 2 &&
      labels.every(label.hasMatch) &&
      !const {'local', 'localhost', 'internal'}.contains(labels.last);
}

Uri validateAppOrigin(String value, {required bool secure}) {
  final uri = Uri.tryParse(value);
  if (uri != null &&
      RegExp(r'^https?://[^\s/?#@\\]+/?$').hasMatch(value) &&
      uri.host.isNotEmpty &&
      !uri.hasQuery &&
      !uri.hasFragment &&
      (uri.path.isEmpty || uri.path == '/') &&
      uri.port > 0 &&
      uri.port <= 65535 &&
      (secure
          ? uri.scheme == 'https' && _qualifiedHost(uri.host)
          : uri.scheme == 'https' ||
                (uri.scheme == 'http' && _developmentHost(uri.host)))) {
    return uri;
  }
  throw const FormatException(
    'Configure a valid Cafe POS origin for this environment.',
  );
}
