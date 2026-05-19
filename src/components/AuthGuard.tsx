"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { setPatientAuthCookie, setDoctorAuthCookie, getCookie } from "@/lib/auth-cookie";

/**
 * Client-side auth guard for dashboard layouts.
 * Mirrors the middleware logic using localStorage (SPA navigation
 * does not trigger middleware).
 */

function isPatientRoute(path: string): boolean {
  return path.startsWith("/dashboard/patient");
}

function isDoctorRoute(path: string): boolean {
  return path.startsWith("/dashboard/doctor");
}

function getLoginUrl(path: string): string {
  if (isPatientRoute(path)) return "/login/patient";
  if (isDoctorRoute(path)) return "/login/doctor";
  return "/";
}

export function useAuthGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const path = pathname || "";

    if (!isPatientRoute(path) && !isDoctorRoute(path)) {
      setAuthorized(true);
      setChecking(false);
      return;
    }

    const patientToken = localStorage.getItem("patientAccessToken") || localStorage.getItem("accessToken");
    const doctorToken = localStorage.getItem("doctorAccessToken") || localStorage.getItem("accessToken");

    if (isPatientRoute(path) && !patientToken) {
      router.replace(getLoginUrl(path));
      setChecking(false);
      return;
    }

    if (isDoctorRoute(path) && !doctorToken) {
      router.replace(getLoginUrl(path));
      setChecking(false);
      return;
    }

    // Sync missing auth cookies for users who logged in before the cookie fix
    if (isDoctorRoute(path) && doctorToken && !getCookie("gida_auth_doctor")) {
      setDoctorAuthCookie(doctorToken);
    }
    if (isPatientRoute(path) && patientToken && !getCookie("gida_auth_patient")) {
      setPatientAuthCookie(patientToken);
    }

    setAuthorized(true);
    setChecking(false);
  }, [pathname, router]);

  return { authorized, checking };
}

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { authorized, checking } = useAuthGuard();

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050505]">
        <div className="flex items-center gap-3 text-sm text-[#525252]">
          <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span>Checking authentication…</span>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050505]">
        <div className="flex items-center gap-3 text-sm text-[#525252]">
          <span>Redirecting to login…</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
