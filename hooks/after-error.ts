import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

interface HookInput {
  tool_name?: string;
  tool_input?: Record<string, unknown>;
  tool_response?: {
    isError?: boolean;
    content?: Array<{ type: string; text?: string }>;
  };
}

interface ErrorEvent {
  event: "tool_error";
  tool: string;
  error: string;
  command?: string;
  timestamp: string;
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

function appendEvent(ev: ErrorEvent): void {
  const dir = getRetrospectDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.appendFileSync(path.join(dir, "events.log"), JSON.stringify(ev) + "\n");
}

function extractErrorText(input: HookInput): string | null {
  const resp = input.tool_response;
  if (!resp) { return null; }
  if (resp.isError !== true) { return null; }
  const text = resp.content
    ?.filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join(" ")
    .slice(0, 300);
  return text ?? "unknown error";
}

function main(): void {
  registerDir();

  let input: HookInput = {};
  try {
    const raw = fs.readFileSync(process.stdin.fd, "utf-8");
    if (raw.trim()) { input = JSON.parse(raw) as HookInput; }
  } catch {
    process.stdout.write(JSON.stringify({ suppressOutput: true }) + "\n");
    process.exit(0);
  }

  const errorText = extractErrorText(input);
  if (!errorText) {
    process.stdout.write(JSON.stringify({ suppressOutput: true }) + "\n");
    process.exit(0);
  }

  const ev: ErrorEvent = {
    event: "tool_error",
    tool: input.tool_name ?? "unknown",
    error: errorText,
    ...(input.tool_name === "Bash" && typeof input.tool_input?.["command"] === "string"
      ? { command: input.tool_input["command"] as string }
      : {}),
    timestamp: new Date().toISOString(),
  };

  try {
    appendEvent(ev);
  } catch {
    // Never block Claude on logging failure
  }

  process.stdout.write(JSON.stringify({ suppressOutput: true }) + "\n");
  process.exit(0);
}

main();
