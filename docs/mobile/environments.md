# Mobile environments

| Environment | Runtime configuration | Native identity |
| --- | --- | --- |
| Development | Debug-only. The Android network policy allows local HTTP for `10.0.2.2`, `127.0.0.1` and `localhost`. Connection diagnostics is available. | Run the staging flavor for side-by-side installation. |
| Staging | APP_ENV=staging and an explicit HTTPS API origin. | Android com.cafepos.cafepos_mobile.staging and iOS com.cafepos.cafeposMobile.staging |
| Production | APP_ENV=production and an explicit HTTPS API origin. | Existing Android com.cafepos.cafepos_mobile and iOS com.cafepos.cafeposMobile |

Set CAFE_POS_API_ORIGIN to the API origin without a path, credentials, query or fragment. Release builds reject localhost, IP literals, local-only names and HTTP. Set CAFE_POS_PUBLIC_ORIGIN if the backend uses a different browser origin for authenticated writes. Otherwise staging and production use the API origin. Match the SEC-002 deployment settings.

For local Android development run `flutter run --flavor staging`. Its default debug API host is 10.0.2.2:3001. The iOS simulator uses 127.0.0.1:3001. Use the approved HTTPS staging origin on physical devices. Dart defines are visible in compiled artifacts. [Production deployment](../deployment/production.md)
