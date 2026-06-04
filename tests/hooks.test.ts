import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const PLUGIN_ROOT = path.resolve(import.meta.dirname, "..");
const DIST_DIR = path.join(PLUGIN_ROOT, "dist");

function runHook(hookFile: string, input: Record<string, unknown>): {
  stdout: string;
  exitCode: number;
} {
  const hookPath = path.join(DIST_DIR, "hooks", hookFile);
  if (!fs.existsSync(hookPath)) {
    throw new Error(`Hook not built: ${hookPath}. Run 'bun run build' first.`);
  }
  try {
    const stdout = execSync(`bun "${hookPath}"`, {
      encoding: "utf-8",
      cwd: os.tmpdir(),
      input: JSON.stringify(input),
    });
    return { stdout: stdout.trim(), exitCode: 0 };
  } catch (err) {
    if (err instanceof Error && "status" in err) {
      const execErr = err as Error & { stdout?: string; status?: number };
      return { stdout: execErr.stdout?.trim() ?? "{}", exitCode: execErr.status ?? 1 };
    }
    return { stdout: "{}", exitCode: 1 };
  }
}

describe("after-edit hook", () => {
  it("returns valid JSON and exits 0 for Edit tool input", () => {
    const { stdout, exitCode } = runHook("after-edit.js", {
      tool_name: "Edit",
      tool_input: { file_path: "/tmp/test.ts" },
    });
    expect(exitCode).toBe(0);
    expect(() => JSON.parse(stdout)).not.toThrow();
  });

  it("returns suppressOutput and exits 0 for unknown tool (non-edit)", () => {
    const { stdout, exitCode } = runHook("after-edit.js", {
      tool_name: "Bash",
      tool_input: { command: "ls" },
    });
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    expect(parsed["suppressOutput"]).toBe(true);
  });
});

describe("after-error hook", () => {
  it("returns valid JSON and exits 0 for a tool error", () => {
    const { stdout, exitCode } = runHook("after-error.js", {
      tool_name: "Bash",
      tool_response: {
        isError: true,
        content: [{ type: "text", text: "permission denied" }],
      },
    });
    expect(exitCode).toBe(0);
    expect(() => JSON.parse(stdout)).not.toThrow();
  });

  it("returns suppressOutput for a successful tool response (no error)", () => {
    const { stdout, exitCode } = runHook("after-error.js", {
      tool_name: "Bash",
      tool_response: {
        isError: false,
        content: [{ type: "text", text: "ok" }],
      },
    });
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    expect(parsed["suppressOutput"]).toBe(true);
  });

  it("returns suppressOutput when tool_response is absent", () => {
    const { stdout, exitCode } = runHook("after-error.js", {
      tool_name: "Read",
    });
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    expect(parsed["suppressOutput"]).toBe(true);
  });
});

describe("before-command hook", () => {
  it("returns systemMessage when trigger phrase is in prompt", () => {
    const { stdout, exitCode } = runHook("before-command.js", {
      prompt: "you forgot to run the linter before pushing",
    });
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as { systemMessage?: string };
    expect(parsed.systemMessage).toBeDefined();
    expect(parsed.systemMessage).toContain("retrospect");
  });

  it("returns suppressOutput for prompt with no trigger phrases", () => {
    const { stdout, exitCode } = runHook("before-command.js", {
      prompt: "make the button blue",
    });
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout) as Record<string, unknown>;
    expect(parsed["suppressOutput"]).toBe(true);
  });
});
