"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { doctorApi } from "@/lib/doctor-api";
import {
  User, Phone, Mail, ScanLine, FlaskConical, Scissors, Dna,
  FileUp, X, ChevronRight, ArrowLeft, CheckCircle, Activity,
  FileText, HeartPulse, AlertCircle, CheckSquare, Loader2
} from "lucide-react";
import "../[publicId]/PatientDetailClient.css";

/* ── Types ── */
type Bucket = "dicom" | "reports" | "protocol" | "genetics";

interface FileEntry {
  file: File;
  name: string;
  size: string;
}

/* ── Constants ── */
const DRAFT_KEY = "gida_new_patient_draft";
const STEPS = ["Identity", "Radiology", "Laboratory", "Treatment", "Genetics", "Review"];
const STEP_ICONS = [User, ScanLine, FlaskConical, Scissors, Dna, CheckSquare];
const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const BUCKET_META: Record<Bucket, { label: string; types: string; accept: string }> = {
  dicom:    { label: "DICOM Archive",     types: ".zip, .tar.gz",                       accept: ".zip,.tar.gz" },
  reports:  { label: "Lab & Pathology",   types: ".pdf, .csv, .xlsx, .jpg, .png",       accept: ".pdf,.csv,.xlsx,.jpg,.jpeg,.png" },
  protocol: { label: "Treatment Reports", types: ".pdf, .doc, .docx, .xlsx",            accept: ".pdf,.doc,.docx,.xlsx" },
  genetics: { label: "Genetic Tests",     types: ".pdf, .csv, .vcf, .txt",               accept: ".pdf,.csv,.vcf,.txt" },
};

/* ── Helpers ── */
function fmtsize(n: number): string {
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}

function loadDraft(): Partial<typeof initialForm> {
  try { const raw = sessionStorage.getItem(DRAFT_KEY); return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}
function saveDraft(form: typeof initialForm) { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(form)); }
function clearDraft() { sessionStorage.removeItem(DRAFT_KEY); }

const initialForm = {
  fullName: "", age: "", gender: "", bloodType: "",
  contactWhatsApp: "", contactEmail: "",
  radiologySummary: "", reportsSummary: "", protocolSummary: "", geneticsSummary: "",
};

/* ── Page Component ── */
export default function NewPatientPage() {
  const router = useRouter();

  const [form, setForm] = useState(() => ({ ...initialForm, ...loadDraft() }));
  const [files, setFiles] = useState<Record<Bucket, FileEntry | null>>({ dicom: null, reports: null, protocol: null, genetics: null });
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState(false);

  /* auto-save draft */
  useEffect(() => { saveDraft(form); }, [form]);

  const handleChange = (k: keyof typeof form) => (v: string) => setForm(p => ({ ...p, [k]: v }));

  const addFile = (bucket: Bucket, f: File) => {
    setFiles(p => ({ ...p, [bucket]: { file: f, name: f.name, size: fmtsize(f.size) } }));
  };
  const removeFile = (bucket: Bucket) => setFiles(p => ({ ...p, [bucket]: null }));

  const completion = useMemo(() => {
    let score = 0, max = 0;
    const check = (v: string) => { max++; if (v.trim()) score++; };
    check(form.fullName);
    check(form.age);
    check(form.gender);
    check(form.bloodType);
    check(form.contactWhatsApp || form.contactEmail);
    const sum = (v: string) => { max += 2; if (v.trim().length > 40) score += 2; else if (v.trim().length > 0) score += 1; };
    sum(form.radiologySummary);
    sum(form.reportsSummary);
    sum(form.protocolSummary);
    sum(form.geneticsSummary);
    Object.values(files).forEach(e => { max += 2; if (e) score += 2; });
    return Math.min(Math.round((score / max) * 100), 100);
  }, [form, files]);

  const go = (i: number) => { setStep(i); setErr(""); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const validateStep = (s: number): string => {
    if (s === 0) {
      if (!form.fullName.trim()) return "Full name is required.";
      if (form.age && Number(form.age) < 0) return "Age cannot be negative.";
    }
    return "";
  };

  const handleNext = () => {
    const v = validateStep(step);
    if (v) { setErr(v); return; }
    if (step < STEPS.length - 1) go(step + 1);
  };

  async function handleSubmit() {
    const v = validateStep(0);
    if (v) { setErr(v); go(0); return; }
    setSaving(true); setErr("");
    try {
      const res = await doctorApi.createPatientWithFiles(
        {
          fullName: form.fullName.trim(),
          contactWhatsApp: form.contactWhatsApp.trim() || "",
          contactEmail: form.contactEmail.trim() || "",
          reportsSummary: form.reportsSummary.trim(),
          radiologySummary: form.radiologySummary.trim(),
          protocolSummary: form.protocolSummary.trim(),
          geneticsSummary: form.geneticsSummary.trim(),
          age: form.age || undefined,
          gender: form.gender || undefined,
          bloodType: form.bloodType || undefined,
        },
        {
          reportsFile: files.reports?.file || null,
          radiologyFile: null,
          protocolFile: files.protocol?.file || null,
          geneticsFile: files.genetics?.file || null,
          dicomSeriesFile: files.dicom?.file || null,
        }
      );
      const id = String((res as Record<string, unknown>).id ?? "");
      if (!id) throw new Error("No patient ID returned from server.");
      clearDraft();
      setSuccess(true);
      setTimeout(() => router.push(`/dashboard/doctor/patient/${id}`), 1200);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to create patient case.");
      setSaving(false);
    }
  }

  /* ── UI ── */
  return (
    <div className="newPatientShell flex min-h-screen items-start justify-center px-4 py-10 md:px-8 md:py-14">
      <div className="w-full max-w-3xl">

        {/* Header */}
        <div className="mb-8">
          <Link href="/dashboard/doctor" className="npBack mb-6 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-medium text-[#666]">
            <ArrowLeft size={12} /> Back to Console
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl" style={{background:"linear-gradient(135deg,#f0ece6 0%,#c9c3b8 100%)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",backgroundClip:"text"}}>
            New Patient Case — BUILD V2
          </h1>
          <p className="mt-1.5 text-sm text-[#666]">
            Complete a comprehensive clinical record with documents, imaging and summaries.
          </p>
        </div>

        {/* Card */}
        <div className="npCard">

          {success ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                <CheckCircle size={32} />
              </div>
              <h3 className="text-lg font-semibold text-[#e5e7eb]">Patient Created Successfully</h3>
              <p className="mt-2 text-sm text-[#888]">Redirecting to patient record…</p>
            </div>
          ) : (
            <>
              {/* Progress + Stepper */}
              <div className="mb-8">
                <div className="mb-6 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-[#c4a882] transition-all" style={{ width: `${completion}%` }} />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#666]" style={completion >= 50 ? { color: "#c9c3b8" } : {}}>
                    {completion}%
                  </span>
                </div>
                <Stepper active={step} onClick={go} />
              </div>

              {/* Error */}
              {err && (
                <div className="mb-6 flex items-start gap-2 rounded-xl border border-red-500/10 bg-red-500/5 p-4 text-sm text-red-400">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{err}</span>
                </div>
              )}

              {/* Step Content */}
              <div className="npTabContent">
                {step === 0 && (
                  <div className="space-y-5">
                    <SectionHeader num={1} title="Patient Identity" />
                    <Field label="Full Name" value={form.fullName} onChange={handleChange("fullName")} placeholder="Patient full name" required icon={User} />
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Age" type="number" min="0" value={form.age} onChange={handleChange("age")} placeholder="Years" icon={Activity} />
                      <Select label="Gender" value={form.gender} onChange={handleChange("gender")} options={["Male", "Female", "Other"]} icon={User} />
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Select label="Blood Type" value={form.bloodType} onChange={handleChange("bloodType")} options={BLOOD_TYPES} icon={HeartPulse} />
                      <Field label="WhatsApp" type="tel" value={form.contactWhatsApp} onChange={handleChange("contactWhatsApp")} placeholder="+1 234 567 890" icon={Phone} />
                    </div>
                    <Field label="Email Address" type="email" value={form.contactEmail} onChange={handleChange("contactEmail")} placeholder="patient@email.com" icon={Mail} />
                    <NavButtons onBack={undefined} onNext={handleNext} nextLabel={STEPS[1]} />
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-5">
                    <SectionHeader num={2} title="Radiology & Imaging" />
                    <TextArea label="Radiology Summary" value={form.radiologySummary} onChange={handleChange("radiologySummary")} placeholder="CT, MRI, PET-CT, ultrasound findings, lesion size, location, vascular involvement…" />
                    <p className="text-[11px] text-[#555]">{form.radiologySummary.length} characters</p>
                    <UploadOne bucket="dicom" files={files}onAdd={addFile} onRemove={removeFile} />
                    <NavButtons onBack={() => go(0)} onNext={handleNext} nextLabel={STEPS[2]} />
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <SectionHeader num={3} title="Laboratory & Pathology" />
                    <TextArea label="Lab & Pathology Summary" value={form.reportsSummary} onChange={handleChange("reportsSummary")} placeholder="Blood work, tumor markers, histology, pathology results…" />
                    <p className="text-[11px] text-[#555]">{form.reportsSummary.length} characters</p>
                    <UploadOne bucket="reports" files={files}onAdd={addFile} onRemove={removeFile} />
                    <NavButtons onBack={() => go(1)} onNext={handleNext} nextLabel={STEPS[3]} />
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <SectionHeader num={4} title="Surgery & Treatment" />
                    <TextArea label="Treatment Summary" value={form.protocolSummary} onChange={handleChange("protocolSummary")} placeholder="Prior surgeries, chemotherapy, immunotherapy, radiation, responses…" />
                    <p className="text-[11px] text-[#555]">{form.protocolSummary.length} characters</p>
                    <UploadOne bucket="protocol" files={files}onAdd={addFile} onRemove={removeFile} />
                    <NavButtons onBack={() => go(2)} onNext={handleNext} nextLabel={STEPS[4]} />
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-5">
                    <SectionHeader num={5} title="Genetics & Family History" />
                    <TextArea label="Genetics Summary" value={form.geneticsSummary} onChange={handleChange("geneticsSummary")} placeholder="Family cancer history, genetic mutations, biomarkers, hereditary risks…" />
                    <p className="text-[11px] text-[#555]">{form.geneticsSummary.length} characters</p>
                    <UploadOne bucket="genetics" files={files}onAdd={addFile} onRemove={removeFile} />
                    <NavButtons onBack={() => go(3)} onNext={handleNext} nextLabel={STEPS[5]} />
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-5">
                    <SectionHeader num={6} title="Review & Create" />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <RevCard tag="Patient" value={form.fullName || <span className="italic text-[#444]">No name</span>} sub={`${form.age ? form.age + " yrs" : ""}${form.age && form.gender ? " · " : ""}${form.gender ? form.gender.charAt(0).toUpperCase() + form.gender.slice(1) : ""}${form.bloodType ? " · " + form.bloodType : ""}`} />
                      <RevCard tag="Contact" value={form.contactWhatsApp || form.contactEmail || <span className="italic text-[#444]">No contact</span>} sub={form.contactWhatsApp && form.contactEmail ? form.contactEmail : ""} />
                    </div>

                    {([
                      { t: "Radiology & Imaging", sum: form.radiologySummary, b: "dicom" as Bucket },
                      { t: "Lab & Pathology", sum: form.reportsSummary, b: "reports" as Bucket },
                      { t: "Surgery & Treatment", sum: form.protocolSummary, b: "protocol" as Bucket },
                      { t: "Genetics", sum: form.geneticsSummary, b: "genetics" as Bucket },
                    ]).map((sec) => (
                      <div key={sec.b} className="npRevCard">
                        <div className="mb-2 flex items-center justify-between">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#555]">{sec.t}</p>
                          <span className={`text-[10px] font-bold ${sec.sum.trim() ? "text-emerald-400" : "text-[#444]"}`}>
                            {sec.sum.trim() ? "Summary filled" : "No summary"}
                          </span>
                        </div>
                        {files[sec.b] ? (
                          <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.01] px-3 py-2">
                            <FileText size={12} className="text-[#c4a882]" />
                            <span className="text-xs text-[#bbb]">{files[sec.b]?.name}</span>
                            <span className="ml-auto text-[10px] text-[#555]">{files[sec.b]?.size}</span>
                          </div>
                        ) : (
                          <p className="text-xs italic text-[#444]">No files uploaded</p>
                        )}
                      </div>
                    ))}

                    <div className="rounded-2xl border border-white/5 p-6 text-center" style={{ background: "radial-gradient(ellipse 70% 50% at 50% 0%,rgba(196,168,130,0.04) 0%,transparent 60%),rgba(255,255,255,0.005)" }}>
                      <div className="flex justify-center items-center gap-10">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-[#c9c3b8]">{Object.values(files).filter(Boolean).length}</p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#555] mt-1">Files</p>
                        </div>
                        <div className="w-px self-stretch bg-white/5" />
                        <div className="text-center">
                          <p className="text-2xl font-bold text-[#c9c3b8]">{completion}%</p>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#555] mt-1">Complete</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row justify-between items-center gap-3 pt-2">
                      <button onClick={() => go(4)} className="npBtnSecondary inline-flex h-11 items-center justify-center rounded-xl border border-white/5 bg-transparent px-6 text-xs font-medium text-[#888]">
                        <ArrowLeft size={14} className="mr-1.5" /> Back
                      </button>
                      <div className="flex items-center gap-3">
                        <Link href="/dashboard/doctor" className="inline-flex h-11 items-center justify-center rounded-xl border border-white/5 bg-transparent px-6 text-xs font-medium text-[#888]">
                          Cancel
                        </Link>
                        <button onClick={() => void handleSubmit()} disabled={saving || !form.fullName.trim()} className="npBtnPrimary inline-flex h-11 items-center justify-center rounded-xl px-7 text-xs font-bold text-[#0a0a0a]" style={{ background: "#c4a882" }}>
                          {saving ? <><Loader2 size={14} className="mr-2 animate-spin" /> Creating…</> : <>Create Case <ChevronRight size={14} className="ml-1" /></>}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Sub-components ── */

function Stepper({ active, onClick }: { active: number; onClick: (i: number) => void }) {
  return (
    <div className="flex items-start gap-0 mb-0">
      {STEPS.map((label, i) => {
        const done = i < active;
        const cur = i === active;
        const Icon = STEP_ICONS[i];
        return (
          <button key={label} type="button" onClick={() => onClick(i)} className={`npStepperItem ${done ? "done" : ""} ${cur ? "active" : ""}`}>
            <div className="npStepperDot">{done ? <CheckCircle size={13} /> : cur ? <Icon size={13} /> : <span>{i + 1}</span>}</div>
            <span className="npStepperLabel">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

function SectionHeader({ num, title }: { num: number; title: string }) {
  return (
    <div className="flex items-center gap-3.5 mb-7">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl border text-[13px] font-bold" style={{ background: "rgba(196,168,130,0.08)", color: "#c4a882", borderColor: "rgba(196,168,130,0.15)" }}>{num}</span>
      <span className="text-[13px] font-semibold uppercase tracking-wider" style={{ color: "#c9c3b8" }}>{title}</span>
      <span className="flex-1 h-px bg-white/5" />
    </div>
  );
}

type IconComp = React.ComponentType<{ size?: number }>;

function Field({ label, type = "text", value, onChange, placeholder = "", required = false, min, icon: Icon }: {
  label: string; type?: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean; min?: string; icon?: IconComp;
}) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <input type={type} value={value} required={required} placeholder={placeholder || " "} min={min} onChange={e => onChange(e.target.value)} />
      <span className="npLabel">{label}{required ? " *" : ""}</span>
      {Icon && <span className="npIcon"><Icon size={16} /></span>}
      <span className="npCheck"><CheckCircle size={14} /></span>
    </div>
  );
}

function Select({ label, value, onChange, options, icon: Icon }: {
  label: string; value: string; onChange: (v: string) => void; options: string[]; icon?: IconComp;
}) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <select value={value} required onChange={e => onChange(e.target.value)}>
        <option value="" disabled></option>
        {options.map((o) => <option key={o} value={o.toLowerCase()}>{o}</option>)}
      </select>
      <span className="npLabel">{label}</span>
      {Icon && <span className="npIcon"><Icon size={16} /></span>}
      <span className="npCheck"><CheckCircle size={14} /></span>
      <span className="npChevron">▼</span>
    </div>
  );
}

function TextArea({ label, value, onChange, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <div className={`npField ${value ? "filled" : ""}`}>
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={5} />
      <span className="npLabel">{label}</span>
    </div>
  );
}

function UploadOne({ bucket, files, onAdd, onRemove }: {
  bucket: Bucket; files: Record<Bucket, FileEntry | null>;
  onAdd: (b: Bucket, f: File) => void; onRemove: (b: Bucket) => void;
}) {
  const meta = BUCKET_META[bucket];
  const entry = files[bucket];

  return (
    <div>
      <p className="mb-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: "#c4a882" }}>{meta.label}</p>
      <p className="mb-3 text-[10px] text-[#555]">Supported: {meta.types}</p>

      {/* Uploaded state */}
      {entry ? (
        <div className="npFileItem"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.875rem 1rem",
            borderRadius: "0.875rem",
            border: "1.5px solid rgba(196,168,130,0.4)",
            background: "rgba(196,168,130,0.1)",
            marginBottom: "0.75rem"
          }}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: "rgba(196,168,130,0.2)", border: "1px solid rgba(196,168,130,0.3)" }}>
            <FileText size={16} className="text-[#c4a882]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[#e5e7eb] truncate">{entry.name}</p>
            <p className="text-[11px] text-[#c4a882]">{entry.size}</p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(bucket)}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#888] hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <NativeUploadZone accept={meta.accept} label={meta.label} onFile={f => onAdd(bucket, f)} />
      )}
    </div>
  );
}

/* ── Imperative DOM upload zone — completely outside React synthetic events ── */
function NativeUploadZone({ accept, label, onFile }: {
  accept: string; label: string; onFile: (f: File) => void;
}) {
  const zoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const zone = zoneRef.current;
    if (!zone) return;

    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = accept;
    inp.style.cssText = "position:fixed;left:-9999px;top:-9999px;opacity:0;pointer-events:none;";
    document.body.appendChild(inp);

    const onChange = (e: Event) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (f) {
        onFile(f);
        (e.target as HTMLInputElement).value = "";
      }
    };
    inp.addEventListener("change", onChange);

    const onZoneClick = () => inp.click();
    zone.addEventListener("click", onZoneClick);

    return () => {
      inp.removeEventListener("change", onChange);
      zone.removeEventListener("click", onZoneClick);
      document.body.removeChild(inp);
    };
  }, [accept, onFile]);

  return (
    <div ref={zoneRef} className="npDrop w-full" style={{ cursor: "pointer", minHeight: "120px" }}>
      <div className="flex flex-col items-center justify-center h-full py-4">
        <FileUp size={28} strokeWidth={1.2} className="mb-3" style={{ color: "#555" }} />
        <p className="text-sm font-medium" style={{ color: "#c9c3b8" }}>Upload {label}</p>
        <p className="text-xs mt-1" style={{ color: "#555" }}>Click to browse</p>
      </div>
    </div>
  );
}

function RevCard({ tag, value, sub }: { tag: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="npRevCard">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#555] mb-2">{tag}</p>
      <p className="text-sm font-medium text-[#f0ece6]">{value}</p>
      {sub && <p className="text-xs text-[#666] mt-1">{sub}</p>}
    </div>
  );
}

function NavButtons({ onBack, onNext, nextLabel }: { onBack?: () => void; onNext: () => void; nextLabel: string }) {
  return (
    <div className="mt-8 flex justify-between items-center">
      {onBack ? (
        <button onClick={onBack} className="npBtnSecondary inline-flex h-11 items-center justify-center rounded-xl border border-white/5 bg-transparent px-6 text-xs font-medium text-[#888]">
          <ArrowLeft size={14} className="mr-1.5" /> Back
        </button>
      ) : <div />}
      <button onClick={onNext} className="npBtnPrimary inline-flex h-11 items-center justify-center rounded-xl px-7 text-xs font-bold text-[#0a0a0a]" style={{ background: "#c4a882" }}>
        {nextLabel} <ChevronRight size={14} className="ml-1" />
      </button>
    </div>
  );
}
