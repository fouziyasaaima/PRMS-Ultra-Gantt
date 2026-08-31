import { prmsGetActionsHierarchyByProject, prmsGetEventsHierarchy } from "@/lib/prms-api";
import { Actions, EventsData } from "@/types/prms";

export interface PrmsGanttData {
  events: EventsData[];
  actions: Actions[];
}

export async function loadPrmsGanttData(eid: number): Promise<PrmsGanttData> {
  if (!Number.isSafeInteger(eid) || eid <= 0) {
    throw new Error("A valid project EID is required.");
  }

  // Both upstream calls are made through the authenticated PRMS API client.
  // The client first obtains accessToken from PRMS_API_URL + /api/account/token,
  // then sends Authorization: Bearer <accessToken> to each endpoint.
  const [events, actions] = await Promise.all([
    prmsGetEventsHierarchy(eid),
    prmsGetActionsHierarchyByProject(eid)
  ]);

  return {
    events: events ?? [],
    actions: actions ?? []
  };
}
