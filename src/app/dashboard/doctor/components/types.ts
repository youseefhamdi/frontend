export type MenuKey =
  | "dashboard"
  | "status-updates"
  | "add-patient"
  | "patient-archive"
  | "contextual-ai-chat"
  | "three-d-tasks"
  | "overview"
  | "patients"
  | "chat"
  | "status";

export type PatientClinical = {
  reportsSummary: string;
  radiologySummary: string;
  protocolSummary: string;
  geneticsSummary: string;
};

export type ThreeDStatus = "not_started" | "in_progress" | "finished";

export type PatientRecord = {
  id: string;
  fullName: string;
  age?: number | null;
  gender?: string;
  bloodType?: string;
  status: "active" | "passive";
  createdAt: string;
  timeline: string[];
  eta3d?: string;
  threeDStatus: ThreeDStatus;
  closedAt?: string;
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

export type ChatMessage = {
  sender: "doctor" | "agent";
  text: string;
  at: string;
};

export type DocChatHistoryItem = {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  patientId: string;
  patientName: string;
};

export type PostAddInfo = {
  fullName: string;
  contactWhatsApp: string;
  contactEmail: string;
  eta3d: string;
  accountStatus?: string;
  accountMessage?: string;
  credentialsSent?: boolean;
};

export type ThreeDPipelineStatus = {
  publicId: string;
  pipelineStatus: string;
  legacyStatus: string;
  logs: Array<{ stage: string; status: string; at?: string }>;
  models: Record<string, unknown>;
  dicomMetadata: Record<string, unknown>;
};
