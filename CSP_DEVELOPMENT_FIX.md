# CSP development fix

The console message:

`eval() is not supported in this environment`

comes from React/Next.js development tooling being blocked by Content-Security-Policy.

Policy:
- Development: allow `'unsafe-eval'` only when `NODE_ENV=development`.
- Production: do not allow `'unsafe-eval'`.

This is independent of PRMS authentication. The API flow remains:
POST `{PRMS_API_URL}/api/account/token` -> read `accessToken` -> send
`Authorization: Bearer <accessToken>` to the PRMS APIs.

If the browser still reports the message after restarting Next.js, clear the
`.next` directory and restart the development server so the updated CSP is applied.
