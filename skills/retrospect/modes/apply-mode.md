# /retrospect --apply — Apply Pending Recommendations

This mode applies approved recommendations from previous retrospectives — writing changes to CLAUDE.md, skills, hooks, or memory.

## When to Use

The user has reviewed retrospect findings (from quick mode or `--deep`) and wants to actually apply the changes.

## Step 1 — Load Pending Reflections

Read `.retrospect/reflections.json`. Collect all reflections where:
- `confidence >= 0.7` — below this, don't apply without explicit user request
- `status` is absent or `"pending"` — already-applied reflections have `status: "applied"`

If there are no qualifying reflections, say so and suggest running quick mode first.

## Step 2 — For Each Pending Reflection, Generate a Patch Proposal

Call `mcp__retrospect__route_learning` with the reflection's task/failure/correction to confirm the target. Then:

1. **Read the target file** (CLAUDE.md, SKILL.md, hooks.json, etc.)
2. **Draft a minimal, targeted addition or edit** based on `generalized_learning`
3. **Present the proposal** in this format:

```
## Patch Proposal #[N]

Target: [file path]
Action: [append | insert at line N | replace section]
Confidence: [%]
Reason: [from reflection — what this fixes]

Proposed change:
---
[exact text to add or change]
---

Rollback: delete the above addition from [file path]

Apply this patch? [y/n/skip]
```

Wait for user approval before writing. Never apply multiple patches in one batch — show each one individually.

## Step 3 — Apply Approved Patches

For each approved patch:
1. Read the current file
2. Apply the minimal change (append, insert, or targeted replace)
3. Write the file back
4. Mark the reflection as `status: "applied"` in `.retrospect/reflections.json`
5. Append an entry to `.retrospect/applied.json` so the UI shows what was applied

For `.retrospect/reflections.json` update:
```json
{
  "id": "...",
  "status": "applied",
  "applied_at": "[ISO timestamp]",
  ...
}
```

For `.retrospect/applied.json` append (read, push, write):
```json
{
  "id": "<uuid>",
  "timestamp": "<ISO timestamp>",
  "type": "file_patch",
  "target": "<relative path to file, e.g. CLAUDE.md or skills/foo/SKILL.md>",
  "summary": "<one-line description of what changed>",
  "confidence": <0.0–1.0>,
  "content": "<exact text that was added or changed>"
}
```

Preserve the rest of each entry. Append only, never overwrite either file.

## Step 4 — Summary

After all approved patches are applied:

```
## Apply Summary

Applied [N] patches:
- [target file] — [one-line description of change]
- ...

Skipped [M] patches (user declined or confidence < 70%).

Run `/retrospect` to verify the next session picks up the changes.
```

## Safety Rules

- Never apply a patch below 70% confidence without explicit user instruction
- Always show the exact diff before writing — no silent edits
- Never delete content from CLAUDE.md or skills — only append or narrow-replace
- If a target file doesn't exist (e.g., a new CLAUDE.md needed), create it minimally and explain
- Skipped patches remain in `.retrospect/reflections.json` as `"pending"` — they surface again next session

## Patch Engine Note

The `create_patch` MCP tool is scaffolded for future use. Current implementation generates patches via Read + Write directly, which is fully functional.
