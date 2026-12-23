import { load } from './load.mjs'; import vm from 'node:vm'; import fs from 'node:fs';
const x = load(fs.readFileSync(new URL('./bots.js', import.meta.url), 'utf8')); const mode = process.argv[2] || 'world';
if (mode === 'world') { vm.runInContext(`newGame(idx('Bolton'),{seed:3})`, x); const t = Date.now(); console.table(vm.runInContext(`world(${process.argv[3] || 8})`, x)); console.log(Date.now() - t, 'ms');
  console.log(vm.runInContext(`JSON.stringify(G).length/1e6`, x).toFixed(1), 'MB save'); console.log(vm.runInContext(`G.leagues[0].last.map((c,i)=>i+1+' '+C(c).s).join(', ')`, x)); }
else for (const b of (process.argv[4] || 'passive,sensible').split(',')) for (const c of (process.argv[3] || 'Brentford,Coventry,Bolton,Walsall').split(',')) for (let s = 1; s <= (+process.argv[5] || 2); s++) console.log(b.padEnd(9), c.padEnd(10), vm.runInContext(`play('${c}',${process.argv[6] || 4},${s * 97},'${b}')`, x));
