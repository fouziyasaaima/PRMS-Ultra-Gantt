# PRMS Member Resource API Contract

These routes are taken directly from the supplied Blazor service implementation.

## List resources for an Event
GET
`/api/prms/list/member-resource/{eid}`

## Get MemberResourceDto
GET
`/api/prms/get/member-resource/{id}`

## Get full MemberResource
GET
`/api/prms/get/mem-resource/{id}`

## Delete Member Resource
DELETE
`/api/prms/delete/member-resource/{id}`

The React/Next.js application should call its own BFF routes and the BFF should prepend the server-only `PRMS_API_URL` before forwarding to these PRMS endpoints.

Do not invent a different Member Resource route.

## UI mapping

The Resource Orbit should use:
- Event/task `entityId` as the event id when listing resources.
- The returned member-resource id for get/delete operations.
- The exact DTO returned by PRMS for display/edit operations.

Create/update endpoints were not present in the supplied Blazor service code, so no undocumented create/update URL is invented here.
