# /retrospect --memory [layer] — Memory Inspection

Display a structured view of what the retrospect system has learned and stored.

## Arguments

- No `layer` argument → show all layers
- `session` / `user` / `repo` / `failure` / `meta` / `evolution` → show only that layer
- `stats` → show entry counts per layer only

## Step 1 — Determine Scope

Parse the argument after `--memory` from `$ARGUMENTS`. If absent, default to all layers.

## Step 2 — Read Memory

For a single layer: call `mcp__retrospect__memory_read` with the named layer.

For all layers or `stats`: call `mcp__retrospect__memory_list` with no filter, then group by layer.

## Step 3 — Display

### Full view (all or single layer):

```
## Retrospect Memory — [layer | all layers]

### Session Memory (N entries)
| ID | Type | Content | Confidence | Date |
|----|------|---------|-----------|------|
| ... | ... | [first 80 chars] | [%] | ... |

### User Memory (N entries)
[same table or "(empty)"]

### Repository Memory (N entries)
[same table or "(empty)"]

### Failure Memory (N entries)
[same table or "(empty)"]

### Meta-Learning (N entries)
[same table or "(empty)"]

### Evolution History (N entries)
[same table or "(empty)"]

---
Total: N entries across all layers
```

### Stats-only view:

```
## Memory Statistics

| Layer | Count | Latest |
|-------|-------|--------|
| session | N | [date] |
| user | N | [date] |
| repo | N | [date] |
| failure | N | [date] |
| meta | N | [date] |
| evolution | N | [date] |
Total: N entries
```

## Layer Reference

| Layer | What it stores | Durability |
|-------|---------------|-----------|
| session | Temporary context for the active session | Clears each session |
| user | Personal preferences and cross-repo patterns | Permanent |
| repo | Repo-specific conventions and workflows | Per-repo |
| failure | Recurring mistakes and corrective learnings | Permanent |
| meta | Generalized patterns across sessions | Permanent |
| evolution | Versioned record of skill/workflow creations | Permanent |
