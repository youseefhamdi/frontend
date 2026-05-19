"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type { PatientRecord } from "./types";
import { doctorApi } from "@/lib/doctor-api";
import { completenessScore } from "./utils";
import { usePipelineSocket } from "@/lib/websocket";

/* ============================================================
   3D Pipeline Tasks Panel — Premium Obsidian + Liquid Gold Redesign
   ============================================================ */

const PIPELINE_STAGES = [
  { key: "queued", label: "Queued", labelAr: "في الطابور", estSec: 5, icon: "Q" },
  { key: "ingesting", label: "Ingestion", labelAr: "استيراد DICOM", estSec: 7, icon: "I" },
  { key: "segmenting", label: "Segmentation", labelAr: "تجزئة AI", estSec: 40, icon: "S" },
  { key: "reconstructing", label: "Reconstruction", labelAr: "بناء 3D", estSec: 25, icon: "R" },
  { key: "exporting", label: "Exporting", labelAr: "تصدير", estSec: 1, icon: "E" },
  { key: "finished", label: "Finished", labelAr: "مكتمل", estSec: 0, icon: "" },
];

const STATUS_ORDER = ["not_started", "queued", "ingesting", "segmenting", "reconstructing", "exporting", "finished", "failed"];

function statusIndex(s: string): number {
  const i = STATUS_ORDER.indexOf(s);
  return i >= 0 ? i : 0;
}

function etaText(sec: number, lang: string): string {
  if (sec <= 0) return lang === "en" ? "Almost done..." : "على وشك الانتهاء...";
  if (sec < 60) return lang === "en" ? sec + "s remaining" : "تبقى " + sec + " ث";
  return lang === "en" ? "~" + Math.ceil(sec / 60) + " min remaining" : "~" + Math.ceil(sec / 60) + " دقيقة متبقية";
}

type PipelineLog = { stage: string; status: string; at?: string; message?: string };

type QualityData = {
  publicId: string
  method: string
  triangleCount: number
  watertight: boolean
  manifold: boolean
  volumeMm3: number
  consistencyScore: number | null
  apexMethod: string | null
  nPatches: number | null
  timingMs: Record<string, number>
};

type BreathingData = {
  publicId: string
  hasBreathingData: boolean
  nFrames: number
  frameDataUrl: string
  cycleDurationSec: number
};

type ReportItem = { type: string; label: string };

export default function TasksPanel({
  patients,
  onSelectPatient,
}: {
  patients: PatientRecord[]
  onSelectPatient: (id: string) => void
}) {
  const [lang] = useState<"en" | "ar">("en");
  const [selId, setSelId] = useState("");
  const [status, setStatus] = useState("not_started");
  const [logs, setLogs] = useState<PipelineLog[]>([]);
  const [models, setModels] = useState<Record<string, unknown>>({});
  const [dicomMeta, setDicomMeta] = useState<Record<string, unknown>>({});
  const [quality, setQuality] = useState<QualityData | null>(null);
  const [breathing, setBreathing] = useState<BreathingData | null>(null);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [startError, setStartError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [activeTab, setActiveTab] = useState<"pipeline" | "planning">("pipeline");
  const [mode, setMode] = useState("auto");
  const [confirmRestart, setConfirmRestart] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const patient = patients.find((p) => p.id === selId);
  const hasDicom = patient
    ? !!(patient as Record<string, unknown>).dicomSeriesUploadUrl || !!(dicomMeta && Object.keys(dicomMeta).length > 0)
    : false;
  const canStart = patient && (status === "not_started" || status === "failed") && hasDicom;
  const isRunning = status !== "not_started" && status !== "finished" && status !== "failed";
  const isFinished = status === "finished";
  const isFailed = status === "failed";
  const isStarted = status !== "not_started";

  // Load initial data when patient changes
  const loadStatus = useCallback(async () => {
    if (!selId) return;
    try {
      const res = await doctorApi.get3dPipelineStatus(selId);
      setStatus(res.pipelineStatus || "not_started");
      setLogs((res.logs || []) as PipelineLog[]);
      setModels(res.models || {});
      setDicomMeta(res.dicomMetadata || {});
      if (res.pipelineStatus === "finished") await loadResults();
    } catch (e) {
      console.error("loadStatus error", e);
    }
  }, [selId]);

  const loadResults = useCallback(async () => {
    if (!selId) return;
    try { const q = await doctorApi.get3dQuality(selId); setQuality(q); } catch {}
    try { const b = await doctorApi.get3dBreathing(selId); setBreathing(b); } catch {}
    try { const r = await doctorApi.get3dReports(selId); setReports((r.reports || []) as ReportItem[]); } catch {}
  }, [selId]);

  // Auto-select first patient
  useEffect(() => {
    if (selId) return;
    const first = patients.find((p) => !!(p as Record<string, unknown>).dicomSeriesUploadUrl);
    if (first) setSelId(first.id);
    else if (patients.length > 0) setSelId(patients[0].id);
  }, [patients, selId]);

  // Load when patient changes
  useEffect(() => {
    if (!selId) return;
    loadStatus();
  }, [selId, loadStatus]);

  // Timer while running
  useEffect(() => {
    if (isRunning) {
      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000)), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setElapsed(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRunning]);

  // Fallback polling
  useEffect(() => {
    if (isRunning) {
      loadStatus();
      pollRef.current = setInterval(loadStatus, 5000);
    } else {
      if (pollRef.current) clearInterval(pollRef.current);
      if (status !== "not_started") loadStatus();
    }
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [isRunning, loadStatus, status]);

  // WebSocket handler
  const handleWsEvent = useCallback((ev: { stage: string; status: string; at?: string; error?: string; method?: string }) => {
    setLogs((prev) => [...prev, { stage: ev.stage, status: ev.status, at: ev.at || new Date().toISOString() }]);
    if (ev.status === "failed" || ev.status === "error") {
      setStatus("failed");
    } else if (ev.stage === "pipeline" && ev.status === "finished") {
      setStatus("finished");
      loadResults();
    } else {
      const dbMap: Record<string, string> = {
        ingestion: "ingesting",
        segmentation: "segmenting",
        reconstruction: "reconstructing",
        export: "exporting",
      };
      if (dbMap[ev.stage]) setStatus(dbMap[ev.stage]);
    }
  }, [loadResults]);

  const { lastEvent: lastWsEvent, connected: wsConnected } = usePipelineSocket(isRunning ? selId : "");

  useEffect(() => {
    if (!lastWsEvent) return;
    handleWsEvent(lastWsEvent);
  }, [lastWsEvent, handleWsEvent]);

  async function handleStart(mode: string) {
    if (!selId || !canStart) return;
    setActionLoading(true);
    setStartError("");
    try {
      await doctorApi.start3dConversion(selId, mode);
      await loadStatus();
    } catch (e) {
      setStartError(e instanceof Error ? e.message : "Failed to start pipeline");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleFileUpload(file: File) {
    if (!selId || !file) return;
    setUploading(true);
    setUploadError("");
    try {
      await doctorApi.uploadDicomSeries(selId, file);
      await loadStatus();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  // Computed values
  const currentIdx = status === "failed" ? -1 : statusIndex(status);
  let remainingSec = 0;
  if (isRunning && currentIdx >= 0 && currentIdx < PIPELINE_STAGES.length) {
    for (let i = currentIdx; i < PIPELINE_STAGES.length - 1; i++) remainingSec += PIPELINE_STAGES[i].estSec;
  }

  const glbUrl = (models.glb_path || models.glbPath || "") as string;
  const stlPaths = (models.stl_paths || models.stlPaths || {}) as Record<string, string>;
  const hasResults = isFinished || (glbUrl && glbUrl.length > 0);

  // Resection data from models
  const resectionData = (models.sdf_metadata || {}) as Record<string, unknown>;
  const riskScore = resectionData.risk_score as number | undefined;
  const flrRatio = resectionData.flr_ratio as number | undefined;
  const marginMin = resectionData.margin_min as number | undefined;
  const r0Achievable = resectionData.r0_achievable as boolean | undefined;

  return (
    <div className="flex flex-col h-full min-h-0 px-8 pb-8" style={{ maxWidth: 1200, margin: "0 auto" }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#e8e6e1] tracking-tight mb-1">
            {lang === "en" ? "3D Reconstruction Pipeline" : "بناء النموذج ثلاثي الأبعاد"}
          </h2>
          <p className="text-xs text-[#4a4854] flex items-center gap-2 m-0">
            {wsConnected ? (
              <span className="flex items-center gap-2 text-[#8ecfb4]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8ecfb4] inline-block" />
                {lang === "en" ? "Live" : "مباشر"}
              </span>
            ) : (
              <span className="flex items-center gap-2 text-[#4a4854]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4a4854] inline-block" />
                {lang === "en" ? "Polling" : "استطلاع"}
              </span>
            )}
            <span>· Hybrid SDF · AdaptiveMC · L-System</span>
          </p>
        </div>
        {hasResults && (
          <div className="flex gap-1.5 bg-[#14131a] border border-white/[0.04] rounded-xl p-[3px]">
            <TabBtn
              active={activeTab === "pipeline"}
              onClick={() => setActiveTab("pipeline")}
              label={lang === "en" ? "Pipeline" : "البيبلاين"}
            />
            <TabBtn
              active={activeTab === "planning"}
              onClick={() => setActiveTab("planning")}
              label={lang === "en" ? "Surgical Planning" : "التخطيط الجراحي"}
            />
          </div>
        )}
      </div>

      {/* Patient Selector + Controls */}
      <div className="flex gap-3 mb-5 flex-wrap items-start">
        <div className="relative flex-1 min-w-[240px]">
          <PatientDropdown patients={patients} selectedId={selId} onSelect={setSelId} lang={lang} />
        </div>

        {canStart ? (
          <div className="flex gap-2">
            <button
              onClick={() => handleStart(mode)}
              disabled={actionLoading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#c8a96e] text-[#0a0a0e] border-none text-[13px] font-bold cursor-pointer transition-all duration-300 hover:-translate-y-0.5 disabled:opacity-60"
            >
              {actionLoading ? (
                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><polygon points="5 3 19 12 5 21"/></svg>
              )}
              {lang === "en" ? "Start 3D" : "بدء 3D"}
            </button>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[#14131a] border border-white/[0.04] text-[#9c9aa6] text-xs outline-none cursor-pointer"
            >
              <option value="auto">Auto</option>
              <option value="fast">Fast</option>
              <option value="full">Full (+BIP 4D)</option>
            </select>
          </div>
        ) : isFinished ? (
          <div className="flex gap-2">
            <button
              onClick={() => setConfirmRestart(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14131a] border border-white/[0.04] text-[#c8a96e] text-xs font-bold cursor-pointer transition-all duration-200 hover:bg-white/[0.02]"
            >
              {lang === "en" ? "Restart" : "إعادة البدء"}
            </button>
          </div>
        ) : isStarted ? (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14131a] border border-white/[0.04] text-[#4a4854] text-xs">
            <svg className="animate-spin" width="12" height="12" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
            {lang === "en" ? "Pipeline running…" : "البيبلاين يعمل…"}
          </div>
        ) : patient && !hasDicom ? (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.02] text-[#d4a5a0] text-xs border border-[#d4a5a0]/10">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
            {lang === "en" ? "Upload DICOM first" : "ارفع DICOM أولاً"}
          </div>
        ) : null}

        {patient && !hasDicom && (
          <div className="flex gap-2 items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,.tar.gz,.tar,.dcm"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) { void handleFileUpload(f); e.target.value = ""; } }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14131a] border border-dashed border-white/[0.04] text-[#c8a96e] text-xs font-semibold cursor-pointer transition-all duration-200 disabled:opacity-60"
            >
              {uploading ? (
                <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              )}
              {lang === "en" ? "Upload DICOM" : "رفع DICOM"}
            </button>
          </div>
        )}
      </div>

      {startError && (
        <div className="px-4 py-2.5 rounded-xl bg-white/[0.02] text-[#d4a5a0] text-xs mb-4 border border-[#d4a5a0]/10">
          {startError}
        </div>
      )}
      {uploadError && (
        <div className="px-4 py-2.5 rounded-xl bg-white/[0.02] text-[#d4a5a0] text-xs mb-4 border border-[#d4a5a0]/10">
          {uploadError}
        </div>
      )}
      {confirmRestart && isFinished && (
        <div className="px-4 py-3 rounded-xl bg-[#14131a] border border-white/[0.04] mb-4">
          <p className="text-xs text-[#9c9aa6] mb-3">
            {lang === "en" ? "Re-run pipeline? Previous results will be overwritten." : "إعادة تشغيل البيبلاين؟ ستُستبدل النتائج السابقة."}
          </p>
          <div className="flex gap-2">
            <button onClick={() => { setConfirmRestart(false); handleStart(mode); }} className="px-3 py-1.5 rounded-lg bg-[#c8a96e] text-[#0a0a0e] text-[11px] font-bold">
              {lang === "en" ? "Confirm" : "تأكيد"}
            </button>
            <button onClick={() => setConfirmRestart(false)} className="px-3 py-1.5 rounded-lg bg-white/[0.03] text-[#9c9aa6] text-[11px] font-bold">
              {lang === "en" ? "Cancel" : "إلغاء"}
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex flex-col gap-5 flex-1 min-h-0 overflow-y-auto">
        {activeTab === "pipeline" ? (
          <>
            {/* Pipeline Visualizer — Premium Surgical Timeline */}
            <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <span className="text-[13px] font-bold text-[#e8e6e1] tracking-wide">
                  {lang === "en" ? "Pipeline Stages" : "مراحل البيبلاين"}
                </span>
                {isRunning && (
                  <span className="text-[11px] text-[#6b6975] flex items-center gap-2">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#8ecfb4] animate-pulse" />
                    {etaText(remainingSec, lang)} · {elapsed}s
                  </span>
                )}
                {isFinished && (
                  <span className="text-[11px] text-[#a8c5b8] flex items-center gap-2">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><polyline points="20 6 9 17 4 12"/></svg>
                    {lang === "en" ? "Done in " + elapsed + "s" : "اكتمل في " + elapsed + " ث"}
                  </span>
                )}
                {isFailed && (
                  <span className="text-[11px] text-[#d4a5a0] flex items-center gap-2">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
                    {lang === "en" ? "Failed" : "فشل"}
                  </span>
                )}
              </div>

              {/* Surgical Timeline Cards */}
              <div className="flex flex-col gap-2 relative">
                {/* Vertical connector line */}
                <div className="absolute left-[21px] top-4 bottom-4 w-px bg-white/[0.04]" style={{ zIndex: 0 }} />
                {PIPELINE_STAGES.map((stage, i) => {
                  const sIdx = statusIndex(status);
                  const isDone = sIdx > i || (sIdx === i && status === "finished");
                  const isActive = sIdx === i && isRunning;
                  const isFailedStage = isFailed && i === Math.min(sIdx, PIPELINE_STAGES.length - 1);

                  const leftBorderClass = isDone
                    ? "border-l-2 border-l-[#a8c5b8]"
                    : isActive
                    ? "border-l-2 border-l-[#c8a96e]"
                    : isFailedStage
                    ? "border-l-2 border-l-[#d4a5a0]"
                    : "border-l-2 border-l-transparent";

                  const bgClass = isActive
                    ? "bg-white/[0.02]"
                    : isDone
                    ? "bg-white/[0.01]"
                    : "bg-transparent";

                  return (
                    <div
                      key={stage.key}
                      className={`
                        relative flex items-center gap-3 pl-3 pr-4 py-3 rounded-xl
                        border border-white/[0.04] ${leftBorderClass} ${bgClass}
                        transition-all duration-300 hover:bg-white/[0.02]
                      `}
                      style={{ zIndex: 1 }}
                    >
                      {/* Status icon */}
                      <div className={`
                        flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                        transition-all duration-300
                        ${isDone
                          ? "bg-[#a8c5b8]/10 scale-100"
                          : isActive
                          ? "bg-[#c8a96e]/10 ring-2 ring-[#c8a96e]/20 scale-100"
                          : isFailedStage
                          ? "bg-[#d4a5a0]/10"
                          : "bg-[#14131a] ring-1 ring-white/[0.04]"
                        }
                      `}>
                        {isDone ? (
                          <svg
                            width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#a8c5b8" strokeWidth={2.5}
                            className="transition-transform duration-300 ease-out scale-100 origin-center"
                            style={{ animation: "checkScale 0.4s cubic-bezier(0.22, 1, 0.36, 1)" }}
                          >
                            <polyline points="20 6 9 17 4 12"/>
                          </svg>
                        ) : isActive ? (
                          <span className="text-[11px] font-extrabold text-[#c8a96e] animate-pulse">{stage.icon}</span>
                        ) : isFailedStage ? (
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d4a5a0" strokeWidth={2}>
                            <circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>
                          </svg>
                        ) : (
                          <span className="text-[11px] font-bold text-[#4a4854]">{stage.icon}</span>
                        )}
                      </div>

                      {/* Label + status */}
                      <div className="flex-1 min-w-0">
                        <div className={`
                          text-[11px] font-bold tracking-wider
                          ${isDone ? "text-[#a8c5b8]" : isActive ? "text-[#c8a96e]" : isFailedStage ? "text-[#d4a5a0]" : "text-[#6b6975]"}
                          uppercase
                        `}>
                          {lang === "en" ? stage.label : stage.labelAr}
                        </div>
                        <div className="text-[10px] text-[#4a4854] mt-0.5">
                          {isDone ? (lang === "en" ? "Complete" : "تم") : isActive ? (lang === "en" ? "Processing..." : "جاري...") : isFailedStage ? (lang === "en" ? "Error occurred" : "حدث خطأ") : `~${stage.estSec}s`}
                        </div>
                      </div>

                      {/* Progress bar for active */}
                      {isActive && (
                        <div className="w-16 h-[3px] rounded-full bg-white/[0.04] overflow-hidden flex-shrink-0">
                          <div
                            className="h-full rounded-full bg-[#c8a96e] transition-all duration-700"
                            style={{
                              width: "60%",
                              animation: "pipelinePulse 1.5s ease-in-out infinite",
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Terminal Logs */}
              {(logs.length > 0 || isRunning || isFailed) && (
                <div className="mt-5 rounded-xl p-4 overflow-y-auto max-h-44 font-mono text-[11px] leading-relaxed"
                  style={{ background: "#070605", border: "1px solid rgba(255,255,255,0.03)" }}
                >
                  {logs.length === 0 && isRunning && (
                    <span className="text-[#4a4854]">{lang === "en" ? "Waiting for first stage update..." : "في انتظار أول تحديث..."}</span>
                  )}
                  {logs.map((log, i) => {
                    const color = log.status === "failed" ? "#d4a5a0" : log.status === "completed" || log.status === "success" ? "#a8c5b8" : log.status === "running" ? "#8ecfb4" : "#6b6975";
                    const t = log.at ? new Date(log.at).toLocaleTimeString(lang === "en" ? "en-US" : "ar-EG", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "";
                    return (
                      <div key={log.at + "-" + i} className="flex gap-3" style={{ opacity: i === logs.length - 1 ? 1 : 0.55 }}>
                        <span className="text-[#4a4854] flex-shrink-0 min-w-[60px]">{t}</span>
                        <span style={{ color, fontWeight: i === logs.length - 1 ? 600 : 400 }}>
                          [{log.stage}] {log.status}
                          {log.message ? " — " + log.message : ""}
                        </span>
                      </div>
                    );
                  })}
                  {isRunning && (
                    <div className="flex gap-3" style={{ animation: "fadeIn 0.5s" }}>
                      <span className="text-[#4a4854] flex-shrink-0 min-w-[60px]">{new Date().toLocaleTimeString(lang === "en" ? "en-US" : "ar-EG", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                      <span className="flex items-center gap-1 text-[#c8a96e]">
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#c8a96e]" style={{ animation: "typingBounce 1.4s infinite" }} />
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#c8a96e]" style={{ animation: "typingBounce 1.4s 0.15s infinite" }} />
                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#c8a96e]" style={{ animation: "typingBounce 1.4s 0.3s infinite" }} />
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Keyframes */}
              <style jsx>{`
                @keyframes checkScale {
                  from { transform: scale(0); opacity: 0; }
                  60% { transform: scale(1.2); }
                  to { transform: scale(1); opacity: 1; }
                }
                @keyframes pipelinePulse {
                  0%, 100% { width: 30%; }
                  50% { width: 70%; }
                }
                @keyframes fadeIn {
                  from { opacity: 0; }
                  to { opacity: 1; }
                }
                @keyframes typingBounce {
                  0%, 60%, 100% { transform: translateY(0); }
                  30% { transform: translateY(-3px); }
                }
              `}</style>
            </div>

            {/* Results Grid */}
            {hasResults && (
              <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
                {/* Quality */}
                {quality && (
                  <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-5" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)" }}>
                    <div className="flex items-center gap-2 mb-3.5">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a8c5b8" strokeWidth={2}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                      <span className="text-[13px] font-bold text-[#e8e6e1] tracking-wider">
                        {lang === "en" ? "Quality" : "الجودة"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Metric label={lang === "en" ? "Method" : "الطريقة"} value={quality.apexMethod || quality.method} color="#c9c3b8" />
                      <Metric label={lang === "en" ? "Triangles" : "المثلثات"} value={quality.triangleCount.toLocaleString()} color="#c9c3b8" />
                      <Metric label={lang === "en" ? "Watertight" : "مغلق"} value={quality.watertight ? "Yes" : "No"} color={quality.watertight ? "#a8c5b8" : "#d4a5a0"} />
                      <Metric label={lang === "en" ? "Manifold" : "Manifold"} value={quality.manifold ? "Yes" : "No"} color={quality.manifold ? "#a8c5b8" : "#d4a5a0"} />
                      <Metric label={lang === "en" ? "Volume" : "الحجم"} value={(quality.volumeMm3 / 1000).toFixed(1) + " mL"} color="#c9c3b8" />
                      <Metric label={lang === "en" ? "Patches" : "القطع"} value={quality.nPatches ?? "—"} color="#c9c3b8" />
                    </div>
                    {quality.consistencyScore !== null && (
                      <div className="mt-3 p-2.5 rounded-xl bg-[#a8c5b8]/[0.04] border border-[#a8c5b8]/10">
                        <span className="text-[10px] text-[#6b6975] uppercase tracking-widest">{lang === "en" ? "Consistency" : "التناسق"}</span>
                        <div className="text-xl font-extrabold text-[#a8c5b8] mt-0.5">{quality.consistencyScore}</div>
                      </div>
                    )}
                  </div>
                )}

                {/* Downloads */}
                <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-5" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)" }}>
                  <div className="flex items-center gap-2 mb-3.5">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a96e" strokeWidth={2}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    <span className="text-[13px] font-bold text-[#e8e6e1] tracking-wider">
                      {lang === "en" ? "Downloads" : "التحميلات"}
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {glbUrl && <DownloadRow label="3D Model (GLB)" url={glbUrl} size="~2 MB" />}
                    {Object.entries(stlPaths).map(([name, url]) => (
                      <DownloadRow key={name} label={"STL: " + name} url={url} size="" />
                    ))}
                    {breathing?.hasBreathingData && breathing.frameDataUrl && (
                      <DownloadRow label="4D Breathing (GLB)" url={breathing.frameDataUrl} size="~5 MB" />
                    )}
                    {reports.map((r) => (
                      <div key={r.type} className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#14131a] border border-white/[0.04]">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4a4854" strokeWidth={2}><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        <span className="text-xs text-[#9c9aa6] flex-1">{r.label}</span>
                      </div>
                    ))}
                    {!glbUrl && Object.keys(stlPaths).length === 0 && (
                      <span className="text-xs text-[#4a4854] py-2">
                        {lang === "en" ? "No files yet." : "لا توجد ملفات بعد."}
                      </span>
                    )}
                  </div>
                </div>

                {/* DICOM Metadata */}
                {dicomMeta && Object.keys(dicomMeta).length > 0 && (
                  <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-5" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)" }}>
                    <div className="flex items-center gap-2 mb-3.5">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4a4854" strokeWidth={2}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>
                      <span className="text-[13px] font-bold text-[#e8e6e1] tracking-wider">
                        {lang === "en" ? "DICOM Metadata" : "بيانات DICOM"}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {Object.entries(dicomMeta).map(([k, v]) => (
                        <div key={k} className="flex justify-between text-[11px]">
                          <span className="text-[#4a4854] capitalize">{k.replace(/_/g, " ")}</span>
                          <span className="text-[#9c9aa6] font-medium">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* Surgical Planning Dashboard */
          <div className="flex flex-col gap-4" style={{ animation: "fadeInUp 0.5s" }}>
            {/* Risk Score */}
            {riskScore !== undefined && (
              <div className="p-6 rounded-2xl" style={{
                background: riskScore >= 60 ? "rgba(212,165,160,0.04)" : riskScore >= 30 ? "rgba(201,195,184,0.04)" : "rgba(168,197,184,0.04)",
                border: "1px solid " + (riskScore >= 60 ? "rgba(212,165,160,0.12)" : riskScore >= 30 ? "rgba(201,195,184,0.1)" : "rgba(168,197,184,0.12)"),
                boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)",
              }}>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#e8e6e1]">
                    {lang === "en" ? "Surgical Risk Score" : "درجة المخاطر الجراحية"}
                  </span>
                  <span className="text-[11px] font-bold px-3 py-1 rounded-full" style={{
                    background: riskScore >= 60 ? "rgba(212,165,160,0.1)" : riskScore >= 30 ? "rgba(201,195,184,0.1)" : "rgba(168,197,184,0.1)",
                    color: riskScore >= 60 ? "#d4a5a0" : riskScore >= 30 ? "#c9c3b8" : "#a8c5b8",
                  }}>
                    {riskScore >= 60 ? "HIGH RISK" : riskScore >= 30 ? "MODERATE" : "LOW RISK"}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-3">
                  <span className="text-5xl font-extrabold leading-none" style={{ color: riskScore >= 60 ? "#d4a5a0" : riskScore >= 30 ? "#c9c3b8" : "#a8c5b8" }}>{riskScore}</span>
                  <span className="text-base text-[#4a4854]">/100</span>
                </div>
                <div className="h-1 mt-3 rounded-full bg-white/[0.04] overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: riskScore + "%",
                      background: riskScore >= 60 ? "#d4a5a0" : riskScore >= 30 ? "#c9c3b8" : "#a8c5b8",
                    }}
                  />
                </div>
                <p className="text-xs text-[#4a4854] mt-2.5 leading-relaxed">
                  {riskScore >= 60
                    ? (lang === "en" ? "Consider non-surgical options or transplant. PVE or two-stage resection recommended." : "فكر في خيارات غير جراحية أو زراعة. يُنصح بـ PVE أو استئصال من مرحلتين.")
                    : riskScore >= 30
                    ? (lang === "en" ? "Consider PVE or two-stage resection. Monitor FLR growth." : "فكر في PVE أو استئصال من مرحلتين. راقب نمو FLR.")
                    : (lang === "en" ? "Proceed with standard protocol. R0 achievable." : "تابع البروتوكول القياسي. R0 ممكن.")}
                </p>
              </div>
            )}

            <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
              {/* FLR */}
              {flrRatio !== undefined && (
                <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-5" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)" }}>
                  <span className="text-[10px] text-[#4a4854] uppercase tracking-widest font-bold">FLR Ratio</span>
                  <div className="text-3xl font-extrabold mt-1" style={{ color: flrRatio < 25 ? "#d4a5a0" : "#a8c5b8" }}>{flrRatio.toFixed(1)}%</div>
                  <div className="text-[11px] text-[#4a4854] mt-1">
                    {lang === "en" ? "Safe threshold: ≥ 25%" : "الحد الآمن: ≥ 25%"}
                    {flrRatio < 25 && <span className="text-[#d4a5a0] ml-2">⚠ Too low</span>}
                  </div>
                </div>
              )}

              {/* Margin */}
              {marginMin !== undefined && (
                <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-5" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)" }}>
                  <span className="text-[10px] text-[#4a4854] uppercase tracking-widest font-bold">Min Margin</span>
                  <div className="text-3xl font-extrabold mt-1" style={{ color: marginMin < 10 ? "#d4a5a0" : "#a8c5b8" }}>{marginMin.toFixed(1)} mm</div>
                  <div className="text-[11px] text-[#4a4854] mt-1">
                    {lang === "en" ? "Safe: ≥ 10 mm" : "الحد الآمن: ≥ 10 مم"}
                    {marginMin < 10 && <span className="text-[#d4a5a0] ml-2">⚠ Negative</span>}
                  </div>
                </div>
              )}

              {/* R0 */}
              {r0Achievable !== undefined && (
                <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-5" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)" }}>
                  <span className="text-[10px] text-[#4a4854] uppercase tracking-widest font-bold">R0 Achievable</span>
                  <div className="text-3xl font-extrabold mt-1" style={{ color: r0Achievable ? "#a8c5b8" : "#d4a5a0" }}>
                    {r0Achievable ? (lang === "en" ? "Yes" : "نعم") : (lang === "en" ? "No" : "لا")}
                  </div>
                  <div className="text-[11px] text-[#4a4854] mt-1">
                    {r0Achievable ? "✓ Complete resection possible" : "✗ Residual tumor likely"}
                  </div>
                </div>
              )}

              {/* Breathing */}
              {breathing?.hasBreathingData && (
                <div className="bg-[#14131a] border border-white/[0.04] rounded-2xl p-5" style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.03)" }}>
                  <span className="text-[10px] text-[#4a4854] uppercase tracking-widest font-bold">BIP 4D Breathing</span>
                  <div className="text-3xl font-extrabold text-[#c9c3b8] mt-1">{breathing.nFrames} {lang === "en" ? "frames" : "إطار"}</div>
                  <div className="text-[11px] text-[#4a4854] mt-1">
                    {breathing.cycleDurationSec}s cycle
                  </div>
                </div>
              )}
            </div>

            {/* No planning data */}
            {riskScore === undefined && flrRatio === undefined && marginMin === undefined && r0Achievable === undefined && (
              <div className="text-center p-12 text-sm text-[#4a4854]">
                {lang === "en" ? "Surgical planning data not available. Run pipeline with Full (+BIP 4D) mode." : "بيانات التخطيط الجراحي غير متاحة. شغّل البيبلاين بـ Full (+BIP 4D)."}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   Sub-components
   ============================================================ */

function TabBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-[10px] border-none text-xs font-semibold cursor-pointer transition-all duration-200 ${
        active
          ? "bg-[#c9c3b8]/[0.08] text-[#c8a96e]"
          : "bg-transparent text-[#4a4854]"
      }`}
    >
      {label}
    </button>
  );
}

function PatientDropdown({ patients, selectedId, onSelect, lang }: { patients: PatientRecord[]; selectedId: string; onSelect: (id: string) => void; lang: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handler(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const selected = patients.find((p) => p.id === selectedId);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 w-full px-3.5 py-2.5 rounded-2xl bg-[#14131a] border border-white/[0.04] text-[#e8e6e1] text-sm font-semibold cursor-pointer transition-all duration-200 hover:border-[#c9c3b8]/[0.12]"
      >
        {selected ? (
          <>
            <div className="w-6 h-6 rounded-full bg-[#14131a] border border-white/[0.04] flex items-center justify-center text-[10px] font-bold text-[#c8a96e] flex-shrink-0">
              {selected.fullName.charAt(0)}
            </div>
            <span className="flex-1 text-left overflow-hidden text-ellipsis whitespace-nowrap">{selected.fullName}</span>
            <span className="text-[10px] text-[#4a4854] flex-shrink-0">{completenessScore(selected)}%</span>
          </>
        ) : (
          <span className="text-[#4a4854]">{lang === "en" ? "Select patient" : "اختر مريض"}</span>
        )}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4a4854" strokeWidth={2} className="flex-shrink-0 transition-transform duration-200" style={{ transform: open ? "rotate(180deg)" : "rotate(0)" }}><path d="M6 9l6 6 6-6"/></svg>
      </button>
      {open && (
        <div className="absolute top-[calc(100%+6px)] left-0 right-0 z-50 max-h-72 overflow-y-auto bg-[#14131a] border border-white/[0.04] rounded-2xl p-1.5" style={{ boxShadow: "0 12px 40px rgba(0,0,0,0.55), 0 4px 12px rgba(0,0,0,0.35)" }}>
          {patients.map((p) => {
            const isActive = p.id === selectedId;
            const dicom = !!(p as Record<string, unknown>).dicomSeriesUploadUrl;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => { onSelect(p.id); setOpen(false); }}
                className={`flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl border-none cursor-pointer text-left transition-colors duration-150 ${
                  isActive ? "bg-[#c9c3b8]/[0.06]" : "bg-transparent hover:bg-white/[0.025]"
                }`}
              >
                <div className="w-6 h-6 rounded-full bg-[#14131a] border border-white/[0.04] flex items-center justify-center text-[10px] font-bold text-[#c8a96e]">
                  {p.fullName.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-[#e8e6e1] whitespace-nowrap overflow-hidden text-ellipsis">{p.fullName}</div>
                  <div className="text-[10px] text-[#4a4854] flex items-center gap-1.5 mt-px">
                    <span>{p.age ?? "?"}y</span>
                    {dicom && <span className="px-1.5 py-px rounded-full text-[9px] font-bold bg-[#a8c5b8]/[0.08] text-[#a8c5b8]">DICOM</span>}
                  </div>
                </div>
                {isActive && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c8a96e" strokeWidth={2.5}><polyline points="20 6 9 17 4 12"/></svg>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="px-2.5 py-2 rounded-xl bg-[#14131a] border border-white/[0.04]">
      <div className="text-[9px] text-[#4a4854] uppercase tracking-widest mb-0.5">{label}</div>
      <div className="text-sm font-bold" style={{ color }}>{value}</div>
    </div>
  );
}

function DownloadRow({ label, url, size }: { label: string; url: string; size: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#14131a] border border-white/[0.04] text-[#e8e6e1] no-underline transition-all duration-200 hover:border-[#c9c3b8]/[0.12] hover:bg-white/[0.02] cursor-pointer"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#c8a96e" strokeWidth={1.5}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-semibold text-[#e8e6e1]">{label}</div>
        {size && <div className="text-[10px] text-[#4a4854]">{size}</div>}
      </div>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4a4854" strokeWidth={1.5}><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
    </a>
  );
}
