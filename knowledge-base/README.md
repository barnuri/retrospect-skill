# Retrospect Plugin — Knowledge Base

This folder captures everything understood about the plugin: architecture, patterns, best practices from CandleKeep research, and improvement recommendations. It is the single source of truth for how this plugin is designed and why.

## Index

| File | Contents |
|------|----------|
| [project-overview.md](project-overview.md) | What the plugin does, its value proposition, install flow |
| [architecture.md](architecture.md) | Full system architecture, component map, data flows |
| [mcp-server.md](mcp-server.md) | MCP server: tools, engines, design patterns, gaps |
| [hooks.md](hooks.md) | Hook events, capture patterns, output schema, best practices |
| [memory-system.md](memory-system.md) | Memory layers, routing logic, confidence thresholds, promotion gates |
| [skill-system.md](skill-system.md) | Skill architecture, $ARGUMENTS routing, progressive disclosure |
| [improvements.md](improvements.md) | All improvement suggestions, prioritised, with implementation notes |
| [candlekeep-insights.md](candlekeep-insights.md) | Key findings from CandleKeep book research |

## Quick Reference

**Core value proposition:** Routing intelligence — determining WHERE a learning belongs, not just capturing it.

**Architecture in one line:** Hooks (sensors) → MCP server (intelligence) → Skill (user interface) → Memory files (persistence) → Target files (CLAUDE.md, skills, hooks).

**Confidence gates:**
- ≥ 85%: propose file edit (require approval, show diff)
- 70–84%: write to memory layer
- < 70%: session only or skip

**Memory layers:** session · user · repo · failure · meta · evolution

**Key principle (from books):** Memory is a staging layer, not a permanent store. Stable patterns should graduate into skills, hooks, or CLAUDE.md — memory is for uncertain and evolving signal only.
