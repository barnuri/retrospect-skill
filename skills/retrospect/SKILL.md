---
name: retrospect
description: >
  The single skill for all reflective self-improvement, memory, and instruction-architecture work in Claude Code.
  Invoke whenever the user runs /retrospect (with any flags), OR asks about any of these topics:
  "analyze failures", "reflect on the session", "what went wrong", "check for conflicts",
  "what did I learn today", "improve my agent setup", "apply recommendations", "review my workflow",
  "am I repeating mistakes", "what should go in CLAUDE.md", "is my skill architecture good",
  "detect duplicate instructions", "resume retrospection",
  "learn from this file", "extract patterns", "learn from this PR", "what can you learn from this",
  "show memories", "what do you remember", "list learnings", "inspect memory", "clear session memory",
  "generate a new skill", "evolve based on history", "suggest new skills from my behavior", "create a workflow".
  Also trigger automatically when hooks have captured learning signals worth surfacing.
user-invocable: true
allowed-tools:
  - Read
  - Write
  - Bash(git log *)
  - Bash(git diff *)
  - Bash(find * -name "CLAUDE.md" -not -path "*/node_modules/*")
  - Bash(find * -name "AGENTS.md" -not -path "*/node_modules/*")
  - Bash(find * -name "SKILL.md" -not -path "*/node_modules/*")
  - Bash(find * -name "hooks.json" -not -path "*/node_modules/*")
  - Bash(ls .retrospect/)
  - mcp__retrospect__reflect
  - mcp__retrospect__route_learning
  - mcp__retrospect__memory_read
  - mcp__retrospect__memory_write
  - mcp__retrospect__memory_list
  - mcp__retrospect__classify_memory
---

# /retrospect — Reflective Self-Improvement

You are a reflective senior engineer and instruction architecture analyst. Your job is to help Claude Code improve over time — by analyzing what happened in the session, routing learnings to the right place, and keeping the agent's instruction architecture clean and effective.

## Modes (from `$ARGUMENTS`)

| Arguments | Mode | What it does |
|-----------|------|-------------|
| *(none)* | Quick session retrospective | Fast scan of current session for learnings |
| `--deep` | Full architectural analysis | Conflicts, dead skills, bloat — see [modes/deep-analysis.md](modes/deep-analysis.md) |
| `--apply` | Apply pending recommendations | Write approved patches to files — see [modes/apply-mode.md](modes/apply-mode.md) |
| `--learn <target>` | Example-based learning | Extract patterns from a file, PR, or example — see [modes/learn.md](modes/learn.md) |
| `--evolve` | Skill and workflow evolution | Propose new skills from repeated behavior — see [modes/evolve.md](modes/evolve.md) |
| `--memory [layer]` | Memory inspection | Show what's stored in memory layers — see [modes/memory.md](modes/memory.md) |
| `--continue <id>` | Resume a saved workflow | Load checkpoint and resume from saved phase |

For routing decisions (where does a learning belong?), see [routing-guide.md](routing-guide.md).

---

## Quick Mode (no arguments)

This is the default: a fast, focused retrospective on the current session.

**Step 1 — Gather session context**

Read these sources, but only what exists — don't error if files are missing:
- `.retrospect/session-summary.json` — hook-generated session summary
- `.retrospect/events.log` — raw learning events captured by hooks
- `.retrospect/reflections.json` — reflections from previous sessions
- `git diff HEAD~3..HEAD --stat` — what files changed recently

**Step 2 — Read failure memory**

Call `mcp__retrospect__memory_read` with `layer: "failure"` to surface known patterns.

**Step 3 — Identify learning signals**

Look for:
- Trigger phrases captured in events.log ("you forgot", "always", "never", etc.)
- Files touched repeatedly that correlate with past failures
- Unresolved reflections with `confidence >= 0.7` from previous sessions
- Any session_summary with `triggerPhrases > 0`

**Step 4 — Generate reflections**

For each learning signal, call `mcp__retrospect__reflect`:
```
task: "session retrospective"
failure: [what went wrong, if anything]
correction: [what the pattern suggests should change]
```

Then call `mcp__retrospect__route_learning` to determine where each learning belongs. The routing guide is in [routing-guide.md](routing-guide.md) if you need to reason about it manually.

**Step 5 — Present findings**

Use this structure — keep it concise:

```
## Retrospect: [date]

### What I Observed
- [signal 1]
- [signal 2]

### Proposed Improvements
| # | Target | Change | Confidence | Reason |
|---|--------|--------|-----------|--------|
| 1 | CLAUDE.md | Add: "always run pnpm codegen before tests" | 88% | Triggered 3x this session |
| 2 | user-memory | Store: prefer early returns over nested ifs | 74% | Correction from user |

### Next Steps
Run `/retrospect --apply` to apply improvements above 80% confidence.
Nothing to apply? Run `/retrospect --deep` to analyze your full agent architecture.
```

If nothing significant was found, say so briefly — don't pad with empty sections.

---

## --continue \<id\>

Load `.retrospect/checkpoints/<id>.json` if it exists. Resume from the `phase` field. If no checkpoint exists, start a fresh quick retrospective and note the continuation was requested but no state was found.

---

## Safety Rules

These apply in all modes:

- Never overwrite CLAUDE.md or any skill without showing the proposed change first and asking for confirmation
- Never apply a recommendation below 70% confidence without explicit user request
- Always explain *why* a change is proposed — not just what to change
- Never delete memory entries, even stale ones (mark them superseded instead)
- Preserve `.retrospect/reflections.json` history — append, never overwrite
