import { PrmsWorkspace } from "@/components/layout/PrmsWorkspace";
import { isAuthenticated } from "@/lib/web-auth";
import { loadPrmsGanttData } from "@/lib/prms-gantt";

const DEFAULT_EID = 5560;

function parseEid(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d{1,10}$/.test(raw)) return DEFAULT_EID;
  const eid = Number(raw);
  return Number.isSafeInteger(eid) && eid > 0 ? eid : DEFAULT_EID;
}

export default async function Home({
  searchParams
}: {
  searchParams: Promise<{ eid?: string | string[] }>
}) {
  const authenticated = await isAuthenticated();
  const params = await searchParams;
  const eid = parseEid(params.eid);

  if (!authenticated) {
    return <PrmsWorkspace eid={eid} authenticated={false} initialTasks={{ events: [], actions: [] }} initialError="" />;
  }

  try {
    const data = await loadPrmsGanttData(eid);
    return (
      <PrmsWorkspace
        eid={eid}
        authenticated
        initialTasks={data}
        initialError=""
      />
    );
  } catch (error) {
    console.error("PRMS initial workspace load failed", error);
    return (
      <PrmsWorkspace
        eid={eid}
        authenticated
        initialTasks={{ events: [], actions: [] }}
        initialError="Unable to load PRMS Events and Actions. Check the PRMS API connection."
      />
    );
  }
}
