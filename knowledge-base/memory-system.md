# Memory System

## Overview

The memory system stores learnings in six JSON files under `.retrospect/` (gitignored, repo-local). Each layer has a distinct scope and purpose. Memory is a **staging layer** — not a permanent store. Stable patterns graduate into skills, hooks, or CLAUDE.md and are then marked superseded in memory.

## Memory Layers

| Layer | File | Scope | Purpose | Decay Strategy |
|-------|------|-------|---------|---------------|
| **session** | `memory-session.json` | This conversation | Raw signal not yet validated | Expires at session end; never persisted without promotion |
| **user** | `memory-user.json` | All repos, all sessions | Personal preferences that recur cross-repo | Long-lived; mark superseded when contradicted |
| **repo** | `memory-repo.json` | This codebase | Conventions specific to this project | Long-lived; tied to repo identity |
| **failure** | `memory-failure.json` | Any scope | Error patterns that recurred ≥2× with same root cause | Mark "resolved" when counter-strategy confirmed working |
| **meta** | `memory-meta.json` | The routing system itself | Patterns about which classifications tend to be wrong | Write sparingly; episodic review required |
| **evolution** | `memory-evolution.json` | Permanent record | Learnings that graduated into permanent rules | Permanent; these have become code/instructions |

## Layer Decision Rules

```
Is confidence < 70%?
  → session-only or skip

Does it generalize beyond this session?
  No → session layer
  Yes → continue

Is it about an error/failure pattern?
  Yes → failure layer (separate from scope)

Does it generalize beyond this repo?
  Yes → user layer
  No → repo layer

Is it about the routing system itself?
  Yes → meta layer (write sparingly, hold to ~90%)

Has this reached the ≥85% threshold with multi-session recurrence?
  Yes → evolution layer = propose CLAUDE.md/skill/hook edit
```

**Discriminating axis (user vs repo):** "Would this observation be true if a different collaborator worked on a fresh clone?" If yes → repo. If no → user.

**Discriminating axis (failure vs repo):** Failure entries describe what went wrong and a recovery strategy, indexed by error pattern. A failure that stops recurring becomes a candidate for repo promotion — but only after demonstrable evidence.

## Confidence Thresholds

| Threshold | Action |
|-----------|--------|
| ≥ 85% | Propose file edit (CLAUDE.md, skill, hook) — show diff, require approval |
| 70–84% | Write to memory layer, mention as candidate for future rule |
| < 70% | Session memory only, or skip |

**Calibration notes:**
- Single-observation confidence should be capped at ~80% even if signal seems strong. A single data point cannot rule out context-specific factors.
- The 85% tier should only fire when the same pattern has been observed independently across at least two distinct sessions.
- Meta and evolution layers should be held to ~90% effective threshold — errors here compound.

**False positive prevention:**
- Write a provenance note with each entry: what triggered it, what session, what behavior was observed
- Require human approval for all ≥85% proposals — never auto-apply
- Periodically run `--memory` review to downgrade stale entries

## Entry Schema

All entries share this base structure (from `memory/` schemas):

```json
{
  "id": "uuid-v4",
  "timestamp": "2026-06-04T20:00:00Z",
  "type": "convention | preference | anti-pattern | workflow-pattern | ...",
  "content": "The learning as a concise, actionable statement",
  "context": "50-100 token summary: what session, what task, what code was being worked on",
  "tags": ["tag1", "tag2"],
  "confidence": 0.87,
  "source": "reflect | hook | --learn | --apply",
  "supersededBy": null
}
```

**`context` field (improvement):** Prepending a 50–100 token context summary to each entry before storage reduces retrieval failures by 67% (Anthropic Playbook finding). The context should situate the entry: "While working on X feature in Y repo, Claude was corrected for Z."

## Promotion Gates

Memory entries don't expire by time — they are promoted by evidence:

1. **Session → User/Repo:** Same pattern observed in two distinct sessions + confidence ≥ 70%
2. **Repo → Evolution:** Pattern confirmed across ≥ 3 sessions + confidence ≥ 85% → propose CLAUDE.md edit
3. **Failure → Resolved:** Counter-strategy confirmed working across ≥ 2 instances → mark "resolved"
4. **Resolved Failure → Evolution:** Rule derived from the failure → propose permanent rule in CLAUDE.md

## Known Issues

### No file locking
Concurrent memory writes (two hooks firing simultaneously) can corrupt JSON. Fix: use a write-lock pattern (check for `memory-<layer>.lock`, write, release).

### Silent JSON parse failure
`memory-engine.ts` catches JSON parse errors and returns `[]` with no warning. Corrupted files are silently ignored. Fix: log to stderr.

### AND-only tag filtering
`memory_list` filters require all tags to match. If you want "entries with any of these tags", you can't. Fix: add `tagMode: "any" | "all"` parameter.

### No archival of events.log
Session-end clears events.log without archiving. Historical session data is permanently lost. Fix: rotate to `events-<date>.log` or append to cumulative log.

### No memory migration
If the entry schema changes, all existing entries are silently incompatible. Fix: add schema version field and migration logic.

## Under-200k Token Shortcut

For typical `.retrospect/` contents (well under 200k tokens), skip complex retrieval entirely — inject the full memory layer into context via `memory_read`. Claude's prompt caching absorbs the cost for repeated reads of the same unchanged file.

Only add embedding-based retrieval if memory files exceed ~150k tokens in practice.
