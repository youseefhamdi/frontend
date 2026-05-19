"use client";

import { useState } from "react";
import FileUploadZone from "./FileUploadZone";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, UserIcon } from "./icons";

export type AddPatientForm = {
  fullName: string; age: string; gender: string; bloodType: string;
  reportsSummary: string; radiologySummary: string; protocolSummary: string; geneticsSummary: string;
  contactWhatsApp: string; contactEmail: string;
};

export type AddPatientFiles = {
  reports: File | null; radiology: File | null; protocol: File | null; genetics: File | null; dicomSeries: File | null;
};

export default function AddPatientPanel({
  step, setStep,
  form, setForm,
  files, setFiles,
  error, setError,
  isCreating, submit,
}: {
  step: number; setStep: React.Dispatch<React.SetStateAction<number>>;
  form: AddPatientForm; setForm: React.Dispatch<React.SetStateAction<AddPatientForm>>;
  files: AddPatientFiles; setFiles: React.Dispatch<React.SetStateAction<AddPatientFiles>>;
  error: string; setError: React.Dispatch<React.SetStateAction<string>>;
  isCreating: boolean; submit: () => Promise<void>;
}) {
  const steps = [
    { num: 1, label: "Identity", icon: "user" },
    { num: 2, label: "Reports", icon: "file" },
    { num: 3, label: "Imaging", icon: "image" },
    { num: 4, label: "DICOM", icon: "cube" },
    { num: 5, label: "Clinical", icon: "dna" },
    { num: 6, label: "Contacts", icon: "mail" },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="space-y-6 p-5 md:p-6">

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight text-[#e8e4df]">New Patient</h2>
            <p className="mt-0.5 text-[13px] text-zinc-600">Clinical intake form — {steps.length} steps</p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.02] shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]">
            <UserIcon size={18} className="text-[#c4a882]" />
          </div>
        </div>

        {/* ── Premium Stepper ── */}
        <div className="relative rounded-[16px] border border-white/[0.04] bg-gradient-to-b from-[#0c0c0c] to-[#060606] p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.03)]">
          <div className="flex items-center justify-between overflow-x-auto">
            {steps.map((s, i, arr) => {
              const isDone = step > s.num;
              const isActive = step === s.num;
              return (
                <div key={s.num} className="flex flex-1 items-center">
                  <div className="flex flex-col items-center gap-1.5 px-1">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-bold transition-all duration-300 ${
                      isDone
                        ? "bg-emerald-400 text-black shadow-[0_0_12px_rgba(52,211,153,0.3)]"
                        : isActive
                        ? "bg-gradient-to-br from-[#c4a882] to-[#b8956f] text-black shadow-[0_0_16px_rgba(196,168,130,0.3)]"
                        : "border border-white/[0.08] bg-[#0a0a0a] text-zinc-600"
                    }`}>
                      {isDone ? <CheckIcon size={14} /> : s.num}
                    </div>
                    <span className={`text-[9px] font-semibold uppercase tracking-[0.1em] transition-colors ${isActive ? "text-[#c4a882]" : isDone ? "text-emerald-400" : "text-zinc-600"}`}>
                      {s.label}
                    </span>
                  </div>
                  {i < arr.length - 1 && (
                    <div className={`mx-1 h-[2px] flex-1 rounded-full transition-all duration-500 ${step > s.num ? "bg-emerald-400/30" : "bg-white/[0.04]"}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Alerts */}
        {isCreating && (
          <div className="flex items-center gap-3 rounded-[14px] border border-sky-400/15 bg-sky-400/[0.05] px-4 py-3 text-[13px] text-sky-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]" role="status">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-sky-400/20 border-t-sky-400" />
            Processing documents and saving the case...
          </div>
        )}
        {error && (
          <div className="rounded-[14px] border border-rose-400/15 bg-rose-400/[0.05] px-4 py-3 text-[13px] text-rose-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
            {error}
          </div>
        )}

        {/* ── Form Card ── */}
        <div className="rounded-[20px] border border-white/[0.04] bg-gradient-to-b from-[#0a0a0a] to-[#050505] p-5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
          {step === 1 && (
            <div className="space-y-5">
              <h4 className="text-[13px] font-semibold text-zinc-300">Patient Identity</h4>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label="Full legal name" required>
                  <input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} placeholder="e.g. Ahmed Hassan" className="input-premium" />
                </Field>
                <Field label="Age (years)">
                  <input type="number" min={0} max={130} value={form.age} onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))} placeholder="e.g. 42" className="input-premium" />
                </Field>
                <Field label="Gender">
                  <select value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))} className="input-premium">
                    <option value="">Select gender</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                    <option value="unknown">Prefer not to say</option>
                  </select>
                </Field>
                <Field label="Blood type">
                  <select value={form.bloodType} onChange={(e) => setForm((f) => ({ ...f, bloodType: e.target.value }))} className="input-premium">
                    <option value="">Select type</option>
                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h4 className="text-[13px] font-semibold text-zinc-300">Medical Reports & Labs</h4>
              <Field label="Typed summary">
                <textarea value={form.reportsSummary} onChange={(e) => setForm((f) => ({ ...f, reportsSummary: e.target.value }))} placeholder="Summarize lab results, vitals, and general medical reports..." className="input-premium" rows={5} />
              </Field>
              <FileUploadZone label="Upload reports file" hint="PDF or plain text — parsed server-side" accept=".pdf,.txt,text/plain,application/pdf" file={files.reports} onChange={(file) => setFiles((prev) => ({ ...prev, reports: file }))} />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h4 className="text-[13px] font-semibold text-zinc-300">Imaging & Radiology</h4>
              <Field label="Imaging narrative">
                <textarea value={form.radiologySummary} onChange={(e) => setForm((f) => ({ ...f, radiologySummary: e.target.value }))} placeholder="Describe CT, MRI, X-ray, or other imaging findings..." className="input-premium" rows={6} />
              </Field>
              <FileUploadZone label="Upload imaging report (PDF)" hint="Radiology report or plain text" accept=".pdf,.txt,text/plain,application/pdf" file={files.radiology} onChange={(file) => setFiles((prev) => ({ ...prev, radiology: file }))} />
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <h4 className="text-[13px] font-semibold text-zinc-300">DICOM Series Upload</h4>
              <p className="text-[12px] leading-relaxed text-zinc-600">Upload a ZIP or TAR.GZ archive containing the DICOM .dcm files from the CT scanner.</p>
              <FileUploadZone label="Upload DICOM series archive" hint=".zip or .tar.gz containing .dcm files" accept=".zip,.tar.gz,application/zip,application/gzip" file={files.dicomSeries} onChange={(file) => setFiles((prev) => ({ ...prev, dicomSeries: file }))} />
              {files.dicomSeries && (
                <div className="rounded-[10px] border border-emerald-400/15 bg-emerald-400/[0.05] px-3 py-2 text-[12px] text-emerald-400">
                  {files.dicomSeries.name} — ready for upload
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <h4 className="text-[13px] font-semibold text-zinc-300">Treatment & Genetics</h4>
              <Field label="Previous protocols">
                <textarea value={form.protocolSummary} onChange={(e) => setForm((f) => ({ ...f, protocolSummary: e.target.value }))} placeholder="Chemotherapy cycles, radiation doses, surgery history..." className="input-premium" rows={4} />
              </Field>
              <FileUploadZone label="Upload protocol document" hint="Optional" accept=".pdf,.txt,text/plain,application/pdf" file={files.protocol} onChange={(file) => setFiles((prev) => ({ ...prev, protocol: file }))} />
              <Field label="Genetics / family history">
                <textarea value={form.geneticsSummary} onChange={(e) => setForm((f) => ({ ...f, geneticsSummary: e.target.value }))} placeholder="Genetic markers, hereditary conditions, family cancer history..." className="input-premium" rows={4} />
              </Field>
              <FileUploadZone label="Upload genetics document" hint="Optional" accept=".pdf,.txt,text/plain,application/pdf" file={files.genetics} onChange={(file) => setFiles((prev) => ({ ...prev, genetics: file }))} />
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <h4 className="text-[13px] font-semibold text-zinc-300">Review & Portal Contact</h4>
              <div className="space-y-3 rounded-[14px] border border-white/[0.04] bg-gradient-to-b from-[#0a0a0a] to-[#050505] p-4 shadow-[inset_0_1px_1px_rgba(255,255,255,0.02)]">
                <ReviewSection title="Identity" rows={[
                  ["Name", form.fullName.trim() || "—"],
                  ["Age", form.age || "—"],
                  ["Gender", form.gender || "—"],
                  ["Blood", form.bloodType || "—"],
                ]} />
                <ReviewSection title="Documents" rows={[
                  ["Reports", files.reports ? files.reports.name : (form.reportsSummary.trim() ? "Typed" : "—")],
                  ["Imaging", files.radiology ? files.radiology.name : (form.radiologySummary.trim() ? "Typed" : "—")],
                  ["DICOM", files.dicomSeries ? files.dicomSeries.name : "—"],
                  ["Protocol", files.protocol ? files.protocol.name : (form.protocolSummary.trim() ? "Typed" : "—")],
                  ["Genetics", files.genetics ? files.genetics.name : (form.geneticsSummary.trim() ? "Typed" : "—")],
                ]} />
              </div>
              <p className="text-[11px] text-zinc-600">At least one contact channel is required for portal credentials.</p>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label="WhatsApp" required>
                  <input value={form.contactWhatsApp} onChange={(e) => setForm((f) => ({ ...f, contactWhatsApp: e.target.value }))} placeholder="+20 1XX XXXX XXX" className="input-premium" />
                </Field>
                <Field label="Email" required>
                  <input type="email" value={form.contactEmail} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} placeholder="patient@example.com" className="input-premium" />
                </Field>
              </div>
            </div>
          )}
        </div>

        {/* ── Navigation ── */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2 text-[11px] font-medium text-zinc-400 transition-all duration-200 hover:bg-white/[0.05] hover:text-zinc-200 disabled:opacity-30"
            onClick={() => { setError(""); setStep((s) => Math.max(1, s - 1)); }}
            disabled={isCreating || step === 1}
          >
            <ArrowLeftIcon size={14} /> Back
          </button>
          {step < 6 ? (
            <button
              type="button"
              className="group inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#c4a882] to-[#b8956f] px-4 py-2 text-[11px] font-semibold text-[#0a0a0a] shadow-[0_4px_16px_rgba(196,168,130,0.25)] transition-all duration-300 hover:shadow-[0_6px_24px_rgba(196,168,130,0.35)] active:scale-[0.96] disabled:opacity-40"
              onClick={() => { setError(""); setStep((s) => s + 1); }}
              disabled={isCreating}
            >
              Next step <ArrowRightIcon size={14} />
            </button>
          ) : (
            <button
              type="button"
              className="group inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#c4a882] to-[#b8956f] px-4 py-2 text-[11px] font-semibold text-[#0a0a0a] shadow-[0_4px_16px_rgba(196,168,130,0.25)] transition-all duration-300 hover:shadow-[0_6px_24px_rgba(196,168,130,0.35)] active:scale-[0.96] disabled:opacity-40"
              onClick={() => void submit()}
              disabled={isCreating}
            >
              {isCreating ? (
                <><span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/20 border-t-black" /> Creating patient...</>
              ) : (
                <><CheckIcon size={14} /> Create patient</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Subcomponents ── */

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
        {label} {required && <span className="text-rose-400">*</span>}
      </label>
      {children}
    </div>
  );
}

function ReviewSection({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">{title}</span>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {rows.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-2.5">
            <span className="block text-[10px] text-zinc-700">{k}</span>
            <span className="block truncate text-[12px] font-medium text-zinc-300">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
