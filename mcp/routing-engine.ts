import type { Reflection, ReflectionTarget } from "./reflection-engine.js";

const CONFIDENCE_MEMORY = 0.7;
const CONFIDENCE_FILE_EDIT = 0.85;
const CONFIDENCE_REPO_PATTERN = 0.6;

export type RoutingAction = "append" | "create" | "modify" | "memory_write";

export interface RoutingDecision {
  readonly target: string;
  readonly targetPath: string;
  readonly reason: string;
  readonly confidence: number;
  readonly action: RoutingAction;
}

interface RoutingRule {
  readonly name: string;
  readonly matches: (reflection: Reflection) => boolean;
  readonly decide: (reflection: Reflection) => RoutingDecision;
}

const ROUTING_RULES: readonly RoutingRule[] = [
  {
    name: "repo-convention-to-claude-md",
    matches: (r) =>
      r.scope === "repo" &&
      r.recommended_target === "claude_md" &&
      r.confidence >= CONFIDENCE_MEMORY,
    decide: (r) => ({
      target: "CLAUDE.md",
      targetPath: "./CLAUDE.md",
      reason: `High-confidence repo-scoped learning (${(r.confidence * 100).toFixed(0)}%) indicating a repository-wide convention. CLAUDE.md ensures the rule persists across all sessions in this repo.`,
      confidence: r.confidence,
      action: "append",
    }),
  },
  {
    name: "delegation-to-agents-md",
    matches: (r) =>
      r.recommended_target === "agents_md" ||
      r.failure.toLowerCase().includes("delegat") ||
      r.correction.toLowerCase().includes("delegat"),
    decide: (r) => ({
      target: "AGENTS.md",
      targetPath: "./AGENTS.md",
      reason: `Delegation behavior detected. AGENTS.md is the canonical location for agent routing and sub-agent delegation rules.`,
      confidence: r.confidence,
      action: "append",
    }),
  },
  {
    name: "cross-workflow-to-new-skill",
    matches: (r) =>
      r.scope === "global" ||
      (r.confidence >= CONFIDENCE_FILE_EDIT && r.recommended_target === "skill"),
    decide: (r) => ({
      target: "new-skill",
      targetPath: ".claude/skills/",
      reason: `Cross-workflow pattern with high confidence (${(r.confidence * 100).toFixed(0)}%). Recommend creating a new reusable skill to encode this behavior.`,
      confidence: r.confidence,
      action: "create",
    }),
  },
  {
    name: "workflow-issue-to-skill",
    matches: (r) =>
      r.recommended_target === "skill" ||
      r.failure.toLowerCase().includes("workflow") ||
      r.failure.toLowerCase().includes("skill"),
    decide: (r) => ({
      target: "skill",
      targetPath: ".claude/skills/",
      reason: `Workflow friction detected. The correction describes a repeatable process improvement that belongs in a skill file to ensure consistent execution.`,
      confidence: r.confidence,
      action: "modify",
    }),
  },
  {
    name: "hook-issue-to-hook",
    matches: (r) => r.recommended_target === "hook",
    decide: (r) => ({
      target: "hook",
      targetPath: "./hooks/",
      reason: `Event-driven behavior detected. This should be captured as a hook to run automatically without user intervention.`,
      confidence: r.confidence,
      action: "modify",
    }),
  },
  {
    name: "session-temp-to-session-memory",
    matches: (r) => r.scope === "session",
    decide: (r) => ({
      target: "session-memory",
      targetPath: ".retrospect/session-memory.json",
      reason: `Session-scoped learning (confidence ${(r.confidence * 100).toFixed(0)}%). Storing as session memory — will not persist beyond the current session.`,
      confidence: r.confidence,
      action: "memory_write",
    }),
  },
  {
    name: "repeated-repo-failure-to-repo-memory",
    matches: (r) =>
      r.scope === "repo" &&
      r.recommended_target === "memory" &&
      r.confidence >= CONFIDENCE_REPO_PATTERN,
    decide: (r) => ({
      target: "repo-memory",
      targetPath: ".retrospect/repo-memory.json",
      reason: `Repeated repo-scoped failure pattern (confidence ${(r.confidence * 100).toFixed(0)}%). Storing in repository memory for future sessions in this repo.`,
      confidence: r.confidence,
      action: "memory_write",
    }),
  },
  {
    name: "user-pattern-to-user-memory",
    matches: (r) =>
      r.scope === "user" && r.recommended_target === "memory",
    decide: (r) => ({
      target: "user-memory",
      targetPath: ".retrospect/user-memory.json",
      reason: `User behavioral pattern detected (confidence ${(r.confidence * 100).toFixed(0)}%). Storing in user memory to apply across all repos.`,
      confidence: r.confidence,
      action: "memory_write",
    }),
  },
];

const FALLBACK_RULE: RoutingDecision = {
  target: "meta-memory",
  targetPath: ".retrospect/meta-learning.json",
  reason:
    "No specific routing rule matched. Storing in meta-learning memory for future pattern analysis.",
  confidence: 0.3,
  action: "memory_write",
};

export function routeLearning(reflection: Reflection): RoutingDecision {
  for (const rule of ROUTING_RULES) {
    if (rule.matches(reflection)) {
      return rule.decide(reflection);
    }
  }
  return FALLBACK_RULE;
}

const SCOPE_BY_TARGET: Partial<Record<ReflectionTarget, "repo" | "global" | "user">> = {
  claude_md: "repo",
  agents_md: "repo",
  skill: "global",
  hook: "repo",
};

export function routeByTarget(target: ReflectionTarget, confidence: number): RoutingDecision {
  const syntheticReflection: Reflection = {
    id: "synthetic",
    timestamp: new Date().toISOString(),
    task: "",
    failure: "",
    correction: "",
    root_cause: "",
    scope: SCOPE_BY_TARGET[target] ?? "user",
    recommended_target: target,
    confidence,
    generalized_learning: "",
    trigger_phrases: [],
  };
  return routeLearning(syntheticReflection);
}
