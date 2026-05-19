"use client";

import type { PatientRecord } from "./types";
import { completenessScore, formatDisplayDate } from "./utils";

export default function InspectorPanel({ patient }: { patient: PatientRecord | null }) {
  if (!patient) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.02]">
          <span className="text-[20px] text-[#5e5e72]">?</span>
        </div>
        <div className="text-[13px] font-medium text-[#8e8ea0]">No patient selected</div>
        <div className="mt-1 text-[11px] text-[#5e5e72]">Select a patient from the list to view details</div>
      </div>
    );
  }

  const score = completenessScore(patient);
  const sections = [
    { label: "Demographics", rows: [
      ["Full Name", patient.fullName],
      ["Age", patient.age?.toString() || "—"],
      ["Gender", patient.gender?.charAt(0).toUpperCase() + (patient.gender?.slice(1) || "") || "—"],
      ["Blood Type", patient.bloodType || "—"],
    ]},
    { label: "Contact", rows: [
      ["WhatsApp", patient.contactWhatsApp || "—"],
      ["Email", patient.contactEmail || "—"],
    ]},
    { label: "System", rows: [
      ["ID", patient.id.slice(0, 12) + "…"],
      ["Status", patient.status],
      ["Created", formatDisplayDate(patient.createdAt)],
      ["3D Status", patient.threeDStatus.replace("_", " ")],
    ]},
  ];

  return (
    <div className="h-full overflow-y-auto px-3 py-3">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#5b8def]/10 text-[13px] font-bold text-[#5b8def]">{patient.fullName.charAt(0)}</div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-[#ececf1]">{patient.fullName}</div>
          <div className="flex items-center gap-2 text-[10px] text-[#5e5e72]">
            <span className={`badge ${patient.status === "active" ? "badge-emerald" : "badge-amber"}`}>{patient.status}</span>
            <span>{patient.age || "?"} yrs · {patient.gender || "?"}</span>
          </div>
        </div>
      </div>

      {/* Completeness */}
      <div className="mb-4 rounded-lg border border-white/[0.04] bg-white/[0.015] p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-label">Profile Completeness</span>
          <span className="text-[11px] font-semibold tabular-nums" style={{ color: score >= 80 ? "var(--accent-emerald)" : score >= 40 ? "var(--accent-amber)" : "var(--accent-rose)" }}>{Math.round(score)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.04]">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: score >= 80 ? "var(--accent-emerald)" : score >= 40 ? "var(--accent-amber)" : "var(--accent-rose)" }} />
        </div>
      </div>

      {/* Sections */}
      {sections.map((sec) => (
        <div key={sec.label} className="mb-3">
          <div className="text-label mb-1.5 px-1">{sec.label}</div>
          <div className="rounded-lg border border-white/[0.03] bg-white/[0.01]">
            {sec.rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-white/[0.03] px-2.5 py-1.5 last:border-0">
                <span className="text-[11px] text-[#5e5e72]">{k}</span>
                <span className="max-w-[140px] truncate text-[11px] text-[#8e8ea0]">{v}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Quick Actions */}
      <div className="mb-3">
        <div className="text-label mb-1.5 px-1">Actions</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button className="rounded-lg border border-white/[0.04] bg-white/[0.015] px-2 py-1.5 text-[11px] text-[#8e8ea0] transition-colors hover:bg-white/[0.03] hover:text-[#ececf1]">AI Chat</button>
          <button className="rounded-lg border border-white/[0.04] bg-white/[0.015] px-2 py-1.5 text-[11px] text-[#8e8ea0] transition-colors hover:bg-white/[0.03] hover:text-[#ececf1]">Start 3D</button>
          <button className="rounded-lg border border-white/[0.04] bg-white/[0.015] px-2 py-1.5 text-[11px] text-[#8e8ea0] transition-colors hover:bg-white/[0.03] hover:text-[#ececf1]">Edit Profile</button>
          <button className="rounded-lg border border-white/[0.04] bg-white/[0.015] px-2 py-1.5 text-[11px] text-rose-400 transition-colors hover:bg-rose-400/5">Archive</button>
        </div>
      </div>
    </div>
  );
}
