#!/usr/bin/env node
// Evidence screenshot for a Jira ticket: highlights elements on a page in the
// evidence Chrome (started by start-evidence-chrome.ps1) and saves a PNG.
//
// node capture-web.mjs --page <url or part of url> --out <file.png>
//   [--highlight "css=<selector>|<label>"] [--highlight "text=<visible text>|<label>"] ...
//   [--redact "css=<selector>"] ... [--navigate] [--wait <ms>] [--port 9333]
//
// --page        an open tab whose URL contains this, else (if it is a full URL) a new tab
// --navigate    load --page in the matched tab first (needs a full URL)
// --highlight   draws a numbered box with a label around the element (repeatable)
// --redact      blurs elements that show personal data (repeatable)
// Prints a JSON report; exits 2 if a highlight target was not found.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = { highlight: [], redact: [], port: 9333, wait: 800, navigate: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  const next = () => args[++i];
  if (a === '--page') opt.page = next();
  else if (a === '--out') opt.out = next();
  else if (a === '--highlight') opt.highlight.push(next());
  else if (a === '--redact') opt.redact.push(next());
  else if (a === '--port') opt.port = Number(next());
  else if (a === '--wait') opt.wait = Number(next());
  else if (a === '--navigate') opt.navigate = true;
  else { console.error(`Unknown argument: ${a}`); process.exit(1); }
}
if (!opt.page || !opt.out) {
  console.error('Usage: node capture-web.mjs --page <url> --out <file.png> [--highlight "css=sel|label"] [--highlight "text=Text|label"] [--redact "css=sel"] [--navigate]');
  process.exit(1);
}

const base = `http://127.0.0.1:${opt.port}`;
let targets;
try {
  targets = await (await fetch(`${base}/json/list`)).json();
} catch {
  console.error(`The evidence Chrome isn't running on port ${opt.port}. Start it with start-evidence-chrome.ps1.`);
  process.exit(3);
}
const isUrl = /^https?:\/\//.test(opt.page);
let target = targets.find((t) => t.type === 'page' && t.url.includes(opt.page));
if (!target) {
  if (!isUrl) { console.error(`No open tab matches "${opt.page}".`); process.exit(3); }
  target = await (await fetch(`${base}/json/new?${encodeURI(opt.page)}`, { method: 'PUT' })).json();
  opt.navigate = false;
  await sleep(2500);
}

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { ok, fail } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? fail(new Error(msg.error.message)) : ok(msg.result);
  }
};
const send = (method, params = {}) => new Promise((ok, fail) => {
  const id = ++seq;
  pending.set(id, { ok, fail });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'evaluate failed');
  return r.result.value;
};

if (opt.navigate) {
  await send('Page.enable');
  await send('Page.navigate', { url: opt.page });
  await sleep(3000);
}
await send('Page.bringToFront');
await sleep(opt.wait);

const parse = (s) => {
  const [spec, ...rest] = s.split('|');
  const m = spec.match(/^(css|text)=(.*)$/s);
  if (!m) throw new Error(`Bad target "${s}": use css=<selector> or text=<text>`);
  return { kind: m[1], value: m[2], label: rest.join('|').trim() };
};
const highlights = opt.highlight.map(parse);
const redacts = opt.redact.map(parse);

const overlayScript = `(() => {
  const hl = ${JSON.stringify(highlights)};
  const rd = ${JSON.stringify(redacts)};
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const find = (t) => {
    if (t.kind === 'css') return [...document.querySelectorAll(t.value)].find(visible) || null;
    const want = t.value.trim().toLowerCase();
    let best = null;
    for (const el of document.body.querySelectorAll('*')) {
      if (!visible(el) || ['SCRIPT','STYLE'].includes(el.tagName)) continue;
      const txt = (el.innerText || el.value || '').trim().toLowerCase();
      if (!txt.includes(want)) continue;
      if (!best || best.contains(el)) best = el;
    }
    return best;
  };
  document.getElementById('__evidence_overlay')?.remove();
  const root = document.createElement('div');
  root.id = '__evidence_overlay';
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
  document.documentElement.appendChild(root);
  for (const t of rd) { const el = find(t); if (el) { el.dataset.evidenceBlur = el.style.filter || ''; el.style.filter = 'blur(6px)'; } }
  const found = [], missing = [];
  const els = hl.map(find);
  const first = els.find(Boolean);
  if (first) first.scrollIntoView({ block: 'center', inline: 'nearest' });
  els.forEach((el, i) => {
    const t = hl[i];
    if (!el) { missing.push(t.value); return; }
    const r = el.getBoundingClientRect();
    const pad = 6;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;box-sizing:border-box;border:3px solid #E11D48;border-radius:8px;box-shadow:0 0 0 3px rgba(225,29,72,.25);' +
      'left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (r.height + pad * 2) + 'px';
    const tag = document.createElement('div');
    tag.textContent = (i + 1) + (t.label ? '  ' + t.label : '');
    const above = r.top - pad - 30 > 0;
    tag.style.cssText = 'position:fixed;background:#E11D48;color:#fff;font:600 13px/1.2 system-ui,sans-serif;padding:5px 9px;border-radius:6px;white-space:nowrap;max-width:60vw;overflow:hidden;text-overflow:ellipsis;' +
      'left:' + Math.max(4, r.left - pad) + 'px;top:' + (above ? r.top - pad - 30 : r.bottom + pad + 4) + 'px';
    root.append(box, tag);
    found.push(t.value);
  });
  return { found, missing };
})()`;
const cleanupScript = `(() => {
  document.getElementById('__evidence_overlay')?.remove();
  for (const el of document.querySelectorAll('[data-evidence-blur]')) { el.style.filter = el.dataset.evidenceBlur; delete el.dataset.evidenceBlur; }
})()`;

let report;
try {
  report = await evaluate(overlayScript);
  await sleep(400);
  // Re-draw after the scroll settles so boxes sit on the elements.
  report = await evaluate(overlayScript);
  await sleep(200);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const out = resolve(opt.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  report = { file: out, url: (await evaluate('location.href')), ...report };
} finally {
  await evaluate(cleanupScript).catch(() => {});
  ws.close();
}
console.log(JSON.stringify(report, null, 2));
process.exit(report.missing.length ? 2 : 0);

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
