// Exploration only: load 7 Dragons, record HTTP requests + WS frames, take screenshots.
import { chromium, devices } from '@playwright/test';
import fs from 'node:fs';
const OUT = '../analysis';
const url = 'https://play-qa.hoyou.xyz/gen3/s7Dragons/202611190928/';
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'] });
const page = await ctx.newPage();
const reqs = []; const ws = [];
page.on('request', (r) => reqs.push(r.url()));
page.on('websocket', (s) => {
  ws.push({ dir: 'open', url: s.url(), at: Date.now() });
  s.on('framesent', (f) => ws.push({ dir: 'sent', at: Date.now(), data: String(f.payload).slice(0, 20000) }));
  s.on('framereceived', (f) => ws.push({ dir: 'recv', at: Date.now(), data: String(f.payload).slice(0, 20000) }));
});
await page.goto(url);
await page.waitForTimeout(45000);
await page.screenshot({ path: `${OUT}/shots/01_after_load.png` });
const box = await page.locator('#game-container canvas').boundingBox();
console.log('canvas', JSON.stringify(box));
fs.writeFileSync(`${OUT}/raw/requests.txt`, reqs.join('\n'));
fs.writeFileSync(`${OUT}/raw/ws-load.json`, JSON.stringify(ws, null, 1));
await browser.close();
