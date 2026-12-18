import type { PracticeKind, SpecialtyId } from "./types";

export type AiRequest =
  | { mode: "scribe"; specialty: SpecialtyId; kind: PracticeKind; visitType: string; patient: string; transcript: string[]; diagnoses: { code: string; label: string }[]; suggestedCodes: string[]; source?: "sample" | "ambient" | "dictation" }
  | { mode: "reply"; practice: string; firstName: string; channel: string; history: { from: string; body: string }[]; lastMessage: string; context: string }
  | { mode: "ask"; question: string; history: { role: "user" | "assistant"; content: string }[]; snapshot: string }
  | { mode: "book"; practice: string; patient: string; messages: { role: "user" | "assistant"; content: string }[]; slots: { id: string; label: string }[]; services: string[] }
  | { mode: "campaign"; practice: string; segment: string; goal: string; kind: PracticeKind; type?: string; channel?: "sms" | "email"; service?: string }
  | { mode: "brief"; practice: string; owner: string; snapshot: string; facts: { title: string; detail: string; href: string; module: string; weight: number }[] }
  | { mode: "appeal"; practice: string; payer: string; claimId: string; dos: string; reason: string; codes: string[]; icd: string[]; note: string };

export interface ScribeResult {
  sections: { title: string; body: string }[];
  codes: string[];
  orders: string[];
  followUp: string;
  patientSummary: string;
}

export interface AiResponse {
  live: boolean;
  text?: string;
  json?: unknown;
  error?: string;
  /** Why a canned answer was used instead of a live one. */
  reason?: "no-key" | "timeout" | "error" | "refused" | "rate-limited" | "demo-limit" | "invalid" | "offline";
}
