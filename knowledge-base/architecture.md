# Architecture

## System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Claude Code User                             │
└────────────────────────────┬────────────────────────────────────┘
            /retrospect [mode]│              passive hook events
                             │                      │
        ┌────────────────────┴──────┐    ┌──────────┴──────────────┐
        │  skills/retrospect/       │    │  hooks/ (sensors)       │
        │  SKILL.md (orchestrator)  │    │  after-edit             │
        │  modes/: quick, deep,     │    │  after-error            │
        │  apply, learn, evolve,    │    │  before-command         │
        │  memory, skills, ui       │    │  session-end            │
        └────────────┬──────────────┘    └──────────┬──────────────┘
                     │                              │
                     │ MCP tool calls               │ writes to
                     │                              v
                     │                   ┌──────────────────────┐
                     │                   │  .retrospect/ (local)│
                     │                   │  events.log          │
                     │                   │  session-summary.json│
                     │                   │  last-run.json       │
                     │                   └──────────────────────┘
                     │
                     v
        ┌────────────────────────────────────────────┐
        │  MCP Server (stdio, dist/mcp/server.js)    │
        │                                            │
        │  Implemented tools:                        │
        │  memory_read    memory_write  memory_list  │
        │  reflect        route_learning             │
        │  classify_memory                           │
        │                                            │
        │  Scaffolded (not yet implemented):         │
        │  create_patch   create_checkpoint          │
        │  build_graph                               │
        │                                            │
        │  Engines:                                  │
        │  memory-engine     ← persistence layer     │
        │  reflection-engine ← confidence scoring    │
        │  routing-engine    ← target selection      │
        │  graph-engine      ← TODO                  │
        │  patch-engine      ← TODO                  │
        │  checkpoint-engine ← TODO                  │
        │  workflow-engine   ← TODO                  │
        └──────────────┬─────────────────────────────┘
                       │
                  R/W  │
                       v
        ┌────────────────────────────────────────────┐
        │  .retrospect/ (gitignored, repo-local)      │
        │  memory-session.json                        │
        │  memory-user.json                           │
        │  memory-repo.json                           │
        │  memory-failure.json                        │
        │  memory-meta.json                           │
        │  memory-evolution.json                      │
        │  reflections.json                           │
        │  applied.json                               │
        └───────────────┬────────────────────────────┘
                        │
          (≥85% + user approval)
                        │
                        v
        ┌────────────────────────────────────────────┐
        │  Target Files                               │
        │  CLAUDE.md (repo root or ~/.claude/)        │
        │  AGENTS.md                                  │
        │  .claude/skills/*.md                        │
        │  ~/.claude/skills/*.md                      │
        │  hooks/hooks.json                           │
        └────────────────────────────────────────────┘
                        │
                        v
        ┌────────────────────────────────────────────┐
        │  UI Server (localhost:3456)                 │
        │  Express REST API + React SPA               │
        │  Reads .retrospect/ directly               │
        │  7 tabs: overview, learnings,               │
        │  reflections, evolution, session,           │
        │  applied, pending                           │
        └────────────────────────────────────────────┘
```

## Key Architectural Principles

### Hooks are sensors only
All intelligence lives in the MCP server. Hooks write raw signal to `.retrospect/events.log` and return immediately. They never make routing decisions, never modify files, never call MCP tools.

### MCP server is the intelligence layer
`reflect`, `route_learning`, `classify_memory` are the decision-making tools. The skill calls them; the hooks don't. This separation keeps hooks fast, safe (always exit 0), and independent.

### Skill is the user-facing orchestrator
The skill reads hook output, calls MCP tools in sequence, presents findings, and handles user approval before any file is modified. It does not contain routing logic — it delegates to MCP tools.

### Memory is a staging layer
Memory entries are not permanent. They are evidence accumulating toward a permanent rule. When confidence and recurrence are high enough, a memory entry graduates to a CLAUDE.md edit, skill change, or hook change — and can then be marked superseded in memory.

### Progressive disclosure
Three levels of loading cost:
1. SKILL.md frontmatter (always loaded) — just enough to know when to invoke
2. SKILL.md body (loaded on invoke) — orchestration instructions
3. Referenced mode files (loaded only for that mode) — detailed workflow steps

## Data Flow: Quick Retrospective

1. User runs `/retrospect` after a session
2. Skill reads `session-summary.json`, `events.log`, `reflections.json`, recent git diff
3. Skill calls `memory_list` to check prior patterns
4. For each signal found: skill calls `reflect(task, failure, correction)` → MCP returns Reflection with confidence + scope + target
5. Skill calls `route_learning(reflection)` → MCP returns RoutingDecision with file/layer + action + reasoning
6. Skill presents findings table to user
7. For ≥85% decisions: skill shows diff, waits for user approval, then applies edit
8. For 70–84% decisions: skill calls `memory_write` directly
9. Skill updates `reflections.json` with status=applied for each processed entry

## What's Implemented vs Scaffolded

| Component | Status | Notes |
|-----------|--------|-------|
| memory_read/write/list | ✅ Implemented | Full CRUD, 6 layers |
| reflect | ✅ Implemented | Trigger detection, confidence scoring |
| route_learning | ✅ Implemented | 8 rules + fallback |
| classify_memory | ✅ Implemented | Keyword-based (needs improvement) |
| create_patch | ⏳ Scaffolded | Types defined, not implemented |
| create_checkpoint | ⏳ Scaffolded | Types defined, not implemented |
| build_graph | ⏳ Scaffolded | Types defined, not implemented |
| All hooks | ✅ Implemented | after-edit, after-error, before-command, session-end |
| All skill modes | ✅ Implemented | quick, deep, apply, learn, evolve, memory, skills, ui |
| Web UI | ✅ Implemented | REST API + React SPA, 7 tabs |
| Test suite | ✅ Implemented | 30+ passing tests |
