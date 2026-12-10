#!/usr/bin/env bash
set -euo pipefail
umask 077

[[ "${APP_ENV:?}" == production || "$APP_ENV" == staging ]]
[[ "${MOBILE_BUILD_NUMBER:?}" =~ ^[1-9][0-9]{0,9}$ && "$MOBILE_BUILD_NUMBER" -le 2100000000 ]]
[[ "${ANDROID_CERT_SHA256:?}" =~ ^[a-fA-F0-9]{64}$ ]]
: "${CAFE_POS_API_ORIGIN:?}" "${ANDROID_KEYSTORE_BASE64:?}" "${CAFE_POS_ANDROID_STORE_PASSWORD:?}" "${CAFE_POS_ANDROID_KEY_ALIAS:?}" "${CAFE_POS_ANDROID_KEY_PASSWORD:?}"

signing=$(mktemp -d "${RUNNER_TEMP:?}/cafe-pos-android-signing.XXXXXX")
trap 'rm -rf -- "$signing"' EXIT
export CAFE_POS_ANDROID_STORE_FILE="$signing/upload.jks"
printf '%s' "$ANDROID_KEYSTORE_BASE64" | openssl base64 -d -A > "$CAFE_POS_ANDROID_STORE_FILE"
unset ANDROID_KEYSTORE_BASE64

args=(--release --flavor "$APP_ENV"
  "--build-number=$MOBILE_BUILD_NUMBER"
  "--dart-define=APP_ENV=$APP_ENV"
  "--dart-define=CAFE_POS_API_ORIGIN=$CAFE_POS_API_ORIGIN")
if [[ -n "${CAFE_POS_PUBLIC_ORIGIN:-}" ]]; then
  args+=("--dart-define=CAFE_POS_PUBLIC_ORIGIN=$CAFE_POS_PUBLIC_ORIGIN")
fi

flutter build apk "${args[@]}"
flutter build appbundle "${args[@]}"

build_tools="${ANDROID_HOME:-${ANDROID_SDK_ROOT:?}}/build-tools/36.0.0"
apk="build/app/outputs/flutter-apk/app-$APP_ENV-release.apk"
aab="build/app/outputs/bundle/${APP_ENV}Release/app-$APP_ENV-release.aab"
commit=$(git rev-parse --verify HEAD 2>/dev/null || printf uncommitted-local-fixture)
expected=$(printf '%s' "$ANDROID_CERT_SHA256" | tr '[:upper:]' '[:lower:]')
actual_apk=$("$build_tools/apksigner" verify --print-certs "$apk" |
  awk '/certificate SHA-256 digest:/ {print tolower($NF)}')
[[ "$actual_apk" == "$expected" ]]

jarsigner -verify "$aab" > "$signing/aab-verification.txt"
grep -Fxq 'jar verified.' "$signing/aab-verification.txt"
actual_aab=$(LC_ALL=C keytool -printcert -jarfile "$aab" |
  awk '/SHA256:/ {gsub(":", "", $NF); print tolower($NF); exit}')
[[ "$actual_aab" == "$expected" ]]

package_id=com.cafepos.cafepos_mobile
if [[ "$APP_ENV" == staging ]]; then package_id="$package_id.staging"; fi
badging=$("$build_tools/aapt" dump badging "$apk")
grep -Fq "name='$package_id' versionCode='$MOBILE_BUILD_NUMBER'" <<< "$badging"
grep -Fxq "targetSdkVersion:'36'" <<< "$badging"

output="$RUNNER_TEMP/mobile-android-artifacts"
mkdir -p "$output"
cp "$apk" "$aab" "$output"
{
  printf 'commit=%s\nenvironment=%s\nbuild_number=%s\npackage_id=%s\ncertificate_sha256=%s\n' \
    "$commit" "$APP_ENV" "$MOBILE_BUILD_NUMBER" "$package_id" "$expected"
  grep '^package:' <<< "$badging"
  flutter --version
  java -version 2>&1
} > "$output/build-evidence.txt"
(cd "$output" && shasum -a 256 ./*.apk ./*.aab > SHA256SUMS.txt)
