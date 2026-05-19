"use client";

import { useMemo } from "react";
import type { PatientRecord, MenuKey } from "./types";
import { completenessScore, formatDisplayDate, isIncomplete } from "./utils";
import {
  UsersIcon, BoxIcon, ActivityIcon, MessageSquareIcon,
  TrendingUpIcon, ArchiveIcon, CheckCircleIcon, AlertCircleIcon,
  DnaIcon, FileTextIcon, ZapIcon, PlusCircleIcon, ClockIcon,
  CheckIcon, CircleDotIcon, CircleIcon, CircleHalfIcon, ChatIcon, CubeIcon,
  AddUserIcon, ListIcon, ArrowUpIcon
} from "./icons";

/* ── Helpers ────────────────────────────────── */

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function MiniBar({ value, max, color = "#5b8def" }: { value: number; max: number; color?: string }) {
  const pct = clamp((value / max) * 100, 0, 100);
  return (
    <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.04]">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
    </div>
  );
}

/* ── Main Component ─────────────────────────── */

export default function DenseOverview({
  patients,
  onNavigate,
  onSelectPatient,
}: {
  patients: PatientRecord[];
  onNavigate: (key: MenuKey) => void;
  onSelectPatient: (id: string) => void;
}) {
  const stats = useMemo(() => {
    const total = patients.length;
    const active = patients.filter((p) => p.status === "active").length;
    const archived = patients.filter((p) => p.status === "passive").length;
    const inProgress3d = patients.filter((p) => p.threeDStatus === "in_progress").length;
    const finished3d = patients.filter((p) => p.threeDStatus === "finished").length;
    const avgComplete = total > 0
      ? patients.reduce((s, p) => s + completenessScore(p), 0) / total
      : 0;
    return { total, active, archived, inProgress3d, finished3d, avgComplete };
  }, [patients]);

  /* Activity chart data derived from creation dates */
  const weekData = useMemo(() => {
    const weeks = Array(12).fill(0);
    const now = new Date();
    patients.forEach((p) => {
      const d = new Date(p.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const diffWeeks = Math.floor((+now - +d) / (1000 * 60 * 60 * 24 * 7));
      if (diffWeeks >= 0 && diffWeeks < 12) weeks[11 - diffWeeks]++;
    });
    return weeks;
  }, [patients]);

  const maxWeek = Math.max(...weekData, 1);

  const tablePatients = useMemo(() =>
    [...patients].sort((a, b) => +new Date(b.createdAt || 0) - +new Date(a.createdAt || 0)).slice(0, 10),
  [patients]);

  const insights = useMemo(() => {
    const incompleteCount = patients.filter((p) => isIncomplete(p)).length;
    const withSummaries = patients.filter(
      (p) => p.clinical?.radiologySummary || p.clinical?.reportsSummary
    ).length;
    const withContacts = patients.filter(
      (p) => (p.contactWhatsApp || "").trim() || (p.contactEmail || "").trim()
    ).length;
    return {
      incompleteCount,
      withSummaries,
      withContacts,
    };
  }, [patients]);

  return (
    <div className="h-full overflow-y-auto" style={{ background: "#06060a" }}>
      <div className="p-4">

        {/* ── Row 1: Top Stats Bar (6 mini cards) ── */}
        <div className="mb-4 grid grid-cols-3 gap-2 lg:grid-cols-6">
          <StatMini icon={UsersIcon} label="Total" value={stats.total} color="#ececf1" delay={0} />
          <StatMini icon={ActivityIcon} label="Active" value={stats.active} color="#42d392" delay={1} />
          <StatMini icon={ArchiveIcon} label="Archived" value={stats.archived} color="#8e8ea0" delay={2} />
          <StatMini icon={ClockIcon} label="3D Queue" value={stats.inProgress3d} color="#f0a030" delay={3} />
          <StatMini icon={CheckCircleIcon} label="3D Done" value={stats.finished3d} color="#5b8def" delay={4} />
          <StatMini icon={TrendingUpIcon} label="Avg %" value={`${Math.round(stats.avgComplete)}%`} color="#e74c5c" delay={5} />
        </div>

        {/* ── Row 2: Activity Chart + AI Insights ── */}
        <div className="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-5">

          {/* Activity Chart (3/5) */}
          <div className="lg:col-span-3 bg-[#0c0c14] border border-white/[0.04] rounded-lg p-4 animate-fadeSlideUp">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[12px] font-semibold tracking-wide" style={{ color: "#ececf1" }}>PATIENT ACTIVITY</h3>
              <span className="text-[10px]" style={{ color: "#5e5e72" }}>Last 12 weeks</span>
            </div>
            <div className="flex h-40 items-end gap-1">
              {weekData.map((v, i) => (
                <div key={i} className="group relative flex flex-1 flex-col items-center justify-end gap-1">
                  <div
                    className="w-full rounded-t transition-all duration-700 hover:brightness-125"
                    style={{
                      height: `${clamp((v / maxWeek) * 100, 3, 100)}%`,
                      backgroundColor: i >= weekData.length - 3 ? "#5b8def" : "rgba(91,141,239,0.25)",
                    }}
                  />
                  <span className="text-[8px] tabular-nums" style={{ color: "#5e5e72" }}>W{i + 1}</span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Insights (2/5) */}
          <div className="lg:col-span-2 bg-[#0c0c14] border border-white/[0.04] rounded-lg p-4 animate-fadeSlideUp">
            <div className="mb-3 flex items-center gap-2">
              <span style={{ color: "#f0a030" }}><ZapIcon size={13} /></span>
              <h3 className="text-[12px] font-semibold tracking-wide" style={{ color: "#ececf1" }}>AI INSIGHTS</h3>
            </div>
            <div className="space-y-2">
              <InsightRow icon={UsersIcon} text={`${stats.total} patients in database`} color="#ececf1" />
              <InsightRow icon={FileTextIcon} text={`${insights.withSummaries} have clinical summaries`} color="#5b8def" />
              <InsightRow icon={BoxIcon} text={`${stats.inProgress3d + stats.finished3d} 3D models processed`} color="#42d392" />
              <InsightRow icon={AlertCircleIcon} text={`${insights.incompleteCount} incomplete profiles`} color="#e74c5c" />
              <InsightRow icon={DnaIcon} text={`${insights.withContacts} have contact info on file`} color="#8e8ea0" />
            </div>
          </div>
        </div>

        {/* ── Row 3: All Patients Dense Table ── */}
        <div className="mb-4 bg-[#0c0c14] border border-white/[0.04] rounded-lg overflow-hidden animate-fadeSlideUp">
          <div className="px-4 py-3 flex items-center justify-between border-b border-white/[0.04]">
            <h3 className="text-[12px] font-semibold tracking-wide" style={{ color: "#ececf1" }}>ALL PATIENTS</h3>
            <button
              onClick={() => onNavigate("patients")}
              className="text-[10px] font-medium transition-colors hover:opacity-80"
              style={{ color: "#5b8def" }}
            >
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="text-left">Name</th>
                  <th className="text-left">Status</th>
                  <th className="text-left">Age</th>
                  <th className="text-left">Gender</th>
                  <th className="text-left">Blood</th>
                  <th className="text-left">3D Status</th>
                  <th className="text-left">Comp%</th>
                  <th className="text-left">Created</th>
                  <th className="text-left">Action</th>
                </tr>
              </thead>
              <tbody>
                {tablePatients.map((p) => {
                  const score = completenessScore(p);
                  return (
                    <tr
                      key={p.id}
                      className="cursor-pointer transition-colors hover:bg-white/[0.02]"
                      onClick={() => onSelectPatient(p.id)}
                    >
                      <td>
                        <span className="text-[11px] font-medium" style={{ color: "#ececf1" }}>{p.fullName}</span>
                        <span className="block text-[9px]" style={{ color: "#5e5e72" }}>ID: {p.id.slice(0, 8)}…</span>
                      </td>
                      <td>
                        <span className={`badge ${p.status === "active" ? "badge-emerald" : "badge-muted"}`}>
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <span className="text-[11px] tabular-nums" style={{ color: "#8e8ea0" }}>{p.age ?? "—"}</span>
                      </td>
                      <td>
                        <span className="text-[11px]" style={{ color: "#8e8ea0" }}>{p.gender || "—"}</span>
                      </td>
                      <td>
                        <span className="text-[11px] font-medium tabular-nums" style={{ color: "#8e8ea0" }}>{p.bloodType || "—"}</span>
                      </td>
                      <td>
                        <span className={`badge ${
                          p.threeDStatus === "finished" ? "badge-blue" :
                          p.threeDStatus === "in_progress" ? "badge-amber" :
                          "badge-muted"
                        }`}>
                          {p.threeDStatus.replace("_", " ")}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <MiniBar value={score} max={100} color={score >= 90 ? "#42d392" : score >= 60 ? "#5b8def" : "#e74c5c"} />
                          <span className="text-[10px] font-bold tabular-nums w-6 text-right" style={{ color: score >= 90 ? "#42d392" : score >= 60 ? "#5b8def" : "#e74c5c" }}>
                            {score}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="text-[10px] tabular-nums whitespace-nowrap" style={{ color: "#5e5e72" }}>
                          {formatDisplayDate(p.createdAt || "")}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectPatient(p.id);
                          }}
                          className="text-[10px] font-medium transition-colors hover:opacity-80"
                          style={{ color: "#5b8def" }}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {tablePatients.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-6 text-center text-[11px]" style={{ color: "#5e5e72" }}>
                      No patients found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Row 4: 3D Pipeline + Quick Actions ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">

          {/* 3D Pipeline Summary */}
          <div className="bg-[#0c0c14] border border-white/[0.04] rounded-lg p-4 animate-fadeSlideUp">
            <div className="mb-3 flex items-center gap-2">
              <span style={{ color: "#5b8def" }}><CubeIcon size={13} /></span>
              <h3 className="text-[12px] font-semibold tracking-wide" style={{ color: "#ececf1" }}>3D PIPELINE</h3>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <PipelineStage
                label="Registered"
                count={stats.total}
                icon={CheckIcon}
                color="#42d392"
                active
              />
              <PipelineStage
                label="Queued"
                count={stats.total - stats.inProgress3d - stats.finished3d}
                icon={CircleDotIcon}
                color="#f0a030"
                active={stats.total > stats.finished3d + stats.inProgress3d}
              />
              <PipelineStage
                label="Processing"
                count={stats.inProgress3d}
                icon={CircleHalfIcon as typeof CheckIcon}
                color="#5b8def"
                active={stats.inProgress3d > 0}
              />
              <PipelineStage
                label="Completed"
                count={stats.finished3d}
                icon={CircleIcon}
                color="#8e8ea0"
                active={stats.finished3d > 0}
              />
            </div>
          </div>

          {/* Quick Actions Grid */}
          <div className="bg-[#0c0c14] border border-white/[0.04] rounded-lg p-4 animate-fadeSlideUp">
            <div className="mb-3 flex items-center gap-2">
              <span style={{ color: "#f0a030" }}><ZapIcon size={13} /></span>
              <h3 className="text-[12px] font-semibold tracking-wide" style={{ color: "#ececf1" }}>QUICK ACTIONS</h3>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <ActionTile icon={ChatIcon} label="Chat" onClick={() => onNavigate("chat")} color="#5b8def" />
              <ActionTile icon={CubeIcon} label="3D" onClick={() => onNavigate("three-d-tasks")} color="#f0a030" />
              <ActionTile icon={AddUserIcon} label="Add" onClick={() => onNavigate("add-patient")} color="#42d392" />
              <ActionTile icon={ListIcon} label="All" onClick={() => onNavigate("patients")} color="#ececf1" />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

/* ── Subcomponents ──────────────────────────── */

function StatMini({ icon: Icon, label, value, color, delay }: {
  icon: typeof UsersIcon; label: string; value: string | number; color: string; delay: number;
}) {
  return (
    <div
      className="flex items-center gap-2.5 border border-white/[0.04] bg-[#0c0c14] rounded-lg px-3 py-2 animate-fadeSlideUp"
      style={{ animationDelay: `${delay * 0.04}s` }}
    >
      <span style={{ color }}><Icon size={14} /></span>
      <div className="min-w-0">
        <span className="block text-[15px] font-bold tabular-nums leading-none" style={{ color: "#ececf1" }}>{value}</span>
        <span className="block text-[9px] font-medium uppercase tracking-wider mt-0.5" style={{ color: "#5e5e72" }}>{label}</span>
      </div>
    </div>
  );
}

function InsightRow({ icon: Icon, text, color }: {
  icon: typeof UsersIcon; text: string; color: string;
}) {
  return (
    <div className="flex items-center gap-2.5 px-2 py-1.5 rounded transition-colors hover:bg-white/[0.02]">
      <span style={{ color, opacity: 0.7 }}><Icon size={12} /></span>
      <span className="text-[11px]" style={{ color: "#8e8ea0" }}>{text}</span>
    </div>
  );
}

function PipelineStage({ label, count, icon: Icon, color, active }: {
  label: string; count: number; icon: typeof CheckIcon; color: string; active?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center gap-1 rounded border px-2 py-2 transition-colors ${active ? "border-white/[0.06] bg-white/[0.02]" : "border-white/[0.03] bg-white/[0.01]"}`}>
      <span style={{ color: active ? color : "#5e5e72", opacity: active ? 1 : 0.4 }}><Icon size={14} /></span>
      <span className="text-[10px] font-bold tabular-nums" style={{ color: active ? "#ececf1" : "#5e5e72" }}>{count}</span>
      <span className="text-[8px] font-medium uppercase tracking-wider" style={{ color: "#5e5e72" }}>{label}</span>
    </div>
  );
}

function ActionTile({ icon: Icon, label, onClick, color }: {
  icon: typeof UsersIcon; label: string; onClick: () => void; color: string;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1 rounded border border-white/[0.04] bg-white/[0.01] px-2 py-2.5 transition-all hover:border-white/[0.08] hover:bg-white/[0.03] active:scale-95"
    >
      <span style={{ color }}><Icon size={16} /></span>
      <span className="text-[9px] font-medium uppercase tracking-wider" style={{ color: "#8e8ea0" }}>{label}</span>
    </button>
  );
}
