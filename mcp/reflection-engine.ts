import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

export type ReflectionScope = "session" | "user" | "repo" | "global";
export type ReflectionTarget =
  | "memory"
  | "claude_md"
  | "skill"
  | "hook"
  | "agents_md";

export interface Reflection {
  readonly id: string;
  readonly timestamp: string;
  readonly task: string;
  readonly failure: string;
  readonly correction: string;
  readonly root_cause: string;
  readonly scope: ReflectionScope;
  readonly recommended_target: ReflectionTarget;
  readonly confidence: number;
  readonly generalized_learning: string;
  readonly trigger_phrases: readonly string[];
}

interface TriggerPattern {
  readonly phrase: string;
  readonly weight: number;
  readonly scopeHint: ReflectionScope;
  readonly targetHint: ReflectionTarget;
}

const TRIGGER_PATTERNS: readonly TriggerPattern[] = [
  { phrase: "you forgot", weight: 0.8, scopeHint: "user", targetHint: "memory" },
  { phrase: "always", weight: 0.75, scopeHint: "repo", targetHint: "claude_md" },
  { phrase: "never", weight: 0.75, scopeHint: "repo", targetHint: "claude_md" },
  { phrase: "next time", weight: 0.7, scopeHint: "user", targetHint: "memory" },
  { phrase: "don't do that", weight: 0.85, scopeHint: "user", targetHint: "memory" },
  { phrase: "this repo requires", weight: 0.9, scopeHint: "repo", targetHint: "claude_md" },
  { phrase: "every time", weight: 0.8, scopeHint: "repo", targetHint: "claude_md" },
  { phrase: "stop doing", weight: 0.85, scopeHint: "user", targetHint: "memory" },
  { phrase: "remember to", weight: 0.7, scopeHint: "user", targetHint: "memory" },
  { phrase: "you keep", weight: 0.8, scopeHint: "user", targetHint: "memory" },
  { phrase: "automate this", weight: 0.8, scopeHint: "repo", targetHint: "hook" },
  { phrase: "hook this", weight: 0.85, scopeHint: "repo", targetHint: "hook" },
  { phrase: "run automatically", weight: 0.8, scopeHint: "repo", targetHint: "hook" },
  { phrase: "make this a skill", weight: 0.85, scopeHint: "global", targetHint: "skill" },
  { phrase: "create a skill", weight: 0.85, scopeHint: "global", targetHint: "skill" },
  { phrase: "add to workflow", weight: 0.8, scopeHint: "repo", targetHint: "skill" },
  { phrase: "delegate to", weight: 0.85, scopeHint: "global", targetHint: "agents_md" },
  { phrase: "use a subagent", weight: 0.85, scopeHint: "global", targetHint: "agents_md" },
  { phrase: "specialized agent", weight: 0.8, scopeHint: "global", targetHint: "agents_md" },
];

function detectTriggers(text: string): TriggerPattern[] {
  const lower = text.toLowerCase();
  return TRIGGER_PATTERNS.filter((p) => lower.includes(p.phrase));
}

function computeConfidence(triggers: TriggerPattern[]): number {
  if (triggers.length === 0) { return 0.3; }
  const maxWeight = Math.max(...triggers.map((t) => t.weight));
  const bonus = Math.min((triggers.length - 1) * 0.05, 0.15);
  return Math.min(maxWeight + bonus, 0.99);
}

function inferScope(triggers: TriggerPattern[]): ReflectionScope {
  if (triggers.length === 0) { return "session"; }
  const counts: Record<ReflectionScope, number> = {
    session: 0,
    user: 0,
    repo: 0,
    global: 0,
  };
  for (const t of triggers) {
    counts[t.scopeHint]++;
  }
  return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] as ReflectionScope | undefined) ?? "session";
}

function inferTarget(triggers: TriggerPattern[]): ReflectionTarget {
  if (triggers.length === 0) { return "memory"; }
  const counts: Record<ReflectionTarget, number> = {
    memory: 0,
    claude_md: 0,
    skill: 0,
    hook: 0,
    agents_md: 0,
  };
  for (const t of triggers) {
    counts[t.targetHint]++;
  }
  return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] as ReflectionTarget | undefined) ?? "memory";
}

function generalize(correction: string, triggers: TriggerPattern[]): string {
  if (triggers.length === 0) {
    return `Session-scoped learning: ${correction.slice(0, 120)}`;
  }
  const phrases = triggers.map((t) => t.phrase).join(", ");
  return `When phrases like "${phrases}" are detected, apply: ${correction.slice(0, 200)}`;
}

function inferRootCause(failure: string, correction: string): string {
  if (failure.length === 0) {
    return "User correction without explicit failure description.";
  }
  return `Failure: "${failure.slice(0, 80)}" — corrected to: "${correction.slice(0, 80)}"`;
}

export interface ReflectInput {
  readonly task: string;
  readonly failure: string;
  readonly correction: string;
}

export function reflect(input: ReflectInput): Reflection {
  const triggers = detectTriggers(`${input.failure} ${input.correction}`);
  const confidence = computeConfidence(triggers);
  const scope = inferScope(triggers);
  const target = inferTarget(triggers);

  return {
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    task: input.task,
    failure: input.failure,
    correction: input.correction,
    root_cause: inferRootCause(input.failure, input.correction),
    scope,
    recommended_target: target,
    confidence,
    generalized_learning: generalize(input.correction, triggers),
    trigger_phrases: triggers.map((t) => t.phrase),
  };
}

export function persistReflection(reflection: Reflection): void {
  const dir = path.join(process.cwd(), ".retrospect");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const filePath = path.join(dir, "reflections.json");
  let existing: Reflection[] = [];
  if (fs.existsSync(filePath)) {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      existing = Array.isArray(parsed) ? (parsed as Reflection[]) : [];
    } catch {
      existing = [];
    }
  }
  fs.writeFileSync(filePath, JSON.stringify([...existing, reflection], null, 2));
}

export function detectTriggerPhrases(text: string): string[] {
  return detectTriggers(text).map((t) => t.phrase);
}
