# CandleKeep Book Insights

Key findings from book research that shaped this project's design.

## Sources

1. **Inside Claude Code: The Architecture** — internal Claude Code mechanics: hooks, memory scopes, skill loading, MCP volatile/cached split
2. **Writing Effective Tools for Agents** — MCP tool schema design, description engineering, error handling, consolidation
3. **Anthropic Engineering Playbook: Agents, Harnesses & Infrastructure** — skills anatomy, contextual retrieval, trust principles
4. **The Complete Guide to Building Skills for Claude** — SKILL.md design, progressive disclosure, $ARGUMENTS routing
5. **Building Effective Agents** — memory augmentation, routing patterns, evaluator-optimizer loop, autonomous risk mitigations

---

## Critical Insights

### 1. MCP tool descriptions are volatile — pay every turn
> "MCP server instructions are the most notable volatile section. MCP servers can connect and disconnect between turns... Every token in your MCP tool descriptions is paid every turn."
> — *Inside Claude Code: The Architecture*

**Impact:** Keep MCP tool descriptions to 1–3 sentences. Full logic belongs in skill mode files.

---

### 2. `additionalContext` vs `systemMessage` for hooks
> "UserPromptSubmit — fires when user submits a message. The hook can inject additional context into the model's context for that turn via `additionalContext`."
> — *Inside Claude Code: The Architecture*

**Impact:** `before-command.ts` currently returns `systemMessage` (non-blocking warning). For injecting actual memory content, `additionalContext` is the correct field. A `UserPromptSubmit` hook injecting relevant failure patterns would make the agent automatically context-aware.

---

### 3. `PostToolUse` can modify MCP tool output
> "For MCP tools specifically, a PostToolUse hook can modify the tool's output before the model sees it."
> — *Inside Claude Code: The Architecture*

**Impact:** Retrospect could annotate MCP tool results with related memory entries — enriching the model's context transparently.

---

### 4. `path:` patterns for auto-activation
> "A skill can declare a list of file path patterns. When such patterns are present, the skill starts in an inactive state. It activates only when the assistant touches a file matching one of the declared patterns."
> — *Inside Claude Code: The Architecture*

**Impact:** Add `path: [".retrospect/**"]` to SKILL.md frontmatter. The retrospect skill becomes ambient — no explicit invocation needed.

---

### 5. Progressive disclosure is three-tiered
> "First level (YAML frontmatter): Always loaded. Second level (SKILL.md body): Loaded when relevant. Third level (Linked files): Loaded only as needed."
> — *The Complete Guide to Building Skills for Claude*

**Impact:** SKILL.md frontmatter must be minimal (it's always loaded). Mode-specific logic belongs in `modes/` files. Keep SKILL.md body under 5,000 words.

---

### 6. The ancestor-directory skill discovery mechanism
> "When the assistant reads or writes a file, the system inspects the ancestor directories of that file for skill directories. Any skills found there are loaded into the session on the fly."
> — *Inside Claude Code: The Architecture*

**Impact:** The `skills/retrospect/` directory placement is architecturally correct. Skills are discovered dynamically as files are touched.

---

### 7. Code beats language for deterministic routing
> "For critical validations, consider bundling a script that performs the checks programmatically rather than relying on language instructions. Code is deterministic; language interpretation isn't."
> — *The Complete Guide to Building Skills for Claude*, p. 14

**Impact:** The confidence-threshold routing decision (85% → propose edit) should ultimately run through `scripts/route.js` rather than through Claude interpreting a prose rule. The MCP server already moves in this direction — the routing-engine.ts rules are code, not prompts.

---

### 8. Contextual chunk summaries reduce retrieval failures 67%
> "Contextual Embeddings alone: 35% reduction in retrieval failures. Combined with BM25: 49% reduction. With reranking added: 67% reduction."
> — *Anthropic Engineering Playbook*, p. 5

**Impact:** When writing a memory entry, prepend a 50–100 token context summary: "While working on X in Y repo, Claude was corrected for Z." This should be stored in a `context` field on each entry.

---

### 9. Under 200k tokens? Skip RAG entirely
> "For knowledge bases under 200,000 tokens (~500 pages), include the entire knowledge base directly in the prompt using Claude's prompt caching."
> — *Anthropic Engineering Playbook*, p. 5

**Impact:** Typical `.retrospect/` contents are well under this limit. Use `memory_read` to inject full layers into context. No vector store needed.

---

### 10. Memory is a staging layer, not a permanent store
> "Anything that becomes deterministic and stable should exit the memory layer entirely and become a rule, skill, or hook. Memory is for uncertain, evolving, or contextual knowledge — not for invariants."
> — *Building Effective Agents*, p. 6 (paraphrased)

**Impact:** The promotion-gate architecture is correct: session → user/repo → evolution (permanent rule). Memory entries that stop being uncertain should graduate.

---

### 11. Routing quality depends entirely on classifier accuracy
> "The quality of routing depends entirely on the quality of the classifier. Define clear, mutually exclusive categories when possible. Include a fallback category for inputs that do not fit neatly."
> — *Building Effective Agents*, p. 8

**Impact:** The `classify_memory` naive keyword matching is the weakest link. Improving it — even with simple heuristics — has outsized impact on routing accuracy.

---

### 12. The `when to use` field and system prompt serve different audiences
> "The 'when to use' is read by the parent model to make spawning decisions — it needs to be precise and distinctive. The system prompt is read by the spawned agent — it needs to be a detailed behavioral specification. Many custom agent definitions conflate these two."
> — *Inside Claude Code: The Architecture*

**Impact:** The `description:` field in SKILL.md frontmatter is the "when to use." Keep it focused on triggering conditions. The body is the "system prompt" — focused on behavior.

---

### 13. `suppressOutput: true` for invisible hook machinery
> "[Hook response field] suppressOutput — Hide hook stdout from the transcript."
> — *Inside Claude Code: The Architecture*

**Impact:** All retrospect hooks should return `{ "suppressOutput": true }` when they have no user-facing output. The machinery should be completely invisible.

---

## Architecture Validation

The CandleKeep research confirms the retrospect-skill architecture matches Anthropic's recommended patterns:

| Pattern | Retrospect approach | Recommended by |
|---------|---------------------|---------------|
| Hooks as sensors only | ✅ Hooks write to events.log, no routing | Architecture book |
| MCP as intelligence | ✅ All routing/reflection in MCP server | Architecture book |
| Skill as orchestrator | ✅ Skill calls MCP, presents, gets approval | Playbook |
| Confidence gates | ✅ 85/70/skip tiers | Effective Agents |
| Staged memory | ✅ session → user/repo → evolution | Effective Agents |
| Human approval for file edits | ✅ Always show diff first | Playbook |
