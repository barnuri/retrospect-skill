import { describe, it, expect } from "vitest";
import { reflect, detectTriggerPhrases } from "../mcp/reflection-engine.js";

describe("detectTriggerPhrases", () => {
  it('detects "you forgot" phrase', () => {
    const phrases = detectTriggerPhrases("you forgot to run the linter before committing");
    expect(phrases).toContain("you forgot");
  });

  it('detects "always" phrase', () => {
    const phrases = detectTriggerPhrases("you should always run tests before pushing");
    expect(phrases).toContain("always");
  });

  it('detects "never" phrase', () => {
    const phrases = detectTriggerPhrases("never hardcode credentials");
    expect(phrases).toContain("never");
  });

  it('detects "next time" phrase', () => {
    const phrases = detectTriggerPhrases("next time please check if the port is already in use");
    expect(phrases).toContain("next time");
  });

  it("returns empty array for text with no trigger phrases", () => {
    const phrases = detectTriggerPhrases("please make the button blue");
    expect(phrases).toHaveLength(0);
  });
});

describe("reflect", () => {
  it("generates a valid reflection object with all required fields", () => {
    const r = reflect({
      task: "deploy service",
      failure: "forgot to check if port was in use",
      correction: "always verify port availability before starting",
    });
    expect(r.id).toBeDefined();
    expect(r.timestamp).toBeDefined();
    expect(r.task).toBe("deploy service");
    expect(r.failure).toBeTruthy();
    expect(r.correction).toBeTruthy();
    expect(r.root_cause).toBeTruthy();
    expect(r.scope).toMatch(/^(session|user|repo|global)$/);
    expect(r.recommended_target).toMatch(/^(memory|claude_md|skill|hook|agents_md)$/);
    expect(r.confidence).toBeGreaterThan(0);
    expect(r.confidence).toBeLessThanOrEqual(1);
    expect(r.generalized_learning).toBeTruthy();
    expect(Array.isArray(r.trigger_phrases)).toBe(true);
  });

  it("returns confidence > 0.7 for strong correction phrases", () => {
    const r = reflect({
      task: "write code",
      failure: "",
      correction: "this repo requires pnpm, never use npm",
    });
    expect(r.confidence).toBeGreaterThan(0.7);
  });

  it("detects repo scope when repo-scoped phrases are used", () => {
    const r = reflect({
      task: "setup",
      failure: "",
      correction: "this repo requires pnpm always",
    });
    expect(r.scope).toBe("repo");
  });

  it("recommends claude_md target for repo-convention phrases", () => {
    const r = reflect({
      task: "setup",
      failure: "",
      correction: "always run pnpm install, this repo requires Node 20",
    });
    expect(r.recommended_target).toBe("claude_md");
  });

  it("returns low confidence for neutral corrections with no trigger phrases", () => {
    const r = reflect({
      task: "design",
      failure: "",
      correction: "make the button blue",
    });
    expect(r.confidence).toBeLessThan(0.6);
  });
});
