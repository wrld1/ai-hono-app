import type { Content } from "@google/generative-ai";
import { randomUUID } from "node:crypto";
import { config } from "../../config.js";
import type { AnalysisResult } from "./food-analyze.enrichment.js";
import type { UserInfo } from "./dtos/analyze-request.dto.js";
import type { DailyNorm } from "./nutrition/daily-norm.js";

export interface AnalysisSession {
  id: string;
  contents: Content[];
  userInfo: UserInfo;
  dailyNorm: DailyNorm | null;
  result: AnalysisResult;
  corrections: string[];
  createdAt: number;
}

export interface CreateSessionInput {
  contents: Content[];
  userInfo: UserInfo;
  dailyNorm: DailyNorm | null;
  result: AnalysisResult;
}

const sessions = new Map<string, AnalysisSession>();

function isExpired(session: AnalysisSession, now: number): boolean {
  return now - session.createdAt > config.ANALYSIS_SESSION_TTL_MS;
}

function evict(): void {
  const now = Date.now();

  for (const [id, session] of sessions) {
    if (isExpired(session, now)) sessions.delete(id);
  }

  while (sessions.size > config.ANALYSIS_SESSION_MAX_ENTRIES) {
    const oldest = sessions.keys().next();
    if (oldest.done) break;
    sessions.delete(oldest.value);
  }
}

export function createSession(input: CreateSessionInput): AnalysisSession {
  const session: AnalysisSession = {
    id: randomUUID(),
    ...input,
    corrections: [],
    createdAt: Date.now(),
  };

  sessions.set(session.id, session);
  evict();

  return session;
}

export function getSession(id: string): AnalysisSession | null {
  const session = sessions.get(id);
  if (!session) return null;

  if (isExpired(session, Date.now())) {
    sessions.delete(id);
    return null;
  }

  return session;
}

export function updateSession(session: AnalysisSession): void {
  sessions.set(session.id, session);
}

export function sessionCount(): number {
  return sessions.size;
}

export function clearSessions(): void {
  sessions.clear();
}
