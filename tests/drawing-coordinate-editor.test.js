import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {validPositionDuration,resizePosition} from '../engine.js';
const src=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const chunk=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const code=chunk('function localISO','function drawingProperties')+chunk('function editDrawingAction','const isPosition=');
const start=1704104127,end=start+1854;
const long={id:'drawing',type:'long',points:[{time:start,price:100},{time:start,price:110},{time:start,price:90},{time:end,price:100}],riskPct:25,account:1000,lotSize:1};
const short={...long,type:'short',points:[long.points[0],{time:start,price:90},{time:start,price:110},long.points[3]]};
function harness(d,replay=false){
 const selected=structuredClone(d),nodes=new Map(),calls=[],messages=[];
 const scope={drawingDraft:structuredClone(d),selectedDrawing:()=>selected,isPosition:d=>['long','short'].includes(d.type),validPositionDuration,barSeconds:()=>900,$:id=>nodes.get(id),recordDrawingChange:()=>calls.push('undo'),save:()=>calls.push('save'),closeSheet:()=>calls.push('close'),renderDrawingEdit(){},scheduleDraw(){},rememberDrawingStyle(){},replay:replay?{}:null,replayPicking:false,displayBars:[{time:end}],toast:s=>messages.push(s),structuredClone};
 const ctx=vm.createContext(scope);vm.runInContext(code,ctx);
 d.points.forEach((p,i)=>{nodes.set('drawingPrice'+i,{value:String(p.price)});const value=scope.localISO(p.time);nodes.set('drawingTime'+i,{value,dataset:{initialValue:value}})});
 return{scope,selected,nodes,calls,messages,save:()=>vm.runInContext("editDrawingAction('edit-drawing-save')",ctx),collect:()=>vm.runInContext('collectDraft()',ctx)};
}
test('no-op OK preserves seconds in both anchors and creates no undo/save',()=>{
 const d={id:'t',type:'trend',points:[{time:start,price:100},{time:end,price:101}]},h=harness(d);
 h.save();assert.deepEqual(h.selected,d);assert.deepEqual(h.calls,['close']);
});
test('Coordinates → another tab preserves untouched timestamp, then a real seconds edit commits',()=>{
 const d={id:'t',type:'trend',points:[{time:start,price:100},{time:end,price:101}]},h=harness(d);
 h.collect();assert.equal(h.scope.drawingDraft.points[0].time,start);
 h.nodes.get('drawingTime1').value=h.scope.localISO(end+17);
 h.save();assert.equal(h.selected.points[0].time,start);assert.equal(h.selected.points[1].time,end+17);
 assert.deepEqual(h.calls,['undo','save','close']);
});
test('browser-normalized or ambiguous unchanged local value preserves original time',()=>{
 const h=harness({id:'t',type:'trend',points:[{time:start,price:100}]});
 const e=h.nodes.get('drawingTime0');e.value='2026-11-01T01:30';e.dataset.initialValue=e.value;
 h.save();assert.equal(h.selected.points[0].time,start);
});
for(const d of [long,short])test(d.type+' rejects equal and sub-candle duration before undo or save',()=>{
 for(const t of [start-899,start,start+899]){
  const h=harness(d);h.nodes.get('drawingTime3').value=h.scope.localISO(t);h.save();
  assert.deepEqual(h.selected,d);assert.deepEqual(h.calls,[]);assert.match(h.messages[0],/at least one chart candle/);
 }
});
test('valid typed duration and handle movement share the same minimum, with linked entry fields',()=>{
 const h=harness(long,true);h.nodes.get('drawingTime0').value=h.scope.localISO(start+20);
 h.nodes.get('drawingTime3').value=h.scope.localISO(start+920);
 h.nodes.get('drawingPrice0').value='101';h.save();
 assert.equal(h.selected.points[0].time,start+20);assert.equal(h.selected.points[1].time,start+20);assert.equal(h.selected.points[2].time,start+20);
 assert.equal(h.selected.points[3].price,101);assert.equal(h.selected.points[3].time,start+920);
 assert.equal(validPositionDuration(h.selected.points,900),true);
 assert.equal(resizePosition(h.selected.points,3,{time:start,price:99},true,900)[3].time,start+20-900);
});

test('earlier duration end is permitted and preserves independent price anchors',()=>{
 const h=harness(long);h.nodes.get('drawingTime3').value=h.scope.localISO(start-1800);h.save();
 assert.equal(h.selected.points[3].time,start-1800);assert.deepEqual(h.selected.points.slice(0,3),long.points.slice(0,3));assert.equal(h.selected.points[3].price,long.points[0].price);
});
