"use client";

import { useState } from "react";
import { doctorApi } from "@/lib/doctor-api";
import type { PatientRecord, ThreeDPipelineStatus } from "./types";
import KanbanBoard3D from "./KanbanBoard3D";
import { RefreshIcon, XIcon, CheckIcon, CircleHalfIcon, DownloadIcon, AlertTriangleIcon, ChevronDownIcon, ClockIcon, InfoIcon } from "./icons";
import { downloadPlaceholderObjFile } from "./utils";

function stageStatusColor(status: string) {
  const s = status.toLowerCase();
  if (s.includes("completed") || s.includes("done") || s.includes("success") || s.includes("finished"))
    return {
      text: "text-emerald-400",
      bg: "bg-emerald-400/10",
      border: "border-emerald-400/20",
      dot: "bg-emerald-400",
      icon: <CheckIcon size={14} className="text-emerald-400" />,
    };
  if (s.includes("failed") || s.includes("error") || s.includes("fail"))
    return {
      text: "text-rose-400",
      bg: "bg-rose-400/10",
      border: "border-rose-400/20",
      dot: "bg-rose-400",
      icon: <AlertTriangleIcon size={14} className="text-rose-400" />,
    };
  if (s.includes("processing") || s.includes("running") || s.includes("in_progress") || s.includes("active"))
    return {
      text: "text-[#c9b896]",
      bg: "bg-[#c9b896]/10",
      border: "border-[#c9b896]/20",
      dot: "bg-[#c9b896]",
      icon: <CircleHalfIcon size={14} className="text-[#c9b896]" />,
    };
  if (s.includes("queued") || s.includes("pending") || s.includes("waiting"))
    return {
      text: "text-sky-400",
      bg: "bg-sky-400/10",
      border: "border-sky-400/20",
      dot: "bg-sky-400",
      icon: <ClockIcon size={14} className="text-sky-400" />,
    };
  return {
    text: "text-[#9c9590]",
    bg: "bg-white/[0.03]",
    border: "border-white/[0.06]",
    dot: "bg-[#5c5755]",
    icon: <InfoIcon size={14} className="text-[#9c9590]" />,
  };
}

export default function ThreeDTasksPanel({
  patients,
  threeDWorkflowPatientId,
  setThreeDWorkflowPatientId,
  handleStart3dConversion,
  threeDStarting,
  threeDActionError,
  setThreeDActionError,
  handleComplete3dDemo,
  refreshPatients,
}: {
  patients: PatientRecord[];
  threeDWorkflowPatientId: string;
  setThreeDWorkflowPatientId: (id: string) => void;
  handleStart3dConversion: () => Promise<void>;
  threeDStarting: boolean;
  threeDActionError: string;
  setThreeDActionError: (s: string) => void;
  handleComplete3dDemo: (id: string) => Promise<void>;
  refreshPatients: () => Promise<void>;
}) {
  const [pipelineDetail, setPipelineDetail] = useState<{ patient: PatientRecord; data: ThreeDPipelineStatus } | null>(null);
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [pipelineError, setPipelineError] = useState("");
  const [expandedLogs, setExpandedLogs] = useState<Set<number>>(new Set());

  const patientsFor3dQueue = patients.filter((p) => p.threeDStatus === "not_started" && Boolean(p.radiologyFileUrl || (p.clinical?.radiologySummary || "").trim()));
  const patients3dInProgress = patients.filter((p) => p.threeDStatus === "in_progress");
  const patients3dFinished = patients.filter((p) => p.threeDStatus === "finished");
  const selectedPatient = patients.find((p) => p.id === threeDWorkflowPatientId);

  async function viewPipeline(patient: PatientRecord) {
    setPipelineLoading(true);
    setPipelineError("");
    setThreeDWorkflowPatientId(patient.id);
    try {
      const data = await doctorApi.get3dPipelineStatus(patient.id);
      setPipelineDetail({ patient, data });
    } catch (e) {
      setPipelineError(e instanceof Error ? e.message : "Could not load pipeline data");
    } finally {
      setPipelineLoading(false);
    }
  }

  function toggleLog(i: number) {
    setExpandedLogs((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  const pipelineProgress =
    pipelineDetail && pipelineDetail.data.logs.length > 0
      ? (pipelineDetail.data.logs.filter((l) => l.status.toLowerCase().includes("completed")).length / pipelineDetail.data.logs.length) * 100
      : 0;

  return (
    <div className="flex h-full flex-col space-y-4 p-5 md:p-6">
      {/* Stats bar */}
      <div className="glass-panel flex items-center gap-0 overflow-hidden p-0">
        {[
          { label: "Queued", value: patientsFor3dQueue.length, color: "text-sky-400" },
          { label: "Processing", value: patients3dInProgress.length, color: "text-[#c9b896]" },
          { label: "Completed", value: patients3dFinished.length, color: "text-emerald-400" },
        ].map((s, i, arr) => (
          <div key={s.label} className={`flex flex-1 flex-col items-center gap-1 px-4 py-4 ${i < arr.length - 1 ? "border-r border-white/[0.04]" : ""}`}>
            <span className={`text-2xl font-bold tabular-nums ${s.color}`}>{s.value}</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#5c5755]">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Selected patient actions */}
      {selectedPatient && (
        <div className="glass-panel p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm md:grid-cols-4">
              <div>
                <span className="block text-[10px] text-[#5c5755]">Patient</span>
                <span className="font-medium text-[#e8e4df]">{selectedPatient.fullName}</span>
              </div>
              <div>
                <span className="block text-[10px] text-[#5c5755]">Case ID</span>
                <span className="font-medium text-[#e8e4df]">{selectedPatient.id}</span>
              </div>
              <div>
                <span className="block text-[10px] text-[#5c5755]">Age / Gender</span>
                <span className="font-medium text-[#e8e4df]">
                  {selectedPatient.age != null ? `${selectedPatient.age}` : "—"} &middot; {selectedPatient.gender || "—"}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#5c5755]">System ETA</span>
                <span className="font-medium text-[#e8e4df]">{selectedPatient.eta3d || "—"}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {selectedPatient.threeDStatus === "not_started" && (
                <button
                  type="button"
                  onClick={() => void handleStart3dConversion()}
                  disabled={threeDStarting}
                  className="gold-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  {threeDStarting ? (
                    <>
                      <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/20 border-t-black" /> Starting...
                    </>
                  ) : (
                    "Start 3D Conversion"
                  )}
                </button>
              )}
              {selectedPatient.threeDStatus === "in_progress" && (
                <button
                  type="button"
                  onClick={() => void handleComplete3dDemo(selectedPatient.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-400/20"
                >
                  <CheckIcon size={14} /> Complete now (demo)
                </button>
              )}
              {selectedPatient.threeDStatus === "finished" && (
                <button
                  type="button"
                  onClick={() => downloadPlaceholderObjFile(selectedPatient.id, selectedPatient.fullName)}
                  className="glass-btn inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium"
                >
                  <DownloadIcon size={14} /> Download .obj
                </button>
              )}
              <button type="button" onClick={() => void refreshPatients()} className="glass-btn rounded-lg p-2 text-[#5c5755]">
                <RefreshIcon size={14} />
              </button>
            </div>
          </div>
          {threeDActionError && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-xs text-rose-300">
              <AlertTriangleIcon size={12} /> {threeDActionError}
            </div>
          )}
        </div>
      )}

      {/* 3D Kanban */}
      <div className="min-h-0 flex-1">
        <KanbanBoard3D
          queue={patientsFor3dQueue}
          processing={patients3dInProgress}
          finished={patients3dFinished}
          onSelectPatient={(id) => {
            const p = patients.find((x) => x.id === id);
            if (p) void viewPipeline(p);
          }}
        />
      </div>

      {/* Pipeline Detail Overlay */}
      {pipelineDetail && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#e8e4df]">{pipelineDetail.patient.fullName}</h3>
                <p className="text-xs text-[#5c5755]">
                  Pipeline Status: <span className="font-medium text-[#e8e4df]">{pipelineDetail.data.pipelineStatus}</span>
                </p>
              </div>
              <button type="button" onClick={() => setPipelineDetail(null)} className="glass-btn rounded-md p-1 text-[#5c5755]">
                <XIcon size={18} />
              </button>
            </div>

            {/* Gold progress bar */}
            {!pipelineLoading && !pipelineError && pipelineDetail.data.logs.length > 0 && (
              <div className="mb-4">
                <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-wider text-[#5c5755]">
                  <span>Pipeline Progress</span>
                  <span className="tabular-nums text-[#c9b896]">{Math.round(pipelineProgress)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.04]">
                  <div className="progress-gold h-full rounded-full transition-all duration-700" style={{ width: `${pipelineProgress}%` }} />
                </div>
              </div>
            )}

            {pipelineLoading && <div className="py-6 text-center text-xs text-[#5c5755]">Loading pipeline data...</div>}
            {pipelineError && (
              <div className="rounded-lg border border-rose-400/20 bg-rose-400/5 px-3 py-2 text-xs text-rose-300">{pipelineError}</div>
            )}

            {!pipelineLoading && !pipelineError && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="glass-panel p-2.5">
                    <span className="block text-[10px] text-[#5c5755]">Legacy Status</span>
                    <span className="font-medium text-[#e8e4df]">{pipelineDetail.data.legacyStatus}</span>
                  </div>
                  <div className="glass-panel p-2.5">
                    <span className="block text-[10px] text-[#5c5755]">Models</span>
                    <span className="font-medium text-[#e8e4df]">{Object.keys(pipelineDetail.data.models).length} keys</span>
                  </div>
                </div>

                {/* Visual Pipeline Stages */}
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-[#5c5755]">Stages</span>
                  <div className="mt-3 space-y-0">
                    {pipelineDetail.data.logs.length === 0 && <p className="text-xs text-[#5c5755]">No logs available</p>}
                    {pipelineDetail.data.logs.map((log, i, arr) => {
                      const colors = stageStatusColor(log.status);
                      const isExpanded = expandedLogs.has(i);
                      return (
                        <div key={i} className="flex gap-4">
                          {/* Connector column */}
                          <div className="flex flex-col items-center">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-full border ${colors.border} ${colors.bg}`}>
                              {colors.icon}
                            </div>
                            {i < arr.length - 1 && <div className="my-1 w-px flex-1 bg-white/[0.04]" />}
                          </div>
                          {/* Stage card */}
                          <div className="flex-1 pb-4">
                            <div
                              className="glass-panel cursor-pointer p-3 transition-all hover:border-white/[0.08]"
                              onClick={() => toggleLog(i)}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className={`h-2 w-2 rounded-full ${colors.dot}`} />
                                  <span className={`text-sm font-medium ${colors.text}`}>{log.stage}</span>
                                </div>
                                <ChevronDownIcon size={14} className={`shrink-0 text-[#5c5755] transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`} />
                              </div>
                              {isExpanded && (
                                <div className="mt-2 space-y-1 border-t border-white/[0.04] pt-2 text-xs text-[#9c9590]">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[#5c5755]">Status:</span>
                                    <span className={`font-medium ${colors.text}`}>{log.status}</span>
                                  </div>
                                  {log.at && (
                                    <div className="flex items-center gap-2">
                                      <span className="text-[#5c5755]">Timestamp:</span>
                                      <span className="tabular-nums">{new Date(log.at).toLocaleString()}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {Object.keys(pipelineDetail.data.dicomMetadata).length > 0 && (
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-[#5c5755]">DICOM Metadata</span>
                    <pre className="glass-panel mt-2 max-h-32 overflow-auto p-3 text-[11px] text-[#9c9590]">
                      {JSON.stringify(pipelineDetail.data.dicomMetadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
