// Sends commands to explore-driver and waits until all are executed. Usage: node drv.mjs "tap 0.5 0.8" "shot x"
import fs from 'node:fs';
const DIR = process.env.DRIVER_DIR ?? '../analysis/driver3';
const cmds = process.argv.slice(2);
const before = fs.existsSync(`${DIR}/driver.log`) ? fs.readFileSync(`${DIR}/driver.log`, 'utf8').length : 0;
fs.appendFileSync(`${DIR}/cmd.txt`, cmds.join('\n') + '\n');
const last = cmds[cmds.length - 1];
const t0 = Date.now();
for (;;) {
  const s = fs.readFileSync(`${DIR}/driver.log`, 'utf8').slice(before);
  if (s.includes(`ok ${last}`) || s.includes(`ERR ${last}`) || (last === "quit" && s.includes(" quit")) || Date.now() - t0 > 590000) { process.stdout.write(s.split('\n').filter((l) => !l.includes(' ok ')).join('\n')); break; }
  await new Promise((r) => setTimeout(r, 500));
}
