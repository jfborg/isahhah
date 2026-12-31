import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {EXERCISES} from '../public/program.js';
const root=new URL('../public/',import.meta.url);
const text=p=>readFileSync(new URL(p,root),'utf8');
const isWebp=url=>{const b=readFileSync(url);return b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP';};
test('every movement guide and the home page have their illustration',()=>{
 const ids=Object.keys(EXERCISES).filter(id=>id!=='sideRound');
 for(const id of [...ids,'push-fan',...[1,2,3,4,5].map(i=>`hero-${i}`)]){
  const file=new URL(`media/plates/${id}.webp`,root);
  assert.ok(existsSync(file),`Missing plate: ${id}`);assert.ok(isWebp(file),`${id} is not WebP`);assert.ok(statSync(file).size<150000,`${id} is too heavy`);
 }
});
test('local fonts, images and the sharing picture referenced by the shell exist',()=>{
 const css=text('styles.css'),html=text('index.html');
 const files=[...css.matchAll(/url\("?(\/[^")]+)"?\)/g),...html.matchAll(/(?:src|href)="(\/[^"#]+)"/g),...html.matchAll(/https:\/\/isahhah\.com(\/icons\/[^"]+)/g)].map(m=>m[1]);
 assert.ok(files.some(f=>f.endsWith('.woff2')));assert.ok(files.includes('/icons/share.jpg'));
 for(const f of files)assert.ok(existsSync(new URL(f.slice(1),root)),`Missing file: ${f}`);
});
test('views contain no inline styles, which the content security policy blocks',()=>{
 for(const f of ['app.js','graphics.js','index.html'])assert.doesNotMatch(text(f),/\sstyle="/,f);
});
