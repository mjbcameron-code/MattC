import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
export function load(extra = '') { const src = ['db', 'core', 'world', 'match', 'season', 'market', 'people', 'events', 'flow'].map(f => fs.readFileSync(path.join(dir, f + '.js'), 'utf8')).join('\n'); const ctx = vm.createContext({ console, Math, performance }); vm.runInContext(src + '\n' + extra, ctx, { filename: 'engine.js' }); return ctx; }
