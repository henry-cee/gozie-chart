import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
test('every module imported by the actual entrypoint is included in the GitHub Pages copy allowlist and PWA cache',()=>{
 const workflow=read('.github/workflows/pages.yml'),copy=workflow.match(/cp (.*?) dist\//)?.[1]?.split(/\s+/)||[];
 const cache=read('sw.js'),visited=new Set();
 function visit(file){if(visited.has(file))return;visited.add(file);assert.ok(existsSync(new URL(file,root)),file);
  assert.ok(copy.includes(file),'Missing from published Pages artifact: '+file);
  assert.ok(cache.includes('./'+file+'?v='),'Missing from PWA shell: '+file);
  for(const m of read(file).matchAll(/from ['"]\.\/(.+?\.js)\?v=\d+['"]/g))visit(m[1]);
 }
 visit('app.js');assert.ok(visited.has('history.js'));
});
