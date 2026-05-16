import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

interface LearningEvent {
  event: string;
  timestamp: string;
  [key: string]: unknown;
}

interface SessionSummary {
  generatedAt: string;
  totalEvents: number;
  fileEdits: number;
  toolErrors: number;
  triggerPhrases: number;
  lastEventAt: string | null;
  repository: string;
}

interface LastRunState {
  timestamp: string;
  repository: string;
  sessionSummary: {
    totalEvents: number;
    fileEdits: number;
    toolErrors: number;
    triggerPhrases: number;
  };
}

interface HookOutput {
  systemMessage?: string;
}

function registerDir(): void {
  try {
    const pluginRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
    const knownPath = path.join(pluginRoot, "known-dirs.json");
    const cwd = process.cwd();
    let known: string[] = [];
    if (fs.existsSync(knownPath)) {
      known = JSON.parse(fs.readFileSync(knownPath, "utf-8")) as string[];
    }
    if (!known.includes(cwd)) {
      known.unshift(cwd);
      fs.writeFileSync(knownPath, JSON.stringify(known, null, 2));
    }
  } catch {
    // best-effort
  }
}

function getRetrospectDir(): string {
  return path.join(process.cwd(), ".retrospect");
}

function getEventsLogPath(): string {
  return path.join(getRetrospectDir(), "events.log");
}

function getSessionSummaryPath(): string {
  return path.join(getRetrospectDir(), "session-summary.json");
}

function getLastRunPath(): string {
  return path.join(getRetrospectDir(), "last-run.json");
}

function ensureRetrospectDir(): void {
  const dir = getRetrospectDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function readEvents(): LearningEvent[] {
  const logPath = getEventsLogPath();
  if (!fs.existsSync(logPath)) {
    return [];
  }
  const lines = fs.readFileSync(logPath, "utf-8").split("\n").filter(Boolean);
  const events: LearningEvent[] = [];
  for (const line of lines) {
    try {
      events.push(JSON.parse(line) as LearningEvent);
    } catch {
      // Skip malformed lines
    }
  }
  return events;
}

function buildSummary(events: LearningEvent[]): SessionSummary {
  const fileEdits = events.filter((e) => e.event === "file_edit").length;
  const toolErrors = events.filter((e) => e.event === "tool_error").length;
  const triggerPhrases = events.filter(
    (e) => e.event === "trigger_phrase_detected"
  ).length;
  const timestamps = events
    .map((e) => e.timestamp)
    .filter((t): t is string => typeof t === "string")
    .sort();
  return {
    generatedAt: new Date().toISOString(),
    totalEvents: events.length,
    fileEdits,
    toolErrors,
    triggerPhrases,
    lastEventAt: timestamps.at(-1) ?? null,
    repository: process.cwd(),
  };
}

function main(): void {
  registerDir();
  try {
    ensureRetrospectDir();
    const events = readEvents();
    if (events.length === 0) {
      process.stdout.write("{}\n");
      process.exit(0);
    }

    const summary = buildSummary(events);
    fs.writeFileSync(getSessionSummaryPath(), JSON.stringify(summary, null, 2));

    // Persist last-run state for continuity across sessions
    const lastRun: LastRunState = {
      timestamp: summary.generatedAt,
      repository: summary.repository,
      sessionSummary: {
        totalEvents: summary.totalEvents,
        fileEdits: summary.fileEdits,
        toolErrors: summary.toolErrors,
        triggerPhrases: summary.triggerPhrases,
      },
    };
    fs.writeFileSync(getLastRunPath(), JSON.stringify(lastRun, null, 2));

    // Clear the events log for the next session
    fs.writeFileSync(getEventsLogPath(), "");

    const parts: string[] = [`${summary.totalEvents} events`];
    if (summary.fileEdits > 0) { parts.push(`${summary.fileEdits} edits`); }
    if (summary.toolErrors > 0) { parts.push(`${summary.toolErrors} errors`); }
    if (summary.triggerPhrases > 0) { parts.push(`${summary.triggerPhrases} learning triggers`); }
    const output: HookOutput = {
      systemMessage: `Retrospect: ${parts.join(", ")}. Run /retrospect to analyze.`,
    };
    process.stdout.write(JSON.stringify(output) + "\n");
  } catch (err) {
    process.stderr.write(`session-end hook error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.stdout.write("{}\n");
  }
  process.exit(0);
}

main();
