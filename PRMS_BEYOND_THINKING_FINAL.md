# PRMS — Beyond Thinking Gantt

This build treats the Gantt as a project-execution canvas rather than a conventional chart.

## API contracts

### Dates
Browser -> same-origin BFF:
- PUT `/api/prms/UpdateExpectedDates`
- PUT `/api/prms/UpdateActualDates`

Body is exactly the PRMS DatesDto:
```json
{
  "Id": 5842,
  "IsAction": true,
  "StartDate": "2026-02-28T17:04:56.027Z",
  "EndDate": "2026-03-10T17:04:56.027Z"
}
```
No `projectEid` query parameter is used for date updates.

### Dependencies
Browser:
- GET/POST `/api/gantt/dependencies`
- PUT/DELETE `/api/gantt/dependencies/{id}`

BFF forwards to `${PRMS_API_URL}/api/gantt/dependencies`.

### Member Resource
Exact routes from the supplied Blazor service:
- GET `/api/prms/list/member-resource/{eid}`
- GET `/api/prms/get/member-resource/{id}`
- GET `/api/prms/get/mem-resource/{id}`
- POST `/api/prms/add/member-resource`
- PUT `/api/prms/update/member-resource`
- DELETE `/api/prms/delete/member-resource/{id}`

### Chat
Clicking Chat calls:
- POST `/api/chatshare/create`

Body:
```json
{
  "NoteId": 5842,
  "IsEvent": false,
  "AgendaId": 0
}
```
The returned `ShareUrl` is embedded in an iframe inside the Gantt Chat blade. It is not copied to the clipboard and the main page does not navigate away.

## Identity
- Event: `id = E${e_ID}`, `entityId = e_ID`, `isEvent = true`
- Action: `id = A${iD_Action}`, `entityId = iD_Action`, `isEvent = false`

React/Gantt identity always uses `id`. PRMS business operations use `entityId` and `isEvent`.

## Experience
- Resource Constellation / Resource Orbit
- Orbit Lens dependency focus
- Animated contextual Chat Share Capsule
- Animated resource entry and contextual editor
- Schedule intelligence surface
- Responsive command dock and contextual inspector
- Status-aware visual language
- Reduced-motion support

The visual layer must not invent or replace PRMS business rules.
