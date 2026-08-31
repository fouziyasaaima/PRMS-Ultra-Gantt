# PRMS API Flow — Fixed

The Ultra Gantt uses the following server-side flow.

1. Read `PRMS_API_URL`, `PRMS_CLIENT_ID`, and `PRMS_CLIENT_SECRET` from server-side environment variables.
2. POST to:
   `PRMS_API_URL + /api/account/token`
3. Request body:
   ```json
   {
     "ClientId": "<PRMS_CLIENT_ID>",
     "ClientSecret": "<PRMS_CLIENT_SECRET>"
   }
   ```
4. Read the exact token response field:
   `accessToken`
5. Use the returned token as:
   `Authorization: Bearer <accessToken>`
6. Load Events:
   `PRMS_API_URL + /api/EventsHierarchy/{eid}`
7. Load Actions:
   `PRMS_API_URL + /api/taskaction/ActionHierarchybyProject/{eid}`
8. On a 401 from a data endpoint, obtain a fresh `accessToken` and retry once.

Credentials and the token acquisition remain server-side. They are never sent to browser code.
