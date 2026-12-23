// Does your club finish where its squad says it should? Season one, many seeds, by difficulty and bot.
import { load } from './load.mjs'; import vm from 'node:vm'; import fs from 'node:fs';
const x = load(fs.readFileSync(new URL('./bots.js', import.meta.url), 'utf8')); const [, , bot = 'passive', diff = '1', n = '4', clubs = 'Newcastle,Brentford,Coventry,Millwall,Bolton,Walsall'] = process.argv;
let t = 0, k = 0, sk = 0; const o = [];
for (const c of clubs.split(',')) for (let s = 1; s <= +n; s++) { const r = vm.runInContext(`(()=>{newGame(idx('${c}'),{seed:${s * 31},diff:${diff}});const b=BOT['${bot}'];let e=0,sk=0;while(G.day<sday(5,28)){for(const m of openAsks()){if(!e)e=expPos(G.club);answer(m.id,clamp(b.ev(m),0,options(m).length-1))}b.day();if(G.over){sk=1;G.over=false;G.trust=30;}advance()}return [e,posOf(G.club),sk,G.trust,coach().rel,G.room,me().lvl0,me().lvl,sum(G.mine.filter(m=>m.lg).map(m=>m.pts-m.e))]})()`, x); t += r[1] - r[0]; k++; sk += r[2]; o.push(c + ' ' + r.map(v => Math.round(v)).join('/')); }
console.log(bot, 'diff', diff, 'mean finish minus expected', (t / k).toFixed(2), 'sacked in year one', sk + '/' + k); if (process.argv[6]) console.log(o.join('\n'));
