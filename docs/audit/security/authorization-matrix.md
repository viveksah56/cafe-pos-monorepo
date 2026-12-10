# Role and workspace access

Source of truth is backend/src/modules/access-control/roles.ts, auth/session.service.ts, outlet/station policy, frontend/src/app/router/workspace-access.ts, and app/lib/features/workspace/navigation/outlet_modules.dart. Web landing paths are preferred only when permission checks pass. Flutter builds a workspace from session grants and assigned outlets rather than mirroring browser paths.

| Preset | Web entry or surface | Primary authorized scope and workflow |
| --- | --- | --- |
| Platform admin | /platform-admin/dashboard | platform.manage tenant directory and manual suspension; audit grant is separate. No implicit outlet-operation grant. |
| Owner | /app/dashboard | Own active business outlets, staff/settings and operational modules within granted capabilities. |
| Outlet admin | /app/dashboard when allowed; assigned outlets | Settings, setup, menu and authorized reports for assigned outlets. |
| Shift manager | /app/manager/dashboard | Assigned outlet shift, drawer review, floor and fulfillment decisions. |
| Cashier | /app/pos | Assigned outlet counter, drawer, take payment and receipt. |
| Server | /waiter/dashboard | Assigned outlet floor and table rounds. Full cashier workspace requires additional grants. |
| Kitchen or barista | /kitchen/display | Assigned stations and permitted ticket advancement. |
| Expeditor | Assigned outlet /expo | Authorized station/outlet handoff and fulfillment. |
| Stock clerk | Assigned outlet /inventory | Stock and permitted purchasing or transfer steps. |
| Finance | /reports | Scoped receipts, reports, refunds/reconciliation where granted. |
| Guest/customer | Browser /guest/menu and /guest/track | Narrow visit and tracking bearer tokens, no general staff session. |
| Device/integration | Enrolled integration | Dedicated outlet/device/station credential policy. No general staff workspace. |

Custom staff roles resolve their effective grants server-side. Frontend navigation is not the authorization boundary. Tests verify selected grant changes, permission denial, stale sessions and separate business/outlet requests. An exhaustive per-role browser and phone audit remains WEB-001/MOB-001.
