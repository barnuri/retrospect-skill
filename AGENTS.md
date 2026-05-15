# Retrospect Plugin — Agent Delegation

## Skill Agent (primary)

The `/retrospect` skill is the entry point for all user-facing commands. It orchestrates by calling MCP tools — it does not implement intelligence directly.

Modes:
- Default (no args): quick session retrospective
- `--deep`: full architecture analysis
- `--apply`: apply approved patches
- `--learn <target>`: extract learnings from artifacts
- `--evolve`: propose skills from repeated patterns
- `--memory [layer]`: inspect memory state
- `--skills [path]`: audit and improve skills (with PR creation)
- `--ui`: launch the local web UI

## MCP Server Agent (intelligence layer)

All reasoning, routing, and persistence happens in the MCP server (`mcp/server.ts`).

When the skill needs to:
- Reflect on a failure → call `mcp__retrospect__reflect`
- Route a learning → call `mcp__retrospect__route_learning`
- Read memory → call `mcp__retrospect__memory_read`
- Write memory → call `mcp__retrospect__memory_write`
- Classify content → call `mcp__retrospect__classify_memory`

## Hook Agents (passive sensors)

Hooks are read-only event sensors. They never call MCP tools. They append events to `.retrospect/events.log` and inject `systemMessage` hints.

| Hook | Event | Responsibility |
|------|-------|---------------|
| after-edit | PostToolUse | Log file edit events |
| after-error | PostToolUse | Log tool error events |
| before-command | UserPromptSubmit | Detect trigger phrases |
| session-end | Stop | Write session summary, clear event log |

## Delegation Rules

- The skill delegates ALL persistence to MCP tools — it never reads/writes `.retrospect/` directly
- Hooks delegate NOTHING — they are standalone processes with no MCP dependency
- The UI reads `.retrospect/` directly via the server API — it does not use MCP tools
- No agent self-modifies without proposing a diff to the user first
