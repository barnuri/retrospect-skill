import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TRIGGER_PHRASES = [
  "you forgot",
  "always",
  "never",
  "next time",
  "don't do that",
  "this repo requires",
  "every time",
  "stop doing",
  "remember to",
  "you keep",
];

interface HookInput {
  prompt?: string;
  message?: string;
}

interface LearningEvent {
  event: string;
  trigger_phrases: string[];
  prompt_snippet: string;
  timestamp: string;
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

function getEventsLogPath(): string {
  return path.join(process.cwd(), ".retrospect", "events.log");
}

function ensureRetrospectDir(): void {
  const dir = path.join(process.cwd(), ".retrospect");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function detectTriggers(text: string): string[] {
  const lower = text.toLowerCase();
  return TRIGGER_PHRASES.filter((p) => lower.includes(p));
}

function appendEvent(logEvent: LearningEvent): void {
  ensureRetrospectDir();
  fs.appendFileSync(getEventsLogPath(), JSON.stringify(logEvent) + "\n");
}

function main(): void {
  registerDir();

  let inputData: HookInput = {};
  try {
    const raw = fs.readFileSync(process.stdin.fd, "utf-8");
    if (raw.trim().length > 0) {
      inputData = JSON.parse(raw) as HookInput;
    }
  } catch {
    process.stdout.write("{}\n");
    process.exit(0);
  }

  const prompt = inputData.prompt ?? inputData.message ?? "";
  const triggers = detectTriggers(prompt);

  if (triggers.length === 0) {
    process.stdout.write("{}\n");
    process.exit(0);
  }

  const logEvent: LearningEvent = {
    event: "trigger_phrase_detected",
    trigger_phrases: triggers,
    prompt_snippet: prompt.slice(0, 150),
    timestamp: new Date().toISOString(),
  };

  try {
    appendEvent(logEvent);
  } catch {
    // Never block Claude on logging failure
  }

  const output: HookOutput = {
    systemMessage: `Retrospect detected learning signals: "${triggers.join('", "')}". Consider running /retrospect to analyze and persist this learning.`,
  };

  process.stdout.write(JSON.stringify(output) + "\n");
  process.exit(0);
}

main();
