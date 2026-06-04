# MCP Server

## Overview

Stdio MCP server — the intelligence layer for the entire plugin. Runs as a subprocess managed by Claude Code. All routing, reflection, and memory decisions flow through here.

**Key constraint:** MCP tool descriptions are **volatile** — they are re-injected into the system prompt on every turn, not cached. Every token in a tool description is paid on every turn. Keep descriptions lean; put detailed logic in skill mode files.

## Tool Reference

### Implemented Tools

#### `memory_read`
Reads entries from a specific memory layer.

Input: `{ layer: string, id?: string }`  
Output: `MemoryEntry[]`

Notes:
- Returns full layer contents when no `id` is specified
- Six valid layers: session, user, repo, failure, meta, evolution
- For large layers, prefer `memory_list` with filters over reading all

#### `memory_write`
Writes a structured learning entry to a memory layer.

Input: `{ layer: string, entry: { type, content, tags, confidence, source } }`  
Output: `{ id: string, success: boolean }`

Notes:
- Automatically assigns UUID and timestamp
- Appends to `applied.json` for UI visibility
- **No file locking** — concurrent writes can corrupt JSON (known issue)

#### `memory_list`
Lists and filters entries across layers.

Input: `{ layer?: string, type?: string, minConfidence?: number, tags?: string[] }`  
Output: `MemoryEntry[]`

Notes:
- Tag filtering is AND (all tags must match), not OR
- Returns all layers if `layer` is omitted
- Prefer this over `memory_read` for querying — it's faster and filtered

#### `reflect`
Analyzes a task/failure/correction and produces a confidence-scored Reflection.

Input: `{ task: string, failure: string, correction: string }`  
Output: `Reflection { id, confidence, scope, target, generalizedLearning, rootCause }`

Notes:
- Detects 19 trigger phrases (hardcoded — cannot be updated without recompile)
- Confidence = base weight of best phrase + 5% per extra matching phrase
- Scope: session / repo / user / global (inferred from trigger hints)
- Target: memory / claude_md / skill / hook / agents_md

#### `route_learning`
Determines the best target (file or memory layer) for a Reflection.

Input: `{ reflection: Reflection }`  
Output: `RoutingDecision { destination, action, reasoning, confidence }`

Notes:
- 8 rules with precedence order, plus fallback to meta-learning
- Rule 1: repo convention → CLAUDE.md (≥0.7 confidence + scope=repo + target=claude_md)
- Rule 2: delegation → AGENTS.md
- Rule 3: cross-workflow → new skill (scope=global OR confidence ≥0.85)
- Rules 4–8: skill modify, hook modify, session memory, repo memory, user memory
- Fallback: meta-learning (confidence 0.3)

#### `classify_memory`
Classifies content into a memory layer and type.

Input: `{ content: string, context?: string }`  
Output: `{ layer: string, type: string, confidence: number }`

Notes:
- Uses **naive keyword matching** — known to misclassify on real-world content
- "repo configuration" → triggers "repo" keyword but might intend workflow
- Primary improvement candidate

### Scaffolded Tools (types defined, not implemented)

#### `create_patch`
Generate structured patch recommendations for instruction files.

Needs: diff generation algorithm, minimal change detection, backup/snapshot for rollback.

Current workaround: the skill uses Read/Edit directly.

#### `create_checkpoint`
Persist workflow state for resumable long-running analysis.

Needs: checkpoint serialization, phase/state tracking, resume logic.

Current workaround: `/retrospect --continue <id>` is exposed but has no backend.

#### `build_graph`
Build relationship graph of instructions (CLAUDE.md, skills, hooks, memories).

Needs: instruction parsers, edge type detection (delegates_to, conflicts_with, duplicates).

## Engine Reference

### `memory-engine.ts`
Pure persistence layer — reads/writes JSON to `.retrospect/`.

Key functions: `readMemory(layer)`, `writeMemory(layer, entry)`, `listMemories(filters)`, `getMemoryPath(layer)`

Issues:
- **No file locking** — two concurrent hooks can corrupt JSON
- **Silent JSON parse failure** — corrupted files return `[]` with no warning
- **AND tag filtering only** — cannot query "entries with any of these tags"

### `reflection-engine.ts`
Analyzes corrections and produces confidence-scored Reflections.

Key functions: `detectTriggerPhrases(text)`, `reflect(task, failure, correction)`

Issues:
- **Trigger phrases hardcoded** — same list also hardcoded in `before-command.ts`; they WILL diverge
- **Naive confidence weighting** — max phrase weight + 5% per extra phrase; doesn't account for phrase rarity
- **Root cause truncated** — if failure/correction is long, info is lost

### `routing-engine.ts`
Routes Reflections to appropriate targets.

Key functions: `routeLearning(reflection)`, `routeByTarget(target, reflection)`

Issues:
- **No rule conflict detection** — rules 3 and 4 both match skill-related reflections
- **Synthetic reflection in routeByTarget** — scope inference is incomplete
- Rule confidence threshold (0.7) is inline per-rule, not a named constant

## Best Practices (from CandleKeep research)

### Tool descriptions are prompts — write them accordingly
Each description should answer: When should the agent use this tool? What does it need to provide? What will it get back? What should it do with the results?

For `route_learning`, the description should state the confidence thresholds and possible destination types so the model knows what to expect.

### Keep descriptions lean — they're paid every turn
Full routing decision logic belongs in the skill's mode files, not in the MCP tool descriptions. A one-sentence description that references "see routing-guide.md for the full decision matrix" is better than a 200-token inline table.

### Consider consolidating reflect → route → classify into one tool
Three sequential tool calls for one workflow (observe → classify → route) may be over-decomposed. A single `reflect(observation, context)` → `{ classification, destination, confidence, action_taken }` would reduce tool-call overhead by 2/3 for the common case.

### Prefer filtered search over full listing
`memory_list` with filters is better than `memory_read` for the full layer. Full layer reads grow unbounded as memory accumulates.

### Return semantic meaning, not internal IDs
Memory read responses should include `layer`, `confidence_at_write`, `created_at` (ISO string), and `content` — nothing that requires secondary resolution.
