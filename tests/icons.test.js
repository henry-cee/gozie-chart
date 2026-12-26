import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawingIcon} from '../icons.js';
const source=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const list=source.match(/const toolsList=\[(.*?)\];/s)[1];
const tools=[...list.matchAll(/\['([^']+)','([^']+)','([^']+)','([^']+)'\]/g)].map(m=>({id:m[1],label:m[2],fallback:m[3]}));
test('all configured drawing tools have a specific, recognizable SVG glyph',()=>{
 assert.ok(tools.length>70);
 const glyphs=tools.map(({id,fallback})=>drawingIcon(id,fallback));
 assert.ok(glyphs.every(g=>g.includes('viewBox="0 0 24 24"')&&g.includes('drawing-glyph')));
 assert.equal(new Set(glyphs).size,glyphs.length);
});
test('toolbar favorites contain hollow endpoint/rectangle handles and long/short position labels',()=>{
 const glyph=id=>drawingIcon(id);
 assert.equal((glyph('trend').match(/drawing-glyph-anchor/g)||[]).length,2);
 assert.equal((glyph('rectangle').match(/drawing-glyph-anchor/g)||[]).length,4);
 assert.match(glyph('long'),/>L<\/text>/);
 assert.match(glyph('short'),/>S<\/text>/);
 assert.match(glyph('path'),/M16 7h6v6/);
});
