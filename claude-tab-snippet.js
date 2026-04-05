/**
 * Claude Bridge - Browser Console Snippet
 *
 * Paste this directly into the browser DevTools console on claude.ai
 * as an alternative to the userscript approach.
 *
 * Usage:
 *   1. Open claude.ai
 *   2. Open DevTools → Console
 *   3. Paste and run this snippet
 *   4. Call __claudeBridgeStop() to stop
 */
(() => {
  const ENDPOINT = 'http://127.0.0.1:4317/append';
  const seen = new Set();

  function getAssistantNodes() {
    return Array.from(document.querySelectorAll('article')).filter((a) => {
      const text = (a.innerText || '').trim();
      return text.length > 0;
    });
  }

  function stableId(node, text) {
    const attr =
      node.getAttribute('data-message-id') ||
      node.getAttribute('data-testid') ||
      node.id ||
      '';
    return attr || 'len:' + text.length + '|head:' + text.slice(0, 120);
  }

  async function send(text, messageId) {
    try {
      await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'claude-browser-tab',
          url: location.href,
          title: document.title,
          messageId,
          role: 'assistant',
          text,
        }),
      });
    } catch (e) {
      console.warn('[Claude Bridge] send failed:', e);
    }
  }

  function scan() {
    for (const node of getAssistantNodes()) {
      const text = (node.innerText || '').trim();
      if (!text) continue;
      const id = stableId(node, text);
      if (seen.has(id)) continue;
      seen.add(id);
      send(text, id);
    }
  }

  const obs = new MutationObserver(() => scan());
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  scan();

  window.__claudeBridgeStop = () => obs.disconnect();
  console.log('[Claude Bridge] watcher started. Call __claudeBridgeStop() to stop.');
})();
