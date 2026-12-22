// Pulls the conversation text (user and assistant messages only, no tool output) out of today's
// Claude Code session transcripts for one project, one .txt per session, so they are small enough to read in full.
// Usage: node extract-sessions.mjs <YYYY-MM-DD local date> <output folder> <folder names, separated by |> [session id to skip]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const [date, outDir, folders, skipId = ''] = process.argv.slice(2);
if (!date || !outDir || !folders) { console.error('usage: node extract-sessions.mjs <YYYY-MM-DD> <out dir> <folder names> [skip id]'); process.exit(1); }
// The day runs from midnight to midnight in this computer's time zone.
const start = new Date(`${date}T00:00:00`);
const end = new Date(start);
end.setDate(end.getDate() + 1);
const since = start.toISOString();
const until = end.toISOString();
// Claude Code names a project folder after its path, with every other character turned into "-".
const wanted = folders.split('|').map((f) => f.trim().replace(/[^a-z0-9]/gi, '-').toLowerCase()).filter(Boolean);
const root = path.join(os.homedir(), '.claude', 'projects');
fs.mkdirSync(outDir, { recursive: true });

for (const dir of fs.readdirSync(root)) {
  if (!wanted.some((w) => dir.toLowerCase().includes(w))) continue; // this project's repos and their worktrees only
  for (const f of fs.readdirSync(path.join(root, dir))) {
    if (!f.endsWith('.jsonl')) continue;
    const full = path.join(root, dir, f);
    if (fs.statSync(full).mtime.toISOString() < since) continue;
    const id = f.slice(0, 8);
    if (skipId && f.startsWith(skipId)) continue;
    const out = [];
    for (const line of fs.readFileSync(full, 'utf8').split('\n')) {
      if (!line) continue;
      let j; try { j = JSON.parse(line); } catch { continue; }
      if (j.isSidechain || !j.message || !(j.type === 'user' || j.type === 'assistant')) continue;
      const ts = j.timestamp || '';
      if (ts < since || ts >= until) continue;
      const c = j.message.content; const t = [];
      if (typeof c === 'string') t.push(c);
      else if (Array.isArray(c)) for (const b of c) {
        if (b.type === 'text') t.push(b.text);
        else if (b.type === 'tool_use' && b.name === 'AskUserQuestion') t.push('[ASKED USER] ' + JSON.stringify(b.input).slice(0, 1500));
        else if (b.type === 'tool_result' && j.type === 'user') {
          const s = typeof b.content === 'string' ? b.content : JSON.stringify(b.content);
          if (/questions have been answered/i.test(s)) t.push('[USER ANSWER] ' + s.slice(0, 1500));
        }
      }
      const txt = t.join('\n').replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim();
      if (txt) out.push(`### ${j.type.toUpperCase()} ${ts.slice(11, 16)}Z\n${txt}`);
    }
    if (!out.length) continue;
    const body = out.join('\n\n');
    fs.writeFileSync(path.join(outDir, id + '.txt'), `SESSION ${id} | ${dir}\n\n${body}`);
    console.log(`${id}\t${out.length} msgs\t${Math.round(body.length / 1024)} KB\t${dir}\t${out[0].slice(18, 110).replace(/\s+/g, ' ')}`);
  }
}
