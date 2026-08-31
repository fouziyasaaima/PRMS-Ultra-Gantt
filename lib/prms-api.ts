import { getPrmsAccessToken } from "@/lib/prms-auth";
import { Actions, EventsData } from "@/types/prms";

export class PrmsApiError extends Error {
  constructor(public status: number, public endpoint: string) {
    super(`PRMS API request failed with status ${status}.`);
    this.name = "PrmsApiError";
  }
}

const API_URL = process.env.PRMS_API_URL;

function base() {
  if (!API_URL) throw new Error("PRMS_API_URL is not configured.");
  let u: URL;
  try { u = new URL(API_URL); } catch { throw new Error("PRMS_API_URL is invalid."); }
  if (process.env.NODE_ENV === "production" && u.protocol !== "https:") {
    throw new Error("PRMS_API_URL must use HTTPS in production.");
  }
  return u.toString().replace(/\/$/, "");
}

function validEndpoint(endpoint: string) {
  return /^\/api\/[A-Za-z0-9_./?=&%:-]+$/.test(endpoint)
    && !endpoint.includes("//")
    && !endpoint.includes("\\")
    && !endpoint.includes("..");
}

async function requestWithToken<T>(token: string, endpoint: string, init: RequestInit = {}): Promise<T> {
  if (!validEndpoint(endpoint)) throw new Error("Invalid PRMS endpoint.");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${base()}${endpoint}`, { ...init, headers, cache: "no-store", redirect: "error" });
  const raw = await response.text();

  if (!response.ok) {
    throw new PrmsApiError(response.status, endpoint);
  }

  if (response.status === 204 || raw.trim() === "") {
    return undefined as T;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    const contentType = response.headers.get("content-type") ?? "";
    throw new Error(
      `PRMS endpoint returned non-JSON response: ${endpoint}. ` +
      `HTTP ${response.status}; Content-Type=${contentType}; Body=${raw.slice(0, 800)}`
    );
  }
}

async function request<T>(endpoint: string, init: RequestInit = {}, retry = true): Promise<T> {
  const token = await getPrmsAccessToken();
  try {
    return await requestWithToken<T>(token, endpoint, init);
  } catch (error) {
    if (retry && error instanceof PrmsApiError && error.status === 401) {
      const refreshedToken = await getPrmsAccessToken(true);
      return requestWithToken<T>(refreshedToken, endpoint, init);
    }
    throw error;
  }
}

export async function requestPrmsWithToken<T>(token: string, endpoint: string, init: RequestInit = {}) {
  return requestWithToken<T>(token, endpoint, init);
}

export const prmsGet = <T>(endpoint: string) => request<T>(endpoint, { method: "GET" });
export const prmsPost = <T>(endpoint: string, body: unknown) => request<T>(endpoint, { method: "POST", body: JSON.stringify(body) });
export const prmsPut = <T>(endpoint: string, body: unknown) => request<T>(endpoint, { method: "PUT", body: JSON.stringify(body) });
export const prmsDelete = <T = void>(endpoint: string) => request<T>(endpoint, { method: "DELETE" });

export async function prmsGetEventsHierarchy(eid: number) {
  return request<EventsData[]>(`/api/prms/EventsHierarchy/${eid}`);
}

export async function prmsGetActionsHierarchyByProject(eid: number) {
  return request<Actions[]>(`/api/taskaction/ActionHierarchybyProject/${eid}`);
}
