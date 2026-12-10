import 'dart:convert';
import 'dart:io';

import 'package:cafepos_mobile/core/config/app_environment.dart';

void main(List<String> args) {
  try {
    if (args.length != 2 || !{'staging', 'production'}.contains(args[0])) {
      throw const FormatException();
    }
    final defines = <String, String>{};
    for (final encoded in args[1].split(',').where((part) => part.isNotEmpty)) {
      final entry = utf8.decode(base64.decode(encoded));
      final separator = entry.indexOf('=');
      if (separator <= 0) throw const FormatException();
      final key = entry.substring(0, separator);
      if (const {
        'APP_ENV',
        'CAFE_POS_API_ORIGIN',
        'CAFE_POS_PUBLIC_ORIGIN',
      }.contains(key)) {
        if (defines.containsKey(key)) throw const FormatException();
        defines[key] = entry.substring(separator + 1);
      }
    }
    if (defines['APP_ENV'] != args[0]) throw const FormatException();
    AppConfig.resolve(
      environment: defines['APP_ENV']!,
      apiOrigin: defines['CAFE_POS_API_ORIGIN'] ?? '',
      publicOrigin: defines['CAFE_POS_PUBLIC_ORIGIN'] ?? '',
      debug: false,
    );
  } on FormatException {
    stderr.writeln(
      'Release requires matching APP_ENV and an explicit, valid HTTPS CAFE_POS_API_ORIGIN.',
    );
    exitCode = 1;
  }
}
