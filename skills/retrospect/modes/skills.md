# /retrospect --skills [path] — Skill Audit and Improvement

Find skills in this repo or a specified path, evaluate them for quality issues, and propose improvements — up to and including creating a pull request.

## When to Use

The user asks: "improve this skill", "find skills to improve", "can you make this skill better", "the skill never triggers", "this skill description is bad", "create a PR for the skill", "analyze agent skills".

## Step 1 — Discover Skills

If `$ARGUMENTS` after `--skills` contains a path, scan that directory. Otherwise, scan the current repo:

```bash
find . -name "SKILL.md" -not -path "*/node_modules/*" -not -path "*/.git/*"
```

Read each SKILL.md found. For each skill, note:
- `name` and `description` from frontmatter
- `user-invocable` flag
- `allowed-tools` list
- Body length and structure

## Step 2 — Evaluate Each Skill

For each skill, check these quality dimensions:

### Triggering (most important)
Does the description contain enough trigger phrases? A skill that never triggers is useless.
Good description: contains the skill's purpose AND 5-10 specific user phrases that should fire it.
Bad description: just a technical summary of what the skill does.

### Scope
Is the skill body at the right level of abstraction?
- Too narrow: hardcodes specific file paths, project names, or one-repo assumptions in a general skill
- Too broad: tries to do everything, so it does nothing consistently
- Right: explains the WHAT and WHY clearly; trusts the model to figure out HOW

### Tool permissions
Does `allowed-tools` include everything the skill needs? Missing tools cause silent failures mid-workflow.
Does it have tools it never actually uses? Unnecessary permissions are noise.

### Body quality
- Does it explain WHY, or just give steps? (WHY is more durable)
- Are there hardcoded values that should be dynamic?
- Is there repo-specific content in a general skill? (This is the most common issue: repo-specific notes embedded inline instead of going in the repo's CLAUDE.md)

## Step 3 — Report Findings

For each skill with issues:

```
## Skill: <name>
Path: <path>

### Issues Found
| Issue | Severity | Description |
|-------|----------|-------------|
| Weak triggering | High | Description has no user trigger phrases — skill won't fire reliably |
| Repo-specific content | Medium | Lines 74-76 reference specific directory names from one project |
| Missing tool | Medium | Uses `gh pr create` but allowed-tools doesn't include it |

### Proposed Improvement
[show specific proposed changes — description text, line edits, etc.]
```

## Step 4 — Propose the Change

For each improvable skill, show the exact proposed change:

```
## Proposed Change: <skill-name>

--- current description
+++ proposed description

[diff format showing what changes]

Apply and create a PR? [y/n]
```

## Step 5 — If Approved, Apply and PR

When the user approves:

1. **Check if the skill is in a git repo with a remote:**
   ```bash
   git remote get-url origin
   ```

2. **Create a branch for the improvement:**
   ```bash
   git checkout -b retrospect/improve-<skill-name>
   ```

3. **Apply the improvement** (write the updated SKILL.md)

4. **Commit:**
   ```bash
   git add <skill-path>
   git commit -m "improve <skill-name>: <one-line description of improvement>"
   ```

5. **Create a PR:**
   ```bash
   gh pr create \
     --title "improve <skill-name>: <one-line description>" \
     --body "..." \
     --base main
   ```

   PR body should explain:
   - What the skill does
   - What was wrong
   - What changed and why
   - Whether this is a breaking change (almost always no for skill improvements)

6. **Report the PR URL** to the user.

If the repo has no remote, apply the edit locally and explain that a PR isn't possible without a remote.

## Skill Quality Rubric

Use this when assessing whether a skill needs work:

| Dimension | Good | Needs Work |
|-----------|------|-----------|
| Triggering | 8+ user phrases in description | Just a technical summary |
| Scope | Explains principle + trusts model | Step-by-step recipe tied to specific file paths |
| Tools | Exactly what's needed | Missing tools or stale permissions |
| Abstraction | Repo-specific content in CLAUDE.md, not inline | Hardcoded project names in a general skill |
| Length | Under 300 lines, reads fast | 500+ lines of prescriptive steps |

## Common Issues and Fixes

**"The skill never triggers"**
Root cause: description is too technical. Fix: rewrite description to include how users actually ask for the thing the skill does.

**"The skill has repo-specific notes embedded"**
Root cause: author added quick context as inline notes. Fix: move the repo-specific content to the repo's CLAUDE.md or a local reference file; keep the skill general.

**"The skill is too prescriptive"**
Root cause: written as a procedure rather than guidance. Fix: explain WHY each step matters, remove steps the model can figure out, trust the model's judgment on HOW.

**"The allowed-tools list is incomplete"**
Fix: read the skill body, list every tool it references, cross-check against allowed-tools, add missing ones.
