# PRMS React Security Hardening

## Included
- HttpOnly, Secure (production), SameSite=Strict session cookie.
- Separate CSRF cookie and constant-time CSRF validation.
- Strict Origin validation for login and state-changing requests.
- Server-side login rate limiting with bounded in-memory tracking.
- Request body size limits.
- Server-side project/task scope validation for Gantt operations.
- Strict task/dependency identifier validation.
- HTTPS enforcement for the upstream PRMS API in production.
- `redirect: "error"` and `cache: "no-store"` on protected upstream calls.
- Security response headers including CSP, HSTS (production), frame protection, MIME sniffing protection, Referrer-Policy, Permissions-Policy and COOP/CORP.
- Per-request CSP nonce for scripts.
- `X-Robots-Tag` and metadata configured for a private application.
- No PRMS upstream access token is exposed to the browser.
- Branded, responsive UI using the requested PRMS design tokens.

## Required environment variables
Set these server-side only:
- `PRMS_WEB_ACCESS_KEY` (at least 24 characters)
- `PRMS_SESSION_SECRET` (at least 32 characters)
- `PRMS_APP_ORIGIN` (exact browser origin, e.g. `https://prms.example.com`)
- `PRMS_API_URL` (HTTPS in production)
- `PRMS_CLIENT_ID`
- `PRMS_CLIENT_SECRET`
- `PRMS_BEARER_TOKEN`
- PRMS token is read only from the API response `AccessToken` field

Do not commit `.env`, secrets, bearer tokens or client secrets.

## Important production recommendation
For multiple Next.js instances, move the login rate limiter/session state to a shared server-side store such as Redis. The current limiter is intentionally bounded but process-local.
