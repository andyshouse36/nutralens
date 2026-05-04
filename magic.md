# Magic MCP — 21st.dev UI Component Generator

Reference for the **Magic MCP** server from [21st.dev](https://21st.dev/magic) — an AI-powered UI component generator that complements the locally installed [UI/UX Pro Max skill](ui%20skills/ui-ux-pro-max-skill/).

> **Repo:** [github.com/21st-dev/magic-mcp](https://github.com/21st-dev/magic-mcp)
> **Version inspected:** `@21st-dev/magic@latest` (server v0.0.46 in source)

---

## What it does

Magic MCP is a Model Context Protocol server that exposes four UI-generation tools to any MCP-aware client (Claude Code, Cursor, Windsurf, Cline, VS Code). When the user types `/ui <description>` (or names a component need), Claude calls the relevant tool, the server queries 21st.dev's component library, and returns React + TypeScript code ready to drop into the codebase.

It's a **generator + inspiration source**. Pair it with the local UI/UX Pro Max skill (which is reference data) for end-to-end design → code.

---

## The four tools

| Tool name | Purpose |
|---|---|
| `21st_magic_component_builder` | Create a brand-new UI component from a natural-language description (`/ui create a sticky header with logo and avatar`) |
| `21st_magic_component_inspiration` (`fetch-ui`) | Pull existing components from the 21st.dev library by query |
| `logo_search` | Search SVG brand logos via SVGL integration |
| `21st_magic_component_refiner` (`refine-ui`) | Improve an existing component — animations, polish, responsive tweaks |

---

## Installing on Claude Code

Magic MCP is **not installed by default** — it needs:
1. A free API key from [21st.dev/magic/console](https://21st.dev/magic/console) (set as `TWENTY_FIRST_API_KEY` env var or `API_KEY=` arg).
2. An MCP server entry in Claude Code's config.

### One-line CLI install (recommended)

```bash
npx @21st-dev/cli@latest install claude --api-key <YOUR_KEY>
```

That writes to `~/.claude/mcp_config.json` and is picked up next time Claude Code launches.

### Manual config

Add to `~/.claude/mcp_config.json`:

```json
{
  "mcpServers": {
    "@21st-dev/magic": {
      "command": "npx",
      "args": ["-y", "@21st-dev/magic@latest", "API_KEY=\"your-api-key\""]
    }
  }
}
```

Restart Claude Code. Once active, four new tools appear (prefixed `mcp__21st-dev_magic__*` or similar) and Claude can call them automatically when you ask for UI work.

---

## How Claude will use it on this project

When installed, the workflow becomes:

1. **You ask** for a new screen / component (`/ui calm onboarding wizard step` or "give me a clean macro-progress card").
2. **Claude calls** `21st_magic_component_builder` with the request + project path.
3. **Claude receives** TypeScript/React JSX + Tailwind classes from 21st.dev.
4. **Claude adapts** the snippet to Neutralens conventions:
   - Warm/cream + leaf-green palette (not whatever 21st.dev's default theme returns).
   - `lucide-react` icons (no emojis as functional UI).
   - No fear-based language (per [feedback_language_tone.md](file:///Users/andresmarquez/.claude/projects/-Users-andresmarquez-NUTRILENS-APP-NEW-VERSION/memory/feedback_language_tone.md)).
   - Existing components reused rather than duplicated.
5. **Claude writes** the adapted file into `app/components/` (or wherever fits).

The override rules (Login / Profile setup / Scanner are approved — extend only) still apply: I won't use Magic to redesign approved screens unless you ask.

### When to invoke vs. not

- ✅ New side panels, badges, or interactive widgets we don't already have.
- ✅ Animations or microinteractions for an existing element.
- ✅ Logo lookups (`logo_search` for brand integrations like Stripe, Apple Pay, Google Maps badges).
- ❌ Any change to approved Login / Profile / Scanner without your explicit ask.
- ❌ Visual redesigns of currently approved warm/cream + leaf-green direction.

---

## Magic MCP vs. UI/UX Pro Max — they complement each other

| | UI/UX Pro Max (local) | Magic MCP (cloud) |
|---|---|---|
| Type | Searchable CSV reference library | Live component generator |
| Where it runs | Local Python script | Remote server (needs API key + network) |
| Output | Style/color/UX guidelines + AI prompts + design-system variables | Actual JSX/TSX code |
| Use first when | Picking direction, validating accessibility, choosing palettes | Need a real component shipped fast |
| Stack-aware | Yes (`--stack nextjs`) | Yes (returns React + Tailwind by default) |

Typical flow on a new screen:
1. **Plan with Pro Max** — query `--domain style` + `--domain ux` for guidelines and palette anchors.
2. **Generate with Magic** — call `21st_magic_component_builder` with that style intent.
3. **Adapt** — rewrite tokens to match Neutralens warm/cream + leaf-green; swap to `lucide-react` icons; align language tone.

---

## Status on this project

- ✅ Repo cloned and inspected.
- ✅ User confirmed Magic MCP is added to their Claude Code MCP config (2026-05-04).
- 🔄 Tools (`21st_magic_*` prefix) may not surface until next Claude Code session — `claude mcp list` didn't show `magic` at the moment of writing, so a restart will likely register it.
- 📝 Once tools appear, Claude will call them automatically when you ask for new UI components, logos, or refinements.

If the tools don't show up after restart, run `claude mcp list` to see the configured name, then `claude mcp get <name>` to inspect the entry — paste the output here and I'll help diagnose.
