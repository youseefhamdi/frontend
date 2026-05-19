/**
 * Auth cookie helpers.
 *
 * We store a lightweight auth cookie alongside localStorage tokens
 * so that Next.js middleware can perform server-side route guards.
 * The cookie is NOT httpOnly (middleware / client JS both need it).
 */

const PATIENT_COOKIE = "gida_auth_patient";
const DOCTOR_COOKIE = "gida_auth_doctor";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

function setCookie(name: string, value: string, days = 14) {
  if (typeof document === "undefined") return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function deleteCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(^|;)\\s*" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[2]) : null;
}

export function setPatientAuthCookie(token: string) {
  setCookie(PATIENT_COOKIE, token);
}

export function setDoctorAuthCookie(token: string) {
  setCookie(DOCTOR_COOKIE, token);
}

export function clearPatientAuthCookie() {
  deleteCookie(PATIENT_COOKIE);
}

export function clearDoctorAuthCookie() {
  deleteCookie(DOCTOR_COOKIE);
}

export function clearAllAuthCookies() {
  clearPatientAuthCookie();
  clearDoctorAuthCookie();
}

async function _callBackendLogout(role: "doctor" | "patient"): Promise<void> {
  try {
    const token = localStorage.getItem(role === "doctor" ? "doctorAccessToken" : "patientAccessToken");
    if (!token) return;
    const base = API_BASE || "";
    await fetch(`${base}/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Ignore network errors — local cleanup is the priority
  }
}

/**
 * Full logout — blacklists token on backend, clears localStorage, cookies, and redirects.
 * Call this when the server returns 401 (account deleted / token expired) or on user logout.
 */
export async function forceLogoutAndRedirect(targetPath: string = "/") {
  if (typeof window !== "undefined") {
    const role = localStorage.getItem("doctorAccessToken") ? "doctor" : "patient";
    await _callBackendLogout(role);
    localStorage.removeItem("doctorAccessToken");
    localStorage.removeItem("patientAccessToken");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("doctorName");
    localStorage.removeItem("patientName");
    sessionStorage.clear();
    clearAllAuthCookies();
    window.location.href = targetPath;
  }
}
