/**
 * Claude Bridge - Local HTTP Server
 *
 * Receives messages from the browser userscript and appends them
 * to a local JSONL log file. Supports clipboard and tab sources.
 *
 * Usage: node server.js
 * Default port: 4317 (configurable via PORT env var)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 4317;
const HOST = process.env.HOST || '127.0.0.1';
const LOG_DIR = process.env.LOG_DIR || __dirname;
const LOG_PATH = path.join(LOG_DIR, 'claude-log.jsonl');
const MAX_BODY_SIZE = parseInt(process.env.MAX_BODY_SIZE || '2000000', 10);

// Ensure log directory exists
fs.mkdirSync(LOG_DIR, { recursive: true });
if (!fs.existsSync(LOG_PATH)) fs.writeFileSync(LOG_PATH, '');

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...headers,
  });
  res.end(JSON.stringify(body));
}

const server = http.createServer((req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true });

  // Health check
  if (req.method === 'GET' && req.url === '/health') {
    return send(res, 200, {
      ok: true,
      logPath: LOG_PATH,
      time: new Date().toISOString(),
    });
  }

  // Append a message entry
  if (req.method === 'POST' && req.url === '/append') {
    // Early rejection if Content-Length header exceeds limit
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);
    if (contentLength > MAX_BODY_SIZE) {
      console.warn(`[Claude Bridge] Rejected: Content-Length ${contentLength} exceeds ${MAX_BODY_SIZE} byte limit`);
      return send(res, 413, { ok: false, error: `Payload too large (${contentLength} bytes, max ${MAX_BODY_SIZE})` });
    }

    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      // Streaming size check in case Content-Length was missing or lied
      if (raw.length > MAX_BODY_SIZE) {
        console.warn(`[Claude Bridge] Rejected: streamed body exceeded ${MAX_BODY_SIZE} byte limit`);
        send(res, 413, { ok: false, error: `Payload too large (max ${MAX_BODY_SIZE} bytes)` });
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const body = JSON.parse(raw || '{}');
        const entry = {
          receivedAt: new Date().toISOString(),
          source: body.source || 'unknown',
          url: body.url || null,
          title: body.title || null,
          messageId: body.messageId || null,
          role: body.role || 'assistant',
          text: body.text || '',
        };

        fs.appendFileSync(LOG_PATH, JSON.stringify(entry) + '\n', 'utf8');
        return send(res, 200, { ok: true, bytes: entry.text.length });
      } catch (err) {
        return send(res, 400, { ok: false, error: String(err.message || err) });
      }
    });
    return;
  }

  return send(res, 404, { ok: false, error: 'not_found' });
});

server.listen(PORT, HOST, () => {
  console.log(`[Claude Bridge] Server listening on http://${HOST}:${PORT}`);
  console.log(`[Claude Bridge] Logging to ${LOG_PATH}`);
});

server.on('error', (err) => {
  console.error(`[Claude Bridge] Server error: ${err.message}`);
  process.exit(1);
});
