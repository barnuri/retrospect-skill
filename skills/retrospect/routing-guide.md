# Routing Guide

Read this when you need to decide where a learning belongs, or to explain a routing decision.

The MCP tool `mcp__retrospect__route_learning` implements this automatically. This file explains the reasoning so you can override or verify it.

---

## Three Questions, in Order

**1. How general is this?**

Ask: *would this apply in a completely different project — different language, different team, different domain?*

- **Yes → global** (user memory or meta memory)
- **No → local** (CLAUDE.md or repo memory)
- **Unsure → local**, keep confidence low

This is the most important question. Get it wrong here and nothing else matters.

**2. Is it behavioral or structural?**

- **Behavioral** (a pattern, preference, or correction) → memory
- **Structural** (a missing rule, missing skill, missing hook) → file edit

Behavioral corrections go to memory first. Only propose a file edit when the same behavioral pattern has hit confidence ≥ 85%.

**3. Is it a rule or a pattern?**

- **Rule** (always/never, critical/security) → CLAUDE.md (authoritative, must be seen)
- **Pattern** (convention, preference, recurring approach) → memory (surfaced when relevant)

Rules need to be in CLAUDE.md because they must be followed even when the model hasn't been reminded. Patterns belong in memory because they inform rather than mandate.

---

## Routing Map

| Signal | Target | Why |
|--------|--------|-----|
| Correction the user has given 3+ times in this repo | CLAUDE.md | Authoritative; must be enforced without reminders |
| Always/never rule for this repo | CLAUDE.md | Same — needs to be authoritative |
| Universal principle (any language, any project) | meta-memory | Travels across all repos |
| Personal preference of this user | user-memory | Travels across all repos for this user |
| Repo-specific convention or pattern | repo-memory | Local context, surfaced when working in this repo |
| Repeated mistake in this repo | failure-memory | Surfaces as a warning in future sessions |
| Delegate/subagent routing decision | AGENTS.md | Canonical place for agent delegation logic |
| Trigger for passive automatic behavior | Hook | Hooks run without user invocation |
| Workflow seen 2+ times worth encoding | New skill | Encodes process for consistent future execution |
| Temporary, this session only | session-memory or skip | Low durability — don't pollute permanent layers |

---

## Confidence Tiers

| Confidence | Action |
|-----------|--------|
| ≥ 85% | Propose file edit directly — show diff, ask for approval |
| 70–84% | Write to memory, mention as a candidate for a future rule |
| 50–69% | Session memory only |
| < 50% | Skip — mention conversationally if relevant, don't persist |

**What raises confidence**: seen multiple times, explicit user correction, critical/security impact.
**What lowers confidence**: first occurrence, inferred (not stated), subjective.

---

## Output Format

When presenting a routing decision:

```
Target: CLAUDE.md
Action: append
Confidence: 88%

Reason: This is the third session where the user corrected "always run pnpm codegen before tests".
It's repo-specific (not universal), high confidence, and needs to be authoritative.
Repo memory wouldn't surface reliably at the right moment.

Proposed addition:
---
## Build workflow
Always run `pnpm codegen` before running tests. Skipping causes type errors.
---
```
