# Retrospect — Claude Code Plugin

A reflective self-improvement system for Claude Code. Captures what matters from your sessions, routes learnings to the right place, and keeps your agent setup clean and effective over time.

One skill. One command. All modes.

---

## Installation

```bash
npm install && npm run build
claude plugin marketplace add ./
claude plugin install retrospect
```

---

## Commands

Everything runs through `/retrospect`. Append a mode flag for specific tasks:

| Command | What it does |
|---------|-------------|
| `/retrospect` | Quick session retrospective — surface high-signal learnings from recent activity |
| `/retrospect --deep` | Full architecture audit — conflicts, dead skills, bloat, missing rules |
| `/retrospect --apply` | Write approved patches to CLAUDE.md, skills, or hooks |
| `/retrospect --learn <target>` | Extract patterns from a file, PR, or repo |
| `/retrospect --evolve` | Propose new skills from repeated behavioral patterns |
| `/retrospect --memory [layer]` | Inspect what's stored across memory layers |
| `/retrospect --skills [path]` | Audit skills for quality issues and propose PRs |
| `/retrospect --continue <id>` | Resume from a saved checkpoint |

### Quick retrospective

```
/retrospect
```

Reads session hooks, recent git changes, and prior reflections. Surfaces what's worth keeping and where it belongs. Takes 5–10 seconds.

### Deep architecture audit

```
/retrospect --deep
```

Scans all CLAUDE.md files, skills, hooks, and memories in the repo. Finds conflicting instructions, duplicate behaviors, dead skills, and bloated CLAUDE.md sections. Reports with confidence scores and resolution suggestions.

### Apply improvements

```
/retrospect --apply
```

Shows each pending recommendation as an explicit diff and waits for approval before writing. Never applies below 70% confidence without an explicit request.

### Learn from artifacts

```
/retrospect --learn src/agents/
/retrospect --learn HEAD~5
/retrospect --learn ARCHITECTURE.md
```

Extracts conventions, patterns, and failure modes from files, diffs, or commits. Routes each pattern to the correct memory layer.

### Evolve your skill set

```
/retrospect --evolve
```

Reads evolution and meta memory to find workflows you've repeated 2+ times manually. Proposes a new SKILL.md for each. Shows a full preview before writing anything.

### Inspect memory

```
/retrospect --memory           # all layers
/retrospect --memory failure   # just the failure layer
/retrospect --memory stats     # entry counts per layer
```

### Audit and improve skills

```
/retrospect --skills
/retrospect --skills .claude/skills/
```

Finds skill files in the repo, checks them for: weak trigger descriptions, hardcoded repo-specific content, missing tool permissions, over-prescriptive bodies. For each issue found, proposes a fix. If you approve, it branches, commits, and opens a PR automatically.

---

## How It Works

### Passive Learning (Hooks)

Three hooks run silently in the background:

| Hook | Event | What It Does |
|------|-------|--------------|
| `after-edit` | PostToolUse | Logs file edit events to `.retrospect/events.log` |
| `before-command` | UserPromptSubmit | Detects learning signals in user messages |
| `session-end` | Stop | Summarizes the session, clears the event log |

**Learning signals** that get flagged:
- "you forgot", "you keep", "I've told you this"
- "always", "never", "next time"
- "don't do that", "stop doing", "remember to"
- "this repo requires", "every time"
- "make this a skill", "automate this", "hook this"

When a signal is detected, the hook injects a `systemMessage` suggesting `/retrospect`.

### Routing: Where Does a Learning Go?

The core question is always: **how general is this?**

| Scope | Where it lands |
|-------|---------------|
| Universal — applies in any project | User memory or meta memory |
| This repo — wouldn't travel elsewhere | CLAUDE.md or repo memory |
| Missing skill/hook/rule (structural gap) | Propose file edit (confidence ≥ 85%) |
| This session only | Session memory or skip |

Repo-level learnings can be specific. Global learnings must be abstracted.

### Memory Architecture

**Schemas** (committed, in `memory/`):

| Layer | Purpose |
|-------|---------|
| `session` | Temporary context, cleared each session |
| `user` | Personal preferences, travels across all repos |
| `repo` | Repo-specific conventions and constraints |
| `failure` | Repeated mistakes and anti-patterns |
| `meta` | Generalized cross-domain patterns |
| `evolution` | Versioned record of skill and memory changes |

**Runtime state** (gitignored, per-repo at `.retrospect/`):

```
.retrospect/
├── memory-session.json
├── memory-user.json
├── memory-repo.json
├── memory-failure.json
├── memory-meta.json
├── memory-evolution.json
├── reflections.json
├── session-summary.json
└── events.log
```

---

## MCP Tools

The retrospect MCP server runs as a local stdio process and exposes 9 tools:

| Tool | Status | Description |
|------|--------|-------------|
| `memory_read` | Live | Read entries from a memory layer |
| `memory_write` | Live | Write a structured entry to a memory layer |
| `memory_list` | Live | List and filter entries across layers |
| `reflect` | Live | Analyze a failure or correction into a structured Reflection object |
| `route_learning` | Live | Determine the best target for a learning |
| `classify_memory` | Live | Classify content into a layer and type |
| `create_patch` | Scaffold | Generate structured patch recommendations |
| `create_checkpoint` | Scaffold | Persist workflow state for resumption |
| `build_graph` | Scaffold | Build an instruction relationship graph |

---

## Development

```bash
# Install dependencies
npm install

# Build TypeScript → dist/
npm run build

# Run all tests (30 tests)
npm test

# Test a hook manually
echo '{"tool_name":"Edit","tool_input":{"file_path":"/tmp/test.ts"}}' \
  | node dist/hooks/after-edit.js

# Test the MCP server
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' \
  | node dist/mcp/server.js
```

### Project Layout

```
retrospect-skill/
├── .claude-plugin/plugin.json      # Plugin manifest
├── .claude-plugin/marketplace.json # Marketplace declaration (required for local install)
├── skills/retrospect/
│   ├── SKILL.md                    # Main skill (one skill for everything)
│   ├── routing-guide.md            # How routing decisions are made
│   └── modes/                      # Reference files per mode
│       ├── deep-analysis.md
│       ├── apply-mode.md
│       ├── learn.md
│       ├── evolve.md
│       ├── memory.md
│       └── skills.md
├── hooks/                          # Passive learning sensors
│   ├── hooks.json
│   ├── after-edit.ts
│   ├── before-command.ts
│   └── session-end.ts
├── mcp/                            # Stdio MCP server
│   ├── server.ts
│   ├── memory-engine.ts
│   ├── reflection-engine.ts
│   └── routing-engine.ts
├── memory/                         # JSON schemas (committed)
├── evals/evals.json                # 10 eval test cases
└── tests/                          # 30 vitest tests
```

---

## Safety

- Never overwrites CLAUDE.md or any skill without showing the diff first
- Never applies below 70% confidence without explicit user request
- Always explains WHY a change is proposed — not just what
- Hooks always exit 0 — they never block Claude execution
- Memory entries are never deleted — superseded entries are marked, not removed
- No external APIs, no secrets, fully local stdio transport
