"use client";

import { useState, useRef, useEffect } from "react";
import type { PatientRecord, ChatMessage } from "./types";
import { SendIcon, BotIcon, UserIcon, PaperclipIcon } from "./icons";

export default function ChatPanel({
  selectedPatientId,
  patients,
  chatText,
  setChatText,
  chatByPatient,
  onSend,
}: {
  selectedPatientId: string;
  patients: PatientRecord[];
  chatText: string;
  setChatText: (s: string) => void;
  chatByPatient: Record<string, ChatMessage[]>;
  onSend: () => Promise<void>;
}) {
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const msgs = chatByPatient[selectedPatientId] || [];
  const patient = patients.find((p) => p.id === selectedPatientId);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [msgs.length]);

  const handleSend = async () => {
    if (!chatText.trim() || sending || !selectedPatientId) return;
    setSending(true);
    await onSend();
    setSending(false);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
        {msgs.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.04] bg-white/[0.01]">
              <BotIcon size={20} className="text-[#484851]" />
            </div>
            <div className="text-[14px] font-medium text-[#484851]">Clinical AI Assistant</div>
            <div className="mt-1 max-w-[320px] text-center text-[12px] leading-relaxed text-[#2a2a30]">
              Start a conversation about {patient?.fullName || "the selected patient"}. The AI has access to all clinical data including reports, imaging, and treatment history.
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {msgs.map((msg, i) => (
              <div key={i} className={`animate-msgIn flex gap-3 ${msg.sender === "doctor" ? "flex-row-reverse" : ""}`} style={{ animationDelay: `${Math.min(i * 0.03, 0.3)}s` }}>
                <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${msg.sender === "doctor" ? "border-white/[0.04] bg-white/[0.02] text-[#70707a]" : "border-[#3bb273]/20 bg-[#3bb273]/5 text-[#3bb273]"}`}>
                  {msg.sender === "doctor" ? <UserIcon size={13} /> : <BotIcon size={13} />}
                </div>
                <div className={`max-w-[70%] rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed ${msg.sender === "doctor" ? "bg-white/[0.03] text-[#c8c8d0]" : "bg-[#08080d] border border-white/[0.03] text-[#70707a]"}`}>
                  {msg.text}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
