// Pulls the pure math functions straight out of the shipped index.html,
// so the tests verify the ACTUAL code, not a copy.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, '..', 'index.html'), 'utf8');
const js = [...html.matchAll(/<script(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g)].pop()[1];

// grab a declaration that has a {...} body, starting at `startRe`, to the matching brace
function block(startRe){
  const m = js.match(startRe);
  if(!m) throw new Error('not found: '+startRe);
  const i = m.index;
  let j = js.indexOf('{', i), d=0;
  for(let k=j;k<js.length;k++){ if(js[k]==='{')d++; else if(js[k]==='}'){d--; if(d===0){
    // include trailing semicolon for const-arrow
    let end=k+1; if(js[end]===';') end++; return js.slice(i,end);
  }}}
  throw new Error('unbalanced: '+startRe);
}
function line(re){ const m=js.match(re); if(!m) throw new Error('not found: '+re); return m[0]; }

const pieces = [
  line(/const SQ2PI = [^;]+;/),
  line(/const npdf = [^;]+;/),
  line(/const ncdf = [^;]+;/),
  block(/function erfc\(/),
  block(/function chk\(/),
  block(/function bsm\(/),
  block(/function black76\(/),
  block(/const mmRate = /),
  block(/function liqPrice\(/),
  block(/function positionCheck\(/),
  block(/function leverageStress\(/),
  block(/function projection\(/),
];
const mod = pieces.join('\n') +
  '\nexport {bsm,black76,ncdf,npdf,erfc,liqPrice,positionCheck,leverageStress,mmRate,projection};';
export default mod;
