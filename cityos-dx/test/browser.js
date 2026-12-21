// A tiny headless-browser driver for tests, using only Node built-ins: it starts Chrome or Chromium with the
// DevTools protocol and talks to it over a WebSocket. Used by the accessibility check (axe-core).
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export function findChrome() {
  const names = [process.env.CHROME_PATH, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean);
  for (const n of names) { try { return execFileSync('sh', ['-c', `command -v "${n}"`], { encoding: 'utf8' }).trim() || null; } catch { /* next */ } }
  return null;
}

export async function launch(chrome) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cityos-dx-chrome-'));
  const proc = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--ignore-certificate-errors', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 200 && !fs.existsSync(portFile); i++) await new Promise(r => setTimeout(r, 50));
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  let id = 0; const waiting = new Map(), events = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } else if (d.method) events.push(d); };
  // Every command gets a time limit, so a page that never answers fails the test with its name instead of hanging CI.
  const send = (method, params = {}, ms = 60000) => new Promise((ok, bad) => {
    const n = ++id;
    const timer = setTimeout(() => { waiting.delete(n); bad(new Error(`browser did not answer ${method} within ${ms / 1000} s${params.expression ? ': ' + String(params.expression).slice(0, 120) : params.url ? ': ' + params.url : ''}`)); }, ms);
    waiting.set(n, d => { clearTimeout(timer); d.error ? bad(new Error(d.error.message)) : ok(d.result); });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.setBypassCSP', { enabled: true }); // lets the test inject axe-core; the site's own policy is unchanged
  return {
    send,
    async open(url, settleMs = 2500) {
      events.length = 0; await send('Page.navigate', { url });
      for (let i = 0; i < 200 && !events.some(e => e.method === 'Page.loadEventFired'); i++) await new Promise(r => setTimeout(r, 50));
      await new Promise(r => setTimeout(r, settleMs)); // the pages fill themselves from the API after load
    },
    async evaluate(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async close() { try { ws.close(); } catch { /* gone */ } proc.kill('SIGKILL'); await new Promise(r => setTimeout(r, 200)); fs.rmSync(dir, { recursive: true, force: true }); },
  };
}
