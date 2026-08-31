# PRMS Command Gantt — Secure Next.js Edition

A high-end PRMS Gantt interface built around the PRMS brand system, server-side authentication, dependency intelligence and animated schedule visualization.

## Exact PRMS API flow

The browser never receives `PRMS_CLIENT_SECRET` or the upstream PRMS access token.

1. Next.js server reads `PRMS_API_URL`, `PRMS_CLIENT_ID` and `PRMS_CLIENT_SECRET` from environment variables.
2. Server calls:
   `POST ${PRMS_API_URL}/api/account/token`
3. Body is exactly:
```json
{
  "ClientId": "<value of PRMS_CLIENT_ID>",
  "ClientSecret": "<value of PRMS_CLIENT_SECRET>"
}
```
4. Server extracts the PRMS token from the `AccessToken` field returned by `/api/account/token`.
5. Server calls:
   `GET ${PRMS_API_URL}/api/prms/EventsHierarchy/{eid}`
   with `Authorization: Bearer <access token>`.
6. The page receives the server-loaded Events and Actions data; there is no fabricated `/api/prms/gantt/{eid}` upstream endpoint.
7. The access token is refreshed once automatically if the hierarchy call returns HTTP 401.

`PRMS_BEARER_TOKEN` is optional and, when configured, is sent to the token endpoint as an upstream authorization header. It is never exposed to the browser.

## Environment

```env
PRMS_API_URL=https://your-prms-api
PRMS_CLIENT_ID=PRMS
PRMS_CLIENT_SECRET=your-secret
PRMS_BEARER_TOKEN=optional-if-your-token-endpoint-requires-it
```

Never prefix secrets with `NEXT_PUBLIC_`.

## Security baseline

- Server-only PRMS credentials and access token.
- Same-origin application session with HttpOnly cookie.
- SameSite=Strict and Secure production cookie settings.
- CSRF and Origin validation for state-changing routes.
- Login rate limiting and bounded attempt storage.
- Strict EID validation.
- No-store caching for protected data.
- CSP, HSTS in production, frame denial, nosniff, Referrer-Policy, Permissions-Policy and cross-origin isolation headers.
- Upstream API error details are not exposed to the browser.
- No third-party fonts or runtime assets required.
- Reduced-motion accessibility support.

## Dependency intelligence

The Gantt supports all four standard dependency relationships:

- **FS — Finish-to-Start**: predecessor finishes before successor starts.
- **SS — Start-to-Start**: predecessor starts before successor starts.
- **FF — Finish-to-Finish**: predecessor finishes before successor finishes.
- **SF — Start-to-Finish**: predecessor starts before successor finishes.

Choose FS, SS, FF or SF in the dependency control before connecting two task nodes. Existing dependency records are rendered using their actual relationship type, including the correct start/finish anchor and a relationship badge on the animated connector.

All dependency create/load operations continue through the authenticated same-origin Next.js API. The server obtains a PRMS access token using `PRMS_CLIENT_ID` and `PRMS_CLIENT_SECRET`, then calls the configured `PRMS_API_URL` endpoints. The browser never receives the upstream client secret or access token.


## PRMS Ultra Gantt — UI Upgrade

This version upgrades the existing React/Next.js Gantt into a high-density command workspace while preserving the existing PRMS integration pattern.

### Product experience
- Premium PRMS brand palette using the requested `:root` variables.
- Animated command workspace with KPI intelligence, AI Copilot, scenario simulation, workload heatmap, smart automations, activity stream and project command deck.
- Interactive Gantt and Dependency Network views.
- FS / SS / FF / SF dependency selection and creation.
- Drag-to-reschedule and critical-path visualization.
- Focus mode, node inspector and responsive layouts.
- Reduced-motion accessibility support.

### API architecture
The upstream PRMS API remains server-side and uses:
- `PRMS_API_URL + /api/account/token`
- token response field: `AccessToken`
- `PRMS_API_URL + /api/prms/EventsHierarchy/{eid}`
- `PRMS_API_URL + /api/taskaction/ActionHierarchybyProject/{eid}`

`PRMS_CLIENT_ID` and `PRMS_CLIENT_SECRET` are server-side environment variables and are never placed in client bundles.
