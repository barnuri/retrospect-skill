# /retrospect --deep — Full Architectural Analysis

This mode performs a comprehensive scan of the Claude Code instruction architecture — not just the current session, but the entire setup.

## When to Use

The user wants to:
- Find conflicts or contradictions across CLAUDE.md, skills, and hooks
- Detect duplicate or dead skills
- Understand if their agent setup is healthy overall
- Get a prioritized list of structural improvements

## Step 1 — Discover the Instruction Landscape

Run in parallel to find all instruction sources — both Claude Code and other AI harnesses:
```bash
# Claude Code
find . -name "CLAUDE.md" -not -path "*/node_modules/*"
find . -name "AGENTS.md" -not -path "*/node_modules/*"
find . -name "SKILL.md" -not -path "*/node_modules/*"
find . -name "hooks.json" -not -path "*/node_modules/*"
ls ~/.claude/ 2>/dev/null          # global Claude Code memory + settings
find ~/.claude/projects -name "*.md" 2>/dev/null  # per-project auto-memory

# Other harnesses
find . -name ".cursorrules" -not -path "*/node_modules/*"
find . -name ".windsurfrules" -not -path "*/node_modules/*"
find . -name "copilot-instructions.md" -not -path "*/node_modules/*"
find . -name "DEVIN.md" -not -path "*/node_modules/*"
find . -name ".openhands_instructions" -not -path "*/node_modules/*"
find . -name "CONVENTIONS.md" -not -path "*/node_modules/*"
```

Note which harnesses are present — this shapes the conflict detection and routing in the steps below.

Also call `mcp__retrospect__memory_list` with no filter to get all memory entries.

## Step 2 — Read All Instruction Sources

Read each file discovered above. For large files, read in sections. Build a mental model of:
- What each CLAUDE.md forbids or requires
- What each skill claims to handle (check the `description:` frontmatter)
- What each hook fires on and what it does
- What each AGENTS.md specifies about delegation

## Step 3 — Conflict Detection

For each pair of instruction sources, check:

| Check | What to look for |
|-------|-----------------|
| CLAUDE.md vs skill | Does the skill contradict any CLAUDE.md rule? |
| Skill vs skill | Do two skills claim the same trigger or responsibility? |
| Hook vs skill | Does a hook duplicate what a skill does — or contradict it? |
| AGENTS.md vs skill | Is the delegated agent actually defined? |
| Memory vs CLAUDE.md | Does a memory entry directly contradict a current rule? |
| CLAUDE.md vs .cursorrules | Do Claude Code and Cursor instructions conflict? |
| CLAUDE.md vs copilot-instructions.md | Same rule stated differently in both? Or contradicted? |
| Cross-harness coverage | Is a critical constraint in Claude Code but missing from Cursor/Copilot (or vice versa)? |

A **conflict** requires one of them to change. An **overlap** is fine but worth noting.

## Step 4 — Dead Skill Detection

A skill is potentially dead if:
- Its `description:` doesn't match any common user phrase
- No hook or skill references it
- The failure memory has no entries pointing to it

Flag it as a candidate for removal or consolidation — don't remove without asking.

## Step 5 — Bloat Detection

Look for CLAUDE.md content that would be better as:
- A skill (multi-step workflow, conditional logic)
- A hook (passive, event-driven behavior)
- Memory (session-specific, not universal)

## Step 6 — Read Failure Memory

Call `mcp__retrospect__memory_read` with `layer: "failure"`. Look for repeated patterns that suggest a systemic gap (e.g., the same file type causing errors repeatedly suggests a missing skill or hook).

## Step 7 — Produce the Architecture Report

```
## Architecture Analysis: [date]

### Files Analyzed
- CLAUDE.md: [count and paths]
- Skills: [N] — [list of names]
- Hooks: [N hook bindings in hooks.json]
- Memory entries: [N total]
- Other harnesses: [list any .cursorrules, .windsurfrules, copilot-instructions.md, etc. found]

### Conflicts (must resolve)

| Source A | Source B | Conflict | Recommendation |
|----------|----------|----------|----------------|
| ... | ... | ... | ... |

### Cross-Harness Gaps
[Rules present in CLAUDE.md but missing from Cursor/Copilot/etc., or vice versa]
[Conflicts between harnesses — e.g., .cursorrules says X, CLAUDE.md says opposite]

### Soft Conflicts (review recommended)
[list — include confidence]

### Dead Skills (candidates for removal)
[list, with reason]

### Bloat in CLAUDE.md
[list — suggest better home for each item]

### Missing Skills (gaps)
[patterns from failure memory that suggest a skill should exist]

### Recommendations (prioritized)
| # | Change | Impact | Confidence |
|---|--------|--------|-----------|
| 1 | ... | High | 90% |
| 2 | ... | Medium | 78% |

### Next Steps
Run `/retrospect --apply` to apply any recommendation above 80% confidence.
```

## Safety

Never modify files in this mode. This mode is read-only analysis and recommendation. All changes must go through `--apply` with explicit user approval.
