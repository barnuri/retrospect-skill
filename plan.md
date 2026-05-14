Build a Claude Code plugin called retrospect.

retrospect is a reflective self-improvement, memory evolution, and instruction-architecture optimization system for Claude Code.

The goal is NOT blind autonomous self-modification.

The goal is:
- reflective learning
- workflow improvement
- instruction architecture optimization
- safe memory-driven evolution
- skill refinement
- intelligent instruction routing
- repository intelligence
- long-term agent improvement

The system should behave like:
- a reflective senior engineer
- an instruction architecture analyst
- a workflow optimizer
- a memory-driven coding assistant
- a safe self-improving Claude Code ecosystem

==================================================
CORE PHILOSOPHY
==================================================

The plugin must understand WHERE intelligence belongs.

It must determine:
- what belongs in memory
- what belongs in CLAUDE.md
- what belongs in AGENTS.md
- what belongs in a skill
- what belongs in hooks
- what should become a new skill
- what should remain session-only

This routing intelligence is the core innovation.

The system must NEVER blindly self-modify.

It should:
- analyze
- reflect
- propose
- explain
- persist
- evolve safely

==================================================
PLUGIN CONSTRAINTS
==================================================

The implementation must use ONLY Claude Code plugin capabilities:

- slash commands
- skills
- hooks
- stdio MCP server
- CLAUDE.md
- AGENTS.md
- local memory files
- plugin packaging

Do NOT require:
- cloud services
- external orchestration systems
- hosted APIs
- remote databases

Everything must work locally.

==================================================
PLUGIN STRUCTURE
==================================================

Implement the following structure:

retrospect-plugin/
│
├── plugin.json
│
├── CLAUDE.md
├── AGENTS.md
│
├── commands/
│   ├── retrospect.md
│   ├── evolve.md
│   ├── learn.md
│   ├── memory.md
│   └── continue.md
│
├── skills/
│   ├── reflection-engine.md
│   ├── patch-analysis.md
│   ├── instruction-routing.md
│   ├── memory-classification.md
│   ├── architecture-analysis.md
│   ├── workflow-evolution.md
│   └── conflict-detection.md
│
├── hooks/
│   ├── after-edit.ts
│   ├── after-error.ts
│   ├── after-response.ts
│   ├── before-command.ts
│   └── session-end.ts
│
├── mcp/
│   ├── server.ts
│   ├── workflow-engine.ts
│   ├── reflection-engine.ts
│   ├── memory-engine.ts
│   ├── routing-engine.ts
│   ├── patch-engine.ts
│   ├── checkpoint-engine.ts
│   └── graph-engine.ts
│
├── memory/
│   ├── session-memory.json
│   ├── user-memory.json
│   ├── repo-memory.json
│   ├── failure-memory.json
│   ├── meta-learning.json
│   └── evolution-history.json
│
├── workflows/
├── checkpoints/
├── reflections/
├── patches/
├── graphs/
├── evolutions/
│
└── ui/
    ├── optional/
    └── disabled-by-default/

==================================================
CORE COMMANDS
==================================================

Implement:

/retrospect
Analyze recent failures, corrections, and workflow patterns.

/retrospect --deep
Deeply analyze:
- CLAUDE.md
- AGENTS.md
- nested CLAUDE.md files
- all skills
- hooks
- memories
- reflections
- workflows
- execution traces
- previous retrospects
- architecture relationships

Build an instruction graph.

Detect:
- duplicated logic
- conflicting instructions
- bloated context
- missing skills
- overlapping skills
- incorrect delegation
- workflow bottlenecks
- repeated failures
- unused skills
- recurring user corrections

/retrospect --apply
Apply approved high-confidence recommendations.

/retrospect --continue <workflow-id>
Resume a persisted retrospection workflow.

/learn <file>
Learn patterns from:
- files
- examples
- PRs
- conversations
- architectures
- workflows
- successful implementations
- failed implementations

/evolve
Generate:
- new skills
- new workflows
- reusable patterns
from repeated behaviors.

/memory
Inspect learned memory and evolution history.

==================================================
MEMORY SYSTEM
==================================================

Implement persistent layered memory:

1. Session Memory
Temporary context for active workflow/session.

2. User Behavioral Memory
Persistent user preferences and patterns.

3. Repository Memory
Repo-specific conventions and workflows.

4. Failure Memory
Repeated mistakes and corrective learnings.

5. Meta-Learning Memory
Generalized learning patterns and evolution intelligence.

6. Evolution History
Versioned record of all skill and memory evolution.

Persist across runs:
- last execution timestamp
- last repository
- unresolved failures
- pending workflows
- skill versions
- previous retrospects
- confidence history
- rollback checkpoints

==================================================
LAST RUN AWARENESS
==================================================

The plugin must know:
- when it last ran
- what changed since last run
- unresolved learning events
- previous proposed patches
- incomplete workflows
- interrupted retrospections

On startup:
load previous state and continue learning intelligently.

==================================================
HOOK SYSTEM
==================================================

Implement hooks for:

- after-edit
- after-error
- after-response
- before-command
- session-end

Hooks act as passive learning sensors.

They should capture:
- failures
- corrections
- workflow friction
- repeated mistakes
- successful patterns
- architecture decisions
- execution traces

Detect phrases like:
- "you forgot"
- "always"
- "never"
- "next time"
- "don't do that"
- "this repo requires"

Convert them into structured learning events.

==================================================
REFLECTION ENGINE
==================================================

After tasks:
- analyze outputs
- analyze failures
- analyze user corrections
- analyze successful workflows
- extract reusable learnings
- generalize improvements safely

Generate structured reflection objects:

{
  "task": "...",
  "failure": "...",
  "correction": "...",
  "root_cause": "...",
  "scope": "...",
  "recommended_target": "...",
  "confidence": 0.94,
  "generalized_learning": "..."
}

==================================================
INSTRUCTION ROUTING ENGINE
==================================================

CRITICAL FEATURE.

The system must intelligently determine WHERE improvements belong.

Examples:

Global repository convention
→ CLAUDE.md

Delegation behavior
→ AGENTS.md

Workflow issue
→ skill modification

Temporary preference
→ session memory

Repeated repo failure
→ repository memory

Repeated execution failure
→ skill evolution

Cross-workflow pattern
→ new reusable skill

The routing engine must explain WHY it selected a target.

==================================================
PATCH RECOMMENDATION SYSTEM
==================================================

NEVER blindly edit files first.

Generate structured patch recommendations:

- target file
- reason
- confidence score
- originating failures
- expected improvement
- proposed diff
- rollback information

Example:

Target:
.claude/skills/build-test/SKILL.md

Reason:
Repeated failures indicate missing codegen before tests.

Confidence:
94%

Suggested patch:
Add pre-test checklist:
- run pnpm codegen

==================================================
AUTOMATIC GENERALIZATION
==================================================

Generalize specific corrections into reusable behavioral patterns.

Example:

User:
"You forgot to check if the service was already running."

Generalized learning:
Before starting services:
- verify process state
- validate ports
- avoid duplicate launches

==================================================
MCP ARCHITECTURE
==================================================

Use ONLY local stdio MCP transport.

The MCP stdio server is the core runtime engine.

Responsibilities:
- workflow persistence
- reflection analysis
- memory retrieval
- instruction routing
- patch generation
- evolution tracking
- checkpoint persistence
- graph generation
- resumable execution

The MCP server contains the core intelligence.

Skills should remain lightweight orchestrators.

==================================================
WORKFLOW ENGINE
==================================================

Implement resumable workflows.

Support:
- checkpoints
- continuation tokens
- interrupted execution recovery
- review states
- pending approvals

Examples:

/retrospect --continue workflow_142

Persist:
- workflow state
- current phase
- pending actions
- proposed patches
- review decisions
- execution graph

All workflows must be serializable to disk.

==================================================
INSTRUCTION GRAPH
==================================================

Build an internal instruction graph representing relationships between:

- CLAUDE.md
- AGENTS.md
- skills
- hooks
- memories
- workflows
- delegation paths
- evolution history

Detect:
- conflicting instructions
- duplicate behaviors
- overlapping responsibilities
- bloated architecture
- dead skills
- missing delegation

Persist graph snapshots over time.

==================================================
OPTIONAL UI
==================================================

The system must work FULLY without UI.

CLI-first architecture is mandatory.

Optional UI may be enabled with:
--ui

The UI is ONLY for:
- patch review
- memory inspection
- graph visualization
- evolution timeline
- workflow continuation
- instruction routing inspection

The UI must NOT contain core logic.

All critical logic remains in:
- MCP server
- hooks
- skills
- workflow engine

UI is secondary visualization only.

==================================================
OPTIONAL UI FEATURES
==================================================

If UI is enabled:
implement lightweight local visualization.

Suggested stack:
- React
- React Flow
- lightweight local webview

Views:
- Learnings
- Patches
- Memory Graph
- Evolution Timeline
- Workflow State
- Instruction Routing
- Reflection History

The UI should feel like:
- GitHub PR review
- workflow orchestration dashboard
- agent intelligence inspector

NOT like another chatbot.

==================================================
EXAMPLE-BASED LEARNING
==================================================

/learn <file>

Should:
- analyze examples
- extract patterns
- infer workflows
- identify conventions
- suggest reusable skills
- improve instruction architecture

Learn from:
- successful implementations
- failed implementations
- architecture docs
- PRs
- conversations
- scripts
- workflows

==================================================
SAFETY REQUIREMENTS
==================================================

NEVER:
- blindly overwrite CLAUDE.md
- recursively self-modify infinitely
- delete historical learning
- auto-execute arbitrary shell commands from learnings
- mutate stable prompts without review

ALWAYS:
- preserve rollback checkpoints
- maintain evolution history
- require confidence thresholds
- prefer patch review before apply
- explain WHY modifications are proposed

==================================================
TERMINAL-NATIVE DESIGN
==================================================

The plugin should feel like:
- git
- docker
- kubectl
- terraform

NOT like:
- a SaaS dashboard
- an Electron product
- another AI chatbot

CLI-first.
Local-first.
Review-driven.
Memory-aware.
Safe-by-default.

==================================================
FINAL DESIGN GOAL
==================================================

The final plugin should function as:

- a reflective senior engineer
- an evolving workflow optimizer
- an instruction architecture analyst
- a memory-driven coding assistant
- a safe self-improving Claude Code ecosystem
- an operating system for long-term agent evolution

The system should continuously improve over time using:
- memory
- reflections
- failures
- user corrections
- repository context
- execution history
- workflow evolution
- architectural analysis
- structured retrospection