# Retrospect Plugin — Development Guidelines

## What This Is

A Claude Code plugin for reflective self-improvement. The core value is routing intelligence: determining WHERE a learning belongs (CLAUDE.md, memory layer, skill, hook) — not just capturing it.

## Architecture

```
skills/retrospect/       One skill, all modes via $ARGUMENTS
hooks/                   Passive sensors (PostToolUse, UserPromptSubmit, Stop)
mcp/                     Local stdio MCP server — the core intelligence
ui/                      Optional local web UI (npm run ui)
```

Hooks are sensors only. All intelligence lives in the MCP server. The skill orchestrates.

## MCP Server

- stdio transport only — no cloud, no external APIs
- Tools: memory_read, memory_write, memory_list, reflect, route_learning, classify_memory
- Scaffolded (not yet implemented): create_patch, create_checkpoint, build_graph

## Memory Files

Runtime memory lives in `.retrospect/` in the repo where Claude is running (not in this plugin directory). These files are gitignored in each repo.

File naming: `memory-<layer>.json` (not `<layer>-memory.json`).

## Confidence Thresholds

- ≥ 85%: propose file edit (CLAUDE.md, skill, hook) — show diff, require approval
- 70–84%: write to memory layer, mention as candidate for future rule
- < 70%: session memory only, or skip

Never apply below 70% without explicit user request.

## Safety

- Hooks always exit 0 — never block Claude execution
- No file is ever overwritten without showing the diff first
- Memory entries are never deleted — mark superseded, never remove
- No external API calls, no secrets, no cloud dependencies

## Development

```bash
npm install --registry https://registry.npmjs.org
npm run build   # TypeScript → dist/
npm test        # 30 vitest tests
npm run ui      # Start optional local UI at localhost:3456
```

## Testing Hooks Manually

```bash
echo '{"tool_name":"Edit","tool_input":{"file_path":"/tmp/test.ts"}}' \
  | node dist/hooks/after-edit.js

echo '{"tool_name":"Bash","tool_response":{"isError":true,"content":[{"type":"text","text":"permission denied"}]}}' \
  | node dist/hooks/after-error.js
```
