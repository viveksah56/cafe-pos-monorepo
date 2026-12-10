# Mobile release architecture

The Flutter client retains its feature modules, CafeApi and the v2 data, status and meta contract. It sends the existing staff cookie and obtains the current CSRF token, permissions and outlet access from the server before restoring a workspace.

Release builds use an explicit environment and a named HTTPS API origin. Android flavors and the iOS staging scheme isolate staging from the existing production identifiers. Signing is handled by native tooling in protected jobs. [Environments](environments.md) · [Secure storage](secure-storage.md) · [CI/CD](ci-cd.md)
