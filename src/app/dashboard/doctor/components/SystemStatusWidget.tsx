"use client";

import { useEffect, useState } from "react";
import { doctorApi } from "@/lib/doctor-api";
import { ActivityIcon, AlertTriangleIcon, InfoIcon } from "./icons";

export default function SystemStatusWidget() {
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [detail, setDetail] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    async function ping() {
      try {
        const res = await doctorApi.checkHealth();
        if (!cancelled) {
          setStatus(res.status === "ok" || res.status === "healthy" ? "ok" : "error");
          setDetail(typeof res.status === "string" ? res.status : "unknown");
        }
      } catch {
        if (!cancelled) {
          setStatus("error");
          setDetail("unreachable");
        }
      }
    }
    ping();
    const iv = setInterval(ping, 30000);
    return () => {
      cancelled = true;
      clearInterval(iv);
    };
  }, []);

  const color =
    status === "ok"
      ? "text-emerald-400 border-emerald-400/15 bg-emerald-400/[0.07] shadow-[0_0_12px_rgba(52,211,153,0.1)]"
      : status === "error"
      ? "text-rose-400 border-rose-400/15 bg-rose-400/[0.07]"
      : "text-zinc-400 border-zinc-700/50 bg-zinc-800/40";

  return (
    <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-[5px] text-[11px] font-semibold tracking-wide backdrop-blur-md ${color} transition-all duration-500`}>
      <span className="relative flex h-2 w-2">
        {status === "loading" && <span className="absolute inline-flex h-full w-full animate-pulse rounded-full bg-zinc-400 opacity-60" />}
        {status === "ok" && <><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-35" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]" /></>}
        {status === "error" && <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(248,113,113,0.4)]" />}
      </span>
      {status === "loading" && <span className="flex items-center gap-1"><InfoIcon size={12} /> Checking</span>}
      {status === "ok" && <span className="flex items-center gap-1"><ActivityIcon size={12} /> Online</span>}
      {status === "error" && <span className="flex items-center gap-1"><AlertTriangleIcon size={12} /> {detail || "Offline"}</span>}
    </div>
  );
}
