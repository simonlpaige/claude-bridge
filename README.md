# claude-bridge

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green)](https://nodejs.org)
[![Platform](https://img.shields.io/badge/Platform-Windows-blue)](https://www.microsoft.com/windows)

A lightweight browser↔local bridge for [Claude.ai](https://claude.ai). Captures Claude assistant messages in real-time and appends them to a local JSONL log file — useful for piping Claude's output into local agents, pipelines, or analysis tools.

## How It Works

```
Claude.ai tab
     │
     │ (userscript or console snippet)
     │ HTTP POST /append
     ▼
server.js (127.0.0.1:4317)
     │
     ▼
claude-log.jsonl  ←── your local tools read this
```

A clipboard watcher is also included as an alternative capture method for environments where the userscript approach isn't available.

## Features

- 🌐 **Browser userscript** — auto-captures Claude responses via Tampermonkey/Violentmonkey
- 📋 **Console snippet** — paste-and-run alternative for quick use
- 📎 **Clipboard watcher** — PowerShell-based clipboard polling as a fallback
- 📝 **JSONL logging** — structured, append-only log with timestamps and message IDs
- ⚡ **Lightweight** — no dependencies, pure Node.js `http` module
- 🔒 **Local only** — binds to 127.0.0.1, never exposes data externally

## Quick Start

### 1. Start the bridge server

```bash
# Requires Node.js 18+
node server.js
# Server running at http://127.0.0.1:4317
```

Or double-click `start-claude-bridge.cmd`.

### 2. Install the userscript

1. Install [Tampermonkey](https://tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/)
2. Create a new script and paste the contents of `claude-bridge.user.js`
3. Save and navigate to [claude.ai](https://claude.ai)

**Alternative:** Open DevTools Console on claude.ai and paste `claude-tab-snippet.js` directly.

### 3. Start the clipboard watcher (optional)

```powershell
# Start clipboard watcher manually
.\start-clipboard-watch.cmd

# Or register it to auto-start on Windows login
.\ensure-clipboard-watch.ps1

# Check status
.\check-clipboard-bridge.ps1
```

## Configuration

Environment variables for the server:

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `4317` | HTTP port to listen on |
| `HOST` | `127.0.0.1` | Bind address |
| `LOG_DIR` | script directory | Directory for JSONL log files |

```bash
PORT=4318 node server.js
```

## Log Format

Each line in `claude-log.jsonl` is a JSON object:

```json
{
  "receivedAt": "2025-01-15T10:30:00.000Z",
  "source": "claude-userscript",
  "url": "https://claude.ai/chat/abc123",
  "title": "My Conversation",
  "messageId": "msg_xyz",
  "role": "assistant",
  "text": "Here is the response from Claude..."
}
```

## API

### `GET /health`
Returns server status.

```json
{ "ok": true, "logPath": "/path/to/claude-log.jsonl", "time": "..." }
```

### `POST /append`
Appends a message to the log.

```json
{
  "source": "my-tool",
  "url": "https://claude.ai/...",
  "role": "assistant",
  "text": "Message content"
}
```

## Tech Stack

- **Runtime:** Node.js (zero npm dependencies)
- **Protocol:** HTTP/JSON, CORS-enabled for localhost
- **Capture:** Tampermonkey userscript, MutationObserver
- **Logging:** JSONL (newline-delimited JSON)
- **Windows integration:** PowerShell clipboard API

## Use Cases

- Feed Claude responses into local AI agents or automations
- Build a searchable history of Claude conversations
- Pipe Claude output into downstream processing pipelines
- Monitor Claude sessions programmatically

## License

MIT — see [LICENSE](LICENSE)
