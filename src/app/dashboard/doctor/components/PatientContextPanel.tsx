"use client";

import type { PatientRecord } from "./types";
import { completenessScore, formatDisplayDate } from "./utils";
import { FileTextIcon, BoxIcon, DnaIcon, ActivityIcon, ClockIcon, AlertCircleIcon, CheckCircleIcon } from "./icons";

export default function PatientContextPanel({ patient, onAction }: { patient: PatientRecord | null; onAction: (action: "3d" | "edit" | "archive") => void }) {
  if (!patient) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="mb-3 h-12 w-12 rounded-full border border-white/[0.04] bg-white/[0.01]" />
        <div className="text-[13px] text-[#484851]">No patient selected</div>
        <div className="mt-1 text-[11px] text-[#2a2a30]">Select a patient to view context</div>
      </div>
    );
  }

  const score = completenessScore(patient);

  const rows = [
    { label: "Full Name", value: patient.fullName },
    { label: "Age", value: patient.age?.toString() || "—" },
    { label: "Gender", value: patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : "—" },
    { label: "Blood Type", value: patient.bloodType || "—" },
    { label: "Status", value: patient.status === "active" ? "Active" : "Archived", color: patient.status === "active" ? "#3bb273" : "#c59b4e" },
    { label: "3D Status", value: patient.threeDStatus.replace("_", " "), color: patient.threeDStatus === "finished" ? "#3bb273" : patient.threeDStatus === "in_progress" ? "#5b8def" : "#484851" },
    { label: "Created", value: formatDisplayDate(patient.createdAt) },
    { label: "Patient ID", value: patient.id.slice(0, 12) + "…" },
  ];

  const files = [
    { label: "Reports", icon: FileTextIcon, present: patient.reportsFileUrl || (patient.clinical?.reportsSummary || "").trim() },
    { label: "Radiology", icon: BoxIcon, present: patient.radiologyFileUrl || (patient.clinical?.radiologySummary || "").trim() },
    { label: "Protocol", icon: ActivityIcon, present: patient.protocolFileUrl || (patient.clinical?.protocolSummary || "").trim() },
    { label: "Genetics", icon: DnaIcon, present: patient.geneticsFileUrl || (patient.clinical?.geneticsSummary || "").trim() },
  ];

  return (
    <div className="h-full overflow-y-auto">
      {/* Header */}
      <div className="border-b border-white/[0.025] px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.04] bg-white/[0.015] text-[13px] font-bold text-[#70707a]">
            {patient.fullName.charAt(0)}
          </div>
          <div>
            <div className="text-[13px] font-semibold text-[#c8c8d0]">{patient.fullName}</div>
            <div className="flex items-center gap-2 text-[10px] text-[#484851]">
              <span>{patient.age ?? "?"} years</span>
              <span>·</span>
              <span>{patient.gender || "?"}</span>
            </div>
          </div>
        </div>

        {/* Completeness */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[10px]">
            <span className="text-[#484851]">Completeness</span>
            <span className="tabular-nums" style={{ color: score >= 80 ? "#3bb273" : score >= 40 ? "#c59b4e" : "#c44b5a" }}>{Math.round(score)}%</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/[0.03]">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${score}%`, background: score >= 80 ? "#3bb273" : score >= 40 ? "#c59b4e" : "#c44b5a" }} />
          </div>
        </div>
      </div>

      {/* Demographics */}
      <div className="border-b border-white/[0.025] px-4 py-3">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#484851]">Demographics</div>
        <div className="space-y-1.5">
          {rows.map(({ label, value, color }) => (
            <div key={label} className="flex items-center justify-between text-[11px]">
              <span className="text-[#484851]">{label}</span>
              <span className="font-medium" style={{ color: color || "#70707a" }}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Files */}
      <div className="border-b border-white/[0.025] px-4 py-3">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#484851]">Clinical Files</div>
        <div className="space-y-1">
          {files.map(({ label, icon: Icon, present }) => (
            <div key={label} className="flex items-center gap-2 text-[11px]">
              <Icon size={12} className={present ? "text-[#3bb273]" : "text-[#2a2a30]"} />
              <span className={present ? "text-[#70707a]" : "text-[#484851] line-through"}>{label}</span>
              {present ? <CheckCircleIcon size={10} className="ml-auto text-[#3bb273]" /> : <AlertCircleIcon size={10} className="ml-auto text-[#484851]" />}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 py-3">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#484851]">Actions</div>
        <div className="flex flex-col gap-1.5">
          <button onClick={() => onAction("3d")} className="flex items-center gap-2 rounded-md border border-white/[0.04] bg-white/[0.015] px-3 py-2 text-[11px] text-[#70707a] transition-colors hover:bg-white/[0.03] hover:text-[#c8c8d0]">
            <BoxIcon size={13} /> Start 3D Pipeline
          </button>
          <button onClick={() => onAction("edit")} className="flex items-center gap-2 rounded-md border border-white/[0.04] bg-white/[0.015] px-3 py-2 text-[11px] text-[#70707a] transition-colors hover:bg-white/[0.03] hover:text-[#c8c8d0]">
            <FileTextIcon size={13} /> Edit Case
          </button>
          <button onClick={() => onAction("archive")} className="flex items-center gap-2 rounded-md border border-white/[0.04] bg-white/[0.015] px-3 py-2 text-[11px] text-[#484851] transition-colors hover:bg-[#c44b5a]/5 hover:text-[#c44b5a]">
            <ClockIcon size={13} /> Archive Patient
          </button>
        </div>
      </div>
    </div>
  );
}
