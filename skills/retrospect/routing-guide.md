# Instruction Routing Guide

Read this when you need to manually reason about where a learning belongs, or to explain a routing decision to the user.

The MCP tool `mcp__retrospect__route_learning` implements this logic automatically — call it with a reflection and get a routing decision back. This file explains the reasoning so you can override or explain it.

## Routing Map

| Signal | Best Target | Why |
|--------|-------------|-----|
| "This repo requires X" / project-wide convention | `CLAUDE.md` | Persists across all sessions in this repo; visible to all agents |
| "Always do X" / "Never do Y" in this codebase | `CLAUDE.md` | High-signal repo convention; needs to be authoritative |
| Agent delegation behavior / subagent routing | `AGENTS.md` | Canonical place for who-does-what decisions |
| Workflow friction / repeatable process | Skill modification | Encodes the process so it runs consistently every time |
| Event-triggered behavior (on file save, on error) | Hook modification | Hooks run passively — right home for automatic reactions |
| Temporary preference (this session only) | Session memory | Low-durability; don't pollute permanent memory |
| Repeated failure in this repo | Repo memory | Durable per-repo context; will surface in future sessions |
| Repeated behavioral preference across repos | User memory | Persists globally for the user |
| Cross-workflow pattern seen 2+ times | New skill | Worth encoding once and reusing; prevents repeat work |
| Generalized cross-domain learning | Meta memory | Abstraction above specific repos or workflows |

## How Confidence Affects the Decision

- **≥ 85%**: High confidence. Propose directly for user approval. Target: CLAUDE.md, skill, or hook.
- **70–84%**: Medium confidence. Propose with clear explanation. Target: memory layers preferred over file edits.
- **50–69%**: Low confidence. Store in memory only — don't propose file edits.
- **< 50%**: Session-only. Mention it conversationally but don't persist.

## Decision Process

1. **What is the scope?** Session → session memory. Repo → CLAUDE.md or repo memory. User → user memory. Universal → meta or skill.
2. **Is it behavioral or structural?** Behavioral corrections → memory. Structural gaps (missing skill, wrong delegation) → file edits.
3. **How confident?** High confidence + structural gap → propose edit with diff. Lower → store in memory.
4. **Has it happened before?** Check `mcp__retrospect__memory_read` for failure layer. Repeated = higher confidence.

## Output Format for Routing Decisions

When presenting a routing decision, use this format:

```
Target: CLAUDE.md
Path: ./CLAUDE.md
Action: append
Confidence: 88%

Reason: The correction "always run pnpm codegen before tests" is a repo-wide workflow
requirement triggered 3 times this session. It belongs in CLAUDE.md so it persists
across all future sessions — not in memory, where it might not surface at the right time.

Proposed addition:
---
## Build workflow
Always run `pnpm codegen` before running tests. Skipping this causes type errors.
---
```
