import type { ReflectionScope, ReflectionTarget } from "./reflection-engine.js";

export interface TriggerPattern {
  readonly phrase: string;
  readonly weight: number;
  readonly scopeHint: ReflectionScope;
  readonly targetHint: ReflectionTarget;
}

export const TRIGGER_PATTERNS: readonly TriggerPattern[] = [
  { phrase: "you forgot",         weight: 0.80, scopeHint: "user",   targetHint: "memory"    },
  { phrase: "always",             weight: 0.75, scopeHint: "repo",   targetHint: "claude_md" },
  { phrase: "never",              weight: 0.75, scopeHint: "repo",   targetHint: "claude_md" },
  { phrase: "next time",          weight: 0.70, scopeHint: "user",   targetHint: "memory"    },
  { phrase: "don't do that",      weight: 0.85, scopeHint: "user",   targetHint: "memory"    },
  { phrase: "this repo requires", weight: 0.90, scopeHint: "repo",   targetHint: "claude_md" },
  { phrase: "every time",         weight: 0.80, scopeHint: "repo",   targetHint: "claude_md" },
  { phrase: "stop doing",         weight: 0.85, scopeHint: "user",   targetHint: "memory"    },
  { phrase: "remember to",        weight: 0.70, scopeHint: "user",   targetHint: "memory"    },
  { phrase: "you keep",           weight: 0.80, scopeHint: "user",   targetHint: "memory"    },
  { phrase: "automate this",      weight: 0.80, scopeHint: "repo",   targetHint: "hook"      },
  { phrase: "hook this",          weight: 0.85, scopeHint: "repo",   targetHint: "hook"      },
  { phrase: "run automatically",  weight: 0.80, scopeHint: "repo",   targetHint: "hook"      },
  { phrase: "make this a skill",  weight: 0.85, scopeHint: "global", targetHint: "skill"     },
  { phrase: "create a skill",     weight: 0.85, scopeHint: "global", targetHint: "skill"     },
  { phrase: "add to workflow",    weight: 0.80, scopeHint: "repo",   targetHint: "skill"     },
  { phrase: "delegate to",        weight: 0.85, scopeHint: "global", targetHint: "agents_md" },
  { phrase: "use a subagent",     weight: 0.85, scopeHint: "global", targetHint: "agents_md" },
  { phrase: "specialized agent",  weight: 0.80, scopeHint: "global", targetHint: "agents_md" },
];

/** Plain phrase strings for hooks that only need detection, not metadata. */
export const TRIGGER_PHRASES: readonly string[] = TRIGGER_PATTERNS.map((p) => p.phrase);
