# /retrospect --learn <target> — Example-Based Learning

Extract reusable patterns, conventions, and improvements from files, PRs, or examples and persist them to the memory system.

## Step 1 — Read the Target

The target comes from `$ARGUMENTS` (after `--learn`). It may be:
- A file path — read directly
- A git ref like `HEAD~1` or a PR number — run `git diff <ref>` or use the PR context already in conversation
- A description — scan recent git history or the current working directory for relevant content

If no target is specified, read `.retrospect/events.log` and `session-summary.json` to learn from the current session's activity.

## Step 2 — Classify the Content

Call `mcp__retrospect__classify_memory` with a summary of the content. Use the returned `layer` and `type` to route the learning.

Common classifications:
| Content Type | Layer | Type |
|-------------|-------|------|
| Repo conventions, architecture decisions | repo | convention |
| Repeated mistakes or anti-patterns | failure | failure-pattern |
| Skill/workflow evolution patterns | meta | workflow-pattern |
| Personal preferences and style | user | general |

## Step 3 — Extract Patterns

From the content, identify:
- **Naming conventions** — how files, functions, variables are named
- **File structure** — how the project is organized
- **Workflow steps** — what sequences of actions are repeated
- **Error handling** — what errors are caught and how
- **Testing patterns** — what gets tested and how
- **Architecture decisions** — what was chosen and why

For each extracted pattern, judge how clearly it's demonstrated. A pattern that appears 3+ times gets `confidence: 0.9`. A single instance gets `confidence: 0.7`.

## Step 4 — Reflect and Route

For each pattern, call `mcp__retrospect__reflect`:
```
task: "learning from <target>"
failure: [anti-pattern or gap if applicable, else omit]
correction: [the pattern or convention to remember]
```

Then call `mcp__retrospect__route_learning` to confirm the target (memory layer, CLAUDE.md, etc.).

## Step 5 — Persist

Call `mcp__retrospect__memory_write` for each pattern:
```
layer: [from classify step]
type: [from classify step]
content: [the generalized pattern]
tags: [relevant tags]
confidence: [0.7–0.95]
source: "--learn <target>"
```

## Step 6 — Report

```
## Learnings from <target>

### Extracted Patterns ([N] total)
1. [pattern] — persisted to [layer]/[type] (confidence: [X])
2. ...

### Suggested Improvements
[Any CLAUDE.md or skill improvements implied by the patterns]
```

If suggested improvements have confidence ≥ 80%, offer to run `/retrospect --apply` for them.
