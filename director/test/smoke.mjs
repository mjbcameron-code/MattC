import { load } from './load.mjs';
const x = load(`
function run(club, seasons, seed){ const t=Date.now(); newGame(G_.findIndex(c=>c[1]===club),{seed}); const out=[];
 let guard=0; while(G.season<2025+seasons && !G.over && guard++<5000){ const m=mustReply(); if(m) answer(m.id, Math.min(1,options(m).length-1)); advance(); }
 return {ms:Date.now()-t, over:G.over, s:G.career.seasons, trust:G.trust, inbox:G.inbox.slice(0,5).map(m=>m.t)}; }
const G_=DB.clubs;`);
const r = x.eval ? 0 : 0; import vm from 'node:vm';
console.dir(vm.runInContext(`run('Bolton',2,7)`, x), { depth: 5 });
console.log(vm.runInContext(`G.leagues.slice(0,5).map(l=>l.n+': '+l.last.slice(0,4).map(c=>C(c).s).join(', ')+' ... '+l.last.slice(-3).map(c=>C(c).s).join(', ')).join('\\n')`, x));
