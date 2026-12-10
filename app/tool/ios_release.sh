#!/usr/bin/env bash
set -euo pipefail
umask 077

[[ "${APP_ENV:?}" == production || "$APP_ENV" == staging ]]
[[ "${MOBILE_BUILD_NUMBER:?}" =~ ^[1-9][0-9]{0,9}$ && "$MOBILE_BUILD_NUMBER" -le 2100000000 ]]
[[ "${IOS_TEAM_ID:?}" =~ ^[A-Z0-9]{10}$ ]]
[[ "${IOS_CERT_SHA256:?}" =~ ^[a-fA-F0-9]{64}$ ]]
: "${CAFE_POS_API_ORIGIN:?}" "${IOS_DISTRIBUTION_P12_BASE64:?}" "${IOS_DISTRIBUTION_P12_PASSWORD:?}" "${IOS_PROVISION_BASE64:?}"

bundle_id=com.cafepos.cafeposMobile
method=app-store-connect
args=(--release "--build-number=$MOBILE_BUILD_NUMBER"
  "--dart-define=APP_ENV=$APP_ENV" "--dart-define=CAFE_POS_API_ORIGIN=$CAFE_POS_API_ORIGIN")
if [[ "$APP_ENV" == staging ]]; then
  bundle_id="$bundle_id.staging"
  method=release-testing
  args+=(--flavor staging)
fi
if [[ -n "${CAFE_POS_PUBLIC_ORIGIN:-}" ]]; then args+=("--dart-define=CAFE_POS_PUBLIC_ORIGIN=$CAFE_POS_PUBLIC_ORIGIN"); fi

signing=$(mktemp -d "${RUNNER_TEMP:?}/cafe-pos-ios-signing.XXXXXX")
keychain="$signing/release.keychain-db"
settings=ios/Flutter/Signing.xcconfig
installed_profile=
previous_keychains=()
while IFS= read -r key; do previous_keychains+=("$key"); done < <(security list-keychains -d user | sed -E 's/^[[:space:]]*"([^"]+)".*$/\1/')
cleanup() {
  if [[ -n "$installed_profile" ]]; then rm -f -- "$installed_profile"; fi
  rm -f -- "$settings"
  if [[ ${#previous_keychains[@]} -gt 0 ]]; then security list-keychains -d user -s "${previous_keychains[@]}" >/dev/null 2>&1 || true; fi
  security delete-keychain "$keychain" >/dev/null 2>&1 || true
  rm -rf -- "$signing"
}
# A pre-existing file or profile must not be overwritten on a runner.
[[ ! -e "$settings" ]]
trap cleanup EXIT

printf '%s' "$IOS_DISTRIBUTION_P12_BASE64" | base64 -D > "$signing/distribution.p12"
printf '%s' "$IOS_PROVISION_BASE64" | base64 -D > "$signing/distribution.mobileprovision"
unset IOS_DISTRIBUTION_P12_BASE64 IOS_PROVISION_BASE64
security cms -D -i "$signing/distribution.mobileprovision" > "$signing/profile.plist"
uuid=$(python3 - "$signing/profile.plist" "$IOS_TEAM_ID" "$bundle_id" "$APP_ENV" <<'PY'
import datetime, plistlib, re, sys
with open(sys.argv[1], "rb") as file:
    profile = plistlib.load(file)
entitlements = profile["Entitlements"]
team, bundle, environment = sys.argv[2:]
prefix = profile["ApplicationIdentifierPrefix"][0]
assert team in profile["TeamIdentifier"]
assert entitlements["application-identifier"] == prefix + "." + bundle
assert not entitlements.get("get-task-allow", False)
assert profile["ExpirationDate"] > datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
if environment == "production":
    assert not profile.get("ProvisionedDevices") and not profile.get("ProvisionsAllDevices")
assert re.fullmatch(r"[a-fA-F0-9-]{36}", profile["UUID"])
print(profile["UUID"])
PY
)
# Resolve the matching SHA-1 name used by Apple tools from the approved SHA-256 certificate.
approved=$(printf '%s' "$IOS_CERT_SHA256" | tr '[:upper:]' '[:lower:]')
certificate_id=$(python3 - "$signing/profile.plist" "$approved" <<'PY'
import hashlib, plistlib, sys
with open(sys.argv[1], "rb") as file:
    profile = plistlib.load(file)
matches = [cert for cert in profile["DeveloperCertificates"] if hashlib.sha256(cert).hexdigest() == sys.argv[2]]
assert len(matches) == 1
print(hashlib.sha1(matches[0]).hexdigest().upper())
PY
)
keychain_password=$(openssl rand -hex 24)
security create-keychain -p "$keychain_password" "$keychain"
security set-keychain-settings -lut 3600 "$keychain"
security unlock-keychain -p "$keychain_password" "$keychain"
security import "$signing/distribution.p12" -k "$keychain" -P "$IOS_DISTRIBUTION_P12_PASSWORD" -T /usr/bin/codesign
unset IOS_DISTRIBUTION_P12_PASSWORD
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$keychain_password" "$keychain"
security find-identity -v -p codesigning "$keychain" | grep -Fq "$certificate_id"
security list-keychains -d user -s "$keychain" "${previous_keychains[@]}"

profile_dir="$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"
mkdir -p "$profile_dir"
profile_path="$profile_dir/$uuid.mobileprovision"
[[ ! -e "$profile_path" ]]
cp "$signing/distribution.mobileprovision" "$profile_path"
installed_profile="$profile_path"

cat > "$settings" <<SETTINGS
CODE_SIGN_STYLE = Manual
DEVELOPMENT_TEAM = $IOS_TEAM_ID
CODE_SIGN_IDENTITY = Apple Distribution
CODE_SIGN_IDENTITY[sdk=iphoneos*] = Apple Distribution
PROVISIONING_PROFILE_SPECIFIER = $uuid
SETTINGS
python3 - "$signing/ExportOptions.plist" "$method" "$IOS_TEAM_ID" "$bundle_id" "$uuid" "$certificate_id" <<'PY'
import plistlib, sys
path, method, team, bundle, profile, cert = sys.argv[1:]
with open(path, "wb") as file:
    plistlib.dump({"method": method, "teamID": team, "signingStyle": "manual", "signingCertificate": cert,
                    "provisioningProfiles": {bundle: profile}, "manageAppVersionAndBuildNumber": False,
                    "destination": "export"}, file)
PY

flutter build ipa "${args[@]}" "--export-options-plist=$signing/ExportOptions.plist"
archive=build/ios/archive/Runner.xcarchive
shopt -s nullglob
ipas=(build/ios/ipa/*.ipa)
[[ ${#ipas[@]} -eq 1 ]]
unzip -q "${ipas[0]}" -d "$signing/exported"
exported=("$signing"/exported/Payload/*.app)
archived=("$archive"/Products/Applications/*.app)
[[ ${#exported[@]} -eq 1 && ${#archived[@]} -eq 1 ]]
for application in "${exported[0]}" "${archived[0]}"; do
  codesign --verify --deep --strict "$application"
  codesign -d --extract-certificates "$signing/signer" "$application"
  actual=$(shasum -a 256 "$signing/signer0" | awk '{print $1}')
  [[ "$actual" == "$approved" ]]
  [[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$application/Info.plist")" == "$bundle_id" ]]
  [[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' "$application/Info.plist")" == "$MOBILE_BUILD_NUMBER" ]]
done

output="$RUNNER_TEMP/mobile-ios-artifacts"
mkdir -p "$output"
cp "${ipas[0]}" "$output/CafePOS-$APP_ENV.ipa"
ditto -c -k --keepParent "$archive" "$output/CafePOS-$APP_ENV.xcarchive.zip"
{
  printf 'commit=%s\nenvironment=%s\nbuild_number=%s\nbundle_id=%s\ncertificate_sha256=%s\n' \
    "$(git rev-parse HEAD)" "$APP_ENV" "$MOBILE_BUILD_NUMBER" "$bundle_id" "$approved"
  printf 'version=%s\n' "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "${exported[0]}/Info.plist")"
  xcodebuild -version
  xcrun --sdk iphoneos --show-sdk-version
  flutter --version
} > "$output/build-evidence.txt"
(cd "$output" && shasum -a 256 ./*.ipa ./*.zip > SHA256SUMS.txt)
