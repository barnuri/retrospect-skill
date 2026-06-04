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

## Step 4 — Skill Health Check

### Dead skills
A skill is potentially dead if:
- Its `description:` doesn't match any common user phrase
- No hook or skill references it
- The failure memory has no entries pointing to it

Flag it as a candidate for removal or consolidation — don't remove without asking.

### Missing skills (new skill candidates)
A pattern is worth becoming a new skill when ALL of these hold:
- It appears in `failure` or `meta` memory **2+ times** across sessions
- It involves a clear sequence of **2 or more steps** (not a single tool call)
- No existing skill already covers it
- It is currently executed manually every session

For each candidate: name it, sketch its trigger phrase, classify its scope (see below), and mark it as "Propose creation."

**Scope classification — mandatory for every candidate:**
- **User-scope**: useful in any repo; install at `~/.claude/skills/<name>/SKILL.md`
- **Repo-scope**: specific to this codebase's conventions or architecture; install at `.claude/skills/<name>/SKILL.md` (repo root)

If a candidate is repo-scope, note which CLAUDE.md or existing file contains the context that would go into the skill body.

### Stale skills (needs update)
Check each existing skill for:
- **Description mismatch** — the description doesn't match how users actually phrase requests → propose rewrite
- **Missing tool permissions** — the skill body references a tool not in `allowed-tools` → silent mid-workflow failure
- **Repo-specific content inline** — the body references specific file paths, project names, or team conventions from one repo (these belong in that repo's CLAUDE.md, not in the skill)
- **Steps the skill could automate via hooks** — if a skill step is "always do X after editing file Y," that's a hook candidate

Flag each stale skill with the specific issue and a proposed fix.

## Step 4b — Hook Gap Detection

Read `.claude/settings.json` (or `hooks.json` if present). Identify which events are already wired (PostToolUse, PreToolUse, Stop, UserPromptSubmit).

Then evaluate gaps by checking what events are NOT wired:

| Missing hook | Signal that it's needed |
|-------------|------------------------|
| `Stop` hook | No session summary is captured automatically |
| `PostToolUse` on Edit/Write | Corrections after edits are not captured as learning signals |
| `UserPromptSubmit` | Trigger phrases ("you always", "I told you") go undetected |
| `PostToolUse` on Bash error | Failed commands are not logged to failure memory |

For each gap: state the event, what it should do, and whether a hook already exists for it somewhere (check all `hooks.json` files found in Step 1).

Flag as "Hook missing" or "Hook present but incomplete."

## Step 5 — Bloat Detection

Look for CLAUDE.md content that would be better as:
- A skill (multi-step workflow, conditional logic)
- A hook (passive, event-driven behavior)
- Memory (session-specific, not universal)

## Step 6 — Read Failure Memory and Map to Structural Gaps

Call `mcp__retrospect__memory_read` with `layer: "failure"`. Do not just list entries — actively map each recurring pattern to a structural recommendation:

| Failure pattern | Structural recommendation |
|----------------|--------------------------|
| Same file type causes repeated errors | Missing skill or hook for that file type |
| Same correction given 2+ times | Should be a CLAUDE.md rule (if universal) or skill step (if multi-step) |
| Skill invoked but wrong output repeatedly | Skill description mismatch or missing tool permission |
| User says "you forgot to X" more than once | Missing PostToolUse or Stop hook to enforce X automatically |
| Manual multi-step workflow repeated | Candidate for new skill (cross-check against Step 4 missing skills) |

Also call `mcp__retrospect__memory_read` with `layer: "meta"` and apply the same mapping. Meta patterns with 2+ occurrences that map to a structural gap are the highest-confidence improvement candidates.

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

### Skill Health
**Dead (remove/consolidate):**
[list with reason]

**Stale (update):**
[list — skill name, specific issue (description mismatch / missing tool / repo-specific content / hook candidate), proposed fix]

---
### 💡 Skill Suggestions
> Omit this section entirely if no candidates were found. Include it even if only one candidate exists.

For each candidate:

**[skill-name]** · [User-scope | Repo-scope]
- Trigger: "[phrase a user would say]"
- Evidence: [N occurrences, pattern source]
- Install path: [~/.claude/skills/<name>/SKILL.md | .claude/skills/<name>/SKILL.md]
- Why a skill (not a rule): [multi-step workflow / requires conditional logic / not a passive rule]

Run `/retrospect --evolve` to generate full previews for these candidates.
---

### Hook Coverage
**Present:** [list wired events]
**Missing:** [list gaps with recommended event + action]

### Bloat in CLAUDE.md
[list — suggest better home for each item]

### Failure → Structural Gap Mapping
[recurring failure patterns mapped to the skill/hook/rule that would fix them]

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
