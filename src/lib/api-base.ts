/** Default Django API base URL for local dev. Empty = use relative paths (nginx proxy). */
export const DEFAULT_DOCTOR_API_BASE = "";

export function getDoctorApiBase(): string {
  const raw = typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
    : "";
  const base = raw && raw.length > 0 ? raw : DEFAULT_DOCTOR_API_BASE;
  return base.replace(/\/$/, "");
}
