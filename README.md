# Aether — five premium AI chat dashboard concepts

A complete, interactive AI chatbot frontend built with **React 19, TypeScript, Tailwind CSS v4 and Radix primitives**. It ships five distinct design directions behind one shared feature set, a showcase to compare them, a full settings suite, an advanced model picker, and a Node server that streams real replies from **Anthropic (Claude), OpenAI, Google Gemini** or any **OpenAI-compatible** endpoint.

> **Live or demo, always labelled.** When the server has a key for the selected model's provider, replies are real and marked **LIVE**. Otherwise the app falls back to a local demo engine whose replies are marked **SIMULATED** — they are never presented as model output.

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
cp .env.example .env            # put at least one API key in it

# production: one process serves the site and the API
npm run build
node --env-file=.env server/index.mjs       # http://localhost:8787

# development: hot reload
npm run dev                                  # http://localhost:5173
node --env-file=.env server/index.mjs        # in a second terminal (Vite proxies /api)
```

Running locally you can also paste keys in **Settings → API & Integrations** instead of using `.env`.

## Deploy it as a real website

Any host that runs Node 20+ works (Render, Railway, Fly.io, a VPS). Static-only hosts (GitHub Pages, Netlify static) can't keep keys secret, so they only give you demo mode.

| Setting | Value |
| --- | --- |
| Build command | `npm install && npm run build` |
| Start command | `npm start` |
| Environment | `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` (any you have), plus `APP_PASSWORD` and `TRUST_PROXY=1` |

The server listens on `0.0.0.0:$PORT` when the host sets `PORT`.

**Protect your credits.** A public chat page lets anyone spend your API balance. Set `APP_PASSWORD` so visitors must enter a password before chatting, and keep the built-in rate limit (`RATE_LIMIT`, default 20 requests per IP per minute).

| Variable | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | Provider keys |
| `CUSTOM_BASE_URL`, `CUSTOM_API_KEY`, `CUSTOM_MODEL` | One OpenAI-compatible endpoint (OpenRouter, Groq, Ollama…) for the *Custom Model* |
| `APP_PASSWORD` | Password visitors enter before chatting |
| `ADMIN_TOKEN` | Lets you manage keys from the Settings page on a deployed site (otherwise only from localhost) |
| `RATE_LIMIT` | Chat requests per IP per minute |
| `TRUST_PROXY=1` | Use `X-Forwarded-For` for client IPs behind a load balancer |
| `PERSIST_KEYS=1` | Keep keys added in Settings in `server/.secrets.json` (mode 600) across restarts |

Model ids sent to each provider live in `src/config/models.ts` (`apiModel`). Claude models use adaptive thinking with `effort`; Opus 5.5 and Sonnet 5.5 requests enable Anthropic's server-side fallback, so a request the main model declines can be answered by the fallback model instead of failing.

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

- Keys are **never sent to or stored in the browser**. They come from environment variables, or are sent once from Settings to the server, which only returns a masked hint (`sk-…a1b2`).
- Managing keys from Settings is allowed from localhost, or from anywhere with `ADMIN_TOKEN` (held in memory only in the page). Requests that came through a reverse proxy never count as localhost.
- The browser talks only to your server (`POST /api/chat`, streamed as NDJSON); the server calls the provider. Custom endpoint URLs are taken from server config, never from the request.
- Request bodies are never logged. Chat payloads are validated and size-limited, and each IP is rate-limited.
- Attachments: images and PDFs are sent to models that read them; text and code files are inlined; file contents are kept in memory only, not in localStorage.

## Project layout

```
src/
  config/      concepts.ts, models.ts (model catalogue and provider model ids)
  lib/         store (zustand), engine (live streaming + demo fallback), live (connection state), api client, files, i18n, types
  components/
    ui/        design-system primitives (Button, Modal, Menu, Switch, …)
    dashboard/ Sidebar, Composer, Message, Markdown, ModelSelector, Inspector, …
    settings/  SettingsView, ApiSection
    showcase/  Showcase
  styles/      index.css (base, motion, markdown), themes.css (tokens per concept)
server/        index.mjs — static hosting, /api/chat streaming, key management, password & rate limit
               providers.mjs — Anthropic (official SDK), OpenAI-compatible and Gemini adapters
```
