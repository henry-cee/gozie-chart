// Test the actual chart drawing renderer with deterministic coordinate mappings.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const code=src.slice(src.indexOf('function drawOne('),src.indexOf('\nfunction scheduleDraw()'));
function renderer(bars=[]){
 const lines=[],labels=[],moves=[];let start;
 const dctx={beginPath(){},moveTo(x,y){start=[x,y];moves.push([x,y])},lineTo(x,y){lines.push([start,[x,y]]);start=[x,y]},stroke(){},fill(){},closePath(){},setLineDash(){},fillRect(){},strokeRect(){},ellipse(){},arc(){},quadraticCurveTo(){},fillText(t,x,y){labels.push({text:t,x,y})},measureText(t){return{width:t.length*6}}};
 const scope={dctx,chartHost:{clientWidth:400,clientHeight:700},displayBars:bars,mainSeries:{priceToCoordinate:p=>1000-p},chart:{timeScale:()=>({timeToCoordinate:t=>t})},state:{up:'#089981',down:'#f23645'},themeColors:()=>({bg:'#111111'}),safeColor:s=>s,fmt:x=>String(x),pct:x=>String(x)+'%',toXY:p=>({x:p.time,y:1000-p.price})};
 const ctx=vm.createContext(scope);vm.runInContext(code,ctx);
 return {lines,labels,moves,draw:(type,points)=>scope.drawOne({type,points,color:'#2962ff'})};
}
const pt=(time,price)=>({time,price});
test('trend-based Fibonacci extension projects price movement from the third anchor',()=>{
 const r=renderer();r.draw('extension',[pt(10,100),pt(30,120),pt(40,110)]);
 assert.ok(r.labels.some(x=>x.text==='1  130'));assert.ok(r.lines.some(x=>x[0][1]===870&&x[1][1]===870));
});
test('parallel channel translates the baseline to a third anchor without changing slope',()=>{
 const r=renderer();r.draw('parallel',[pt(10,100),pt(30,120),pt(20,125)]);
 assert.deepEqual(r.lines[0],[[10,900],[30,880]]);
 assert.deepEqual(r.lines[1],[[10,885],[30,865]]);
});
test('long position reports real distance-based reward to risk',()=>{
 const r=renderer();r.draw('long',[pt(10,100),pt(30,130),pt(30,90)]);
 assert.ok(r.labels.some(x=>x.text==='LONG · R:R 3.00'));
});
test('trend ray continues beyond its second anchor in the correct direction',()=>{
 const r=renderer();r.draw('trend-ray',[pt(10,100),pt(30,120)]);
 assert.equal(r.lines[0][1][0],338);assert.equal(r.lines[0][1][1],572);
});
test('VWAP uses source volume and refuses invented price curves when volume is unavailable',()=>{
 const r=renderer([{time:10,high:12,low:8,close:10,volume:0},{time:20,high:13,low:9,close:11,volume:0}]);r.draw('avwap',[pt(10,10)]);
 assert.ok(r.labels.some(x=>x.text==='Volume unavailable'));assert.equal(r.lines.length,0);
 const real=renderer([{time:10,high:12,low:8,close:10,volume:2},{time:20,high:15,low:11,close:13,volume:1}]);real.draw('avwap',[pt(10,10)]);
 assert.deepEqual(real.lines[0],[[10,990],[20,989]]);
});
