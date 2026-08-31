# PRMS Ultra Gantt — Orbital Beyond Imagination

## Exact PRMS API contract

Browser-side BFF routes:
- GET/POST `/api/gantt/dependencies?projectEid={eid}`
- PUT/DELETE `/api/gantt/dependencies/{id}?projectEid={eid}`
- PUT `/api/prms/UpdateExpectedDates`
- PUT `/api/prms/UpdateActualDates`

Server-side upstream routes are built from `process.env.PRMS_API_URL` only:
- `/api/gantt/dependencies`
- `/api/gantt/dependencies/{id}`
- `/api/prms/UpdateExpectedDates`
- `/api/prms/UpdatedActualDates`

Date payload is exactly `DatesDto`:
```json
{"Id":5842,"StartDate":"2026-02-28T17:04:56.027","EndDate":"2026-03-10T17:04:56.027"}
```

## Gantt identity
- Event: `id = E{e_ID}`, `entityId = e_ID`, `isEvent = true`
- Action: `id = A{iD_Action}`, `entityId = iD_Action`, `isEvent = false`

The namespaced `id` is the only React/Gantt key. `entityId` is used for PRMS operations.

## Interaction model
- Expected and actual bars resize from both edges.
- Dependencies support FS, SS, FF and SF.
- Dependency creation uses `/api/gantt/dependencies` and numeric PRMS enum values.
- Resizing propagates active dependency constraints and persists moved dates.
- Orbit Lens dims unrelated tasks and highlights the connected dependency graph of the selected task.
- Orbital command rail, contextual header and floating dock remain available without consuming permanent workspace width.
- Status colors are semantic: Planned gray, Active green, Hold amber, Closed slate, Delayed red.
