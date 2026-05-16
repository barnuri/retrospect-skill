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

A pattern is worth evolving into a skill when:
- It appears in evolution/meta/failure memory more than 2 times
- It involves a clear sequence of steps (not just a single tool call)
- No existing skill already covers it

A pattern is worth evolving into a hook when:
- It should trigger automatically without user invocation
- It responds to a specific event (file saved, error occurred, session ended)

## Step 4 — Propose the Evolution

For each candidate, present this proposal and wait for user approval before writing anything:

```
## Evolution Proposal: <skill-name>

**Evidence**: [N occurrences — list or summary]
**Type**: [new skill | new hook | CLAUDE.md rule]
**Proposed path**: [.claude/skills/<name>/SKILL.md | hooks/<name>.ts]

### Skill Preview
---
name: <skill-name>
description: >
  [trigger description]
user-invocable: true
allowed-tools:
  - [tools needed]
---

# /<skill-name>

[workflow steps]
---

Apply this proposal? [y/n]
```

## Step 5 — If Approved, Write and Record

1. Write the SKILL.md (or hook file) at the proposed path
2. Record the creation in evolution memory:
```
mcp__retrospect__memory_write:
  layer: "evolution"
  type: "skill-creation"
  content: "Created skill '<name>' to handle <pattern>"
  confidence: 0.85
  source: "--evolve"
```

## Safety Rules

- Never create a skill that duplicates an existing one — check descriptions first
- Only propose for patterns with 2+ confirmed occurrences
- Always show the full preview and ask before writing
- Hook files require a build step — note this to the user after writing
