# Project Overview

## What It Is

A Claude Code plugin that makes the agent reflective and self-improving. After sessions, it routes learnings to exactly the right place — CLAUDE.md for universal rules, repo memory for project conventions, failure memory for recurring mistakes, skill files for repeated workflows — instead of dumping everything in one place or losing it entirely.

## Value Proposition

Most Claude Code setups accumulate debt: CLAUDE.md grows bloated, skills become stale, the same corrections are given session after session. Retrospect closes this loop by:

1. **Passively capturing** corrections, trigger phrases, and file patterns via hooks (no user action needed)
2. **Routing intelligently** to the right target based on scope (session/repo/global), type (preference/convention/failure), and confidence
3. **Gating by confidence** so only well-evidenced learnings become permanent rules
4. **Surfacing via /retrospect** — one command, multiple modes for different workflows

## Install Flow

```bash
git clone https://github.com/barnuri/retrospect-skill
cd retrospect-skill
bun install          # postinstall runs bun run build automatically
claude plugin marketplace add ./
claude plugin install retrospect
```

After install: hooks start silently. MCP server starts. `/retrospect` skill is available.

## Commands

| Command | Purpose |
|---------|---------|
| `/retrospect` | Quick session retrospective — surfaces signal |
| `/retrospect --deep` | Full architecture audit: conflicts, dead skills, bloat |
| `/retrospect --apply` | Write approved patches (shows diff first) |
| `/retrospect --learn <target>` | Extract patterns from file, PR, git diff |
| `/retrospect --evolve` | Propose new skills from repeated manual workflows |
| `/retrospect --memory [layer]` | Inspect memory layers |
| `/retrospect --skills [path]` | Audit skill files for quality issues |
| `/retrospect --ui` | Launch local web UI at http://localhost:3456 |
| `/retrospect --continue <id>` | Resume a saved workflow checkpoint |

## Project Layout

```
retrospect-skill/
├── .claude-plugin/          Plugin manifest (name, MCP server, hooks, skills)
├── skills/retrospect/       Main skill + mode files + routing guide
├── hooks/                   Passive TypeScript sensors (compiled to dist/)
├── mcp/                     Stdio MCP server — the intelligence layer
├── memory/                  JSON schemas for memory layers (committed)
├── ui/                      Optional Express+React web dashboard
├── tests/                   Vitest test suite (30+ passing tests)
├── scripts/                 sync-cache.js for post-build cache sync
└── knowledge-base/          This folder — project understanding
```

## Technology Stack

- **Runtime:** Bun 1.2+
- **Language:** TypeScript (strict mode, NodeNext modules)
- **Compiler:** tsc (MCP + hooks), Vite (UI)
- **Test runner:** Vitest
- **UI:** React 19 + Express
- **Plugin protocol:** Claude Code Plugin API + MCP stdio transport
