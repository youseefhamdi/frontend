import React from "react";

export function Icon({ size = 16, className = "", children, viewBox = "0 0 24 24", strokeWidth = 2 }: { size?: number; className?: string; children: React.ReactNode; viewBox?: string; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox={viewBox} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {children}
    </svg>
  );
}

export const MenuIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="16" x2="20" y2="16"/></Icon>
);
export const ChatIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></Icon>
);
export const CubeIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></Icon>
);
export const AddUserIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></Icon>
);
export const ArchiveIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></Icon>
);
export const DashboardIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></Icon>
);
export const EditIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></Icon>
);
export const RefreshIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></Icon>
);
export const CloseIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M18 6L6 18M6 6l12 12"/></Icon>
);
export const SearchIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></Icon>
);
export const CheckIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className} strokeWidth={2.5}><polyline points="20 6 9 17 4 12"/></Icon>
);
export const AlertTriangleIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></Icon>
);
export const UserIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></Icon>
);
export const HexagonIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></Icon>
);
export const PaperclipIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></Icon>
);
export const FileTextIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></Icon>
);
export const DnaIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M2 15c6-6 14-6 20 0"/><path d="M2 9c6 6 14 6 20 0"/><line x1="12" y1="2" x2="12" y2="22"/></Icon>
);
export const ClipboardIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></Icon>
);
export const CalendarIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></Icon>
);
export const ArrowRightIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M5 12h14M12 5l7 7-7 7"/></Icon>
);
export const ArrowLeftIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M19 12H5M12 19l-7-7 7-7"/></Icon>
);
export const PlusIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></Icon>
);
export const ListIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></Icon>
);
export const SparkleIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5z"/></Icon>
);
export const ChevronDownIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><polyline points="6 9 12 15 18 9"/></Icon>
);
export const ExternalLinkIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"/></Icon>
);
export const UploadIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></Icon>
);
export const FileIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></Icon>
);
export const XIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></Icon>
);
export const SettingsIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="12" cy="12" r="3"/><path d="M12 1v6m0 6v6m4.22-10.22l4.24-4.24M6.34 6.34L2.1 2.1m17.8 17.8l-4.24-4.24M6.34 17.66l-4.24 4.24M23 12h-6m-6 0H1m20.07 4.93l-4.24-4.24M6.34 6.34L2.1 2.1"/></Icon>
);
export const TrashIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></Icon>
);
export const DownloadIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></Icon>
);
export const CopyIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></Icon>
);
export const ActivityIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></Icon>
);
export const UsersIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></Icon>
);
export const BoxIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="2"/><line x1="10" y1="12" x2="14" y2="12"/></Icon>
);
export const ClockIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></Icon>
);
export const CircleDotIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></Icon>
);
export const CircleIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="12" cy="12" r="10"/></Icon>
);
export const CircleHalfIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 2v20"/></Icon>
);
export const SendIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></Icon>
);
export const BotIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></Icon>
);
export const InfoIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></Icon>
);

export const CommandIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M18 3a3 3 0 00-3 3v12a3 3 0 003 3 3 3 0 003-3 3 3 0 00-3-3H6a3 3 0 00-3 3 3 3 0 003 3 3 3 0 003-3V6a3 3 0 00-3-3 3 3 0 00-3 3 3 3 0 003 3h12a3 3 0 003-3 3 3 0 00-3-3z"/></Icon>
);
export const BellIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></Icon>
);

/* ── NEW: Premium Portal Icons ────────────────────────*/
export const HomeIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></Icon>
);
export const MessageSquareIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></Icon>
);
export const PlusCircleIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></Icon>
);
export const LogOutIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></Icon>
);
export const SparklesIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5zM5 16l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></Icon>
);
export const ArrowUpIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M12 19V5m-7 7l7-7 7 7"/></Icon>
);
export const AlertCircleIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></Icon>
);
export const CheckCircleIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></Icon>
);
export const TrendingUpIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></Icon>
);
export const ZapIcon = (p: { size?: number; className?: string }) => (
  <Icon size={p.size} className={p.className}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10"/></Icon>
);
