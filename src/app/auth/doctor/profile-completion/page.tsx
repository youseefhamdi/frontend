"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { getDoctorApiBase } from "@/lib/api-base";

const REQUIRED_FIELDS = [
  "fullName",
  "phone",
  "hospital",
  "specialty",
  "licenseNumber",
  "country",
  "city",
  "yearsOfExperience",
] as const;

type FieldErrors = Partial<
  Record<(typeof REQUIRED_FIELDS)[number] | "root" | "photoUrl", string>
>;

export default function DoctorProfileCompletionPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [completedCount, setCompletedCount] = useState(0);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    photoUrl: "",
    hospital: "",
    specialty: "",
    licenseNumber: "",
    yearsOfExperience: "",
    country: "",
    city: "",
    bio: "",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const apiBase = useMemo(() => getDoctorApiBase(), []);

  // Auth guard + preload profile
  useEffect(() => {
    setMounted(true);
    const token = localStorage.getItem("accessToken");
    if (!token) {
      router.replace("/auth/doctor/login");
      return;
    }

    async function loadProfile() {
      try {
        const res = await fetch(`${apiBase}/auth/doctor/profile/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          localStorage.removeItem("accessToken");
          router.replace("/auth/doctor/login");
          return;
        }
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        setForm((prev) => ({
          ...prev,
          fullName: data.fullName || "",
          email: data.email || "",
          phone: data.phone || "",
          photoUrl: data.photoUrl || "",
          hospital: data.hospital || "",
          specialty: data.specialty || "",
          licenseNumber: data.licenseNumber || "",
          yearsOfExperience: data.yearsOfExperience != null ? String(data.yearsOfExperience) : "",
          country: data.country || "",
          city: data.city || "",
          bio: data.bio || "",
        }));
        if (data.photoUrl) setPhotoPreview(data.photoUrl);
      } catch {
        // ignore preload errors — user can still fill manually
      }
    }

    loadProfile();
  }, [apiBase, router]);

  // Update completion progress
  useEffect(() => {
    let count = 0;
    if (form.fullName.trim()) count++;
    if (form.phone.trim()) count++;
    if (form.hospital.trim()) count++;
    if (form.specialty.trim()) count++;
    if (form.licenseNumber.trim()) count++;
    if (form.country.trim()) count++;
    if (form.city.trim()) count++;
    if (form.yearsOfExperience.trim()) count++;
    setCompletedCount(count);
  }, [form]);

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key as keyof FieldErrors]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof FieldErrors];
        return next;
      });
    }
  }

  function validate(): boolean {
    const next: FieldErrors = {};
    if (!form.fullName.trim()) next.fullName = "Full name is required.";
    if (!form.phone.trim()) next.phone = "Phone number is required.";
    if (!form.hospital.trim()) next.hospital = "Hospital / Clinic is required.";
    if (!form.specialty.trim()) next.specialty = "Specialty / Major is required.";
    if (!form.licenseNumber.trim()) next.licenseNumber = "License number is required.";
    if (!form.country.trim()) next.country = "Country is required.";
    if (!form.city.trim()) next.city = "City is required.";
    if (!form.yearsOfExperience.trim()) {
      next.yearsOfExperience = "Years of experience is required.";
    } else if (!/^\d+$/.test(form.yearsOfExperience.trim())) {
      next.yearsOfExperience = "Enter a valid whole number.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setMessage("");
    setIsError(false);

    const token = localStorage.getItem("accessToken");
    if (!token) {
      router.replace("/auth/doctor/login");
      return;
    }

    try {
      const res = await fetch(`${apiBase}/auth/doctor/profile/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          photoUrl: form.photoUrl.trim(),
          hospital: form.hospital.trim(),
          specialty: form.specialty.trim(),
          licenseNumber: form.licenseNumber.trim(),
          yearsOfExperience: parseInt(form.yearsOfExperience.trim(), 10) || 0,
          country: form.country.trim(),
          city: form.city.trim(),
          bio: form.bio.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data.message || data.detail || `Update failed (HTTP ${res.status})`;
        if (res.status === 401) {
          localStorage.removeItem("accessToken");
          router.replace("/auth/doctor/login");
          return;
        }
        if (res.status === 400 && typeof data.detail === "object" && data.detail !== null) {
          // Map backend field errors
          const detail = data.detail as Record<string, string[]>;
          const mapped: FieldErrors = {};
          Object.entries(detail).forEach(([k, v]) => {
            const key = k as keyof FieldErrors;
            mapped[key] = Array.isArray(v) ? v.join(" ") : String(v);
          });
          setErrors(mapped);
        } else {
          setErrors({ root: msg });
        }
        setIsError(true);
        setMessage(msg);
        setSaving(false);
        return;
      }

      setIsError(false);
      setMessage("Profile completed successfully. Redirecting…");
      setTimeout(() => {
        router.push("/dashboard/doctor");
      }, 900);
    } catch (err: any) {
      setIsError(true);
      setErrors({ root: err?.message || "An unexpected error occurred." });
      setMessage(err?.message || "An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, photoUrl: "Please upload an image file." }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, photoUrl: "Image is too large (max 5 MB)." }));
      return;
    }

    try {
      const compressed = await compressImage(file, 400, 0.8);
      setPhotoPreview(compressed);
      setForm((prev) => ({ ...prev, photoUrl: compressed }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.photoUrl;
        return next;
      });
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, photoUrl: err?.message || "Image processing failed." }));
    }
  }

  function compressImage(file: File, maxWidth: number, quality: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const imageEl: HTMLImageElement = document.createElement("img");
      imageEl.onload = () => {
        const canvas = document.createElement("canvas");
        let width = imageEl.naturalWidth;
        let height = imageEl.naturalHeight;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));
        ctx.drawImage(imageEl, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(dataUrl);
      };
      imageEl.onerror = () => reject(new Error("Failed to load image"));
      imageEl.src = URL.createObjectURL(file);
    });
  }

  const progressPct = Math.round((completedCount / REQUIRED_FIELDS.length) * 100);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505]">
      {/* Ambient Orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/4 -left-1/4 h-[900px] w-[900px] animate-[orbFloat1_35s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(196,168,130,0.10)_0%,rgba(196,168,130,0.03)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute -bottom-1/4 -right-1/4 h-[800px] w-[800px] animate-[orbFloat2_40s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,rgba(100,116,139,0.10)_0%,rgba(100,116,139,0.03)_35%,transparent_65%)] blur-[150px]" />
        <div className="absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.04)_0%,transparent_60%)] blur-[130px]" />
      </div>

      {/* Film Grain */}
      <div
        className="pointer-events-none fixed inset-0 z-50 opacity-[0.025]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "200px",
        }}
      />

      {/* Content */}
      <div
        className={`relative z-10 flex min-h-screen items-start justify-center px-4 py-10 transition-all duration-1000 ${
          mounted ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="w-full max-w-2xl">
          {/* Back / Brand */}
          <div className="mb-8 flex items-center justify-between">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 text-sm font-medium text-[#6b7280] transition-all duration-300 hover:text-[#e5e7eb]"
            >
              <span className="inline-block transition-transform duration-300 group-hover:-translate-x-1.5">←</span>
              <span>Back to Landing</span>
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-[#c4a882]/20 to-[#8b7355]/10 border border-[#c4a882]/20">
                <Image src="/palestine-console-mark.svg" alt="" width={22} height={28} unoptimized />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#c4a882]">Doctor Portal</p>
                <p className="text-xs text-[#6b7280]">Profile Completion</p>
              </div>
            </div>
          </div>

          {/* Card */}
          <div className="relative overflow-hidden rounded-[28px] border border-[#1f1f1f] bg-[#0a0a0a] p-px shadow-[0_40px_80px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.02)] transition-all duration-500 hover:border-[#2a2a2a]">
            <div className="relative rounded-[28px] bg-gradient-to-br from-[rgba(255,255,255,0.03)] to-transparent p-8 sm:p-10">
              {/* Header */}
              <div className="mb-2">
                <h1 className="text-2xl font-semibold tracking-tight text-[#e5e7eb]">Complete Your Profile</h1>
                <p className="mt-2 text-sm leading-relaxed text-[#9ca3af]">
                  Before accessing the clinical workspace, please provide your professional details. Fields marked with{" "}
                  <span className="text-[#c4a882]">*</span> are required.
                </p>
              </div>

              {/* Progress */}
              <div className="mb-8 mt-6">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-[#9ca3af]">Profile completeness</span>
                  <span className="font-medium text-[#c4a882]">{progressPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1f1f1f]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#c4a882] to-[#b8956f] transition-all duration-700"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Photo */}
                <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                  <div
                    className="group relative flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-[#1f1f1f] bg-[#0f0f0f] transition-all duration-300 hover:border-[#c4a882]/40"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {photoPreview ? (
                      <img
                        src={photoPreview}
                        alt="Profile preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <svg className="h-8 w-8 text-[#4b5563] transition-colors group-hover:text-[#6b7280]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.118a7.5 7.5 0 0115 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.5-1.632z" />
                      </svg>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <span className="text-[11px] font-medium text-white">Change</span>
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handlePhotoUpload(file);
                    }}
                  />
                  <div className="flex-1 space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">Profile Photo</label>
                    <p className="text-xs text-[#4b5563]">Click the circle to upload, or paste an image URL below.</p>
                    <input
                      type="text"
                      value={form.photoUrl}
                      onChange={(e) => {
                        updateField("photoUrl", e.target.value);
                        setPhotoPreview(e.target.value || null);
                      }}
                      placeholder="https://…"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-2.5 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.photoUrl ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.photoUrl && <p className="text-xs text-red-400">{errors.photoUrl}</p>}
                  </div>
                </div>

                {/* Name + Email */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      Full Name <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Dr. Mohammed Khalaf"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.fullName ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.fullName && <p className="text-xs text-red-400">{errors.fullName}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">Email</label>
                    <input
                      type="email"
                      value={form.email}
                      readOnly
                      className="w-full cursor-not-allowed rounded-xl border border-[#1f1f1f] bg-[#0a0a0a] px-4 py-3 text-sm text-[#6b7280] outline-none"
                    />
                    <p className="text-xs text-[#374151]">Contact admin to change your email.</p>
                  </div>
                </div>

                {/* Phone + License */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      Phone <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="+970 59 XXX XXXX"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.phone ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.phone && <p className="text-xs text-red-400">{errors.phone}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      Medical License Number <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.licenseNumber}
                      onChange={(e) => updateField("licenseNumber", e.target.value)}
                      placeholder="e.g. MD-2024-00123"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.licenseNumber ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.licenseNumber && <p className="text-xs text-red-400">{errors.licenseNumber}</p>}
                  </div>
                </div>

                {/* Hospital + Specialty */}
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      Hospital / Clinic <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.hospital}
                      onChange={(e) => updateField("hospital", e.target.value)}
                      placeholder="Al-Shifa Hospital"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.hospital ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.hospital && <p className="text-xs text-red-400">{errors.hospital}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      Specialty / Major <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.specialty}
                      onChange={(e) => updateField("specialty", e.target.value)}
                      placeholder="e.g. Cardiothoracic Surgery"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.specialty ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.specialty && <p className="text-xs text-red-400">{errors.specialty}</p>}
                  </div>
                </div>

                {/* Experience + Location */}
                <div className="grid gap-6 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      Years of Experience <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      value={form.yearsOfExperience}
                      onChange={(e) => updateField("yearsOfExperience", e.target.value)}
                      placeholder="5"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.yearsOfExperience ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.yearsOfExperience && <p className="text-xs text-red-400">{errors.yearsOfExperience}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      Country <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.country}
                      onChange={(e) => updateField("country", e.target.value)}
                      placeholder="Palestine"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.country ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.country && <p className="text-xs text-red-400">{errors.country}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-[#9ca3af]">
                      City <span className="text-[#c4a882]">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      placeholder="Gaza"
                      className={`w-full rounded-xl border bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10 ${
                        errors.city ? "border-red-900/50" : "border-[#1f1f1f]"
                      }`}
                    />
                    {errors.city && <p className="text-xs text-red-400">{errors.city}</p>}
                  </div>
                </div>

                {/* Bio */}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#9ca3af]">Professional Bio</label>
                  <textarea
                    value={form.bio}
                    onChange={(e) => updateField("bio", e.target.value)}
                    rows={4}
                    placeholder="Briefly describe your clinical background, research interests, and areas of expertise…"
                    className="w-full resize-none rounded-xl border border-[#1f1f1f] bg-[#0f0f0f] px-4 py-3 text-sm text-[#e5e7eb] placeholder:text-[#4b5563] outline-none transition-all duration-300 focus:border-[#c4a882]/50 focus:bg-[#111111] focus:ring-2 focus:ring-[#c4a882]/10"
                  />
                </div>

                {/* Submit */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#c4a882] to-[#b8956f] px-6 py-3.5 text-sm font-semibold text-[#0a0a0a] shadow-[0_8px_30px_rgba(196,168,130,0.25)] transition-all duration-300 hover:shadow-[0_12px_40px_rgba(196,168,130,0.35)] active:scale-[0.98] disabled:opacity-60"
                  >
                    {saving ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Saving profile…
                      </span>
                    ) : (
                      "Complete & Enter Workspace"
                    )}
                  </button>
                </div>

                {(message || errors.root) && (
                  <div
                    className={`rounded-xl border px-4 py-3 text-sm ${
                      isError
                        ? "border-red-900/30 bg-red-950/20 text-red-300"
                        : "border-emerald-900/30 bg-emerald-950/20 text-emerald-300"
                    }`}
                  >
                    {message || errors.root}
                  </div>
                )}
              </form>
            </div>
          </div>

          <p className="mt-6 text-center text-[11px] text-[#374151]">
            Your information is encrypted and stored securely. It will only be visible to administrators and authorized personnel.
          </p>
        </div>
      </div>
    </main>
  );
}
