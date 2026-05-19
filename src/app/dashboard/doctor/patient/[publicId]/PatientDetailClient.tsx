"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { doctorApi } from "@/lib/doctor-api";
import { usePipelineSocket } from "@/lib/websocket";
import { useDicomValidator } from "@/lib/dicom-wasm";
import LiverViewer from "@/components/viewer/LiverViewer";
import "./PatientDetailClient.css";

import {
  Field as FormField,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/interfaces-field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  User, Phone, Mail, ScanLine, FlaskConical, Scissors, Dna,
  FileUp, X, ChevronRight, ArrowLeft, CheckCircle, Activity,
  FileText, CircleDot, HeartPulse, Stethoscope
} from "lucide-react"

/* ── Shared dark palette ── */
const vars = {
  "--bg-deep": "#060606",
  "--bg-card": "#0a0a0a",
  "--bg-elevated": "#111111",
  "--border-light": "rgba(255,255,255,0.06)",
  "--border-medium": "rgba(255,255,255,0.09)",
  "--text-heading": "#f0f0f0",
  "--text-secondary": "#a0a0a0",
  "--text-muted": "#666666",
  "--accent-gold": "#c4a882",
  "--accent-gold-dim": "rgba(196,168,130,0.12)",
  "--color-success": "#34d399",
  "--color-warn": "#fbbf24",
  "--color-error": "#f87171",
  "--color-info": "#60a5fa",
} as React.CSSProperties;

function bgVar(name: string) {
  return vars[name as keyof typeof vars] as string;
}

/* ── Types ── */
type PatientClinical = {
  reportsSummary: string;
  radiologySummary: string;
  protocolSummary: string;
  geneticsSummary: string;
};

type PipelineStatus =
  | "not_started"
  | "queued"
  | "ingesting"
  | "segmenting"
  | "reconstructing"
  | "exporting"
  | "finished"
  | "failed";

type QualityReport = {
  method: string;
  triangleCount: number;
  watertight: boolean;
  manifold: boolean;
  volumeMm3: number;
  consistencyScore: number | null;
  apexMethod: string | null;
  nPatches: number | null;
  timingMs: Record<string, number>;
};

type BreathingData = {
  hasBreathingData: boolean;
  nFrames: number;
  frameDataUrl: string;
  cycleDurationSec: number;
};

type ReportsList = {
  reports: Array<{ type: string; label: string }>;
};

type PatientRecord = {
  id: string;
  fullName: string;
  age?: number | null;
  gender?: string;
  bloodType?: string;
  status: "active" | "passive";
  createdAt: string;
  timeline: string[];
  eta3d?: string;
  threeDStatus: "not_started" | "in_progress" | "finished";
  threeDPipelineStatus: PipelineStatus;
  threeDModels: Record<string, unknown>;
  dicomMetadata: Record<string, unknown>;
  dicomSeriesUploadUrl?: string | null;
  closedAt?: string | null;
  contactWhatsApp?: string;
  contactEmail?: string;
  parsedClinicalData?: string;
  clinicalSummaryForAi?: string;
  reportsFileUrl?: string | null;
  radiologyFileUrl?: string | null;
  protocolFileUrl?: string | null;
  geneticsFileUrl?: string | null;
  clinical?: PatientClinical;
};

/* ── Helpers ── */
function rowToPatient(row: Record<string, unknown>): PatientRecord {
  const c = (row.clinical as Record<string, unknown> | undefined) || {};
  return {
    id: String(row.id ?? ""),
    fullName: String(row.fullName ?? "Unknown"),
    age: typeof row.age === "number" ? row.age : null,
    gender: String(row.gender ?? ""),
    bloodType: String(row.bloodType ?? ""),
    status: row.status === "passive" ? "passive" : "active",
    createdAt: String(row.createdAt ?? ""),
    timeline: Array.isArray(row.timeline) ? row.timeline.map(String) : [],
    eta3d: row.eta3d ? String(row.eta3d) : undefined,
    threeDStatus: (() => {
      const v = String(row.threeDStatus ?? "").toLowerCase().replace(/-/g, "_");
      if (v === "not_started" || v === "in_progress" || v === "finished") return v;
      return "not_started";
    })(),
    threeDPipelineStatus: (() => {
      const v = String(row.threeDPipelineStatus ?? row.three_d_pipeline_status ?? "not_started").toLowerCase();
      const valid: PipelineStatus[] = ["not_started", "queued", "ingesting", "segmenting", "reconstructing", "exporting", "finished", "failed"];
      return valid.includes(v as PipelineStatus) ? (v as PipelineStatus) : "not_started";
    })(),
    threeDModels: (row.threeDModels ?? row.three_d_models ?? {}) as Record<string, unknown>,
    dicomMetadata: (row.dicomMetadata ?? row.dicom_metadata ?? {}) as Record<string, unknown>,
    dicomSeriesUploadUrl: row.dicomSeriesUploadUrl ? String(row.dicomSeriesUploadUrl) : null,
    closedAt: row.closedAt ? String(row.closedAt) : null,
    contactWhatsApp: String(row.contactWhatsApp ?? ""),
    contactEmail: String(row.contactEmail ?? ""),
    parsedClinicalData: String(row.parsedClinicalData ?? ""),
    clinicalSummaryForAi: String(row.clinicalSummaryForAi ?? ""),
    reportsFileUrl: row.reportsFileUrl ? String(row.reportsFileUrl) : null,
    radiologyFileUrl: row.radiologyFileUrl ? String(row.radiologyFileUrl) : null,
    protocolFileUrl: row.protocolFileUrl ? String(row.protocolFileUrl) : null,
    geneticsFileUrl: row.geneticsFileUrl ? String(row.geneticsFileUrl) : null,
    clinical: {
      reportsSummary: String(c.reportsSummary ?? ""),
      radiologySummary: String(c.radiologySummary ?? ""),
      protocolSummary: String(c.protocolSummary ?? ""),
      geneticsSummary: String(c.geneticsSummary ?? ""),
    },
  };
}

function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusBadge(status: string) {
  if (status === "active")
    return { label: "Active", bg: "rgba(52,211,153,0.10)", color: "#34d399", border: "rgba(52,211,153,0.18)" };
  if (status === "passive")
    return { label: "Archived", bg: "rgba(251,191,36,0.10)", color: "#fbbf24", border: "rgba(251,191,36,0.18)" };
  return { label: status, bg: "rgba(255,255,255,0.06)", color: "#888", border: "rgba(255,255,255,0.10)" };
}

function pipelineBadge(s: PipelineStatus) {
  const map: Record<PipelineStatus, { label: string; bg: string; color: string; border: string }> = {
    not_started: { label: "3D Not Started", bg: "rgba(255,255,255,0.06)", color: "#888", border: "rgba(255,255,255,0.10)" },
    queued: { label: "Queued", bg: "rgba(96,165,250,0.10)", color: "#60a5fa", border: "rgba(96,165,250,0.18)" },
    ingesting: { label: "Ingesting", bg: "rgba(96,165,250,0.10)", color: "#60a5fa", border: "rgba(96,165,250,0.18)" },
    segmenting: { label: "Segmenting", bg: "rgba(168,85,247,0.10)", color: "#a855f7", border: "rgba(168,85,247,0.18)" },
    reconstructing: { label: "Reconstructing", bg: "rgba(251,191,36,0.10)", color: "#fbbf24", border: "rgba(251,191,36,0.18)" },
    exporting: { label: "Exporting", bg: "rgba(251,191,36,0.10)", color: "#fbbf24", border: "rgba(251,191,36,0.18)" },
    finished: { label: "3D Ready", bg: "rgba(52,211,153,0.10)", color: "#34d399", border: "rgba(52,211,153,0.18)" },
    failed: { label: "Failed", bg: "rgba(248,113,113,0.10)", color: "#f87171", border: "rgba(248,113,113,0.18)" },
  };
  return map[s] || map.not_started;
}

function pipelineStageIndex(s: PipelineStatus): number {
  const idx: Record<PipelineStatus, number> = {
    not_started: 0,
    queued: 0.5,
    ingesting: 1,
    segmenting: 2,
    reconstructing: 3,
    exporting: 4,
    finished: 5,
    failed: -1,
  };
  return idx[s] ?? 0;
}

function completenessScore(p: PatientRecord): number {
  let s = 0;
  const total = 11;
  if (p.fullName.trim()) s++;
  if (p.age != null) s++;
  if (p.gender) s++;
  if (p.bloodType) s++;
  if ((p.contactWhatsApp || "").trim() || (p.contactEmail || "").trim()) s++;
  if (p.clinical?.reportsSummary?.trim() || p.reportsFileUrl) s++;
  if (p.clinical?.radiologySummary?.trim() || p.radiologyFileUrl) s++;
  if (p.clinical?.protocolSummary?.trim() || p.protocolFileUrl) s++;
  if (p.clinical?.geneticsSummary?.trim() || p.geneticsFileUrl) s++;
  if ((p.timeline || []).length > 0) s++;
  if (p.dicomSeriesUploadUrl) s++;
  return Math.round((s / total) * 100);
}

/* ── Page ── */
export default function PatientDetailPage() {
  const router = useRouter();
  const params = useParams();
  const publicId = String(params.publicId ?? "");

  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [threeDStarting, setThreeDStarting] = useState(false);
  const [threeDError, setThreeDError] = useState("");
  const [segmentationMode, setSegmentationMode] = useState<"auto" | "fast" | "full">("auto");
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>("not_started");
  const [pipelineLogs, setPipelineLogs] = useState<Array<{ stage: string; status: string }>>([]);

  // New backend-driven data
  const [quality, setQuality] = useState<QualityReport | null>(null);
  const [qualityLoading, setQualityLoading] = useState(false);
  const [breathing, setBreathing] = useState<BreathingData | null>(null);
  const [breathingLoading, setBreathingLoading] = useState(false);
  const [reports, setReports] = useState<ReportsList | null>(null);
  const [reportsLoading, setReportsLoading] = useState(false);

  // Edit modal
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);

  // DICOM upload
  const [dicomUploading, setDicomUploading] = useState(false);
  const [dicomUploadError, setDicomUploadError] = useState("");
  const { validate: validateDicom, validating: dicomValidating, lastResult: dicomValidation } = useDicomValidator();

  // WebSocket real-time pipeline progress
  const { lastEvent: pipelineEvent, connected: wsConnected } = usePipelineSocket(
    ["queued", "ingesting", "segmenting", "reconstructing", "exporting"].includes(pipelineStatus) ? publicId : null
  );

  // Fallback polling
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isNew = publicId === "new";

  const load = useCallback(async () => {
    if (!publicId || isNew) return;
    setLoading(true);
    setError("");
    try {
      const raw = await doctorApi.getPatient(publicId);
      const p = rowToPatient(raw as Record<string, unknown>);
      setPatient(p);
      setPipelineStatus(p.threeDPipelineStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load patient");
    } finally {
      setLoading(false);
    }
  }, [publicId, isNew]);

  useEffect(() => {
    if (!isNew) load();
    else setLoading(false);
  }, [load, isNew]);

  // Load quality report when pipeline finishes
  useEffect(() => {
    if (!publicId || pipelineStatus !== "finished") return;
    let cancelled = false;
    setQualityLoading(true);
    doctorApi.get3dQuality(publicId)
      .then((q) => { if (!cancelled) setQuality(q as unknown as QualityReport); })
      .catch(() => { /* quality may not exist yet */ })
      .finally(() => { if (!cancelled) setQualityLoading(false); });
    return () => { cancelled = true; };
  }, [pipelineStatus, publicId]);

  // Load breathing data when pipeline finishes
  useEffect(() => {
    if (!publicId || pipelineStatus !== "finished") return;
    let cancelled = false;
    setBreathingLoading(true);
    doctorApi.get3dBreathing(publicId)
      .then((b) => { if (!cancelled) setBreathing(b as unknown as BreathingData); })
      .catch(() => { /* breathing may not exist */ })
      .finally(() => { if (!cancelled) setBreathingLoading(false); });
    return () => { cancelled = true; };
  }, [pipelineStatus, publicId]);

  // Load reports list when pipeline finishes
  useEffect(() => {
    if (!publicId || pipelineStatus !== "finished") return;
    let cancelled = false;
    setReportsLoading(true);
    doctorApi.get3dReports(publicId)
      .then((r) => { if (!cancelled) setReports(r as unknown as ReportsList); })
      .catch(() => { /* reports may not exist */ })
      .finally(() => { if (!cancelled) setReportsLoading(false); });
    return () => { cancelled = true; };
  }, [pipelineStatus, publicId]);

  // Process WebSocket events
  useEffect(() => {
    if (!pipelineEvent) return;
    if (pipelineEvent.stage && pipelineEvent.status) {
      const statusMap: Record<string, PipelineStatus> = {
        queued: "queued",
        ingestion: "ingesting",
        segmentation: "segmenting",
        reconstruction: "reconstructing",
        export: "exporting",
      };
      if (pipelineEvent.status === "completed" || pipelineEvent.status === "running" || pipelineEvent.status === "cached") {
        const mapped = statusMap[pipelineEvent.stage];
        if (mapped) setPipelineStatus(mapped);
      }
      if (pipelineEvent.status === "finished") {
        setPipelineStatus("finished");
        load();
      }
      if (pipelineEvent.status === "failed") {
        setPipelineStatus("failed");
        load();
      }
    }
  }, [pipelineEvent, load]);

  // Fallback polling
  useEffect(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    const isRunning = ["queued", "ingesting", "segmenting", "reconstructing", "exporting"].includes(pipelineStatus);
    if (!isRunning || wsConnected) return;
    pollingRef.current = setInterval(async () => {
      try {
        const status = await doctorApi.get3dPipelineStatus(publicId);
        setPipelineStatus(status.pipelineStatus as PipelineStatus);
        setPipelineLogs(status.logs || []);
        if (["finished", "failed", "not_started"].includes(status.pipelineStatus)) {
          if (pollingRef.current) clearInterval(pollingRef.current);
          pollingRef.current = null;
          load();
        }
      } catch {
        // Silently ignore polling errors
      }
    }, 3000);
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [pipelineStatus, publicId, load, wsConnected]);

  async function handleStart3d() {
    if (!patient) return;
    setThreeDStarting(true);
    setThreeDError("");
    try {
      await doctorApi.start3dConversion(patient.id, segmentationMode);
      setPipelineStatus("queued");
      await load();
    } catch (e) {
      setThreeDError(e instanceof Error ? e.message : "Could not start 3D pipeline");
    } finally {
      setThreeDStarting(false);
    }
  }

  async function handleDicomUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !patient) return;
    setDicomUploading(true);
    setDicomUploadError("");
    try {
      await doctorApi.uploadDicomSeries(patient.id, file);
      await load();
    } catch (err) {
      setDicomUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setDicomUploading(false);
      e.target.value = "";
    }
  }

  async function handleSaveEdit(fields: Record<string, unknown>) {
    if (!patient) return;
    setEditSaving(true);
    try {
      await doctorApi.patchPatient(patient.id, fields);
      setEditOpen(false);
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Save failed");
    } finally {
      setEditSaving(false);
    }
  }

  const score = useMemo(() => (patient ? completenessScore(patient) : 0), [patient]);

  if (isNew) {
    return <CreatePatientForm router={router} />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: bgVar("--bg-deep") }}>
        <div className="space-y-4">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-transparent" style={{ borderTopColor: bgVar("--accent-gold") }} />
          <p className="text-sm" style={{ color: bgVar("--text-muted") }}>Loading patient record…</p>
        </div>
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6" style={{ background: bgVar("--bg-deep") }}>
        <div className="max-w-md rounded-2xl border p-8 text-center" style={{ borderColor: bgVar("--border-light"), background: bgVar("--bg-card") }}>
          <p className="mb-2 text-base font-medium" style={{ color: bgVar("--color-error") }}>{error || "Patient not found"}</p>
          <p className="mb-6 text-sm" style={{ color: bgVar("--text-muted") }}>The case may have been removed or the ID is invalid.</p>
          <Link href="/dashboard/doctor" className="inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-medium transition-all hover:opacity-80" style={{ borderColor: bgVar("--border-medium"), color: bgVar("--text-secondary"), background: bgVar("--bg-elevated") }}>
            ← Back to Console
          </Link>
        </div>
      </div>
    );
  }

  const sBadge = statusBadge(patient.status);
  const pBadge = pipelineBadge(pipelineStatus);
  const stlPaths = (patient.threeDModels?.stl_paths ?? {}) as Record<string, string>;
  const has3DModels = Object.keys(stlPaths).length > 0 || Boolean(patient.threeDModels?.glb_path);
  const glbPath = patient.threeDModels?.glb_path as string | undefined;

  return (
    <div className="min-h-screen px-4 pb-20 pt-6 md:px-8 md:pt-10" style={{ background: bgVar("--bg-deep"), color: bgVar("--text-secondary"), ...vars }}>
      {null /* Top bar */}
      <div className="mx-auto mb-8 flex max-w-6xl flex-wrap items-center gap-3">
        <Link href="/dashboard/doctor" className="interactive inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-muted"), background: bgVar("--bg-elevated") }}>
          ← Console
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight md:text-2xl" style={{ color: bgVar("--text-heading") }}>{patient.fullName}</h1>
          <span className="badge" style={{ background: sBadge.bg, color: sBadge.color, borderColor: sBadge.border }}>{sBadge.label}</span>
          <span className="badge" style={{ background: pBadge.bg, color: pBadge.color, borderColor: pBadge.border }}>{pBadge.label}</span>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs tabular-nums" style={{ color: bgVar("--text-muted") }}>
          <span>{patient.id}</span><span>·</span><span>Created {formatDate(patient.createdAt)}</span>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-3">
        {null /* Left column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {null /* Demographics */}
          <section className="panel">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-title">Demographics</h2>
              <button onClick={() => setEditOpen(true)} className="interactive rounded-lg border px-3 py-1.5 text-[11px] font-medium" style={{ borderColor: bgVar("--border-light"), color: bgVar("--accent-gold") }}>
                Edit
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Age" value={patient.age != null ? `${patient.age} years` : "—"} />
              <Field label="Gender" value={patient.gender || "—"} />
              <Field label="Blood Type" value={patient.bloodType || "—"} />
              <Field label="Status" value={<span style={{ color: patient.status === "active" ? bgVar("--color-success") : bgVar("--color-warn") }}>{patient.status}</span>} />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="WhatsApp" value={patient.contactWhatsApp || "—"} />
              <Field label="Email" value={patient.contactEmail || "—"} />
            </div>
          </section>

          {null /* DICOM Series */}
          <section className="panel">
            <h2 className="section-title">DICOM Series</h2>
            {patient.dicomSeriesUploadUrl ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={bgVar("--color-success")} strokeWidth="1.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>
                  <span className="text-sm" style={{ color: bgVar("--text-secondary") }}>DICOM archive uploaded</span>
                  <a href={patient.dicomSeriesUploadUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] underline transition-opacity hover:opacity-70" style={{ color: bgVar("--accent-gold") }}>Download</a>
                </div>
                {Object.keys(patient.dicomMetadata).length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-3 text-[11px] text-[#666]">
                    <span>Modality: {String(patient.dicomMetadata.modality || "—")}</span>
                    <span>Phase: {String(patient.dicomMetadata.phase || "—")}</span>
                    <span>Slices: {String(patient.dicomMetadata.num_slices || "—")}</span>
                    <span>Slice Thickness: {String(patient.dicomMetadata.slice_thickness || "—")} mm</span>
                    <span>kVp: {String(patient.dicomMetadata.kVp || "—")}</span>
                    <span>Dimensions: {(patient.dicomMetadata.dimensions as number[])?.join(" × ") || "—"}</span>
                  </div>
                )}
                {String(patient.dicomMetadata.phase || "").toLowerCase() !== "portal venous" && (
                  <div className="rounded-lg border border-[#fbbf24]/20 bg-[#fbbf24]/5 px-3 py-2 text-[11px] text-[#fbbf24]">
                    Contrast phase is not portal venous. Segmentation quality may be reduced.
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm" style={{ color: bgVar("--text-muted") }}>No DICOM series uploaded yet.</p>
                <label className="interactive inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider" style={{ borderColor: bgVar("--accent-gold"), color: bgVar("--accent-gold"), background: bgVar("--accent-gold-dim") }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>
                  {dicomValidating ? "Validating…" : dicomUploading ? "Uploading…" : "Upload DICOM Archive (.zip)"}
                  <input type="file" accept=".zip,.tar.gz" className="hidden" onChange={handleDicomUpload} disabled={dicomUploading || dicomValidating} />
                </label>
                {dicomValidation && dicomValidation.valid && (
                  <div className="space-y-1 rounded border border-emerald-500/20 bg-emerald-500/5 p-2">
                    <p className="text-[10px] font-semibold uppercase text-emerald-400">Validated via WASM</p>
                    {Object.entries(dicomValidation.info).map(([k, v]) => (
                      <p key={k} className="text-[10px] text-emerald-300/80">{k}: {v}</p>
                    ))}
                    {dicomValidation.warnings.length > 0 && dicomValidation.warnings.map((w, i) => (
                      <p key={i} className="text-[10px] text-amber-400">{w}</p>
                    ))}
                  </div>
                )}
                {dicomUploadError && <p className="text-xs" style={{ color: bgVar("--color-error") }}>{dicomUploadError}</p>}
              </div>
            )}
          </section>

          {null /* 3D Viewer */}
          {has3DModels && (
            <section>
              <h2 className="section-title">3D Visualization</h2>
              <LiverViewer stlUrls={stlPaths} glbUrl={glbPath} />
            </section>
          )}

          {null /* Clinical Summaries */}
          <section>
            <h2 className="section-title">Clinical Summaries</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <SummaryCard title="Reports & Labs" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={bgVar("--accent-gold")} strokeWidth="1.5"><path d="M9 12h.01M15 12h.01M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z"/></svg>} text={patient.clinical?.reportsSummary} hasFile={!!patient.reportsFileUrl} fileUrl={patient.reportsFileUrl} />
              <SummaryCard title="Radiology / Imaging" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={bgVar("--accent-gold")} strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>} text={patient.clinical?.radiologySummary} hasFile={!!patient.radiologyFileUrl} fileUrl={patient.radiologyFileUrl} />
              <SummaryCard title="Prior Protocol" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={bgVar("--accent-gold")} strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>} text={patient.clinical?.protocolSummary} hasFile={!!patient.protocolFileUrl} fileUrl={patient.protocolFileUrl} />
              <SummaryCard title="Genetics / Family" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={bgVar("--accent-gold")} strokeWidth="1.5"><path d="M12 2a10 10 0 100 20 10 10 0 000-20z"/><path d="M12 6v6l4 2"/></svg>} text={patient.clinical?.geneticsSummary} hasFile={!!patient.geneticsFileUrl} fileUrl={patient.geneticsFileUrl} />
            </div>
          </section>

          {null /* Timeline */}
          <section className="panel">
            <h2 className="section-title">Case Timeline</h2>
            {patient.timeline.length === 0 ? (
              <p className="text-sm italic" style={{ color: bgVar("--text-muted") }}>No timeline events yet.</p>
            ) : (
              <div className="relative">
                <div className="absolute left-[7px] top-0 bottom-0 w-px" style={{ background: bgVar("--border-light") }} />
                <div className="space-y-5">
                  {patient.timeline.map((line, i) => (
                    <div key={`${i}-${line.slice(0, 20)}`} className="relative flex gap-4 pl-1">
                      <div className="relative z-10 mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: i === 0 ? bgVar("--accent-gold") : bgVar("--bg-deep"), border: `2px solid ${i === 0 ? bgVar("--accent-gold") : bgVar("--border-medium")}` }} />
                      <p className="text-sm leading-relaxed" style={{ color: bgVar("--text-secondary") }}>{line}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {null /* Right column (1/3) */}
        <div className="space-y-6">
          {null /* Completeness meter */}
          <section className="panel">
            <h3 className="section-title-sm">Record Completeness</h3>
            <div className="mb-2 flex items-end justify-between">
              <span className="text-3xl font-semibold tracking-tight" style={{ color: bgVar("--text-heading") }}>{score}%</span>
              <span className="text-xs" style={{ color: bgVar("--text-muted") }}>{score >= 80 ? "Complete" : score >= 50 ? "In progress" : "Needs data"}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: bgVar("--bg-elevated") }}>
              <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: score >= 80 ? bgVar("--color-success") : score >= 50 ? bgVar("--color-warn") : bgVar("--color-error") }} />
            </div>
          </section>

          {null /* 3D Pipeline */}
          <section className="panel">
            <h3 className="section-title-sm">3D Pipeline</h3>
            <div className="mb-3 flex items-center gap-3">
              <span className="badge" style={{ background: pBadge.bg, color: pBadge.color, borderColor: pBadge.border }}>{pBadge.label}</span>
              {["queued","ingesting","segmenting","reconstructing","exporting"].includes(pipelineStatus) && (
                <span className={`text-[10px] tabular-nums ${wsConnected ? "text-emerald-400" : "text-amber-400"}`}>
                  {wsConnected ? "● Live" : "○ Polling"}
                </span>
              )}
            </div>
            {threeDError && <p className="mb-3 text-xs" style={{ color: bgVar("--color-error") }}>{threeDError}</p>}

            {pipelineStatus !== "not_started" && pipelineStatus !== "failed" && (
              <div className="mb-4 space-y-2">
                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: bgVar("--bg-elevated") }}>
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${(pipelineStageIndex(pipelineStatus) / 5) * 100}%`, background: pipelineStatus === "finished" ? bgVar("--color-success") : bgVar("--color-info") }} />
                </div>
                <p className="text-[11px] text-[#666]">
                  {pipelineStatus === "queued" && "Waiting for worker…"}
                  {pipelineStatus === "ingesting" && "Reading DICOM series…"}
                  {pipelineStatus === "segmenting" && "AI segmentation in progress…"}
                  {pipelineStatus === "reconstructing" && "Building 3D meshes…"}
                  {pipelineStatus === "exporting" && "Packaging VR/AR assets…"}
                  {pipelineStatus === "finished" && "Pipeline complete"}
                </p>
              </div>
            )}

            {pipelineLogs.length > 0 && (
              <div className="mb-4 max-h-32 overflow-auto rounded-lg border border-white/5 bg-[#060606] p-2">
                {pipelineLogs.map((log, i) => (
                  <div key={i} className="flex items-center gap-2 text-[10px]">
                    <span className="text-[#666]">{log.stage}:</span>
                    <span className={log.status === "failed" ? "text-[#f87171]" : log.status === "completed" ? "text-[#34d399]" : "text-[#aaa]"}>{log.status}</span>
                  </div>
                ))}
              </div>
            )}

            {pipelineStatus === "not_started" && patient.dicomSeriesUploadUrl && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-[#555]">AI Mode</span>
                  <div className="flex gap-1">
                    {(["auto", "fast", "full"] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => setSegmentationMode(m)}
                        className={`interactive rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
                          segmentationMode === m
                            ? "bg-[#c4a882]/20 text-[#c4a882]"
                            : "bg-white/5 text-[#666] hover:bg-white/10"
                        }`}
                        title={m === "auto" ? "Auto-select based on GPU VRAM" : m === "fast" ? "3 mm resampling (~97% Dice, fast)" : "1.5 mm resampling (~99% Dice, slower)"}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="button" onClick={() => void handleStart3d()} disabled={threeDStarting} className="interactive w-full rounded-xl border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-40" style={{ borderColor: bgVar("--accent-gold"), color: bgVar("--accent-gold"), background: bgVar("--accent-gold-dim") }}>
                  {threeDStarting ? "Starting…" : "Start 3D Pipeline"}
                </button>
              </div>
            )}
            {pipelineStatus === "not_started" && !patient.dicomSeriesUploadUrl && (
              <p className="text-[11px] text-[#666]">Upload a DICOM series to enable 3D pipeline.</p>
            )}
            {pipelineStatus === "failed" && (
              <div className="space-y-2">
                <p className="text-[11px] text-[#f87171]">Pipeline failed. Check logs or retry.</p>
                <button type="button" onClick={() => void handleStart3d()} disabled={threeDStarting} className="interactive w-full rounded-xl border border-[#f87171]/20 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#f87171]">
                  {threeDStarting ? "Retrying…" : "Retry Pipeline"}
                </button>
              </div>
            )}
            {pipelineStatus === "finished" && (
              <div className="space-y-2">
                {Object.entries(stlPaths).map(([name, url]) => (
                  <a key={name} href={url} download className="interactive flex items-center justify-between rounded-lg border border-white/5 bg-[#111] px-3 py-2 text-[11px] text-[#aaa] hover:text-[#c4a882]">
                    <span className="capitalize">{name.replace(/_/g, " ")}.stl</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                  </a>
                ))}
                {glbPath && (
                  <a href={glbPath} download className="interactive flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-400 hover:text-emerald-300">
                    <span>Download GLB scene</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                  </a>
                )}
              </div>
            )}
          </section>

          {null /* Quality Report (new — backend endpoint) */}
          {pipelineStatus === "finished" && (
            <section className="panel">
              <h3 className="section-title-sm">Quality Report</h3>
              {qualityLoading ? (
                <SkeletonRows n={4} />
              ) : quality ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#666]">Method</span>
                    <span className="badge-sm" style={{ background: "rgba(196,168,130,0.12)", color: "#c4a882" }}>{quality.method}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#666]">Volume</span>
                    <span className="text-xs tabular-nums text-[#aaa]">{quality.volumeMm3.toLocaleString()} mm³</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#666]">Triangles</span>
                    <span className="text-xs tabular-nums text-[#aaa]">{quality.triangleCount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#666]">Watertight</span>
                    <span className={`text-xs ${quality.watertight ? "text-emerald-400" : "text-amber-400"}`}>{quality.watertight ? "Yes" : "No"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#666]">Manifold</span>
                    <span className={`text-xs ${quality.manifold ? "text-emerald-400" : "text-amber-400"}`}>{quality.manifold ? "Yes" : "No"}</span>
                  </div>
                  {quality.consistencyScore != null && (
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#666]">Consistency</span>
                      <span className="text-xs tabular-nums text-[#aaa]">{(quality.consistencyScore * 100).toFixed(1)}%</span>
                    </div>
                  )}
                  {quality.nPatches != null && (
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[#666]">Patches</span>
                      <span className="text-xs tabular-nums text-[#aaa]">{quality.nPatches}</span>
                    </div>
                  )}
                  {Object.keys(quality.timingMs).length > 0 && (
                    <div className="mt-2 space-y-1 rounded-lg border border-white/5 bg-[#060606] p-2">
                      <p className="text-[10px] font-semibold uppercase text-[#666]">Timing</p>
                      {Object.entries(quality.timingMs).map(([k, v]) => (
                        <div key={k} className="flex justify-between text-[10px] text-[#888]">
                          <span className="capitalize">{k.replace(/_/g, " ")}</span>
                          <span className="tabular-nums">{(v / 1000).toFixed(1)}s</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm italic" style={{ color: bgVar("--text-muted") }}>Quality data not available.</p>
              )}
            </section>
          )}

          {null /* 4D Breathing (new — backend endpoint) */}
          {pipelineStatus === "finished" && (
            <section className="panel">
              <h3 className="section-title-sm">4D Breathing</h3>
              {breathingLoading ? (
                <SkeletonRows n={2} />
              ) : breathing?.hasBreathingData ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#666]">Frames</span>
                    <span className="text-xs tabular-nums text-[#aaa]">{breathing.nFrames}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-[#666]">Cycle</span>
                    <span className="text-xs tabular-nums text-[#aaa]">{breathing.cycleDurationSec.toFixed(1)}s</span>
                  </div>
                  {breathing.frameDataUrl && (
                    <a href={breathing.frameDataUrl} target="_blank" rel="noopener noreferrer" className="interactive mt-1 inline-flex items-center gap-1.5 rounded-lg border border-white/5 bg-[#111] px-3 py-2 text-[11px] text-[#aaa] hover:text-[#c4a882]">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                      View frame sequence
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-sm italic" style={{ color: bgVar("--text-muted") }}>No breathing simulation data available.</p>
              )}
            </section>
          )}

          {null /* Reports List (new — backend endpoint) */}
          {pipelineStatus === "finished" && (
            <section className="panel">
              <h3 className="section-title-sm">Generated Reports</h3>
              {reportsLoading ? (
                <SkeletonRows n={2} />
              ) : reports && reports.reports.length > 0 ? (
                <div className="space-y-2">
                  {reports.reports.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-lg border border-white/5 bg-[#111] px-3 py-2">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={bgVar("--accent-gold")} strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>
                      <span className="text-[11px] text-[#aaa]">{r.label}</span>
                      <span className="badge-sm ml-auto" style={{ background: "rgba(96,165,250,0.10)", color: "#60a5fa" }}>{r.type}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm italic" style={{ color: bgVar("--text-muted") }}>No reports generated yet.</p>
              )}
            </section>
          )}

          {null /* VR Export Audit (new) */}
          {pipelineStatus === "finished" && (
            <section className="panel">
              <h3 className="section-title-sm">VR Export Audit</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="text-[11px] text-emerald-400">MedicalHolodeck compatible</span>
                </div>
                <p className="text-[10px] text-[#666]">GLB 2.0 scene with vertex colors. Optimized for Quest 2/3 and PC VR.</p>
                {glbPath && (
                  <a href={glbPath} download className="interactive mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-[11px] text-emerald-400 hover:text-emerald-300">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                    Download GLB for VR
                  </a>
                )}
              </div>
            </section>
          )}

          {null /* Quick Actions */}
          <section className="panel">
            <h3 className="section-title-sm">Quick Actions</h3>
            <div className="space-y-2">
              <ActionBtn label="Open Clinical Chat" onClick={() => router.push(`/dashboard/doctor?menu=contextual-ai-chat&patient=${patient.id}`)} />
              <ActionBtn label="Post Status Update" onClick={() => router.push(`/dashboard/doctor?menu=status-updates&patient=${patient.id}`)} />
              <ActionBtn label="Edit Case Data" onClick={() => setEditOpen(true)} dim />
            </div>
          </section>

          {null /* Parsed clinical data */}
          {patient.parsedClinicalData && (
            <section className="panel">
              <h3 className="section-title-sm">Parsed Documents</h3>
              <pre className="max-h-64 overflow-auto rounded-lg border p-4 text-[11px] leading-relaxed" style={{ borderColor: bgVar("--border-light"), background: bgVar("--bg-deep"), color: bgVar("--text-muted") }}>
                {patient.parsedClinicalData.slice(0, 2000)}{patient.parsedClinicalData.length > 2000 ? "\n\n… (truncated)" : ""}
              </pre>
            </section>
          )}
        </div>
      </div>

      {null /* Edit Patient Modal */}
      {editOpen && patient && (
        <EditPatientModal
          patient={patient}
          onClose={() => setEditOpen(false)}
          onSave={handleSaveEdit}
          saving={editSaving}
        />
      )}
    </div>
  );
}

/* ── Sub-components ── */

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider" style={{ color: bgVar("--text-muted") }}>{label}</p>
      <p className="text-sm font-medium" style={{ color: bgVar("--text-heading") }}>{value}</p>
    </div>
  );
}

function SummaryCard({ title, icon, text, hasFile, fileUrl }: { title: string; icon: React.ReactNode; text?: string; hasFile?: boolean; fileUrl?: string | null }) {
  const hasContent = !!(text || "").trim();
  return (
    <div className="interactive group flex flex-col rounded-2xl border p-5" style={{ borderColor: bgVar("--border-light"), background: bgVar("--bg-card") }}>
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: bgVar("--text-secondary") }}>{title}</span>
      </div>
      {hasContent ? (
        <p className="mb-3 flex-1 text-sm leading-relaxed" style={{ color: bgVar("--text-secondary") }}>{text!.length > 280 ? text!.slice(0, 280) + "…" : text}</p>
      ) : (
        <p className="mb-3 flex-1 text-sm italic" style={{ color: bgVar("--text-muted") }}>No summary provided.</p>
      )}
      <div className="mt-auto flex items-center gap-2 text-[11px]" style={{ color: bgVar("--text-muted") }}>
        {hasFile ? (
          <a href={fileUrl!} target="_blank" rel="noopener noreferrer" className="interactive inline-flex items-center gap-1 rounded-md border px-2 py-1" style={{ borderColor: bgVar("--border-light"), color: bgVar("--accent-gold") }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            Download file
          </a>
        ) : <span className="italic">No file uploaded</span>}
      </div>
    </div>
  );
}

function ActionBtn({ label, onClick, dim }: { label: string; onClick: () => void; dim?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="interactive w-full rounded-xl border px-4 py-2.5 text-left text-xs font-medium" style={{ borderColor: dim ? bgVar("--border-light") : bgVar("--border-medium"), color: dim ? bgVar("--text-muted") : bgVar("--text-secondary"), background: bgVar("--bg-elevated") }}>
      {label}
    </button>
  );
}

function SkeletonRows({ n = 3 }: { n?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="flex items-center justify-between py-1">
          <div className="h-3 w-20 animate-pulse rounded bg-white/5" />
          <div className="h-3 w-16 animate-pulse rounded bg-white/5" />
        </div>
      ))}
    </div>
  );
}

function EditPatientModal({
  patient,
  onClose,
  onSave,
  saving,
}: {
  patient: PatientRecord;
  onClose: () => void;
  onSave: (fields: Record<string, unknown>) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState({
    fullName: patient.fullName,
    age: patient.age ?? "",
    gender: patient.gender ?? "",
    bloodType: patient.bloodType ?? "",
    contactWhatsApp: patient.contactWhatsApp ?? "",
    contactEmail: patient.contactEmail ?? "",
  });

  const update = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border p-6" style={{ borderColor: bgVar("--border-light"), background: bgVar("--bg-card") }} onClick={(e) => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: bgVar("--accent-gold") }}>Edit Case Data</h3>
          <button onClick={onClose} className="interactive rounded p-1 text-[#666] hover:text-[#aaa]">✕</button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666]">Full Name</span>
            <input value={form.fullName} onChange={(e) => update("fullName", e.target.value)} className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#c4a882]/40" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-heading") }} />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666]">Age</span>
            <input type="number" value={form.age} onChange={(e) => update("age", e.target.value)} className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#c4a882]/40" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-heading") }} />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666]">Gender</span>
            <select value={form.gender} onChange={(e) => update("gender", e.target.value)} className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#c4a882]/40" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-heading") }}>
              <option value="">—</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666]">Blood Type</span>
            <select value={form.bloodType} onChange={(e) => update("bloodType", e.target.value)} className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#c4a882]/40" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-heading") }}>
              <option value="">—</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666]">WhatsApp</span>
            <input value={form.contactWhatsApp} onChange={(e) => update("contactWhatsApp", e.target.value)} className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#c4a882]/40" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-heading") }} />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666]">Email</span>
            <input type="email" value={form.contactEmail} onChange={(e) => update("contactEmail", e.target.value)} className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:border-[#c4a882]/40" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-heading") }} />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onClose} className="interactive rounded-xl border px-4 py-2 text-xs font-medium" style={{ borderColor: bgVar("--border-light"), color: bgVar("--text-muted") }}>Cancel</button>
          <button
            onClick={() => {
              const body: Record<string, unknown> = { fullName: form.fullName, gender: form.gender || null, bloodType: form.bloodType || null, contactWhatsApp: form.contactWhatsApp || null, contactEmail: form.contactEmail || null };
              if (form.age !== "") body.age = Number(form.age);
              onSave(body);
            }}
            disabled={saving}
            className="interactive rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-40" style={{ borderColor: bgVar("--accent-gold"), color: bgVar("--accent-gold"), background: bgVar("--accent-gold-dim") }}
          >
            {saving ? "Saving…" : "Save Changes"}
           </button>
         </div>
       </div>
     </div>
   );
 }


/* ── Shared input components using CSS module classes ── */
function TextField({ label, value, onChange, type = "text", placeholder = "", required = false, min }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean; min?: string }) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <input type={type} value={value} required={required} placeholder={placeholder || " "} min={min} onChange={(e) => onChange(e.target.value)} />
      <span className="npLabel">{label}</span>
      <span className="npCheck">✓</span>
    </div>
  );
}

function SelectField({ label, value, onChange, opts }: { label: string; value: string; onChange: (v: string) => void; opts: string[] }) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <select value={value} required onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled></option>
        {opts.map((o) => <option key={o} value={o.toLowerCase()}>{o}</option>)}
      </select>
      <span className="npLabel">{label}</span>
      <span className="npCheck">✓</span>
      <span className="npChevron">▼</span>
    </div>
  );
}

function TextAreaField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={5} />
      <span className="npLabel">{label}</span>
    </div>
  );
}

function StepRow({ activeStep, total, label }: { activeStep: number; total: number; label: string }) {
  return (
    <div className="flex items-center gap-2 mb-6">
      <div className="flex items-center gap-1.5">
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} className={`h-1.5 rounded-full ${i < activeStep ? "w-6 bg-cyan-400" : i === activeStep ? "w-10 bg-cyan-400" : "w-3 bg-zinc-600"}`} />
        ))}
      </div>
      <span className="text-xs text-zinc-400 ml-2">{label}</span>
    </div>
  );
}

function DropZone({ label, types, onClick }: { label: string; types: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-transparent px-6 py-8 text-center transition-colors hover:border-zinc-500 hover:bg-zinc-800/30 w-full"
    >
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#71717a" strokeWidth="1.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>
      <p className="text-sm font-semibold text-zinc-300">Upload {label}</p>
      <p className="text-xs text-zinc-500">Click or drag files here · {types}</p>
    </button>
  );
}

/* ── Module-level shared helpers for CreatePatientForm ── */
function fmtSize(n: number) {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}

function SectionHeader({ num, title }: { num: number; title: string }) {
  return (
    <div className="npSectionHeader">
      <span className="npSectionNum">{num}</span>
      <span className="npSectionTitle">{title}</span>
      <span className="npSectionLine" />
    </div>
  );
}

function FloatingField({ label, type = "text", value, onChange, placeholder = "", required = false, min, icon: Icon, children }: { label: string; type?: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; min?: string; icon?: React.ComponentType<{ size?: number }>; children?: React.ReactNode }) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      {children || <input type={type} value={value} required={required} placeholder={placeholder || " "} min={min} onChange={(e) => onChange(e.target.value)} />}
      <span className="npLabel">{label}{required ? " *" : ""}</span>
      {Icon && <span className="npIcon"><Icon size={16} /></span>}
      <span className="npCheck"><CheckCircle size={14} /></span>
    </div>
  );
}

function FloatingSelect({ label, value, onChange, options, icon: Icon }: { label: string; value: string; onChange: (v: string) => void; options: string[]; icon?: React.ComponentType<{ size?: number }> }) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <select value={value} required onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled></option>
        {options.map(o => (<option key={o} value={o.toLowerCase()}>{o}</option>))}
      </select>
      <span className="npLabel">{label}</span>
      {Icon && <span className="npIcon"><Icon size={16} /></span>}
      <span className="npCheck"><CheckCircle size={14} /></span>
      <span className="npChevron">▼</span>
    </div>
  );
}

function FloatingTextarea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={5} />
      <span className="npLabel">{label}</span>
    </div>
  );
}

function UploadZone({ label, types, onClick }: { label: string; types: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="npDrop">
      <FileUp size={28} strokeWidth={1.2} style={{ color: "#555", marginBottom: "0.75rem" }} />
      <p className="npDropLabel">Upload {label}</p>
      <p className="npDropMeta">Click to browse · {types}</p>
      <div className="npDropBadges">
        {types.split(",").map(t => (<span key={t} className="npDropBadge">{t.trim()}</span>))}
      </div>
    </button>
  );
}

function FileListBox({ list, onRemove }: { list: File[]; onRemove: (idx: number) => void }) {
  if (!list.length) return null;
  return (
    <div className="npFileList">
      {list.map((f, i) => (
        <div key={f.name + i} className="npFileItem">
          <div className="npFileIcon"><FileText size={14} /></div>
          <div className="npFileInfo">
            <p className="npFileName">{f.name}</p>
            <p className="npFileSize">{fmtSize(f.size)}</p>
          </div>
          <button type="button" onClick={() => onRemove(i)} className="npFileRemove"><X size={14} /></button>
        </div>
      ))}
    </div>
  );
}

function ProgressBar({ completion }: { completion: number }) {
  return (
    <div className="npProgressWrap">
      <div className="npProgressTrack"><div className="npProgressFill" style={{ width: completion + "%" }} /></div>
      <span className={`npProgressLabel ${completion >= 50 ? "active" : ""}`}>{completion}%</span>
    </div>
  );
}

function Stepper({ activeStep, steps, stepIcons, onStepClick }: { activeStep: number; steps: string[]; stepIcons: React.ComponentType<{ size?: number }>[]; onStepClick: (i: number) => void }) {
  return (
    <div className="npStepper">
      {steps.map((s, i) => {
        const done = i < activeStep;
        const active = i === activeStep;
        const Icon = stepIcons[i];
        return (
          <button key={s} type="button" onClick={() => onStepClick(i)} className={`npStepperItem ${done ? "done" : ""} ${active ? "active" : ""}`}>
            <div className="npStepperDot">{done ? <CheckCircle size={13} /> : active ? <Icon size={13} /> : <span>{i + 1}</span>}</div>
            <span className="npStepperLabel">{s}</span>
          </button>
        );
      })}
    </div>
  );
}

function NavButtons({ steps, back, next, onGo }: { steps: string[]; back?: number; next?: number; onGo: (i: number) => void }) {
  return (
    <div className="mt-8 flex justify-between items-center">
      {back !== undefined ? (
        <button onClick={() => onGo(back)} className="npBtnSecondary inline-flex h-11 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.05)] bg-transparent px-6 text-xs font-medium text-[#888]">
          <ArrowLeft size={14} className="mr-1.5" /> Back
        </button>
      ) : (<div />)}
      {next !== undefined && (
        <button onClick={() => onGo(next)} className="npBtnPrimary inline-flex h-11 items-center justify-center rounded-xl px-7 text-xs font-bold text-[#0a0a0a]" style={{ background: "#c4a882" }}>
          {steps[next] ?? "Next"} <ChevronRight size={14} className="ml-1" />
        </button>
      )}
    </div>
  );
}

const bloodOpts = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function CreatePatientForm({ router }: { router: ReturnType<typeof useRouter> }) {
  const DRAFT_KEY = "gida_new_draft_v9";
  type Bucket = "dicom" | "reports" | "protocol" | "genetics";
  const STEPS = ["Identity","Radiology","Laboratory","Surgery","Genetics","Review"];
  const STEP_ICONS = [User, ScanLine, FlaskConical, Scissors, Dna, CheckCircle];

  const [form, setForm] = useState({
    fullName:"",age:"",gender:"",bloodType:"",
    contactWhatsApp:"",contactEmail:"",
    radiologySummary:"",reportsSummary:"",protocolSummary:"",geneticsSummary:"",
  });
  const [files, setFiles] = useState<Record<Bucket, File[]>>({
    dicom:[],reports:[],protocol:[],genetics:[],
  });
  const [activeStep, setActiveStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const fileInputs = useRef<Record<Bucket, HTMLInputElement|null>>({
    dicom:null,reports:null,protocol:null,genetics:null,
  });

  useEffect(()=>{
    try{const raw=localStorage.getItem(DRAFT_KEY);if(raw)setForm(p=>({...p,...JSON.parse(raw)}));}catch{}
  },[]);
  useEffect(()=>{
    const t=setTimeout(()=>localStorage.setItem(DRAFT_KEY,JSON.stringify(form)),800);
    return()=>clearTimeout(t);
  },[form]);

  const update=(k:keyof typeof form,v:string)=>setForm(p=>({...p,[k]:v}));
  const addFile=(bucket:Bucket,incoming:FileList|null)=>{
    if(!incoming)return;
    const arr=Array.from(incoming);
    setFiles(prev=>({...prev,[bucket]:arr.slice(0,1)}));
  };
  const removeFile=(bucket:Bucket,idx:number)=>setFiles(prev=>({...prev,[bucket]:prev[bucket].filter((_,i)=>i!==idx)}));
  const totalFiles=()=>Object.values(files).reduce((a,v)=>a+v.length,0);
  const completion=useMemo(()=>{
    let score=0,max=0;
    ["fullName","age","gender","bloodType","contactWhatsApp","contactEmail"].forEach(f=>{max++;if((form as Record<string,string>)[f])score++;});
    ["radiologySummary","reportsSummary","protocolSummary","geneticsSummary"].forEach(f=>{max+=2;const len=(form as Record<string,string>)[f].length;if(len>30)score+=2;else if(len>0)score+=1;});
    (Object.keys(files)as Bucket[]).forEach(k=>{const c=files[k].length;max+=2;if(c>=2)score+=2;else if(c===1)score+=1;});
    return Math.min(Math.round((score/max)*100),100);
  },[form,files]);
  const go=(i:number)=>{setActiveStep(i);window.scrollTo({top:0,behavior:"smooth"});};

  async function handleSubmit(){
    if(!form.fullName.trim()){setErr("Patient name is required.");go(0);return;}
    if(form.age!==""&&Number(form.age)<0){setErr("Age cannot be negative.");go(0);return;}
    setSaving(true);setErr("");
    try{
      const res=await doctorApi.createPatientWithFiles(
        {fullName:form.fullName,contactWhatsApp:form.contactWhatsApp||"",contactEmail:form.contactEmail||"",
         reportsSummary:form.reportsSummary,radiologySummary:form.radiologySummary,protocolSummary:form.protocolSummary,geneticsSummary:form.geneticsSummary,
         age:form.age!==""?form.age:undefined,gender:form.gender||undefined,bloodType:form.bloodType||undefined},
        {reportsFile:files.reports[0]||null,radiologyFile:null,
         protocolFile:files.protocol[0]||null,geneticsFile:files.genetics[0]||null,
         dicomSeriesFile:files.dicom[0]||null}
      );
      const id=String((res as Record<string,unknown>).id??"");
      if(!id)throw new Error("No patient ID returned");
      localStorage.removeItem(DRAFT_KEY);
      router.push("/dashboard/doctor/patient/"+id);
    }catch(e){
      setErr(e instanceof Error?e.message:"Failed to create case.");
      setSaving(false);
    }
  }

  return (
    <div className="newPatientShell flex min-h-screen items-start justify-center px-4 py-10 md:px-8 md:py-14">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="npHeader mb-8">
          <Link href="/dashboard/doctor" className="npBack mb-6 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-medium text-[#666]">
            <ArrowLeft size={12}/> Back to Console
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl" style={{background:"linear-gradient(135deg,#f0ece6 0%,#c9c3b8 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",backgroundClip:"text"}}>
            New Patient Case
          </h1>
          <p className="mt-1.5 text-sm text-[#666]">Complete a comprehensive clinical record with documents, imaging and summaries.</p>
        </div>

        <div className="npCard">
          {/* Progress */}
          <ProgressBar completion={completion} />
          <Stepper activeStep={activeStep} steps={STEPS} stepIcons={STEP_ICONS} onStepClick={go} />

          {err&&<div className="npError mb-6 rounded-xl border border-red-500/10 bg-red-500/5 p-4 text-sm text-red-400 flex items-start gap-2">
            <Activity size={16} className="mt-0.5 shrink-0"/><span>{err}</span>
          </div>}

          <div className="npTabContent">
            {activeStep===0&&(
              <div className="space-y-5">
                <SectionHeader num={1} title="Patient Identity" />
                <FloatingField label="Full Name" value={form.fullName} onChange={v=>update("fullName",v)} placeholder="Patient full name" required icon={User} />
                <div className="grid gap-5 sm:grid-cols-2">
                  <FloatingField label="Age" type="number" min="0" value={form.age} onChange={v=>update("age",Number(v)<0?"0":v)} placeholder="Years" icon={Activity} />
                  <FloatingSelect label="Gender" value={form.gender} onChange={v=>update("gender",v)} options={["Male","Female","Other"]} icon={User} />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <FloatingSelect label="Blood Type" value={form.bloodType} onChange={v=>update("bloodType",v)} options={bloodOpts} icon={HeartPulse} />
                  <FloatingField label="WhatsApp" type="tel" value={form.contactWhatsApp} onChange={v=>update("contactWhatsApp",v)} placeholder="+1 234 567 890" icon={Phone} />
                </div>
                <FloatingField label="Email Address" type="email" value={form.contactEmail} onChange={v=>update("contactEmail",v)} placeholder="patient@email.com" icon={Mail} />
                <NavButtons steps={STEPS} back={undefined} next={1} onGo={go} />
              </div>
            )}

            {activeStep===1&&(
              <div className="space-y-5">
                <SectionHeader num={2} title="Radiology & Imaging" />
                <FloatingTextarea label="Radiology Summary" value={form.radiologySummary} onChange={v=>update("radiologySummary",v)} placeholder="CT, MRI, PET-CT, ultrasound findings, lesion size, location, vascular involvement..." />
                <p className="npCharCount">{form.radiologySummary.length} characters · Include all imaging findings</p>
                <div>
                  <p className="npSectionLabel mb-3">DICOM Series Archive</p>
                  <input ref={el=>{fileInputs.current.dicom=el;}} type="file" className="hidden" onChange={e=>{addFile("dicom",e.target.files);e.target.value="";}} />
                  <UploadZone label="DICOM" types=".zip, .tar.gz" onClick={()=>fileInputs.current.dicom?.click()} />
                  <FileListBox list={files.dicom} onRemove={(i) => removeFile("dicom", i)} />
                </div>
                <NavButtons steps={STEPS} back={0} next={2} onGo={go} />
              </div>
            )}

            {activeStep===2&&(
              <div className="space-y-5">
                <SectionHeader num={3} title="Laboratory & Pathology" />
                <FloatingTextarea label="Lab & Pathology Summary" value={form.reportsSummary} onChange={v=>update("reportsSummary",v)} placeholder="Blood work, tumor markers, histology, pathology results..." />
                <p className="npCharCount">{form.reportsSummary.length} characters · Include all lab findings</p>
                <div>
                  <p className="npSectionLabel mb-3">Lab & Pathology Reports</p>
                  <input ref={el=>{fileInputs.current.reports=el;}} type="file" className="hidden" onChange={e=>{addFile("reports",e.target.files);e.target.value="";}} />
                  <UploadZone label="Reports" types=".pdf, .csv, .xlsx, .jpg, .png" onClick={()=>fileInputs.current.reports?.click()} />
                  <FileListBox list={files.reports} onRemove={(i) => removeFile("reports", i)} />
                </div>
                <NavButtons steps={STEPS} back={1} next={3} onGo={go} />
              </div>
            )}

            {activeStep===3&&(
              <div className="space-y-5">
                <SectionHeader num={4} title="Surgery & Treatment" />
                <FloatingTextarea label="Treatment Summary" value={form.protocolSummary} onChange={v=>update("protocolSummary",v)} placeholder="Prior surgeries, chemotherapy, immunotherapy, radiation, responses..." />
                <p className="npCharCount">{form.protocolSummary.length} characters · Include treatment history</p>
                <div>
                  <p className="npSectionLabel mb-3">Surgical & Treatment Reports</p>
                  <input ref={el=>{fileInputs.current.protocol=el;}} type="file" className="hidden" onChange={e=>{addFile("protocol",e.target.files);e.target.value="";}} />
                  <UploadZone label="Reports" types=".pdf, .doc, .docx, .xlsx" onClick={()=>fileInputs.current.protocol?.click()} />
                  <FileListBox list={files.protocol} onRemove={(i) => removeFile("protocol", i)} />
                </div>
                <NavButtons steps={STEPS} back={2} next={4} onGo={go} />
              </div>
            )}

            {activeStep===4&&(
              <div className="space-y-5">
                <SectionHeader num={5} title="Genetics & Family History" />
                <FloatingTextarea label="Genetics Summary" value={form.geneticsSummary} onChange={v=>update("geneticsSummary",v)} placeholder="Family cancer history, genetic mutations, biomarkers, hereditary risks..." />
                <p className="npCharCount">{form.geneticsSummary.length} characters · Include genetic findings</p>
                <div>
                  <p className="npSectionLabel mb-3">Genetic Test Results</p>
                  <input ref={el=>{fileInputs.current.genetics=el;}} type="file" className="hidden" onChange={e=>{addFile("genetics",e.target.files);e.target.value="";}} />
                  <UploadZone label="Genetic Tests" types=".pdf, .csv, .vcf, .txt" onClick={()=>fileInputs.current.genetics?.click()} />
                  <FileListBox list={files.genetics} onRemove={(i) => removeFile("genetics", i)} />
                </div>
                <NavButtons steps={STEPS} back={3} next={5} onGo={go} />
              </div>
            )}

            {activeStep===5&&(
              <div className="space-y-5">
                <SectionHeader num={6} title="Review & Create" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="npRevCard">
                    <p className="npRevTag">Patient</p>
                    <p className="npRevValue">{form.fullName||<span className="npEmpty">No name provided</span>}</p>
                    <p className="npRevSub">{form.age?form.age+" years":""}{form.age&&form.gender?" · ":""}{form.gender?form.gender.charAt(0).toUpperCase()+form.gender.slice(1):""}{form.bloodType?" · "+form.bloodType:""}</p>
                  </div>
                  <div className="npRevCard">
                    <p className="npRevTag">Contact</p>
                    {form.contactWhatsApp||form.contactEmail?(
                      <>
                        {form.contactWhatsApp&&<p className="npRevValue">{form.contactWhatsApp}</p>}
                        {form.contactEmail&&<p className="npRevSub">{form.contactEmail}</p>}
                      </>
                    ):(<p className="npRevSub npEmpty">No contact info</p>)}
                  </div>
                </div>

                {[{t:"Radiology & Imaging",sum:form.radiologySummary,fc:files.dicom},{t:"Lab & Pathology",sum:form.reportsSummary,fc:files.reports},{t:"Surgery & Treatment",sum:form.protocolSummary,fc:files.protocol},{t:"Genetics",sum:form.geneticsSummary,fc:files.genetics}].map((sec,i)=>[
                  <div key={i} className="npRevCard">
                    <div className="flex items-center justify-between mb-2">
                      <p className="npRevTag">{sec.t}</p>
                      <span className={`text-[10px] font-bold ${sec.sum?"text-[#a8c5b8]":"text-[#444]"}`}>{sec.sum?"Summary filled":"No summary"}</span>
                    </div>
                    {sec.fc.length>0?(
                      <div className="npRevFiles">
                        {sec.fc.map((f,fi)=>[
                          <div key={fi} className="npRevFile">
                            <div className="npRevFileIcon"><FileText size={10}/></div>
                            <span className="npRevFileName">{f.name}</span>
                          </div>
                        ])}
                      </div>
                    ):(<p className="text-xs text-[#444] italic">No files uploaded</p>)}
                  </div>
                ])}

                <div className="npHero">
                  <div className="flex justify-center items-center gap-10">
                    <div className="text-center">
                      <p className="npHeroValue">{totalFiles()}</p>
                      <p className="npHeroLabel">Files</p>
                    </div>
                    <div className="npHeroDivider self-stretch"/>
                    <div className="text-center">
                      <p className="npHeroValue">{completion}%</p>
                      <p className="npHeroLabel">Complete</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-3 pt-2">
                  <button onClick={()=>go(4)} className="npBtnSecondary inline-flex h-11 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.05)] bg-transparent px-6 text-xs font-medium text-[#888]">
                    <ArrowLeft size={14} className="mr-1.5"/> Back
                  </button>
                  <div className="flex items-center gap-3">
                    <Link href="/dashboard/doctor" className="inline-flex h-11 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.05)] bg-transparent px-6 text-xs font-medium text-[#888]">
                      Cancel
                    </Link>
                    <button onClick={()=>void handleSubmit()} disabled={saving||!form.fullName.trim()} className="npBtnPrimary inline-flex h-11 items-center justify-center rounded-xl px-7 text-xs font-bold text-[#0a0a0a]" style={{background:"#c4a882"}}>
                      {saving?"Creating...":<>Create Case <ChevronRight size={14} className="ml-1"/></>}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
