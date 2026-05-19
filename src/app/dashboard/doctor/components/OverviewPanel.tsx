"use client";

import { useMemo } from "react";
import type { PatientRecord } from "./types";
import { completenessScore, formatDisplayDate, useCountUp } from "./utils";

export default function OverviewPanel({
  patients,
  onSelectPatient,
  onChangeTab,
  onAddPatient,
}: {
  patients: PatientRecord[];
  onSelectPatient: (id: string) => void;
  onChangeTab: (tab: "companion" | "patients" | "tasks") => void;
  onAddPatient: () => void;
}) {
  const stats = useMemo(() => {
    const total = patients.length;
    const active = patients.filter((p) => p.status === "active").length;
    const archived = patients.filter((p) => p.status === "passive").length;
    const finished3d = patients.filter((p) => p.threeDStatus === "finished").length;
    const inProgress3d = patients.filter((p) => p.threeDStatus === "in_progress").length;
    const queue3d = patients.filter((p) => p.threeDStatus === "not_started" && (p.radiologyFileUrl || p.clinical?.radiologySummary)).length;
    const avgComplete = total > 0 ? patients.reduce((s, p) => s + completenessScore(p), 0) / total : 0;
    const incomplete = patients.filter((p) => completenessScore(p) < 60).length;
    return { total, active, archived, finished3d, inProgress3d, queue3d, avgComplete, incomplete };
  }, [patients]);

  const recentPatients = useMemo(
    () => [...patients].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 6),
    [patients]
  );

  /* ------------------------------------------------------------------ */
  // Animated counters
  const totalAnim = useCountUp(stats.total, 900, 0);
  const activeAnim = useCountUp(stats.active, 900, 80);
  const finished3dAnim = useCountUp(stats.finished3d, 900, 160);
  const avgCompleteAnim = useCountUp(Math.round(stats.avgComplete), 900, 240);

  /* ------------------------------------------------------------------ */
  // Distribution bars for patient status
  const statusData = useMemo(() => {
    const t = Math.max(patients.length, 1);
    return [
      { label: "Active", value: stats.active, color: "bg-[#3dd598]" },
      { label: "Archived", value: stats.archived, color: "bg-[#6b6975]" },
      { label: "Attention", value: stats.incomplete, color: "bg-[#e07a7a]" },
    ];
  }, [patients, stats]);

  /* ------------------------------------------------------------------ */
  // 3D pipeline
  const pipelineStages = [
    { label: "Registered", count: stats.total, colorHex: "#9c9aa6" },
    { label: "3D Queued", count: stats.queue3d, colorHex: "#c8a96e" },
    { label: "Processing", count: stats.inProgress3d, colorHex: "#e8c46a" },
    { label: "Complete", count: stats.finished3d, colorHex: "#3dd598" },
  ];

  /* ------------------------------------------------------------------ */
  // Alerts
  const alerts = useMemo(() => {
    const items: { text: string; patientId: string; type: "urgent" | "warn" | "info" }[] = [];
    patients.forEach((p) => {
      const score = completenessScore(p);
      if (score < 40) items.push({ text: p.fullName + " has incomplete clinical data", patientId: p.id, type: "urgent" });
      else if (score < 70) items.push({ text: p.fullName + " missing radiology or reports", patientId: p.id, type: "warn" });
      if (p.threeDStatus === "not_started" && (p.radiologyFileUrl || p.clinical?.radiologySummary)) {
        items.push({ text: p.fullName + " ready for 3D reconstruction", patientId: p.id, type: "info" });
      }
    });
    return items.slice(0, 4);
  }, [patients]);

  return (
    <div className="p-8 max-w-[1200px] mx-auto bg-[#0a0a0e] min-h-[100dvh]">
      {/* ---------- Section Header ---------- */}
      <div className="mb-8">
        <h2 className="text-[22px] font-extrabold text-[#e8e6e1] tracking-[-0.02em] m-0 mb-1.5">
          Clinical Command Center
        </h2>
        <p className="text-[13px] text-[#6b6975] m-0">
          Real-time intelligence across all patient cases
        </p>
      </div>

      {/* ---------- Stats Row (circular progress center) ---------- */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4 mb-6">
        <StatCircle label="Total Patients" value={totalAnim} sub={stats.active + " active"} />
        <StatCircle label="Active Cases" value={activeAnim} sub={stats.archived + " archived"} />
        <StatCircle label="3D Complete" value={finished3dAnim} sub={stats.inProgress3d + " in progress"} />
        <StatCircle label="Avg. Complete" value={avgCompleteAnim + "%"} sub={stats.incomplete + " need attention"} />
      </div>

      {/* ---------- Patient Distribution Bar ---------- */}
      <SectionCard className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[13px] font-bold text-[#e8e6e1] tracking-[0.02em]">Patient Distribution</span>
        </div>
        <div className="h-3 w-full rounded-full overflow-hidden flex shadow-[inset_0_1px_3px_rgba(0,0,0,0.45)]">
          {statusData.map((s) => (
            <div
              key={s.label}
              className={`${s.color} h-full transition-all duration-700 ease-out`}
              style={{ width: (s.value / Math.max(patients.length, 1)) * 100 + "%" }}
            />
          ))}
        </div>
        <div className="flex gap-6 mt-3 flex-wrap">
          {statusData.map((s) => (
            <div key={s.label} className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full inline-block ${s.color}`} />
              <span className="text-[11px] text-[#9c9aa6]">{s.label}</span>
              <span className="text-[11px] font-bold text-[#e8e6e1]">{s.value}</span>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* ---------- Alerts Banner ---------- */}
      {alerts.length > 0 && (
        <div className="mb-6 flex flex-col gap-2">
          {alerts.map((a, i) => (
            <button
              key={i}
              onClick={() => onSelectPatient(a.patientId)}
              className={alertCardClasses(a.type) + " group"}
            >
              <AlertDot type={a.type} />
              <span className={alertTextClasses(a.type) + " flex-1 text-left text-[12px] leading-[1.5]"}>
                {a.text}
              </span>
              <span className="text-[10px] text-[#6b6975] group-hover:text-[#c8a96e] transition-colors duration-200">
                View &rarr;
              </span>
            </button>
          ))}
        </div>
      )}

      {/* ---------- Pipeline Visualizer ---------- */}
      <SectionCard className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[13px] font-bold text-[#e8e6e1] tracking-[0.02em]">3D Reconstruction Pipeline</span>
          <button
            onClick={() => onChangeTab("tasks")}
            className="text-[11px] text-[#6b6975] bg-transparent border-none cursor-pointer transition-all duration-200 hover:text-[#c8a96e] min-h-[44px] px-2"
          >
            Open Kanban &rarr;
          </button>
        </div>
        <div className="flex items-center gap-2">
          {pipelineStages.map((stage, i) => (
            <div key={stage.label} className="flex-1 flex items-center gap-2">
              <div className="flex-1 text-center">
                <div className="text-[20px] font-extrabold mb-1 transition-colors duration-300" style={{ color: stage.colorHex }}>
                  {stage.count}
                </div>
                <div className="text-[10px] font-semibold text-[#6b6975] uppercase tracking-[0.08em]">
                  {stage.label}
                </div>
                <div className="h-[3px] rounded-full bg-[rgba(255,255,255,0.03)] mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)]"
                    style={{
                      width: (stats.total > 0 ? (stage.count / stats.total) * 100 : 0) + "%",
                      backgroundColor: stage.colorHex,
                    }}
                  />
                </div>
              </div>
              {i < pipelineStages.length - 1 && (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b6975" strokeWidth={1.5}>
                  <path d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              )}
            </div>
          ))}
        </div>
      </SectionCard>

      {/* ---------- Two Column Layout ---------- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* ---- Recent Patients ---- */}
        <SectionCard>
          <div className="flex items-center justify-between mb-4">
            <span className="text-[13px] font-bold text-[#e8e6e1] tracking-[0.02em]">Recent Patients</span>
            <button
              onClick={() => onChangeTab("patients")}
              className="text-[11px] text-[#6b6975] bg-transparent border-none cursor-pointer transition-all duration-200 hover:text-[#c8a96e] min-h-[44px] px-2"
            >
              View All &rarr;
            </button>
          </div>
          <div className="flex flex-col gap-2.5">
            {recentPatients.map((p) => {
              const score = completenessScore(p);
              return (
                <button
                  key={p.id}
                  onClick={() => onSelectPatient(p.id)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-[14px] bg-transparent border border-transparent
                             cursor-pointer text-left w-full transition-all duration-200
                             hover:bg-white/[0.035] hover:border-white/[0.06] min-h-[44px]"
                >
                  {/* Avatar */}
                  <div className="w-9 h-9 rounded-full bg-[#14131a] border border-white/[0.04] flex items-center justify-center
                                  text-[13px] font-bold text-[#c8a96e] flex-shrink-0 shadow-[0_2px_8px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.03)]">
                    {p.fullName.charAt(0)}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-[#e8e6e1] mb-0.5 truncate">{p.fullName}</div>
                    <div className="text-[10px] text-[#6b6975] flex items-center gap-2">
                      <span>{p.age ?? "?"}y</span>
                      <span className="w-1 h-1 rounded-full bg-[#6b6975] inline-block" />
                      <span>{p.status === "active" ? "Active" : "Archived"}</span>
                      <span className="w-1 h-1 rounded-full bg-[#6b6975] inline-block" />
                      <span>{formatDisplayDate(p.createdAt)}</span>
                    </div>
                  </div>
                  {/* Completeness ring */}
                  <div className="flex flex-col items-end gap-1">
                    <CircularRing size={32} stroke={2.5} progress={score} color={progressColor(score)} />
                    <span className="text-[10px] font-bold" style={{ color: progressColor(score) }}>
                      {Math.round(score)}%
                    </span>
                  </div>
                </button>
              );
            })}
            {patients.length === 0 && (
              <div className="text-center py-6 text-[#6b6975] text-[12px]">No patients yet</div>
            )}
          </div>
        </SectionCard>

        {/* ---- Activity Feed ---- */}
        <SectionCard>
          <div className="mb-4">
            <span className="text-[13px] font-bold text-[#e8e6e1] tracking-[0.02em]">Recent Activity</span>
          </div>
          <div className="flex flex-col gap-3">
            {patients.slice(0, 6).map((p, i) => {
              const events = [
                { icon: "+", text: p.fullName + " registered", color: "#3dd598" },
                { icon: "R", text: "Reports uploaded for " + p.fullName, color: "#9c9aa6" },
                { icon: "3D", text: p.fullName + " queued for 3D", color: "#c8a96e" },
              ];
              const ev = events[i % events.length];
              return (
                <div key={p.id + "-" + i} className="flex items-start gap-2.5 animate-[fadeIn_0.5s_ease-out_forwards]" style={{ animationDelay: i * 80 + "ms", opacity: 0 }}>
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0
                               text-[9px] font-bold border"
                    style={{ backgroundColor: ev.color + "15", borderColor: ev.color + "25", color: ev.color }}
                  >
                    {ev.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] text-[#9c9aa6] leading-[1.4]">{ev.text}</div>
                    <div className="text-[10px] text-[#6b6975] mt-0.5">{formatDisplayDate(p.createdAt)}</div>
                  </div>
                </div>
              );
            })}
            {patients.length === 0 && (
              <div className="text-center py-6 text-[#6b6975] text-[12px]">No activity yet</div>
            )}
          </div>
        </SectionCard>
      </div>

      {/* ---------- Quick Actions ---------- */}
      <div className="mt-6 flex gap-2.5 flex-wrap">
        <QuickAction label="+ New Patient" onClick={onAddPatient} />
        <QuickAction label="AI Companion" onClick={() => onChangeTab("companion")} />
        <QuickAction label="3D Pipeline" onClick={() => onChangeTab("tasks")} />
        <QuickAction label="Patient Archive" onClick={() => onChangeTab("patients")} />
      </div>
    </div>
  );
}

/* =================================================================== */
/* Sub-components                                                      */
/* =================================================================== */

function SectionCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={
        "p-5 rounded-[20px] bg-[#14131a] border border-white/[0.04] " +
        "shadow-[0_2px_8px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.03)] " +
        "transition-all duration-200 hover:border-white/[0.08] hover:shadow-lg " +
        className
      }
    >
      {children}
    </div>
  );
}

/** Circular stat card with liquid-gold accent ring behind the number */
function StatCircle({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return (
    <div
      className="relative p-4 rounded-[18px] bg-[#14131a] border border-white/[0.04]
                 shadow-[0_2px_8px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.03)]
                 transition-all duration-200 hover:border-white/[0.08] hover:shadow-lg overflow-hidden group"
    >
      {/* Subtle gold shimmer on hover */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
           style={{ background: "radial-gradient(circle at 80% 20%, rgba(200,169,110,0.06) 0%, transparent 60%)" }} />

      <div className="text-[10px] font-bold text-[#6b6975] uppercase tracking-[0.1em] mb-2">{label}</div>
      <div className="text-[28px] font-extrabold text-[#e8e6e1] tracking-[-0.02em] leading-none mb-1.5 animate-pulse">
        {value}
      </div>
      <div className="text-[11px] text-[#6b6975]">{sub}</div>

      {/* Bottom accent line */}
      <div className="absolute bottom-0 left-4 right-4 h-[1px] bg-gradient-to-r from-transparent via-[#c8a96e]/30 to-transparent" />
    </div>
  );
}

/** Compact SVG circular progress ring */
function CircularRing({ size, stroke, progress, color }: { size: number; stroke: number; progress: number; color: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(progress, 100) / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ffffff0a" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="transition-all duration-700 ease-out"
      />
    </svg>
  );
}

/** Alert card border / bg colour selectors */
function alertCardClasses(type: "urgent" | "warn" | "info") {
  const base =
    "flex items-center gap-2.5 px-4 py-2.5 rounded-[14px] cursor-pointer text-left w-full " +
    "min-h-[44px] transition-all duration-200 hover:bg-white/[0.035] hover:translate-x-1";
  if (type === "urgent")
    return base + " bg-[#e07a7a]/[0.04] border border-[#e07a7a]/[0.12] hover:border-[#e07a7a]/[0.2]";
  if (type === "warn")
    return base + " bg-[#e8c46a]/[0.03] border border-[#e8c46a]/[0.08] hover:border-[#e8c46a]/[0.15]";
  return base + " bg-[#3dd598]/[0.03] border border-[#3dd598]/[0.08] hover:border-[#3dd598]/[0.15]";
}

function alertTextClasses(type: "urgent" | "warn" | "info") {
  if (type === "urgent") return "text-[#e07a7a]";
  if (type === "warn") return "text-[#e8c46a]";
  return "text-[#9c9aa6]";
}

function AlertDot({ type }: { type: "urgent" | "warn" | "info" }) {
  const color = type === "urgent" ? "#e07a7a" : type === "warn" ? "#e8c46a" : "#3dd598";
  return (
    <span
      className="w-2 h-2 rounded-full flex-shrink-0"
      style={{ background: color, boxShadow: `0 0 8px ${color}40` }}
    />
  );
}

function progressColor(score: number) {
  if (score >= 80) return "#3dd598";
  if (score >= 50) return "#c8a96e";
  return "#e07a7a";
}

function QuickAction({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-4 py-2.5 rounded-xl bg-[#14131a] border border-white/[0.04] text-[#9c9aa6] text-[12px] font-semibold
                 cursor-pointer transition-all duration-200 hover:bg-white/[0.035] hover:border-[#c8a96e]/[0.25]
                 hover:text-[#e8e6e1] hover:shadow-[0_2px_8px_rgba(0,0,0,0.35),0_0_0_1px_rgba(255,255,255,0.03)]
                 min-h-[44px]"
    >
      {label}
    </button>
  );
}
