import { getDoctorApiBase } from "./api-base";
import { forceLogoutAndRedirect } from "./auth-cookie";

function authHeader(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("patientAccessToken") || localStorage.getItem("accessToken");
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

function messageFromErrorBody(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object" || data === null) return fallback;
  const o = data as Record<string, unknown>;
  if (typeof o.message === "string" && o.message.trim()) return o.message;

  const detail = o.detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail)) {
    const parts = detail.map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        const d = item as Record<string, unknown>;
        if (typeof d.string === "string") return d.string;
      }
      return typeof item === "object" ? JSON.stringify(item) : String(item);
    });
    const joined = parts.filter(Boolean).join("; ");
    if (joined) return joined;
  }
  if (detail && typeof detail === "object") {
    return JSON.stringify(detail);
  }
  return fallback;
}

export async function patientFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const base = getDoctorApiBase();
  const url = path.startsWith("http") ? path : `${base}${path}`;
  const isForm = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...authHeader(),
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const fallback =
      res.status === 403 || res.status === 401
        ? "Sign in again; your session may have expired."
        : res.statusText;
    const msg = messageFromErrorBody(data, fallback);
    if (res.status === 401) {
      forceLogoutAndRedirect("/login/patient");
    }
    throw new Error(msg.trim() || `HTTP ${res.status}`);
  }
  return data as T;
}

export const patientApi = {
  getDashboard: () => patientFetch<unknown>("/medical/patient/dashboard/"),
  listGeneralCompanion: () => patientFetch<unknown[]>("/medical/patient/companion/"),
  postGeneralCompanion: (text: string) =>
    patientFetch<unknown>("/medical/patient/companion/", { method: "POST", body: JSON.stringify({ text }) }),
  listCaseCompanion: (publicId: string) =>
    patientFetch<unknown[]>(`/medical/patient/cases/${encodeURIComponent(publicId)}/companion/`),
  postCaseCompanion: (publicId: string, text: string) =>
    patientFetch<{ messages: unknown[] }>(`/medical/patient/cases/${encodeURIComponent(publicId)}/companion/`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  deleteCaseCompanion: (publicId: string) =>
    patientFetch<{ message: string; deletedCount: number }>(`/medical/patient/cases/${encodeURIComponent(publicId)}/companion/`, {
      method: "DELETE",
    }),
  get3dStatus: (publicId: string) =>
    patientFetch<{
      publicId: string;
      patientName: string;
      status: string;
      legacyStatus: string;
      stage: string;
      progress: number;
      eta3d: string;
      modelsAvailable: boolean;
    }>(`/medical/patient/cases/${encodeURIComponent(publicId)}/3d/status/`),
};
