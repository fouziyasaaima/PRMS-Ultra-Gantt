# PRMS API Flow — Fixed

This build follows the requested latest Ultra Gantt API architecture.

## Authentication
Server-side:
`POST {PRMS_API_URL}/api/account/token`

Body:
```json
{
  "ClientId": "<PRMS_CLIENT_ID>",
  "ClientSecret": "<PRMS_CLIENT_SECRET>"
}
```

The response token is read strictly from:
`accessToken`

## Authenticated Gantt APIs

Events:
`GET {PRMS_API_URL}/api/prms/EventsHierarchy/{eid}`

Actions:
`GET {PRMS_API_URL}/api/taskaction/ActionHierarchybyProject/{eid}`

Each request uses:
`Authorization: Bearer <accessToken>`

## Important
`PRMS_CLIENT_ID` and `PRMS_CLIENT_SECRET` remain server-side only.

The request layer now reads the response as text before JSON parsing so an HTML/proxy/error response is reported with HTTP status, content type, and a bounded body preview rather than a generic JSON parsing message.
