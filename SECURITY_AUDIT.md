# Security audit and remediation

Reviewed the supplied PRMS React/Next.js application and applied a security baseline focused on the actual architecture in the project.

## Findings fixed

### 1. Browser could call the PRMS integration directly
The original client API path exposed the integration model to the browser. The fixed version uses same-origin Next.js route handlers as a backend-for-frontend. PRMS URL, client ID, client secret, and bearer token are server-only environment variables.

### 2. No application authentication boundary
The original workspace opened directly. The fixed version requires an application access key, creates a signed short-lived HttpOnly session, and exposes only a generic authentication state to the browser.

**Important:** this is an application gate, not per-user PRMS RBAC. If multiple users need different PRMS permissions, use your existing PRMS identity/session system instead of one shared access key.

### 3. CSRF on state-changing operations
The fixed version uses both strict `Origin` validation and a double-submit CSRF token for logout, dependency creation, and rescheduling.

### 4. IDOR / cross-project dependency manipulation and data exposure
The original dependency proxy accepted task IDs without proving that both tasks belonged to the currently selected project, and the GET path could expose the upstream dependency collection. The fixed version requires `projectEid`, loads the project hierarchy server-side, and only forwards/returns dependencies whose predecessor and successor are in that project.

### 5. Unbounded/loosely validated identifiers and payloads
Project IDs, task IDs, dependency types, lag days, dates, and request body sizes are validated server-side. Client validation is not trusted for authorization.

### 6. Upstream error leakage
The fixed API routes log server-side details and return generic errors to the browser instead of forwarding raw PRMS responses.

### 7. Security headers
Added CSP, HSTS in production, frame/content/referrer protections, Permissions-Policy, COOP/CORP, and noindex headers.

### 8. Third-party font dependency
Removed the Google Fonts runtime dependency so the application no longer requires a third-party font origin.

### 9. Framework security level
The project is pinned to Next.js 15.5.24, the 15.x Maintenance LTS version named in Next.js's August 2026 security release. React/React DOM are pinned to 19.1.9.

## Remaining architectural risk

The server currently authenticates to PRMS with one service identity. That identity must itself be restricted to the minimum required PRMS permissions. The Next.js access-key login cannot create user-specific PRMS authorization.

The expected-date upstream endpoint names in `the exact date proxy routes under `app/api/prms/UpdateActualDates` and `app/api/prms/UpdateExpectedDates`` must match the actual PRMS API. The PRMS endpoint remains the authoritative authorization boundary for the DTO update; the BFF does not add a projectEid query parameter.

## Verification

The supplied environment did not contain an installed dependency tree, and package-registry installation was unavailable during this review, so a full `npm run build` could not be executed here. Run the following on a machine with registry access:

```bash
npm install
npm run lint
npm run build
npm run security:audit
```
