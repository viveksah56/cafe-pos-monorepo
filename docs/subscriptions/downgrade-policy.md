# Plan downgrade policy

Entitlements change when the verified renewal activates the selected version. Publishing or archiving a plan does not change a current subscription. The backend recognizes a matching paid renewal at its term boundary even if the scheduler is delayed.

A downgrade can leave existing usage above the new maximum. The usage API reports over-limit status, excess usage, and zero remaining capacity. New resources and applicable reactivation are blocked until there is capacity. Existing data remains intact, and financial recovery stays available to authorized operators.

Owners can suspend staff, revoke devices or schedule another plan change as appropriate. Outlet archival and automated resource deletion are outside this workflow. Commercial rollout requires approval of the downgrade policy and any remediation grace. [Plan limits](plan-limits.md)
