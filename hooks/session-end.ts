import fs from "node:fs";
import path from "node:path";

interface LearningEvent {
  event: string;
  timestamp: string;
  [key: string]: unknown;
}

interface SessionSummary {
  generatedAt: string;
  totalEvents: number;
  fileEdits: number;
  triggerPhrases: number;
  lastEventAt: string | null;
}

interface HookOutput {
  systemMessage?: string;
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
    triggerPhrases,
    lastEventAt: timestamps.at(-1) ?? null,
  };
}

function main(): void {
  try {
    ensureRetrospectDir();
    const events = readEvents();
    if (events.length === 0) {
      process.stdout.write("{}\n");
      process.exit(0);
    }

    const summary = buildSummary(events);
    fs.writeFileSync(getSessionSummaryPath(), JSON.stringify(summary, null, 2));

    // Clear the events log for the next session
    fs.writeFileSync(getEventsLogPath(), "");

    const output: HookOutput = {
      systemMessage: `Retrospect session summary: ${summary.totalEvents} events captured (${summary.fileEdits} file edits, ${summary.triggerPhrases} learning triggers). Summary saved. Run /retrospect to analyze.`,
    };
    process.stdout.write(JSON.stringify(output) + "\n");
  } catch (err) {
    process.stderr.write(`session-end hook error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.stdout.write("{}\n");
  }
  process.exit(0);
}

main();
