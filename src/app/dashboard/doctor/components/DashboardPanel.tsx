"use client";

import type { PatientRecord } from "./types";
import { useCountUp } from "./utils";
import { RefreshIcon, UsersIcon, ActivityIcon, BoxIcon, CubeIcon, AddUserIcon, ChatIcon, EditIcon, ArrowRightIcon } from "./icons";
import type { MenuKey } from "./types";

function DbStatCard({ title, value, icon, color, delay = 0 }: { title: string; value: number; icon: React.ReactNode; color: string; delay?: number }) {
  const animated = useCountUp(value, 900, delay);
  return (
    <div className="glass-panel tilt-card flex flex-col gap-3 p-4 animate-fadeInUp" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border text-sm" style={{ color, background: `${color}12`, borderColor: `${color}28` }}>
          {icon}
        </div>
        <span className="text-xs font-medium text-[#5c5755]">{title}</span>
      </div>
      <span className="text-2xl font-bold tracking-tight tabular-nums" style={{ color }}>{animated}</span>
    </div>
  );
}

function DonutArc({ cx, cy, r, startAngle, endAngle, color }: { cx: number; cy: number; r: number; startAngle: number; endAngle: number; color: string }) {
  if (endAngle <= startAngle || color === "transparent") return null;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(toRad(startAngle - 90));
  const y1 = cy + r * Math.sin(toRad(startAngle - 90));
  const x2 = cx + r * Math.cos(toRad(endAngle - 90));
  const y2 = cy + r * Math.sin(toRad(endAngle - 90));
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return <path d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />;
}

export default function DashboardPanel({
  name,
  patients,
  refreshPatients,
  setActiveMenu,
  setArchiveFilter,
}: {
  name: string;
  patients: PatientRecord[];
  refreshPatients: () => Promise<void>;
  setActiveMenu: (k: MenuKey) => void;
  setArchiveFilter: (f: "all" | "active" | "passive") => void;
}) {
  const total = patients.length;
  const active = patients.filter((p) => p.status === "active").length;
  const passive = patients.filter((p) => p.status === "passive").length;
  const patientsFor3dQueue = patients.filter((p) => p.threeDStatus === "not_started" && Boolean(p.radiologyFileUrl || (p.clinical?.radiologySummary || "").trim()));
  const patients3dInProgress = patients.filter((p) => p.threeDStatus === "in_progress");
  const patients3dFinished = patients.filter((p) => p.threeDStatus === "finished");

  return (
    <div className="space-y-6 p-5 md:p-6">
      {/* Header */}
      <div className="flex items-start justify-between animate-fadeInUp">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#e8e4df]">Welcome back, Dr. {name}</h2>
          <p className="mt-1 text-sm text-[#5c5755]">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
        </div>
        <button
          type="button"
          onClick={() => void refreshPatients()}
          className="glass-btn p-2 text-[#5c5755]"
          title="Refresh"
        >
          <RefreshIcon size={16} />
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <DbStatCard title="Total Cases" value={total} icon={<UsersIcon size={20} />} color="#c9b896" delay={0} />
        <DbStatCard title="Active" value={active} icon={<ActivityIcon size={20} />} color="#4ade80" delay={80} />
        <DbStatCard title="Archived" value={passive} icon={<BoxIcon size={20} />} color="#a09990" delay={160} />
        <DbStatCard title="3D Queue" value={patientsFor3dQueue.length} icon={<CubeIcon size={20} />} color="#7baaf7" delay={240} />
      </div>

      {/* Middle Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Donut */}
        <div className="glass-panel p-5 animate-fadeInUp" style={{ animationDelay: "0.15s" }}>
          <h4 className="mb-4 text-sm font-semibold text-[#e8e4df]">Case Distribution</h4>
          <div className="flex items-center gap-6">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                {total === 0 ? (
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#1a1a1a" strokeWidth="10" />
                ) : (
                  <>
                    <DonutArc cx={50} cy={50} r={38} startAngle={0} endAngle={(active / total) * 360} color="#4ade80" />
                    <DonutArc cx={50} cy={50} r={38} startAngle={(active / total) * 360} endAngle={360} color={passive > 0 ? "#a09990" : "transparent"} />
                    <circle cx="50" cy="50" r="26" fill="#08080c" />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-[#e8e4df]">{total}</span>
                <span className="text-[10px] uppercase tracking-widest text-[#5c5755]">total</span>
              </div>
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="text-[#9c9590]">Active &mdash; {active}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#a09990]" />
                <span className="text-[#9c9590]">Archived &mdash; {passive}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3D Pipeline */}
        <div className="glass-panel p-5 animate-fadeInUp" style={{ animationDelay: "0.2s" }}>
          <h4 className="mb-4 text-sm font-semibold text-[#e8e4df]">3D Pipeline</h4>
          <div className="space-y-4">
            {[
              { label: "Queued", value: patientsFor3dQueue.length, color: "#7baaf7" },
              { label: "Processing", value: patients3dInProgress.length, color: "#c9b896" },
              { label: "Completed", value: patients3dFinished.length, color: "#4ade80" },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                <div className="w-24 shrink-0">
                  <span className="text-lg font-bold tabular-nums text-[#e8e4df]">{s.value}</span>
                  <div className="text-[10px] uppercase tracking-wider text-[#5c5755]">{s.label}</div>
                </div>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.04]">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${total > 0 ? (s.value / total) * 100 : 0}%`, background: s.color }}
                  />
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setActiveMenu("three-d-tasks")}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#c9b896] transition-colors hover:text-[#eaddcf]"
          >
            Open 3D Tasks <ArrowRightIcon size={14} />
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Add Patient", hint: "Register new case", icon: <AddUserIcon size={22} />, color: "text-emerald-400", onClick: () => setActiveMenu("add-patient") },
          { label: "AI Chat", hint: "Clinical assistant", icon: <ChatIcon size={22} />, color: "text-[#c9b896]", onClick: () => setActiveMenu("contextual-ai-chat") },
          { label: "3D Tasks", hint: "Reconstruction pipeline", icon: <CubeIcon size={22} />, color: "text-sky-400", onClick: () => setActiveMenu("three-d-tasks") },
          { label: "Status Update", hint: "Post to portal", icon: <EditIcon size={22} />, color: "text-amber-400", onClick: () => setActiveMenu("status-updates") },
        ].map((card, i) => (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            className="glass-panel tilt-card flex flex-col gap-2 p-4 text-left transition-all duration-300 hover:border-white/10 hover:bg-white/[0.02] animate-fadeInUp"
            style={{ animationDelay: `${0.25 + i * 0.05}s` }}
          >
            <div className={`${card.color}`}>{card.icon}</div>
            <span className="text-sm font-semibold text-[#e8e4df]">{card.label}</span>
            <span className="text-[11px] text-[#5c5755]">{card.hint}</span>
          </button>
        ))}
      </div>

      {/* Active Cases */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#e8e4df]">Active Cases</h3>
          <button
            type="button"
            onClick={() => { setArchiveFilter("active"); setActiveMenu("patient-archive"); }}
            className="text-xs font-medium text-[#c9b896] transition-colors hover:text-[#eaddcf]"
          >
            View All Active <ArrowRightIcon size={12} className="inline" />
          </button>
        </div>
        {active === 0 ? (
          <div className="glass-panel p-8 text-center">
            <p className="text-sm font-medium text-[#9c9590]">No active cases</p>
            <p className="mt-1 text-xs text-[#5c5755]">All patients are currently archived.</p>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={() => setActiveMenu("add-patient")} className="gold-btn px-3 py-1.5 text-xs font-semibold">
                Add Patient
              </button>
              <button type="button" onClick={() => { setArchiveFilter("passive"); setActiveMenu("patient-archive"); }} className="glass-btn px-3 py-1.5 text-xs font-medium">
                View Archive
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {patients.filter((p) => p.status === "active").slice(0, 6).map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveMenu("contextual-ai-chat")}
                className="glass-panel tilt-card flex flex-col gap-2 p-4 text-left transition-all duration-300 hover:border-white/10 hover:bg-white/[0.02] animate-fadeInUp"
                style={{ animationDelay: `${0.3 + i * 0.05}s` }}
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#c9b896]/25 to-[#c9b896]/10 text-xs font-bold text-[#c9b896]">
                    {p.fullName.charAt(0).toUpperCase()}
                  </span>
                  <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">Active</span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-[#e8e4df]">{p.fullName}</p>
                <p className="text-xs text-[#9c9590]">{p.age ? `${p.age} yrs` : "—"} &middot; {p.gender || "—"} &middot; {p.bloodType || "—"}</p>
                <p className="text-[10px] tabular-nums text-[#5c5755]">ID: {p.id}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
