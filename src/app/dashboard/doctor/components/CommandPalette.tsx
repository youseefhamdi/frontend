"use client";

import { useState, useEffect, useRef, useCallback } from "react";

const ACTIONS = [
  { id: "overview", label: "Overview Dashboard", shortcut: "⌘1", category: "Navigation" },
  { id: "patients", label: "Patient Archive", shortcut: "⌘2", category: "Navigation" },
  { id: "chat", label: "AI Chat", shortcut: "⌘3", category: "Navigation" },
  { id: "3d", label: "3D Tasks", shortcut: "⌘4", category: "Navigation" },
  { id: "status", label: "Status Feed", shortcut: "⌘5", category: "Navigation" },
  { id: "add-patient", label: "Add New Patient", shortcut: "⌘N", category: "Action" },
  { id: "refresh", label: "Refresh Data", shortcut: "⌘R", category: "Action" },
  { id: "logout", label: "Logout", shortcut: "⌘⇧Q", category: "Action" },
];

export default function CommandPalette({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = ACTIONS.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Escape") { onClose(); return; }
    if (e.key === "ArrowDown") { setSelected((s) => Math.min(s + 1, filtered.length - 1)); e.preventDefault(); }
    if (e.key === "ArrowUp") { setSelected((s) => Math.max(s - 1, 0)); e.preventDefault(); }
    if (e.key === "Enter" && filtered[selected]) { onSelect(filtered[selected].id); onClose(); }
  }, [filtered, selected, onClose, onSelect]);

  if (!open) return null;

  return (
    <div className="cmd-palette-overlay flex items-start justify-center pt-[15vh]" onClick={onClose}>
      <div className="cmd-palette w-[560px] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[#5e5e72]"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
          <input ref={inputRef} value={query} onChange={(e) => { setQuery(e.target.value); setSelected(0); }} onKeyDown={handleKeyDown} placeholder="Type a command or search..." className="flex-1 bg-transparent text-[14px] text-[#ececf1] outline-none placeholder:text-[#5e5e72]" />
          <kbd className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-[#5e5e72]">ESC</kbd>
        </div>
        <div className="max-h-[320px] overflow-y-auto py-1">
          {filtered.map((action, i) => (
            <button key={action.id} onClick={() => { onSelect(action.id); onClose(); }} className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] transition-colors ${i === selected ? "bg-[#5b8def]/10 text-[#ececf1]" : "text-[#8e8ea0] hover:bg-white/[0.02]"}`}>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-medium uppercase tracking-wider text-[#5e5e72]">{action.category}</span>
                <span>{action.label}</span>
              </div>
              <kbd className="text-[11px] text-[#5e5e72]">{action.shortcut}</kbd>
            </button>
          ))}
          {filtered.length === 0 && <div className="px-4 py-6 text-center text-[13px] text-[#5e5e72]">No commands found</div>}
        </div>
        <div className="flex items-center gap-4 border-t border-white/[0.04] px-4 py-2 text-[10px] text-[#5e5e72]">
          <span>↑↓ to navigate</span>
          <span>↵ to select</span>
        </div>
      </div>
    </div>
  );
}
