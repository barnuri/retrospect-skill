import { describe, it, expect } from "vitest";
import { routeLearning } from "../mcp/routing-engine.js";
import type { Reflection } from "../mcp/reflection-engine.js";

function makeReflection(overrides: Partial<Reflection>): Reflection {
  return {
    id: "test-id",
    timestamp: new Date().toISOString(),
    task: "test task",
    failure: "",
    correction: "test correction",
    root_cause: "test cause",
    scope: "user",
    recommended_target: "memory",
    confidence: 0.75,
    generalized_learning: "test learning",
    trigger_phrases: [],
    ...overrides,
  };
}

describe("routeLearning", () => {
  it("routes repo-scoped, high-confidence, claude_md target to CLAUDE.md", () => {
    const reflection = makeReflection({
      scope: "repo",
      recommended_target: "claude_md",
      confidence: 0.85,
    });
    const decision = routeLearning(reflection);
    expect(decision.target).toBe("CLAUDE.md");
    expect(decision.action).toBe("append");
    expect(decision.confidence).toBeGreaterThan(0.7);
  });

  it("routes delegation-flavored reflection to AGENTS.md", () => {
    const reflection = makeReflection({
      failure: "wrong agent delegation",
      correction: "delegate to the specialized agent for this task",
    });
    const decision = routeLearning(reflection);
    expect(decision.target).toBe("AGENTS.md");
  });

  it("routes session-scoped, low-confidence reflection to session memory", () => {
    const reflection = makeReflection({
      scope: "session",
      recommended_target: "memory",
      confidence: 0.4,
    });
    const decision = routeLearning(reflection);
    expect(decision.target).toBe("session-memory");
    expect(decision.action).toBe("memory_write");
  });

  it("routes repeated repo failure to repo memory", () => {
    const reflection = makeReflection({
      scope: "repo",
      recommended_target: "memory",
      confidence: 0.75,
    });
    const decision = routeLearning(reflection);
    expect(decision.target).toBe("repo-memory");
    expect(decision.action).toBe("memory_write");
  });

  it("routes user-scoped memory to user memory", () => {
    const reflection = makeReflection({
      scope: "user",
      recommended_target: "memory",
      confidence: 0.8,
    });
    const decision = routeLearning(reflection);
    expect(decision.target).toBe("user-memory");
    expect(decision.action).toBe("memory_write");
  });

  it("always returns a reason explaining the routing decision", () => {
    const reflection = makeReflection({ scope: "session", confidence: 0.3 });
    const decision = routeLearning(reflection);
    expect(decision.reason.length).toBeGreaterThan(10);
  });
});
