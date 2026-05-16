import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { readMemory, writeMemory, listMemories, getMemoryPath } from "../mcp/memory-engine.js";

let tmpDir: string;
let originalCwd: string;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "retrospect-test-"));
  originalCwd = process.cwd();
  process.chdir(tmpDir);
});

afterEach(() => {
  process.chdir(originalCwd);
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("readMemory", () => {
  it("returns empty array when file does not exist", () => {
    const result = readMemory("session");
    expect(result).toEqual([]);
  });

  it("returns parsed entries when file exists", () => {
    const dir = path.join(tmpDir, ".retrospect");
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "memory-session.json"),
      JSON.stringify([{ id: "abc", timestamp: "2026-01-01T00:00:00Z", type: "test", content: "hello", tags: [], confidence: 0.8, source: "test" }])
    );
    const result = readMemory("session");
    expect(result).toHaveLength(1);
    expect(result[0].content).toBe("hello");
  });
});

describe("writeMemory", () => {
  it("creates the .retrospect directory and file if missing, and appends entry", () => {
    const entry = writeMemory("user", {
      type: "preference",
      content: "always use guard clauses",
      tags: ["style"],
      confidence: 0.9,
      source: "test",
    });
    expect(entry.id).toBeDefined();
    expect(entry.timestamp).toBeDefined();
    expect(entry.content).toBe("always use guard clauses");

    const written = readMemory("user");
    expect(written).toHaveLength(1);
    expect(written[0].id).toBe(entry.id);
  });

  it("appends to existing entries", () => {
    writeMemory("failure", { type: "bug", content: "first", tags: [], confidence: 0.7, source: "a" });
    writeMemory("failure", { type: "bug", content: "second", tags: [], confidence: 0.8, source: "b" });
    const result = readMemory("failure");
    expect(result).toHaveLength(2);
    expect(result[1].content).toBe("second");
  });
});

describe("listMemories", () => {
  beforeEach(() => {
    writeMemory("user", { type: "preference", content: "user pref", tags: ["style"], confidence: 0.9, source: "a" });
    writeMemory("failure", { type: "anti-pattern", content: "bad pattern", tags: [], confidence: 0.6, source: "b" });
    writeMemory("repo", { type: "convention", content: "use pnpm", tags: ["build"], confidence: 0.95, source: "c" });
  });

  it("returns all memories when no filter given", () => {
    const result = listMemories();
    expect(result.length).toBeGreaterThanOrEqual(3);
  });

  it("filters by layer", () => {
    const result = listMemories({ layer: "user" });
    expect(result.every((r) => r.layer === "user")).toBe(true);
    expect(result.length).toBe(1);
  });

  it("filters by type", () => {
    const result = listMemories({ type: "convention" });
    expect(result).toHaveLength(1);
    expect(result[0].entry.content).toBe("use pnpm");
  });

  it("filters by minConfidence", () => {
    const result = listMemories({ minConfidence: 0.9 });
    expect(result.every((r) => r.entry.confidence >= 0.9)).toBe(true);
  });
});

describe("getMemoryPath", () => {
  it("throws for invalid layer name", () => {
    expect(() => getMemoryPath("invalid" as never)).toThrow(/Invalid memory layer/);
  });

  it("returns correct path for valid layer", () => {
    const p = getMemoryPath("session");
    expect(p).toContain(".retrospect");
    expect(p).toContain("memory-session.json");
  });
});
