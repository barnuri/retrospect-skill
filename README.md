# Retrospect — Claude Code Plugin

> A reflective self-improvement system for Claude Code. Captures what matters from your sessions, routes learnings to exactly the right place, and keeps your agent setup clean and effective over time.

<!-- demo-gif -->
![Retrospect UI](assets/demo.gif)
<!-- /demo-gif -->

One skill. One command. All modes.

---

## What it does

- **Passive learning** — hooks silently log corrections, trigger phrases, and file patterns in the background, with zero interruption to your flow
- **Routing intelligence** — determines *where* a learning belongs: CLAUDE.md, a memory layer, a skill file, a hook, or nowhere — the decision is reasoned, not random
- **Confidence gates** — ≥ 85% proposes a file edit for your approval; 70–84% writes to memory and flags it as a candidate rule; < 70% stores temporarily or skips
- **Architecture audits** — surfaces conflicting instructions, dead skills, duplicate rules, and CLAUDE.md sections that have grown stale
- **Skill evolution** — detects repeated manual workflows and proposes new SKILL.md files for each

---

## Install

```bash
git clone https://github.com/barnuri/retrospect-skill
cd retrospect-skill
npm install && npm run build
claude plugin marketplace add ./
claude plugin install retrospect
```

That's it. Hooks and the MCP server start automatically with the next Claude Code session.

---

## Quickstart

### After any session

```
/retrospect
```

Reads the session hook data, recent git changes, and prior reflections. Surfaces what's worth keeping. Takes 5–10 seconds. If nothing stands out, it says so — it won't manufacture learnings to fill space.

---

## Real-world examples

### 1. Capturing repeated project conventions

You're working on a Python automation project — a script that reads a shopping list from a cloud notes app and re-sorts it by category using an AI model. After several sessions, Claude keeps reaching for the system Python instead of the virtualenv. Each time, you correct it:

> "Use `.venv/bin/python`, not the system Python — Homebrew Python blocks pip install."

After the third correction, Retrospect flags the pattern:

```
## Retrospect: May 15

### Signals
- "use .venv" correction appeared 3 times (sessions 2, 4, 5) — this is signal, not noise

### Proposed Improvements
| Target   | Change                                                   | Confidence | Why              |
|----------|----------------------------------------------------------|------------|------------------|
| CLAUDE.md | Add: "Always use `.venv/bin/python`. System Python (Homebrew) blocks pip install." | 91%  | 3× correction   |
| repo-memory | Store: Python env constraint for this project          | 91%        | Same reason      |

/retrospect --apply   to write the 91% rule to CLAUDE.md
```

Running `/retrospect --apply` shows the exact diff before writing anything. One confirmation and it's in CLAUDE.md — Claude won't forget it again.

---

### 2. Improving a Claude Code plugin's skill quality

You built a Claude Code plugin that delivers real-time alerts — a skill with an MCP server that integrates with a public API. The skill works, but its trigger description keeps missing queries users phrase differently:

> "check for alerts in my area" → skill doesn't fire  
> "any active warnings?" → skill doesn't fire

After running `/retrospect --skills`, Retrospect audits the SKILL.md:

```
## Skills Audit

Found 1 skill with quality issues.

### check-alerts
Issue: Trigger description lists exact phrases but misses paraphrases (confidence 86%)

Current description opens with: "Use when the user types '/check-alerts' or asks about missile alerts."

Proposed fix:
- Expand trigger to cover: "check for alerts", "active warnings", "are there alerts",
  "safety status", "emergency notifications", questions about specific cities

Would you like me to open a PR with this improvement? [y/n]
```

One `y` and Retrospect branches, commits the improved description, and opens a pull request.

---

### 3. Learning from repeated failures in a TypeScript library

You're building an OpenAPI code generator — a tool that takes Swagger specs and generates typed client code and MCP server stubs. The same pattern keeps appearing across sessions: generated async functions missing `await` on Promise chains inside the controller builders.

After `/retrospect --deep`:

```
## Deep Analysis

### Failure patterns (from failure memory)
- "missing await in async controller generators" — seen in sessions 3, 7, 11
  → Affects generated output in 3 different controller files each time
  → Root cause: template literal interpolation loses the await annotation

### Proposed
| Target        | Change                                                         | Confidence |
|---------------|----------------------------------------------------------------|------------|
| CLAUDE.md     | Add: "Generated controller functions that call client methods  | 88%        |
|               | must always await the result. Check template interpolations    |            |
|               | for dropped await annotations before writing output."          |            |
| failure-memory | Store: async/await pattern failure for future cross-session tracking | 88% |
```

Running `/retrospect --apply` writes the rule. The generator doesn't repeat the mistake in subsequent sessions.

---

## Commands

| Command | What it does |
|---------|-------------|
| `/retrospect` | Quick session retrospective — surfaces signal from recent activity |
| `/retrospect --deep` | Full architecture audit — conflicts, dead skills, duplicate rules, bloat |
| `/retrospect --apply` | Write approved patches to CLAUDE.md, skills, or hooks (shows diff first) |
| `/retrospect --learn <target>` | Extract patterns from a file, PR, commit range, or directory |
| `/retrospect --evolve` | Propose new skills from repeated manual behavioral patterns |
| `/retrospect --memory [layer]` | Inspect stored entries across all memory layers |
| `/retrospect --memory failure` | Inspect just the failure layer |
| `/retrospect --memory stats` | Entry counts per layer |
| `/retrospect --skills` | Audit all skill files in this repo for quality issues |
| `/retrospect --skills .claude/skills/` | Audit skills in a specific path |
| `/retrospect --ui` | Launch the local web UI at http://localhost:3456 |
| `/retrospect --continue <id>` | Resume from a saved workflow checkpoint |

---

## How It Works

### Passive learning (hooks)

Three hooks run silently in the background — they never block Claude execution and always exit 0:

| Hook | Event | What it captures |
|------|-------|-----------------|
| `after-edit` | PostToolUse | File edit events → `.retrospect/events.log` |
| `before-command` | UserPromptSubmit | Learning signals in user messages |
| `session-end` | Stop | Session summary, clears the event log |

**Learning signals** that trigger a suggestion to run `/retrospect`:
- "you forgot", "you keep", "I've told you this"
- "always", "never", "next time"
- "don't do that", "stop doing", "remember to"
- "this repo requires", "every time"
- "make this a skill", "automate this", "hook this"

When a signal is detected, the hook injects a prompt suggesting you run `/retrospect`.

### Routing intelligence

The core question before every write: **how general is this?**

| Scope | Where it lands |
|-------|---------------|
| Universal — applies in any project, any language | User memory or meta memory |
| This repo — wouldn't travel elsewhere | CLAUDE.md or repo memory |
| Missing skill, hook, or hard rule (structural gap) | File edit proposed at ≥ 85% confidence |
| This session only — unlikely to recur | Session memory or skip |

Repo learnings can be precise. Global learnings must be abstracted — "use guard clauses in this repo" stays local; "guard clauses reduce nesting depth and make early returns explicit" becomes a universal insight.

### Memory architecture

**Schemas** live in `memory/` — committed, versioned, team-shareable.

**Runtime state** lives in `.retrospect/` — gitignored, per-repo, travels with the developer:

```
.retrospect/
├── memory-session.json    # Cleared each session
├── memory-user.json       # Personal preferences, any repo
├── memory-repo.json       # Repo-specific conventions
├── memory-failure.json    # Repeated mistakes and anti-patterns
├── memory-meta.json       # Generalized cross-domain patterns
├── memory-evolution.json  # Versioned record of changes
├── reflections.json       # Structured failure analyses
├── applied.json           # Log of every write + patch applied
└── session-summary.json   # Hook-written session summary
```

---

## Local Web UI

The optional UI lets you browse all memory layers, reflections, session events, and applied patches in a dark-mode dashboard:

```
/retrospect --ui
```

Opens at `http://localhost:3456`. Polls every 5 seconds. Use the project selector in the sidebar to switch between repos.

---

## MCP Tools

The retrospect MCP server runs as a local stdio process (no cloud, no external APIs):

| Tool | Status | Description |
|------|--------|-------------|
| `memory_read` | Live | Read entries from a memory layer |
| `memory_write` | Live | Write a structured entry to a memory layer |
| `memory_list` | Live | List and filter entries across layers |
| `reflect` | Live | Analyze a failure into a structured Reflection object |
| `route_learning` | Live | Determine the best target for a learning |
| `classify_memory` | Live | Classify content into a layer and type |
| `create_patch` | Scaffold | Generate structured patch recommendations |
| `create_checkpoint` | Scaffold | Persist workflow state for resumption |
| `build_graph` | Scaffold | Build an instruction relationship graph |

---

## Safety

- Never overwrites any file without showing the proposed diff first
- Never applies below 70% confidence without explicit user request
- Always explains *why* a change is proposed — not just what
- Hooks always exit 0 — they never interrupt Claude
- Memory entries are never deleted — superseded entries are marked, not removed
- No external APIs, no cloud services, fully local stdio transport

---

## Development

```bash
# Install dependencies
npm install --registry https://registry.npmjs.org

# Build TypeScript → dist/
npm run build

# Run all tests
npm test

# Test a hook manually
echo '{"tool_name":"Edit","tool_input":{"file_path":"/tmp/test.ts"}}' \
  | node dist/hooks/after-edit.js

echo '{"tool_name":"Bash","tool_response":{"isError":true,"content":[{"type":"text","text":"permission denied"}]}}' \
  | node dist/hooks/after-error.js

# Test the MCP server
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' \
  | node dist/mcp/server.js
```

### Project layout

```
retrospect-skill/
├── .claude-plugin/
│   ├── plugin.json          # Plugin manifest
│   └── marketplace.json     # Required for local install
├── skills/retrospect/
│   ├── SKILL.md             # Main skill — one file, all modes
│   ├── routing-guide.md     # Routing decision logic
│   └── modes/               # Reference files per mode
├── hooks/                   # Passive learning sensors
│   ├── hooks.json
│   ├── after-edit.ts
│   ├── before-command.ts
│   └── session-end.ts
├── mcp/                     # Stdio MCP server
│   ├── server.ts
│   ├── memory-engine.ts
│   ├── reflection-engine.ts
│   └── routing-engine.ts
├── memory/                  # JSON schemas (committed)
├── ui/                      # Optional local web dashboard
├── tests/                   # Vitest test suite
└── assets/                  # Demo screenshots and GIF
```

---

## Regenerating the demo

A project-level skill keeps the demo video current as the UI evolves:

```
/demo-video
```

This seeds the UI with realistic fixture data, captures screenshots of every tab using Playwright, assembles them into `assets/demo.gif`, and updates this README automatically.

---

## License

MIT
