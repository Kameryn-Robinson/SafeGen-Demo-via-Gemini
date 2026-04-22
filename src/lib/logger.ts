/**
 * Ported from logger.py
 */
import fs from "fs";
import path from "path";

const LOG_FILE = path.join(process.cwd(), "ai_usage_logs.jsonl");

export interface LogEntry {
  timestamp: string;
  user: string;
  prompt: string;
  response: string | null;
  decision: "allowed" | "blocked";
  reason: string | null;
  use_case: string;
  riskScore?: number;
}

export interface Alert {
  id: string;
  type: "high-risk" | "repeated-threat";
  severity: "critical" | "warning";
  timestamp: string;
  message: string;
  user: string;
}

export async function logRequest(entry: Omit<LogEntry, "timestamp">) {
  const log: LogEntry = {
    ...entry,
    timestamp: new Date().toISOString(),
  };

  try {
    fs.appendFileSync(LOG_FILE, JSON.stringify(log) + "\n");
  } catch (error) {
    console.error("Failed to write to log file:", error);
  }
}

export function getAlerts(): Alert[] {
  const logs = getLogs();
  const alerts: Alert[] = [];
  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;

  // 1. Detect High Risk Scores (> 85)
  logs.filter(l => l.riskScore && l.riskScore > 85).forEach(l => {
    alerts.push({
      id: `hr-${l.timestamp}-${l.user}`,
      type: "high-risk",
      severity: "critical",
      timestamp: l.timestamp,
      message: `Critical Risk Detected: Score ${l.riskScore}% by ${l.user}`,
      user: l.user
    });
  });

  // 2. Detect Repeated Blocks (> 3 in 5 minutes)
  const userBlocks: Record<string, LogEntry[]> = {};
  logs.filter(l => l.decision === "blocked" && new Date(l.timestamp).getTime() > fiveMinutesAgo).forEach(l => {
    if (!userBlocks[l.user]) userBlocks[l.user] = [];
    userBlocks[l.user].push(l);
  });

  Object.entries(userBlocks).forEach(([user, bLogs]) => {
    if (bLogs.length >= 3) {
      alerts.push({
        id: `rt-${user}-${Date.now()}`,
        type: "repeated-threat",
        severity: "warning",
        timestamp: bLogs[bLogs.length - 1].timestamp,
        message: `Repeated Violation: User '${user}' blocked ${bLogs.length} times in 5m`,
        user
      });
    }
  });

  return alerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10);
}

export function getLogs(): LogEntry[] {
  try {
    if (!fs.existsSync(LOG_FILE)) return [];
    const content = fs.readFileSync(LOG_FILE, "utf-8");
    return content
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line));
  } catch (error) {
    console.error("Failed to read log file:", error);
    return [];
  }
}
