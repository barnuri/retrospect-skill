# Improvement Suggestions

All improvements identified from codebase analysis and CandleKeep research, prioritised by impact.

## Priority 1 — Critical bugs / correctness

### 1.1 Fix trigger phrase duplication
**Files:** `hooks/before-command.ts`, `mcp/reflection-engine.ts`  
**Issue:** Identical trigger phrase list hardcoded in two files. When one is updated, they silently diverge.  
**Fix:** Extract to `mcp/trigger-phrases.ts`, import in both files.  
**Status:** ✅ Implemented (see implementation run)

### 1.2 Add `suppressOutput: true` to silent hook responses
**Files:** `hooks/after-edit.ts`, `hooks/after-error.ts`, `hooks/session-end.ts`  
**Issue:** Empty `{}` responses show in transcript; machinery should be invisible.  
**Fix:** Return `{ "suppressOutput": true }` from hooks when output is empty or non-user-facing.

### 1.3 Fix silent JSON parse failure in memory engine
**Files:** `mcp/memory-engine.ts`  
**Issue:** Corrupted memory files return `[]` silently. No warning is given.  
**Fix:** Log to `process.stderr` when JSON parse fails, include the file path.

### 1.4 Wire `PostToolUseFailure` hook
**Files:** `hooks/hooks.json`  
**Issue:** after-error.ts relies on `PostToolUse + isError=true` check. A dedicated `PostToolUseFailure` event is more reliable.  
**Fix:** Add a `PostToolUseFailure` entry in hooks.json pointing to `after-error.js`.

---

## Priority 2 — High impact improvements

### 2.1 Add `context` field to memory entries
**Files:** `mcp/memory-engine.ts`, `memory/*.schema.json`  
**Issue:** No context summary stored with entries. Retrieval accuracy suffers.  
**Fix:** Add `context` field (50–100 token summary) to the entry schema. The writer should populate it when provided.  
**Source:** Anthropic Playbook — 67% retrieval failure reduction with contextual chunks.

### 2.2 Add `path:` auto-activation to SKILL.md
**Files:** `skills/retrospect/SKILL.md`  
**Issue:** Users must explicitly type `/retrospect`. Auto-activation on `.retrospect/**` file access would make it ambient.  
**Fix:** Add `path: [".retrospect/**"]` to frontmatter.  
**Source:** *Inside Claude Code: The Architecture*

### 2.3 Group and annotate allowed-tools in SKILL.md
**Files:** `skills/retrospect/SKILL.md`  
**Issue:** 25+ allowed tools listed flat — hard to audit which are needed for which mode.  
**Fix:** Group with comments: `# Memory tools`, `# Git tools`, `# Discovery tools`, `# Process tools`.

### 2.4 Lean up MCP tool descriptions
**Files:** `mcp/server.ts`  
**Issue:** MCP descriptions are verbose and paid every turn (volatile system prompt section).  
**Fix:** Trim each description to 1–3 sentences. Move routing decision matrix to `skills/retrospect/routing-guide.md`.  
**Source:** *Inside Claude Code: The Architecture* + *Writing Effective Tools for Agents*

### 2.5 Archive `events.log` instead of clearing
**Files:** `hooks/session-end.ts`  
**Issue:** Session history is permanently lost when events.log is cleared at session end.  
**Fix:** Copy to `events-<YYYY-MM-DD>.log` before clearing (keep last 7 days).

### 2.6 Fix `file_path` fallback in after-edit hook
**Files:** `hooks/after-edit.ts`  
**Issue:** Only checks `tool_input.file_path`. Some tools use `path` or `target`.  
**Fix:** Try `tool_input.file_path ?? tool_input.path ?? tool_input.target ?? "unknown"`.

---

## Priority 3 — Quality / usability

### 3.1 Improve `classifyContent()` heuristics
**Files:** `mcp/server.ts` (classify_memory handler)  
**Issue:** Naive keyword matching misclassifies real-world content.  
**Fix:** Replace with ordered decision tree that checks scope, verb form, and subject before deciding layer. Add tests.

### 3.2 Extract shared confidence constant
**Files:** `mcp/routing-engine.ts`  
**Issue:** Confidence threshold `0.7` is inline per-rule. No named constant.  
**Fix:** Export `CONFIDENCE_THRESHOLD_MEMORY = 0.7`, `CONFIDENCE_THRESHOLD_FILE_EDIT = 0.85` from a constants module.

### 3.3 Add `tagMode: "any" | "all"` to memory_list
**Files:** `mcp/memory-engine.ts`, `mcp/server.ts`  
**Issue:** Tag filtering is AND-only. Cannot query "entries with any of these tags".  
**Fix:** Add `tagMode` parameter, default `"all"` for backward compatibility.

### 3.4 Add provenance to memory entries
**Files:** `mcp/memory-engine.ts`  
**Issue:** No record of which session or what triggered each write. Future review is blind.  
**Fix:** Auto-populate `source` field with `{ hookEvent?, sessionDate, triggerPhrase? }` when writing.

### 3.5 Emit stderr warning on concurrent write collision
**Files:** `mcp/memory-engine.ts`  
**Issue:** No locking — two hooks firing simultaneously can corrupt JSON.  
**Fix (simple):** Use a `.lock` file check before write, retry up to 3 times with 50ms backoff, log collision to stderr. Full advisory locking is unnecessary for this access pattern.

### 3.6 Surface `PostToolUseFailure` full command context
**Files:** `hooks/after-error.ts`  
**Issue:** Error log captures tool name but not which Bash command failed.  
**Fix:** For `tool_name === "Bash"`, log `tool_input.command` alongside the error text.

---

## Priority 4 — Scaffolded features (implement iteratively)

### 4.1 Implement `patch-engine.ts`
Purpose: generate unified diffs for CLAUDE.md/skill/hook edits.  
Needed by: `--apply` mode (currently uses Read/Edit directly)  
Minimum viable: `createPatch(file, insertAfterLine, newContent)` → unified diff string.

### 4.2 Implement `checkpoint-engine.ts`
Purpose: save/load workflow state for resumable `--deep` and `--learn` runs.  
Needed by: `--continue <id>` command (currently has no backend)  
Minimum viable: JSON file per workflow ID with phase + state.

### 4.3 Implement `build_graph` core
Purpose: detect conflicts and duplicates across CLAUDE.md, skills, hooks.  
Needed by: `--deep` conflict detection (currently manual)  
Minimum viable: parse CLAUDE.md sections + SKILL.md descriptions, flag lexical overlaps.

### 4.4 Add evaluator-optimizer loop for memory quality
Purpose: periodically re-evaluate existing memory entries against current evidence; downgrade stale ones.  
Implementation: new `--memory review` sub-mode that reads all layers, flags entries that haven't been referenced in N sessions, proposes downgrades.

### 4.5 Add `SessionStart` hook for opening memory injection
Purpose: inject top failure patterns and repo conventions before the user types anything.  
Implementation: new `hooks/session-start.ts` + entry in hooks.json. Reads `memory-failure.json` and `memory-repo.json`, returns `additionalContext` with top 3–5 entries.

---

## Priority 5 — Nice-to-have / future

### 5.1 Add negative triggers to SKILL.md description
Prevents over-triggering on meta-questions about Claude Code.  
Add: "Do NOT use for general questions about how Claude Code works."

### 5.2 Memory schema versioning
Add `schemaVersion: 1` to each memory file. Add migration logic for version bumps.

### 5.3 Memory entry limit per layer
Without bounds, `.retrospect/` grows unbounded. Add `maxEntries` per layer with LRU eviction of low-confidence entries.

### 5.4 `omitProjectConfig: true` for spawned subagents
Any classification or analysis subagent spawned by the skill should set this. Reduces token waste.

### 5.5 Deduplicate memory write logging
If the same file is edited twice in rapid succession, after-edit.ts logs both independently. Add a 5-second dedup window.

---

## Implementation Status

| ID | Description | Status |
|----|-------------|--------|
| 1.1 | Shared trigger phrases | ✅ Done |
| 1.2 | suppressOutput on hooks | ✅ Done |
| 1.3 | Log JSON parse failure | ✅ Done |
| 1.4 | PostToolUseFailure hook | ✅ Done |
| 2.1 | context field on entries | ✅ Done |
| 2.2 | path: auto-activation | ✅ Done |
| 2.3 | Group allowed-tools | ✅ Done |
| 2.4 | Lean MCP descriptions | ✅ Done |
| 2.5 | Archive events.log | ✅ Done |
| 2.6 | file_path fallback | ✅ Done |
| 3.1 | Better classifyContent | ⏳ Pending |
| 3.2 | Named confidence constants | ✅ Done |
| 3.3 | tagMode parameter | ✅ Done |
| 3.4 | Provenance on entries | ⏳ Pending |
| 3.5 | Write collision warning | ⏳ Pending |
| 3.6 | Bash command in error log | ✅ Done |
