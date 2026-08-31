# Gantt API endpoints

All upstream calls are server-side and use `process.env.PRMS_API_URL` in `lib/prms-api.ts`.

- GET/POST dependencies: `${PRMS_API_URL}/api/gantt/dependencies`
- PUT/DELETE dependency: `${PRMS_API_URL}/api/gantt/dependencies/{id}`
- Actual dates: `${PRMS_API_URL}/api/prms/UpdatedActualDates`
- Expected dates: `${PRMS_API_URL}/api/prms/UpdateExpectedDates`

Date payload is exactly the PRMS `DatesDto`: `{ Id, StartDate, EndDate }`.
`IsAction` is NOT sent because the supplied DTO does not contain it. Event/Action is used only internally for project-scope authorization.

Dependency payload forwarded to ASP.NET uses the enum's numeric values:
0=FinishToStart, 1=StartToStart, 2=FinishToFinish, 3=StartToFinish.
