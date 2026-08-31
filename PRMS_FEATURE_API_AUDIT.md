# PRMS Ultra Feature API Audit

## Dates — exact contract

Browser -> Next.js BFF:
- `PUT /api/prms/UpdateExpectedDates`
- `PUT /api/prms/UpdateActualDates`

No query string is used.

Body:
```json
{
  "Id": 5842,
  "IsAction": true,
  "StartDate": "2026-02-28T17:04:56.027Z",
  "EndDate": "2026-03-10T17:04:56.027Z"
}
```

`IsAction = !GanttTask.isEvent`.

Server -> PRMS_API_URL:
- `PUT /api/prms/UpdateExpectedDates`
- `PUT /api/prms/UpdatedActualDates`

## Dependencies

Browser -> Next.js:
- `/api/gantt/dependencies`

Server -> PRMS_API_URL:
- `/api/gantt/dependencies`

## Member Resource

The supplied Blazor source proves these operations exist behind `IProjectInterface`:
- `GetMemberResourcebyEId(EventID)`
- `GetMemberResource(IdMemberResource)`
- `CreateMemberResource(MemberResource)`
- `UpdateMemberResource(MemberResource)`

It also exposes the concrete delete browser endpoint:
- `DELETE api/prms/delete/member-resource/{id}`

The concrete upstream HTTP route for the first four interface methods was not present in the supplied source. This project therefore uses `PRMS_MEMBER_RESOURCE_LIST_PATH` for the list adapter instead of inventing an upstream URL.

## Chat

The supplied source proves the context contract:
- `NoteId` is the selected Event E_ID or Action ID.
- `IsEvent=true` for Event, `false` for Action.
- `LiveChat` is opened with `NoteID` and `boolEvent`.

The concrete LiveChat message/SignalR transport endpoint was not supplied in the source. The React surface preserves the exact context and is structured so the existing LiveChat transport can be attached without exposing upstream credentials.
