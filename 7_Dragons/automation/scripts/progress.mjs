// Live progress of the newest test run: spinner, finished tests and a "still alive" indicator.
// Usage: npm run progress   (Ctrl+C to quit; it never touches the running tests)
// Reads the list-reporter logs in ../evidence/runs, written by `... | tee ../evidence/runs/<run>.log`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runsDir = path.resolve(root, '..', 'evidence', 'runs');
const resultsDir = path.join(root, 'test-results');
const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

const mtime = (file) => {
  try {
    return fs.statSync(file).mtimeMs;
  } catch {
    return 0;
  }
};

/** Newest modification below a folder: videos and traces grow while a browser is working. */
function newestActivity(dir) {
  let newest = 0;
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    newest = Math.max(newest, entry.isDirectory() ? newestActivity(full) : mtime(full));
  }
  return newest;
}

const clock = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}m${String(s % 60).padStart(2, '0')}s`;
};

let state;
function refresh() {
  const logs = fs.existsSync(runsDir)
    ? fs.readdirSync(runsDir).filter((f) => f.endsWith('.log')).map((f) => path.join(runsDir, f))
    : [];
  const log = logs.sort((a, b) => mtime(b) - mtime(a))[0];
  if (!log) return void (state = undefined);
  const text = fs.readFileSync(log, 'utf8').replace(/\u001b\[[0-9;]*m/g, '');
  state = {
    name: path.basename(log, '.log'),
    total: Number(/Running (\d+) tests?/.exec(text)?.[1] ?? 0),
    tests: [...text.matchAll(/^ {2}(ok|x|-) +\d+ (.*)$/gm)].map((m) => ({ status: m[1], title: m[2].split(' › ').slice(2).join(' › ') })),
    finished: /^ {2}\d+ (passed|failed|skipped)/m.test(text),
    logTime: mtime(log),
    activity: Math.max(mtime(log), newestActivity(resultsDir)),
  };
}

let frame = 0;
let lastRead = 0;
function draw() {
  if (Date.now() - lastRead > 3_000) {
    refresh();
    lastRead = Date.now();
  }
  const out = [];
  if (!state) {
    out.push(`${FRAMES[frame]} Chưa thấy log nào trong ${runsDir}`);
  } else {
    const passed = state.tests.filter((t) => t.status === 'ok').length;
    const failed = state.tests.filter((t) => t.status === 'x').length;
    const done = state.tests.length;
    const width = 30;
    const filled = state.total ? Math.round((done / state.total) * width) : 0;
    const quiet = Date.now() - state.activity;
    const status = state.finished
      ? '✔ Lượt chạy đã xong'
      : quiet < 90_000
        ? `${FRAMES[frame]} Đang chạy (hoạt động cách đây ${clock(quiet)})`
        : `⚠ Không thấy hoạt động ${clock(quiet)}: có thể đã dừng hoặc bị treo`;
    out.push(`Lượt: ${state.name}`, status);
    out.push(`[${'█'.repeat(filled)}${'░'.repeat(width - filled)}] ${done}/${state.total}   pass ${passed}   fail ${failed}`);
    if (!state.finished) out.push(`Test hiện tại đã chạy khoảng ${clock(Date.now() - state.logTime)}`);
    out.push('', ...state.tests.slice(-8).map((t) => `  ${t.status === 'ok' ? '✔' : t.status === 'x' ? '✘' : '–'} ${t.title}`));
  }
  process.stdout.write(`\u001b[2J\u001b[H${out.join('\n')}\n\nCtrl+C để thoát (không ảnh hưởng test).\n`);
  frame = (frame + 1) % FRAMES.length;
}

draw();
setInterval(draw, 200);
