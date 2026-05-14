# Retrospect — Claude Code Plugin

A reflective self-improvement, memory evolution, and instruction-architecture optimization system for Claude Code.

Retrospect acts as a **reflective senior engineer** and **instruction architecture analyst** — analyzing your sessions, learning from corrections, and surfacing improvements to your agent setup over time.

---

## Installation

```bash
# From the plugin directory
claude plugin install .

# Or install directly from a path
claude plugin install /path/to/retrospect-skill
```

After installation, build the MCP server:

```bash
cd /path/to/retrospect-skill
npm install
npm run build
```

---

## Commands

### `/retrospect`

Quick session retrospective. Analyzes recent git changes, hook-captured events, and previous reflections to surface actionable improvements.

```bash
/retrospect
```

### `/retrospect --deep`

Deep architectural analysis. Scans all CLAUDE.md files, skills, hooks, memories, and previous reflections. Detects:
- Conflicting instructions
- Duplicate behaviors
- Bloated CLAUDE.md content
- Dead skills
- Missing workflow skills

```bash
/retrospect --deep
```

### `/retrospect --apply`

Apply approved high-confidence recommendations (confidence >= 80%). Always shows a diff and asks for explicit approval before writing.

```bash
/retrospect --apply
```

### `/retrospect --continue <workflow-id>`

Resume an interrupted retrospection workflow.

```bash
/retrospect --continue workflow_142
```

---

### `/learn <file>`

Learn patterns from a file, PR, conversation, or architecture document. Extracts conventions, patterns, and improvements, then persists them to the appropriate memory layer.

```bash
/learn src/utils/auth.ts
/learn ARCHITECTURE.md
```

---

### `/evolve`

Analyze evolution history and repeated patterns to propose new reusable skills or workflow improvements.

```bash
/evolve
```

---

### `/memory`

Inspect all memory layers and their contents.

```bash
/memory          # show all layers
/memory user     # show user memory only
/memory stats    # show statistics
```

---

## How It Works

### Passive Learning (Hooks)

Three hooks run automatically in the background:

| Hook | Event | What It Does |
|------|-------|--------------|
| `after-edit` | PostToolUse | Logs file edit events to `.retrospect/events.log` |
| `before-command` | UserPromptSubmit | Detects learning trigger phrases in user messages |
| `session-end` | Stop | Summarizes session events and clears the event log |

**Trigger phrases** that activate learning detection:
- "you forgot"
- "always" / "never"
- "next time"
- "don't do that"
- "this repo requires"
- "every time"
- "stop doing"
- "remember to"
- "you keep"

When a trigger phrase is detected, the hook returns a `systemMessage` suggesting `/retrospect`.

---

## Memory Architecture

### Plugin Schemas (committed to repo)

JSON schemas for all memory layers live in `memory/`:

| Schema | Layer |
|--------|-------|
| `session-memory.schema.json` | Temporary session context |
| `user-memory.schema.json` | User preferences and behavioral patterns |
| `repo-memory.schema.json` | Repo-specific conventions and constraints |
| `failure-memory.schema.json` | Repeated mistakes and anti-patterns |
| `meta-learning.schema.json` | Generalized cross-domain patterns |
| `evolution-history.schema.json` | Versioned skill and memory evolution log |

### Runtime State (per-repo, gitignored)

Runtime memory lives in `.retrospect/` in the current working directory. This directory is gitignored and travels with the repo.

```
.retrospect/
├── session-memory.json
├── user-memory.json
├── repo-memory.json
├── failure-memory.json
├── meta-learning.json
├── evolution-history.json
├── reflections.json
└── events.log
```

---

## MCP Tools Reference

The retrospect MCP server exposes 9 tools:

| Tool | Status | Description |
|------|--------|-------------|
| `memory_read` | Implemented | Read entries from a memory layer |
| `memory_write` | Implemented | Write a structured entry to a memory layer |
| `memory_list` | Implemented | List entries with optional filtering |
| `reflect` | Implemented | Analyze a failure/correction into a structured Reflection |
| `route_learning` | Implemented | Determine the optimal target for a learning |
| `classify_memory` | Implemented | Classify content into a memory layer and type |
| `create_patch` | Scaffold | Generate structured patch recommendations |
| `create_checkpoint` | Scaffold | Persist workflow state for resumption |
| `build_graph` | Scaffold | Build instruction relationship graph |

---

## Instruction Routing Logic

The routing engine determines WHERE a learning belongs:

| Signal | Target |
|--------|--------|
| Global repository convention | `CLAUDE.md` |
| Agent delegation behavior | `AGENTS.md` |
| Workflow process issue | Skill modification |
| Temporary preference | Session memory |
| Repeated repo failure | Repository memory |
| Repeated execution failure | Skill evolution |
| Cross-workflow pattern | New reusable skill |

---

## Development

### Run tests

```bash
npm test
```

### Build

```bash
npm run build
```

### Test a hook manually

```bash
echo '{"tool_name":"Edit","tool_input":{"file_path":"/tmp/test.ts"}}' | node dist/hooks/after-edit.js
```

### Test the MCP server

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | node dist/mcp/server.js
```

---

## Safety Guarantees

- Never blindly overwrites CLAUDE.md — always shows diffs and requires approval
- Never applies changes below 70% confidence without explicit user request
- Always explains WHY a change is proposed (reason + confidence)
- Always preserves rollback information before any modification
- Never deletes historical learning data
- Hooks always exit 0 — never block Claude execution
- No secrets, no hardcoded credentials, no external APIs — fully local
