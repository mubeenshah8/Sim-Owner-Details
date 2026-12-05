# Aether — five premium AI chat dashboard concepts

A complete, interactive AI chatbot frontend built with **React 19, TypeScript, Tailwind CSS v4 and Radix primitives**. It ships five distinct design directions behind one shared feature set, a showcase to compare them, a full settings suite, an advanced model picker, and a small server for secure API-key handling.

> **Demo mode.** No model API is called. Every assistant reply is produced locally by `src/lib/engine.ts` and labelled **Simulated** in the UI.

## The five concepts

| # | Name | Direction | Type | Signature |
|---|------|-----------|------|-----------|
| 1 | **Monolith** | Minimal (ChatGPT-inspired) | Inter | Neutral grays, pill composer, right-aligned prompts |
| 2 | **Parchment** | Warm (Claude-inspired) | Fraunces + Source Serif 4 | Cream paper, terracotta accent, serif reading column |
| 3 | **Prism** | Vivid (Gemini-inspired) | Plus Jakarta Sans | Gradient greeting, model chips, suggestion cards |
| 4 | **Nebula** | Futuristic | Space Grotesk + JetBrains Mono | Glass panels, aurora motion, telemetry HUD, core orb |
| 5 | **Atelier** | Pro workspace | IBM Plex Sans | App rail + project tree + chat + live inspector |

Each concept has light and dark palettes (`src/styles/themes.css`), its own sidebar, header, empty state, message and composer treatment.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run server     # optional: secure provider-config server on :8787 (Vite proxies /api)
npm run build      # typecheck + production build into dist/
```

## Features

- **Showcase** with live, scaled previews of every concept, light/dark toggle, full-screen *Preview* and *Select design*.
- **Chat**: new chat, searchable history (sidebar filter + `Ctrl/⌘K` palette that searches message text), projects/folders, pinning, rename, move, archive, delete, share dialog (link + Markdown export).
- **Messages**: Markdown + GFM tables, syntax-highlighted code with copy/wrap, copy response, regenerate, edit prompt (re-runs the thread), thumbs up/down, timestamps, stop generation, streaming typing animation, simulated reasoning trace and tool chips, simulated image output.
- **Composer**: auto-growing input, image and file upload (button, paste, drag & drop), voice input (Web Speech API where available, recording UI otherwise), web search / reasoning / image toggles, model selector.
- **Models** (`src/config/models.ts`, mock data): multiple providers, fast/advanced tiers, reasoning mode + effort, context and output limits, temperature (disabled where unsupported), response style, web search, image generation, file analysis, coding mode, memory, custom system instructions, capability badges.
- **Settings**: General (theme, accent, language, font size, density, motion), Personalization, Models (default + availability), API & Integrations (OpenAI, Anthropic, Gemini, custom endpoints, masked key entry, status, test connection, usage stats), Privacy & Data (history, memories, export/import, delete), Account (avatar, profile, plans, limits, sign out), Keyboard shortcuts.
- **Responsive**: drawer navigation on mobile, inspector collapses below 1280px.
- **Persistence**: UI preferences, chats and settings in `localStorage` (temporary chats are never written).

## Keyboard shortcuts

| Action | Shortcut |
|---|---|
| New chat | `Ctrl/⌘ + Shift + O` |
| Search | `Ctrl/⌘ + K` |
| Toggle sidebar | `Ctrl/⌘ + B` |
| Next / previous chat | `Alt + ↓ / ↑` |
| Focus composer | `/` |
| Settings | `Ctrl/⌘ + ,` |

## API keys and security

Keys are **never stored in the browser**. The settings page sends a key once to `server/index.mjs`, clears the field, and only ever receives a masked hint (`sk-…a1b2`) back. The server keeps keys in memory (or in the git-ignored `server/.secrets.json` with `PERSIST_KEYS=1`), can read `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GEMINI_API_KEY` from the environment, and never logs request bodies. Without the server the key fields are disabled and the app stays in demo mode.

To go live, add a `/api/chat` route to the server that calls the configured provider, and replace `streamReply` in `src/lib/engine.ts` with a streaming fetch to it.

## Project layout

```
src/
  config/      concepts.ts, models.ts (mock model catalogue)
  lib/         store (zustand), engine (demo replies), api client, i18n, types
  components/
    ui/        design-system primitives (Button, Modal, Menu, Switch, …)
    dashboard/ Sidebar, Composer, Message, Markdown, ModelSelector, Inspector, …
    settings/  SettingsView, ApiSection
    showcase/  Showcase
  styles/      index.css (base, motion, markdown), themes.css (tokens per concept)
server/        index.mjs — zero-dependency provider-config server
```
