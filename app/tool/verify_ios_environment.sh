#!/bin/sh
set -eu
case "${CONFIGURATION:-}" in
  Release-staging|Profile-staging) environment=staging ;;
  Release|Profile) environment=production ;;
  *) exit 0 ;;
esac
"$FLUTTER_ROOT/bin/dart" "$SRCROOT/../tool/validate_release_config.dart" "$environment" "${DART_DEFINES:-}"
