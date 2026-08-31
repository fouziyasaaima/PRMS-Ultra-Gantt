# PRMS Ultra Gantt — Implementation Contract

## Task model

The React Gantt normalizes PRMS Events and Actions into `GanttTask`.

- Event: `id = E{E_ID}`, `entityId = E_ID`, `isEvent = true`
- Action: `id = A{ID_Action}`, `entityId = ID_Action`, `isEvent = false`
- Invalid IDs are rejected so React can never render `Eundefined` / `Aundefined` keys.

## Upstream PRMS APIs

All upstream PRMS requests are made server-side with `PRMS_API_URL` from the environment. The browser never receives the PRMS base URL, client secret, or upstream bearer token.

- `GET ${PRMS_API_URL}/api/prms/EventsHierarchy/{eid}`
- `GET ${PRMS_API_URL}/api/taskaction/ActionHierarchybyProject/{eid}`
- `GET ${PRMS_API_URL}/api/gantt/dependencies`
- `POST ${PRMS_API_URL}/api/gantt/dependencies`
- `PUT ${PRMS_API_URL}/api/gantt/dependencies/{id}`
- `DELETE ${PRMS_API_URL}/api/gantt/dependencies/{id}`
- `PUT ${PRMS_API_URL}/api/prms/UpdatedActualDates`
- `PUT ${PRMS_API_URL}/api/prms/UpdateExpectedDates`

The Next.js `/api/prms/*` routes are a BFF boundary and forward to these upstream paths.

## Date editing

Expected and Actual bars have independent start/end resize handles. Dates are changed in one-day increments and validated so start remains before end. On pointer release, the changed source task and any dependency-propagated successors are persisted.

Payload:

```json
{
  "Id": 5729,
  "StartDate": "2026-01-23T00:00:00.000Z",
  "EndDate": "2026-04-01T00:00:00.000Z"
}
```

`IsAction` is not part of the supplied `DatesDto`; Event/Action is used only for internal scope validation.

## Dependencies

Supported types:

- FinishToStart (FS)
- StartToStart (SS)
- FinishToFinish (FF)
- StartToFinish (SF)

Creating a dependency immediately applies the selected constraint to the successor and persists any resulting expected-date changes. Subsequent source resizing ripples through active successors while preventing infinite loops.
