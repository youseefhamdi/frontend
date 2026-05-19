import { getDoctorApiBase } from "./api-base";
import { forceLogoutAndRedirect } from "./auth-cookie";

function authHeader(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("doctorAccessToken") || localStorage.getItem("accessToken");
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

/** DRF uses `detail`; our API uses `message`. Parse both plus common nested shapes. */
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

export async function doctorFetch<T>(path: string, init?: RequestInit): Promise<T> {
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
        ? "Sign in again as a doctor; your session may have expired or the account no longer exists."
        : res.statusText;
    const msg = messageFromErrorBody(data, fallback);
    // ── Auto-logout on 401 (deleted account / expired token) ──
    if (res.status === 401) {
      forceLogoutAndRedirect("/login/doctor");
    }
    throw new Error(msg.trim() || `HTTP ${res.status}`);
  }
  return data as T;
}

export type CreatePatientFiles = {
  reportsFile?: File | null;
  radiologyFile?: File | null;
  protocolFile?: File | null;
  geneticsFile?: File | null;
  dicomSeriesFile?: File | null;
};

function appendIfValue(fd: FormData, key: string, value: string | number | undefined | null) {
  if (value === undefined || value === null || value === "") return;
  fd.append(key, String(value));
}

export const doctorApi = {
  get baseUrl() {
    return getDoctorApiBase();
  },
listPatients: () => doctorFetch<unknown[]>("/medical/doctor/patients/"),
  getPatient: (publicId: string) =>
    doctorFetch<unknown>(`/medical/patients/${encodeURIComponent(publicId)}/`),
  createPatient: (body: Record<string, unknown>) =>
    doctorFetch<unknown>("/medical/doctor/patients/", { method: "POST", body: JSON.stringify(body) }),
  createPatientWithFiles: (
    fields: {
      fullName: string;
      age?: string;
      gender?: string;
      bloodType?: string;
      contactWhatsApp: string;
      contactEmail: string;
      reportsSummary: string;
      radiologySummary: string;
      protocolSummary: string;
      geneticsSummary: string;
    },
    files: CreatePatientFiles,
  ) => {
    const fd = new FormData();
    appendIfValue(fd, "fullName", fields.fullName);
    appendIfValue(fd, "age", fields.age);
    appendIfValue(fd, "gender", fields.gender);
    appendIfValue(fd, "bloodType", fields.bloodType);
    appendIfValue(fd, "contactWhatsApp", fields.contactWhatsApp);
    appendIfValue(fd, "contactEmail", fields.contactEmail);
    appendIfValue(fd, "reportsSummary", fields.reportsSummary);
    appendIfValue(fd, "radiologySummary", fields.radiologySummary);
    appendIfValue(fd, "protocolSummary", fields.protocolSummary);
    appendIfValue(fd, "geneticsSummary", fields.geneticsSummary);
    if (files.reportsFile) fd.append("reportsFile", files.reportsFile);
    if (files.radiologyFile) fd.append("radiologyFile", files.radiologyFile);
    if (files.protocolFile) fd.append("protocolFile", files.protocolFile);
    if (files.geneticsFile) fd.append("geneticsFile", files.geneticsFile);
    if (files.dicomSeriesFile) fd.append("dicomSeriesFile", files.dicomSeriesFile);
    return doctorFetch<unknown>("/medical/doctor/patients/", { method: "POST", body: fd });
  },
  patchPatient: (publicId: string, body: Record<string, unknown>) =>
    doctorFetch<unknown>(`/medical/patients/${encodeURIComponent(publicId)}/`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  start3dConversion: (publicId: string, mode: string = "auto") =>
    doctorFetch<unknown>(`/medical/patients/${encodeURIComponent(publicId)}/3d/start/`, {
      method: "POST",
      body: JSON.stringify({ mode }),
    }),
  get3dPipelineStatus: (publicId: string) =>
    doctorFetch<{
      publicId: string;
      pipelineStatus: string;
      legacyStatus: string;
      logs: Array<{ stage: string; status: string; at?: string }>;
      models: Record<string, unknown>;
      dicomMetadata: Record<string, unknown>;
    }>(`/medical/patients/${encodeURIComponent(publicId)}/3d/status/`),
  uploadDicomSeries: (publicId: string, file: File) => {
    const fd = new FormData();
    fd.append("dicomSeriesFile", file);
    return doctorFetch<unknown>(`/medical/patients/${encodeURIComponent(publicId)}/`, {
      method: "PATCH",
      body: fd,
    });
  },
  listChat: (publicId: string) =>
    doctorFetch<unknown[]>(`/medical/patients/${encodeURIComponent(publicId)}/chat/`),
  postChat: (publicId: string, text: string) =>
    doctorFetch<{ messages: unknown[] }>(`/medical/patients/${encodeURIComponent(publicId)}/chat/`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  postChatStream: (publicId: string, text: string, onChunk: (chunk: string) => void, onError?: (err: string) => void) => {
    const base = getDoctorApiBase();
    const url = `${base}/medical/patients/${encodeURIComponent(publicId)}/chat/`;
    const token = typeof window !== "undefined" ? localStorage.getItem("doctorAccessToken") || localStorage.getItem("accessToken") : "";
    const abortCtrl = new AbortController();
    const fetchPromise = fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: JSON.stringify({ text }),
      signal: abortCtrl.signal,
    });
    // Return abort controller so caller can cancel
    return { abortCtrl, promise: fetchPromise };
  },
  deleteChat: (publicId: string) =>
    doctorFetch<{ message: string; deletedCount: number }>(`/medical/patients/${encodeURIComponent(publicId)}/chat/`, {
      method: "DELETE",
    }),
  postStatus: (publicId: string, text: string) =>
    doctorFetch<unknown>(`/medical/patients/${encodeURIComponent(publicId)}/status-updates/`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  statusFeed: () => doctorFetch<unknown[]>("/medical/doctor/status-feed/"),
  get3dQuality: (publicId: string) =>
    doctorFetch<{
      publicId: string;
      method: string;
      triangleCount: number;
      watertight: boolean;
      manifold: boolean;
      volumeMm3: number;
      consistencyScore: number | null;
      apexMethod: string | null;
      nPatches: number | null;
      timingMs: Record<string, number>;
    }>(`/medical/patients/${encodeURIComponent(publicId)}/3d/quality/`),
  get3dBreathing: (publicId: string) =>
    doctorFetch<{
      publicId: string;
      hasBreathingData: boolean;
      nFrames: number;
      frameDataUrl: string;
      cycleDurationSec: number;
    }>(`/medical/patients/${encodeURIComponent(publicId)}/3d/breathing/`),
  get3dReports: (publicId: string) =>
    doctorFetch<{ publicId: string; reports: Array<{ type: string; label: string }> }>(
      `/medical/patients/${encodeURIComponent(publicId)}/3d/reports/`
    ),
  getSystemStatus: () =>
    doctorFetch<{
      apexEnabled: boolean;
      gpu: { available: boolean; name: string | null; freeVramMb: number; totalVramMb: number };
      version: string;
    }>("/medical/system/status/"),
  checkHealth: () =>
    doctorFetch<{ status: string; timestamp?: string }>("/api/health/"),
};
