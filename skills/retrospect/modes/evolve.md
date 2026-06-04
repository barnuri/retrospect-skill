# /retrospect --evolve — Skill and Workflow Evolution

Analyze behavioral history and propose new skills or workflow improvements for patterns that keep recurring.

## When This Mode Is Useful

- The same multi-step workflow has been executed manually 3+ times
- A class of failure keeps recurring despite corrections
- Meta-memory has patterns that span multiple sessions

## Step 1 — Read Behavioral History

In parallel:
- `mcp__retrospect__memory_read` with `layer: "evolution"` — versioned record of past skill creations
- `mcp__retrospect__memory_read` with `layer: "failure"` — recurring mistakes
- `mcp__retrospect__memory_read` with `layer: "meta"` — cross-session patterns

## Step 2 — Discover Existing Skills

```bash
find . -name "SKILL.md" -not -path "*/node_modules/*"
```

Read the `description:` frontmatter of each existing skill. You need this list to avoid proposing duplicates.

## Step 3 — Identify Evolution Candidates

A pattern is worth evolving into a skill when ALL of these hold:
- It appears in evolution/meta/failure memory more than 2 times
- It involves a clear sequence of **2 or more steps** (not just a single tool call)
- No existing skill already covers it

A pattern is worth evolving into a hook when:
- It should trigger automatically without user invocation
- It responds to a specific event (file saved, error occurred, session ended)

## Step 3b — Classify Scope for Each Candidate

Before proposing, classify each skill candidate as **user-scope** or **repo-scope**:

| Scope | Question | Install path |
|-------|----------|-------------|
| **User-scope** | Would this skill be useful in a completely different repo written in a different language? | `~/.claude/skills/<name>/SKILL.md` |
| **Repo-scope** | Is the workflow specific to this codebase — its conventions, tooling, or architecture? | `.claude/skills/<name>/SKILL.md` (repo root) |

**User-scope signals**: the candidate describes a general workflow (e.g., "triage a GitHub PR", "investigate a LangSmith trace", "scaffold a new API endpoint"), not anything that references this repo's file paths, frameworks, or naming conventions.

**Repo-scope signals**: the candidate references specific agents, modules, patterns, or file structures of this project (e.g., "add a new sensor agent to auto-fix-agent", "write a node test for this LangGraph project").

When in doubt, prefer repo-scope — a user-scope skill that references repo details will confuse users in other projects.

## Step 4 — Propose the Evolution

For each candidate, present this proposal and wait for user approval before writing anything:

```
## 💡 Skill Suggestion: <skill-name>

**Scope**: [User-scope (global) | Repo-scope (this project)]
**Install path**: [~/.claude/skills/<name>/SKILL.md | .claude/skills/<name>/SKILL.md]
**Evidence**: [N occurrences — list or summary]
**Type**: [new skill | skill update | new hook | CLAUDE.md rule]
**Trigger phrase**: "[the phrase a user would say to invoke this]"

### Skill Preview
---
name: <skill-name>
description: >
  [trigger description — this is what the skill-selector reads to decide relevance]
user-invocable: true
allowed-tools:
  - [tools needed]
---

# /<skill-name>

[workflow steps]
---

Apply this proposal? [y/n]
```

If proposing an **update** to an existing skill rather than a new one, show the current description and the proposed diff, not a full preview.

## Step 5 — If Approved, Write and Record

1. Create the directory and write the `SKILL.md` at the proposed path.
2. For **user-scope** skills: remind the user that `~/.claude/skills/<name>/` must be accessible to Claude Code. If they use the superpowers plugin or a local skills marketplace, suggest adding it there instead.
3. Record the creation in evolution memory:

```
mcp__retrospect__memory_write:
  layer: "evolution"
  type: "skill-creation" | "skill-update"
  content: "Created/Updated skill '<name>' [user-scope|repo-scope] to handle <pattern>"
  confidence: 0.85
  source: "--evolve"
```

## Safety Rules

- Never create a skill that duplicates an existing one — check descriptions first
- Only propose for patterns with 2+ confirmed occurrences
- Always show the full preview and ask before writing
- Hook files require a build step — note this to the user after writing
- Scope misclassification is a real failure mode: a user-scope skill with repo-specific content silently fails in other repos
