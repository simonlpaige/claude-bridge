// ==UserScript==
// @name         Claude → Local Bridge
// @namespace    claude-bridge
// @version      1.0.0
// @description  Mirror Claude assistant messages to a local JSONL bridge server at 127.0.0.1:4317.
// @match        https://claude.ai/*
// @match        https://*.claude.ai/*
// @grant        none
// ==/UserScript==

/**
 * Claude Bridge Userscript
 *
 * This script runs inside your browser on claude.ai and forwards assistant
 * messages to the local bridge server (server.js) via HTTP POST.
 *
 * Install with Tampermonkey or Violentmonkey, then start server.js locally.
 */
(function () {
  'use strict';

  const ENDPOINT = 'http://127.0.0.1:4317/append';
  const seen = new Set();

  function collectCandidateNodes() {
    return Array.from(document.querySelectorAll('article, [data-testid], main div'));
  }

  function looksUseful(node) {
    const text = (node.innerText || '').trim();
    if (!text) return false;
    if (text.length < 20) return false;
    return true;
  }

  function stableId(node, text) {
    return (
      node.getAttribute?.('data-message-id') ||
      node.getAttribute?.('data-testid') ||
      node.id ||
      ('len:' + text.length + '|head:' + text.slice(0, 160))
    );
  }

  async function send(text, messageId) {
    try {
      await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'claude-userscript',
          url: location.href,
          title: document.title,
          messageId,
          role: 'assistant',
          text,
        }),
      });
    } catch (err) {
      console.warn('[Claude Bridge] send failed:', err);
    }
  }

  function scan() {
    for (const node of collectCandidateNodes()) {
      if (!looksUseful(node)) continue;
      const text = (node.innerText || '').trim();
      const id = stableId(node, text);
      if (seen.has(id)) continue;
      seen.add(id);
      send(text, id);
    }
  }

  // Observe DOM mutations for new messages
  const observer = new MutationObserver(() => scan());
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
  });

  // Initial scan
  scan();

  // Expose stop handle for debugging
  window.__claudeBridgeStop = () => observer.disconnect();
  console.log('[Claude Bridge] userscript active — call __claudeBridgeStop() to stop');
})();
