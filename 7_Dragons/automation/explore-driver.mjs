// Exploration driver (analysis only, not a test): keeps one game session open and executes commands
// appended to ../analysis/driver/cmd.txt, one per line:
//   tap <fx> <fy>        tap canvas at relative position
//   shot <name>          screenshot to ../analysis/shots/<name>.png
//   wait <ms>
//   eval <js>            evaluate in page, result logged
//   quit
// Every WS frame is appended to ../analysis/driver/ws.jsonl. Video of the whole session is kept.
import { chromium, devices } from '@playwright/test';
import fs from 'node:fs';

const DIR = process.env.DRIVER_DIR ?? '../analysis/driver3';
fs.mkdirSync(DIR, { recursive: true });
fs.mkdirSync('../analysis/shots', { recursive: true });
fs.mkdirSync('../analysis/video', { recursive: true });
const CMD = `${DIR}/cmd.txt`;
const LOG = `${DIR}/driver.log`;
fs.writeFileSync(CMD, '');
const log = (m) => fs.appendFileSync(LOG, `${new Date().toISOString()} ${m}\n`);
const url = process.env.GAME_URL ?? 'https://play-qa.hoyou.xyz/gen3/s7Dragons/202611190928/';

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'], recordVideo: { dir: '../analysis/video', size: { width: 390, height: 664 } } });
const page = await ctx.newPage();
const received = []; // parsed non-heartbeat responses: { cmd, body }
page.on('websocket', (s) => {
  log(`ws open ${s.url()}`);
  s.on('framesent', (f) => fs.appendFileSync(`${DIR}/ws.jsonl`, JSON.stringify({ dir: 'sent', at: Date.now(), data: String(f.payload) }) + '\n'));
  s.on('framereceived', (f) => {
    const data = String(f.payload);
    fs.appendFileSync(`${DIR}/ws.jsonl`, JSON.stringify({ dir: 'recv', at: Date.now(), data }) + '\n');
    const dot = data.indexOf('.');
    try { received.push({ cmd: data.slice(0, dot), body: JSON.parse(data.slice(dot + 1)) }); } catch { /* not JSON */ }
  });
  s.on('close', () => log('ws closed'));
});
page.on('console', (m) => { if (m.type() === 'error') log(`console error: ${m.text().slice(0, 200)}`); });
await page.goto(url);
log('page loaded');
const canvas = page.locator('#game-container canvas');

/** Anything that is not a plain base-game result: scatter trigger, feature pick, free game state. */
function special(b) {
  // Scatter trigger: scatters on adjacent reels starting from reel 1 (board is 4 rows x 5 reels, row-major).
  let scat = 0;
  while (scat < 5 && (b.symbol ?? []).some((x, i) => x === 13 && i % 5 === scat)) scat++;
  return b.code !== 0 || b.gameStatus !== 654 || (b.freeGame && Object.keys(b.freeGame).length) || b.featureGame
    || b.fgRemainGame > 0 || scat >= 3;
}

/** Spins (tap Spin) until a special response arrives, then stops without tapping again. */
async function hunt(maxSpins) {
  const b0 = await canvas.boundingBox();
  for (let i = 0; i < maxSpins; i++) {
    const n = received.filter((r) => r.cmd === '4111').length;
    await page.mouse.click(b0.x + b0.width * 0.5, b0.y + b0.height * 0.891);
    const t0 = Date.now();
    while (received.filter((r) => r.cmd === '4111').length === n && Date.now() - t0 < 5000) await page.waitForTimeout(200);
    const last = received.filter((r) => r.cmd === '4111').at(-1);
    if (received.filter((r) => r.cmd === '4111').length === n) { log(`hunt: no response after tap ${i + 1}`); continue; }
    if (special(last.body)) {
      log(`hunt: SPECIAL after ${i + 1} spins tnum=${last.body.tnum}: ${JSON.stringify(last.body).slice(0, 1500)}`);
      await page.waitForTimeout(6000);
      await page.screenshot({ path: `../analysis/shots/hunt_special_${last.body.tnum}.png` });
      return;
    }
    if ((i + 1) % 50 === 0) log(`hunt: ${i + 1} spins, balance ${last.body.balance}`);
    await page.waitForTimeout(2000);
  }
  log('hunt: max spins reached');
}

let done = 0;
for (;;) {
  const lines = fs.readFileSync(CMD, 'utf8').split('\n').filter(Boolean);
  for (; done < lines.length; done++) {
    const [cmd, ...a] = lines[done].trim().split(' ');
    try {
      if (cmd === 'tap') {
        const b = await canvas.boundingBox();
        await page.mouse.click(b.x + b.width * Number(a[0]), b.y + b.height * Number(a[1]));
      } else if (cmd === 'shot') await page.screenshot({ path: `../analysis/shots/${a[0]}.png` });
      else if (cmd === 'wait') await page.waitForTimeout(Number(a[0]));
      else if (cmd === 'eval') log(`eval => ${JSON.stringify(await page.evaluate(a.join(' ')))?.slice(0, 2000)}`);
      else if (cmd === 'hunt') await hunt(Number(a[0] ?? 2000));
      else if (cmd === 'quit') { log('quit'); await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 20000))]); process.exit(0); }
      log(`ok ${lines[done]}`);
    } catch (e) { log(`ERR ${lines[done]}: ${String(e).split('\n')[0]}`); }
  }
  await new Promise((r) => setTimeout(r, 300));
}
