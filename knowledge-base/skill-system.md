# Skill System

## Overview

The retrospect skill is the user-facing orchestrator. It routes `/retrospect [mode] [args]` invocations to the correct workflow, reads hook output, calls MCP tools in sequence, and handles user approval for file edits. It does **not** contain routing logic — it delegates to MCP tools.

## Progressive Disclosure (Three Levels)

| Level | What's Loaded | When |
|-------|--------------|------|
| SKILL.md frontmatter | name, description, user-invocable flag | Always — at session startup |
| SKILL.md body | Orchestration instructions, mode table, step list | When Claude determines the skill is relevant |
| Mode files (modes/*.md) | Detailed workflow steps for one specific mode | When that mode is invoked |

**Implication:** The SKILL.md body should stay under 5,000 words. Detailed per-mode logic belongs in `modes/` files. The body is a mode-dispatch table + shared preamble.

## Frontmatter Best Practices

```yaml
---
name: retrospect
description: >
  Reflective self-improvement system. Routes session learnings to the right
  memory layer or permanent rule. Use when asked to /retrospect, reflect on
  a session, capture a correction, review what went wrong, or improve
  CLAUDE.md / skill files.

  Do NOT use for general questions about how Claude Code works — only use
  when actively capturing or reviewing a session learning.
user-invocable: true
path:
  - ".retrospect/**"    # Auto-activates when memory files are touched
allowed-tools:
  # -- Memory tools --
  - mcp__retrospect__memory_read
  - mcp__retrospect__memory_write
  - mcp__retrospect__memory_list
  # -- Intelligence tools --
  - mcp__retrospect__reflect
  - mcp__retrospect__route_learning
  - mcp__retrospect__classify_memory
  # -- Git/file tools --
  - Read
  - Write
  - Edit
  - Bash(git log *)
  - Bash(git diff *)
  - Bash(git status)
  - Bash(git remote *)
  - Bash(git rev-parse *)
  # -- PR tools --
  - Bash(gh pr create *)
  - Bash(gh pr list *)
  # -- Discovery tools --
  - Bash(find * -name "CLAUDE.md" -not -path "*/node_modules/*")
  - Bash(find * -name "SKILL.md" -not -path "*/node_modules/*")
  - Bash(find * -name "hooks.json" -not -path "*/node_modules/*")
  # -- Process tools --
  - Bash(bun *)
  - Bash(lsof -ti :3456)
---
```

**`path` field:** Declares file path patterns. When Claude touches any `.retrospect/**` file during a session, the skill auto-activates — no explicit `/retrospect` invocation needed.

**`description` field:** Serves two audiences: (1) the parent model deciding whether to invoke the skill, (2) Claude itself when searching skills. Write it as a precise routing brief. Include negative triggers ("Do NOT use for...") to prevent over-triggering on general meta-questions.

**`allowed-tools`:** Enforced at the API level — not just a hint. Group tools with comments. Modes that need only a subset of tools can declare their own narrower tool sets in mode files.

## Mode Routing

The skill body should open with a mode-dispatch table:

```markdown
## Modes

| $ARGUMENTS | Mode | Entry file |
|-----------|------|------------|
| (empty) | Quick retrospective | inline |
| --deep | Full architecture audit | modes/deep-analysis.md |
| --apply | Apply pending patches | modes/apply-mode.md |
| --learn <target> | Extract patterns | modes/learn.md |
| --evolve | Propose new skills | modes/evolve.md |
| --memory [layer] | Inspect memory | modes/memory.md |
| --skills [path] | Audit skills | modes/skills.md |
| --ui | Launch web UI | modes/ui.md |
| --continue <id> | Resume checkpoint | modes/continue.md |
```

## Mode Files

Each mode file in `modes/` should be self-contained:
- Numbered steps
- Exact tool calls with expected inputs/outputs
- Decision points with explicit criteria
- Output format

Current mode files and their status:
- `quick.md` — inline in SKILL.md (should be extracted)
- `deep-analysis.md` — step 1 runs 12 find commands sequentially (should parallelize)
- `apply-mode.md` — no atomic transaction on failed write
- `learn.md` — pattern detection is manual (model judgment only)
- `evolve.md` — scope misclassification not prevented before write
- `memory.md` — no sorting/filtering in large entry display
- `skills.md` — PR creation assumes GitHub
- `ui.md` — server binary search may find wrong server.js

## Key Design Constraints

### Skill as orchestrator, not decision-maker
The skill reads → calls MCP tools → presents findings → handles approval → applies. It does not encode routing logic, confidence calculations, or layer assignment. Those live in the MCP server engines.

### Never auto-apply ≥85% proposals
Always show the diff and wait for explicit approval. This is enforced by the skill's apply flow, not by the MCP server.

### `omitProjectConfig: true` for spawned subagents
When the skill spawns agents for classification or deep analysis work, set `omitProjectConfig: true`. A classification agent does not need project CI setup or Linear issue format — irrelevant context wastes tokens.

## SKILL.md Size

Current SKILL.md: ~270 lines. Target: split so SKILL.md body ≤ 200 lines (mode table + shared preamble) and all detailed mode logic lives in `modes/` files.

The guide explicitly states: "Keep SKILL.md under 5,000 words. Move detailed docs to references/." For a routing skill, the routing guide and confidence calibration specs belong in `references/routing-logic.md` and `references/confidence-calibration.md`.

## Auto-activation via `path` Patterns

If the skill declares `path: [".retrospect/**"]`, it activates automatically when the agent reads or writes any `.retrospect/` file. This means:
- After a session where hooks wrote to events.log, the skill is ready without explicit invocation
- When the user asks Claude to check a memory file, the skill context is already loaded

This is the most frictionless UX: the retrospect system becomes ambient rather than requiring a deliberate `/retrospect` command.
