# Hooks

## Overview

Hooks are **passive sensors only**. They capture raw signal and write to `.retrospect/` — nothing more. All intelligence lives in the MCP server. Hooks must always exit 0.

## Hook Events (Claude Code supports 14 total)

| Event | Hook | Description |
|-------|------|-------------|
| PostToolUse | after-edit.js | Fires after every tool call; receives input + output |
| PostToolUse | after-error.js | Same event, checks isError flag |
| PostToolUseFailure | (not yet wired) | Fires specifically on tool failures — more targeted than PostToolUse + isError check |
| UserPromptSubmit | before-command.js | Fires when user submits a message; can inject `additionalContext` |
| Stop | session-end.js | Fires at session end |
| SessionStart | (not yet wired) | Best place to inject session-opening memory context |

**Note:** `PostToolUse` with `isError=true` check and `PostToolUseFailure` may be the same event with different naming. The architecture book mentions both. Wire `PostToolUseFailure` in hooks.json as a safety net.

## Hook Output Schema

All hooks return JSON via stdout. These fields are processed by Claude Code:

| Field | Type | Purpose |
|-------|------|---------|
| `additionalContext` | string | Inject text into model's context window for this turn (UserPromptSubmit only) |
| `systemMessage` | string | Surface a non-blocking warning/hint to the model |
| `suppressOutput` | boolean | Hide hook stdout from the transcript (use on empty responses) |
| `updatedInput` | object | Modify a tool's input before it executes (PreToolUse only) |
| `stopReason` | string | Block execution (do NOT use — retrospect hooks always exit 0) |

**Critical rule:** Never use `stopReason` in retrospect hooks. Always exit 0.

## Implemented Hooks

### `after-edit.ts` (PostToolUse)
Fires after Edit, Write, MultiEdit tool calls.

**Captures:** `{ event: "file_edit", file, timestamp, tool }` → appended to `events.log`

**Also does:** `registerDir()` — adds current repo to `known-dirs.json` for the UI's directory picker

**Issues:**
- Silent on JSON parse failure — should log to stderr
- `file_path` field fallback is incomplete — only tries `file_path`, not `path` or `target`
- No deduplication — same file edited twice in rapid succession logs twice

### `after-error.ts` (PostToolUse with isError check)
Fires after any tool call where `tool_response.isError === true`.

**Captures:** `{ event: "tool_error", tool, error, timestamp }` → appended to `events.log`

**Issues:**
- Only catches `isError=true` — bash non-zero exit without explicit isError flag is missed
- Error text truncated at 300 chars — arbitrary; should capture full or indicate truncation
- No command context for Bash errors — logs tool name but not which command failed

### `before-command.ts` (UserPromptSubmit)
Fires when user submits any message.

**Captures:** `{ event: "trigger_phrase_detected", trigger_phrases, prompt_snippet, timestamp }` → `events.log`

**Returns:** `{ systemMessage: "..." }` when trigger phrases detected, suggesting `/retrospect`

**Critical issue:** Trigger phrase list is **hardcoded here AND in reflection-engine.ts**. When one is updated, the other diverges. Fix: extract to shared `mcp/trigger-phrases.ts`.

**Improvement opportunity:** Use `additionalContext` (not `systemMessage`) to inject relevant memory entries from `.retrospect/` on every turn. This makes the agent automatically context-aware without requiring `/retrospect` invocation.

### `session-end.ts` (Stop)
Fires when the Claude session ends.

**Produces:**
- `session-summary.json` — counts of edits, errors, trigger phrases
- `last-run.json` — timestamp + counts for next session continuity
- Clears `events.log` for fresh start

**Issues:**
- Clears events.log without archiving — historical data is lost
- Summary is count-based only; doesn't identify which files were edited most
- No pattern analysis across the session

## Best Practices (from CandleKeep research)

### Use `additionalContext` for memory injection, `systemMessage` for warnings
- `systemMessage` → surface a non-blocking hint (e.g., "trigger phrase detected, run /retrospect")
- `additionalContext` → inject actual memory content into the model's context window

### Add `suppressOutput: true` to empty hook responses
When a hook has nothing to report, return `{ "suppressOutput": true }` (or `{}`) to keep the transcript clean. The retrospect machinery should be invisible.

### PostToolUse can modify MCP tool output
A `PostToolUse` hook for MCP tools specifically can modify the tool's output before the model sees it. This opens the option of annotating MCP tool results with retrospect metadata (e.g., appending "Related memory: [entry]" to a memory_read result).

### Hooks can't run shell commands in MCP-loaded content
Shell execution must stay in the hook files themselves (compiled to `dist/hooks/`). Skill content served via MCP cannot execute shell commands.

### Wire `SessionStart` for proactive memory injection
A `SessionStart` hook can inject session-opening memory (e.g., top failure patterns, current project conventions) before the user types anything. This is more targeted than injecting on every UserPromptSubmit.

## Trigger Phrases

The current list (in both `before-command.ts` and `reflection-engine.ts` — needs consolidation):

```
"you forgot", "you keep", "i've told you this",
"always", "never", "next time",
"don't do that", "stop doing", "remember to",
"this repo requires", "every time",
"make this a skill", "automate this", "hook this"
```

**Fix:** Extract to `mcp/trigger-phrases.ts` and import in both files.
