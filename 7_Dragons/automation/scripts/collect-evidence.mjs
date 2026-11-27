// Copies the video of every failed test (and every known-defect test.fail) from test-results/results.json
// into ../evidence/<run-date>/, with an index.md listing status and error per test.
// Usage: node scripts/collect-evidence.mjs [results.json] [evidenceDir]
import fs from 'node:fs';
import path from 'node:path';

const resultsFile = process.argv[2] ?? 'test-results/results.json';
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const outDir = process.argv[3] ?? path.resolve('..', 'evidence', stamp);
const report = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));

const rows = [];
function walk(suite, file) {
  const f = suite.file ?? file;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const r = t.results.at(-1);
      if (!r) continue;
      const knownDefect = t.expectedStatus === 'failed';
      const unexpected = t.status === 'unexpected' || t.status === 'flaky';
      if (!knownDefect && !unexpected) continue;
      rows.push({ title: spec.title, project: t.projectName, file: f, status: r.status, knownDefect, unexpected,
        error: (r.errors?.[0]?.message ?? r.error?.message ?? '').replace(/\u001b\[[0-9;]*m/g, ''),
        videos: r.attachments.filter((a) => a.name === 'video' && a.path) });
    }
  }
  for (const s of suite.suites ?? []) walk(s, f);
}
report.suites.forEach((s) => walk(s));

fs.mkdirSync(outDir, { recursive: true });
const safe = (s) => s.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').slice(0, 120).trim();
const lines = ['# Evidence — các case FAIL', '', `Nguồn: ${resultsFile}`, '',
  '| # | Loại | Project | Test | Trạng thái | Video | Lỗi (rút gọn) |', '|---|---|---|---|---|---|---|'];
rows.forEach((row, i) => {
  const kind = row.unexpected ? 'FAIL ngoài dự kiến' : 'Defect đã biết (test.fail)';
  const names = row.videos.map((v, k) => {
    const name = `${String(i + 1).padStart(2, '0')}_${row.unexpected ? 'FAIL' : 'DEFECT'}_${row.project}_${safe(row.title)}${k ? `_${k}` : ''}.webm`;
    fs.copyFileSync(v.path, path.join(outDir, name));
    return `[video](${encodeURI(name)})`;
  });
  const err = row.error.split('\n').filter(Boolean).slice(0, 3).join(' ').replace(/\|/g, '\\|').slice(0, 300);
  lines.push(`| ${i + 1} | ${kind} | ${row.project} | ${row.title} | ${row.status} | ${names.join(' ') || '—'} | ${err || '—'} |`);
});
fs.writeFileSync(path.join(outDir, 'index.md'), lines.join('\n') + '\n', 'utf8');
console.log(`Evidence: ${rows.length} test → ${outDir}`);
