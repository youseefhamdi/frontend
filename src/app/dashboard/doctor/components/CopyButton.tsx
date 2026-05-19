"use client";

import { useState } from "react";
import { CopyIcon, CheckIcon } from "./icons";

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 rounded-md border border-white/5 bg-white/[0.02] px-2 py-1 text-[11px] text-zinc-500 transition-colors hover:border-white/10 hover:text-zinc-300"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch { /* noop */ }
      }}
      title="Copy response"
    >
      {copied ? <CheckIcon size={12} className="text-emerald-400" /> : <CopyIcon size={12} />}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
