import test from 'node:test';
import assert from 'node:assert/strict';
import {boxHandles,resizeBox,closestHandle,logicalAtTime,timeAtLogical,resizePosition,positionDrawingStats,positionTouchHandle,validPositionDuration} from '../engine.js';
test('eight rectangle anchors resize only the corresponding axes and work with reversed corners',()=>{
 const a={x:100,y:300},b={x:200,y:150},points=[{time:100,price:20},{time:200,price:50}],h=boxHandles(a,b);
 assert.equal(h.length,8);assert.equal(h.filter(p=>p.square).length,4);
 const top=closestHandle(h,{x:150,y:150});
 assert.equal(top.xIndex,null);assert.equal(top.yIndex,1);
 assert.deepEqual(resizeBox(points,top,{time:999,price:60}),[{time:100,price:20},{time:200,price:60}]);
 const corner=closestHandle(h,{x:200,y:300});assert.deepEqual(resizeBox(points,corner,{time:210,price:10}),[{time:100,price:10},{time:210,price:50}]);
 const right=closestHandle(h,{x:200,y:225});
 assert.deepEqual(resizeBox(points,right,{time:230,price:999}),[{time:100,price:20},{time:230,price:50}]);
});
const long=[{time:10,price:100},{time:10,price:120},{time:10,price:90},{time:30,price:100}];
test('long-position duration adjusts time only; left handle adjusts entry without changing stop and target levels',()=>{
 assert.deepEqual(resizePosition(long,3,{time:40,price:110},true),[...long.slice(0,3),{time:40,price:100}]);
 assert.deepEqual(resizePosition(long,0,{time:15,price:105},true),[{time:15,price:105},{time:15,price:120},{time:15,price:90},{time:30,price:105}]);
 assert.equal(resizePosition(long,1,{time:999,price:130},true)[1].time,10);
 assert.equal(resizePosition(long,1,{time:99,price:95},true)[1].price,100.01);
 assert.equal(resizePosition(long,2,{time:99,price:130},true)[2].price,99.99);
 assert.equal(resizePosition(long,0,{time:15,price:999},true)[0].price,119.99);
});
test('short targets and stops clamp at one tick, and duration can cross entry',()=>{
 const short=[long[0],{time:10,price:80},{time:10,price:110},long[3]];
 assert.equal(resizePosition(short,2,{time:999,price:105},false)[2].price,105);
 assert.equal(resizePosition(short,1,{time:999,price:120},false)[1].price,99.99);
 assert.equal(resizePosition(short,2,{time:999,price:80},false)[2].price,100.01);
 assert.equal(resizePosition(short,3,{time:8,price:80},false,2)[3].time,8);
 assert.equal(resizePosition(short,3,{time:10,price:80},false,2)[3].time,12);
 assert.equal(validPositionDuration(resizePosition(short,3,{time:8,price:80},false,2),2),true);
});
test('risk stats use the last revealed candle within the duration and no future data',()=>{
 const r=positionDrawingStats({type:'long',points:long,account:1000,riskPct:25,lotSize:1},[{time:15,close:105},{time:25,close:108},{time:35,close:900}]);
 assert.equal(r.ratio,2);assert.equal(r.qty,25);assert.equal(r.openPnL,8);assert.equal(r.targetAmount,1500);assert.equal(r.stopAmount,750);
 const short=positionDrawingStats({type:'short',points:[long[0],{time:10,price:80},{time:10,price:110},long[3]],riskMode:'cash',riskAmount:50,account:1000,lotSize:1},[{time:15,close:95}]);
 assert.equal(short.qty,5);assert.equal(short.openPnL,5);assert.equal(short.stopAmount,950);
});
test('drawings preserve exact intermediate timestamps on timeframe changes and future projection',()=>{
 const bars=[{time:100},{time:200},{time:300}];
 assert.equal(logicalAtTime(bars,125,100),.25);
 assert.equal(logicalAtTime(bars,400,100),3);
 assert.equal(timeAtLogical(bars,.25,100,false),125);
 assert.equal(timeAtLogical(bars,.6,100,true),200);
 assert.equal(timeAtLogical(bars,3,100),400);
});
test('hit testing chooses the closest handle, not the first nearby anchor',()=>{
 const h=closestHandle([{x:10,y:10,index:0},{x:20,y:10,index:1}],{x:18,y:10},16);
 assert.equal(h.index,1);
});

test('dragging a narrow overlapping position zone outward selects the appropriate handle',()=>{
 const h=[{x:80,y:120,index:0},{x:80,y:119.9,index:1},{x:80,y:180,index:2},{x:140,y:120,index:3}];
 assert.equal(positionTouchHandle(h,{x:80,y:120},{x:1,y:-12},true).index,1);
 assert.equal(positionTouchHandle(h,{x:80,y:120},{x:20,y:1},true).index,0);
 assert.equal(positionTouchHandle(h,{x:140,y:120},{x:0,y:20},true).index,3);
});
test('closed positions stop at the first revealed target or stop, with conservative same-bar ordering',()=>{
 const d={type:'long',points:long,account:1000,riskPct:25};
 const candles=[{time:10,low:105,high:120,close:110},{time:15,low:98,high:103,close:101},{time:20,low:89,high:125,close:122},{time:25,low:130,high:140,close:135}];
 const open=positionDrawingStats(d,candles.slice(0,2));assert.equal(open.openPnL,1);assert.equal(open.closedAt,null);
 const closed=positionDrawingStats(d,candles);assert.equal(closed.enteredAt,15);assert.equal(closed.closedAt,20);assert.equal(closed.closedPnL,-10);assert.equal(closed.openPnL,null);
 const won=positionDrawingStats(d,[...candles.slice(0,2),{time:20,low:101,high:121,close:120}]);assert.equal(won.closedPnL,20);
 const reversed=positionDrawingStats({...d,points:[{...long[0],time:30},{...long[1],time:30},{...long[2],time:30},{...long[3],time:10}]},candles);assert.equal(reversed.closedPnL,-10);
});
test('future-only positions use the last revealed price; closed short uses inverse pnl',()=>{
 const d={type:'short',points:[{time:10,price:100},{time:10,price:80},{time:10,price:110},{time:30,price:100}]};
 assert.equal(positionDrawingStats(d,[{time:5,close:102}]).openPnL,-2);
 assert.equal(positionDrawingStats(d,[{time:10,low:99,high:101,close:100},{time:20,low:79,high:95,close:82}]).closedPnL,20);
});
