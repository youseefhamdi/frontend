"use client";

import { UploadIcon, FileIcon, XIcon } from "./icons";

export default function FileUploadZone({
  label,
  hint,
  accept,
  file,
  onChange,
}: {
  label: string;
  hint: string;
  accept: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  return (
    <div className="rounded-xl border border-white/5 bg-[#0d0d0d]/60 p-1">
      {!file ? (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-white/10 px-6 py-8 transition-colors hover:border-[#c4a882]/30 hover:bg-white/[0.02]">
          <UploadIcon size={24} className="text-zinc-500" />
          <span className="text-sm font-medium text-zinc-300">{label}</span>
          <span className="text-xs text-zinc-600">{hint}</span>
          <input type="file" accept={accept} className="sr-only" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
        </label>
      ) : (
        <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-4 py-3">
          <div className="flex items-center gap-3">
            <FileIcon size={18} className="text-zinc-400" />
            <div className="flex flex-col">
              <span className="text-sm text-zinc-200">{file.name}</span>
              <span className="text-[11px] text-zinc-600">{(file.size / 1024).toFixed(1)} KB</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-300"
            aria-label="Remove file"
          >
            <XIcon size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
