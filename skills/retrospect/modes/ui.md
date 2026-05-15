# /retrospect --ui — Local Web UI

Launch the local web UI. **Do not suggest a command — run it directly.**

## Step 1 — Kill any existing server on port 3456

```bash
lsof -ti :3456 | xargs kill -9 2>/dev/null; true
```

(Silently succeeds whether or not anything was running.)

## Step 2 — Determine RETROSPECT_DIR

```bash
git rev-parse --show-toplevel 2>/dev/null || pwd
```

Append `/.retrospect` to that path. This is the directory the UI will read from.

## Step 3 — Locate the server binary

Try in order until one resolves to an existing file:

1. `$CLAUDE_PLUGIN_ROOT/dist/ui/server.js` — Claude Code sets this env var for installed plugins
2. Search: `find "$HOME/.claude/plugins" -name "server.js" -path "*/retrospect*/ui/*" 2>/dev/null | head -1`

If neither path exists, tell the user: "The UI hasn't been built yet. Run `npm run build` from the plugin directory, then try again."

## Step 4 — Launch the server

```bash
RETROSPECT_DIR=<repo>/.retrospect node <server-path> &
```

Run in the **background** (`&`) so Claude stays interactive. The server opens the browser automatically.

Report back:
- URL: http://localhost:3456
- What RETROSPECT_DIR was set to (so the user knows which project's memory is showing)
- How to stop it: `lsof -ti :3456 | xargs kill`

## Views

| Tab | What it shows |
|-----|--------------|
| Overview | Entry counts per layer, last session summary |
| Learnings | All memory entries — filterable by layer, searchable |
| Reflections | Reflection history timeline with confidence and routing |
| Evolution | Memory and skill evolution events |
| Session | Current session summary and recent events |

## Notes

- Auto-refreshes every 5 seconds — no restart needed as memory updates
- If `.retrospect/` is missing or empty, all tabs show empty states
- Override the port with `PORT=<n>` env var if 3456 is in use
