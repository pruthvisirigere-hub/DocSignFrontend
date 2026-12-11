export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Carries the HTTP status alongside the message so callers can tell a
 * field-level validation error (400, a specific `detail` string) apart
 * from a network failure (no response at all). */
export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function onUnauthorized(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("api:unauthorized", cb);
  return () => window.removeEventListener("api:unauthorized", cb);
}

/** The backend returns errors in three different shapes depending on which
 * layer raised them: DRF's own `{detail: "..."}` (get_object_or_404, auth),
 * a serializer's `{field: ["msg"]}` (validation), or a bare JSON string
 * (the documents app's hand-rolled permission checks, e.g.
 * `Response("Only the owner can...", status=403)`). */
export function extractErrorMessage(data: unknown): string {
  if (typeof data === "string" && data) return data;
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.detail === "string") return obj.detail;
    const firstValue = Object.values(obj)[0];
    if (Array.isArray(firstValue) && typeof firstValue[0] === "string") return firstValue[0];
  }
  return "Something went wrong.";
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401 && typeof window !== "undefined") {
    window.dispatchEvent(new Event("api:unauthorized"));
  }
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(extractErrorMessage(data), res.status);
  return data as T;
}

async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { credentials: "include", ...init });
  } catch {
    throw new ApiError("Couldn't reach the server. Check your connection and try again.");
  }
  return handleResponse<T>(res);
}

export const apiGet = <T>(path: string) => fetchApi<T>(path);

export const apiPost = <T>(path: string, body?: Record<string, unknown>) =>
  fetchApi<T>(path, {
    method: "POST",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

export const apiPatch = <T>(path: string, body: Record<string, unknown>) =>
  fetchApi<T>(path, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const apiDelete = <T = void>(path: string) => fetchApi<T>(path, { method: "DELETE" });

/** FormData sets its own multipart Content-Type (with boundary) -- never
 * set one manually or the browser's boundary gets overwritten. */
export const apiUpload = <T>(path: string, form: FormData) => fetchApi<T>(path, { method: "POST", body: form });
