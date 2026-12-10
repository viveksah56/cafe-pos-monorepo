# Flutter screen and API audit

| Surface | Connected source | Result |
| --- | --- | --- |
| Staff account and workspace | app/lib/features/auth/data/staff_session_api.dart, app.dart and features/workspace/navigation/outlet_modules.dart | In-memory cookie with expiry/401 clearing, tested on phone and tablet layouts. |
| Counter, floor, prep, expo and bookings | features/pos, tables, kitchen and orders presentation directories | Outlet-scoped API calls. Prep, billing and selected flows have mocked-device widget coverage. |
| Finance | features/billing, cash_register, payments and reports | Bills, daybook, payout reconciliation, gateway settings, fiscal PDF and hosted digital flows. Gateway validation maps server errors to inputs. |
| Stock and purchasing | features/inventory and procurement | Receiving exercises mocked HTTP. Native operation and spotty networks are unverified. |
| Public guest | Web-only bearer-capability workflow in guest-ordering routes and React. | No separate native customer app is required for the current staffed workflow. |

core/api/cafe_api.dart handles v2, cursors, CSRF, errors and binary downloads. It does not persist the staff cookie. Offline selling is absent. External checkout returns to the provider/browser flow and relies on staff verification. Android release uses debug signing in app/android/app/build.gradle.kts. Native packaging requires the Android SDK and full Xcode, neither available here. Flutter asset bundling passed. See MOB-001 and MOB-002.
