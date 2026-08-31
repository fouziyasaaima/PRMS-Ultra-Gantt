import { getPrmsAccessToken } from "@/lib/prms-auth";
import { requestPrmsWithToken } from "@/lib/prms-api";
import { Actions, EventsData } from "@/types/prms";

export async function getProjectTaskIds(projectEid: number) {
  const token = await getPrmsAccessToken();
  const [events, actions] = await Promise.all([
    requestPrmsWithToken<EventsData[]>(token, `/api/prms/EventsHierarchy/${projectEid}`),
    requestPrmsWithToken<Actions[]>(token, `/api/taskaction/ActionHierarchybyProject/${projectEid}`)
  ]);
  const toId = (value: unknown): number | null => {
    if (typeof value === "number") {
      return Number.isSafeInteger(value) && value > 0 ? value : null;
    }
    if (typeof value === "string" && /^\d+$/.test(value.trim())) {
      const n = Number(value.trim());
      return Number.isSafeInteger(n) && n > 0 ? n : null;
    }
    return null;
  };

  return new Set([
    ...(events ?? [])
      .map(e => toId(e.e_ID))
      .filter((id): id is number => id !== null)
      .map(id => `E${id}`),
    ...(actions ?? [])
      .map(a => toId(a.iD_Action))
      .filter((id): id is number => id !== null)
      .map(id => `A${id}`)
  ]);
}

export function validProjectEid(v: unknown): v is number {
  return typeof v === "number" && Number.isSafeInteger(v) && v > 0 && v <= 2147483647;
}

export function validTaskId(v: unknown) {
  return typeof v === "string" && /^[EA]\d{1,10}$/.test(v);
}
