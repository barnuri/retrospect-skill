import fs from "node:fs";
import path from "node:path";

interface ToolInput {
  file_path?: string;
  path?: string;
}

interface HookInput {
  tool_name?: string;
  tool_input?: ToolInput;
}

interface LearningEvent {
  event: string;
  file: string;
  timestamp: string;
  tool: string;
}

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit"]);

function getEventsLogPath(): string {
  return path.join(process.cwd(), ".retrospect", "events.log");
}

function ensureRetrospectDir(): void {
  const dir = path.join(process.cwd(), ".retrospect");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function appendEvent(logEvent: LearningEvent): void {
  ensureRetrospectDir();
  const logPath = getEventsLogPath();
  fs.appendFileSync(logPath, JSON.stringify(logEvent) + "\n");
}

function main(): void {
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

  const toolName = inputData.tool_name ?? "";
  if (!EDIT_TOOLS.has(toolName)) {
    process.stdout.write("{}\n");
    process.exit(0);
  }

  const filePath =
    inputData.tool_input?.file_path ?? inputData.tool_input?.path ?? "unknown";

  const logEvent: LearningEvent = {
    event: "file_edit",
    file: filePath,
    timestamp: new Date().toISOString(),
    tool: toolName,
  };

  try {
    appendEvent(logEvent);
  } catch {
    // Never block Claude on logging failure
  }

  process.stdout.write("{}\n");
  process.exit(0);
}

main();
