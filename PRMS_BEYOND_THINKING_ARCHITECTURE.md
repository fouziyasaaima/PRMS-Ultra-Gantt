# PRMS Ultra Gantt — Beyond Thinking Architecture

## Identity
Event: `id = E${e_ID}`, `entityId = e_ID`, `isEvent = true`
Action: `id = A${iD_Action}`, `entityId = iD_Action`, `isEvent = false`

`id` is the React/Gantt identity. `entityId` is the PRMS identity.

## Date updates
Browser:
- `PUT /api/prms/UpdateExpectedDates`
- `PUT /api/prms/UpdateActualDates`

Body:
```json
{
  "Id": 5842,
  "IsAction": true,
  "StartDate": "2026-02-28T17:04:56.027Z",
  "EndDate": "2026-03-10T17:04:56.027Z"
}
```

`IsAction = !task.isEvent`.

The browser does not send `projectEid` for these two endpoints.

The server forwards using the server-only `PRMS_API_URL`.

## Dependencies
Browser:
- `/api/gantt/dependencies`

Server:
- `${PRMS_API_URL}/api/gantt/dependencies`

## Chat
Clicking Chat creates a share link via:
`POST /api/chatshare/create`

Body:
```json
{
  "NoteId": 5842,
  "IsEvent": false,
  "AgendaId": 0
}
```

The returned `ShareUrl` is displayed inside the Gantt Chat blade in an iframe. It is not copied to the clipboard and the main application does not navigate away.

## Member Resource
The Resource Orbit uses the event/task entity context and the exact supplied PRMS Member Resource routes:
- GET `/api/prms/list/member-resource/{eid}`
- GET `/api/prms/get/member-resource/{id}`
- GET `/api/prms/get/mem-resource/{id}`
- DELETE `/api/prms/delete/member-resource/{id}`

Create/update routes are not specified by the supplied service code and are therefore not invented.

## UI
- Icon-only left rail with animated expansion.
- Contextual header command surface.
- Floating bottom command dock.
- Right-side task intelligence blade.
- Resource Orbit.
- Chat Share Capsule.
- Orbit/dependency focus mode.
- Status-aware animation.
- Responsive layout.
- Reduced-motion support.
