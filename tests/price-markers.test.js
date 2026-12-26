import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleCandleIndex,placePriceMarker,replayVisible} from '../engine.js';
const bars=Array.from({length:10},(_,i)=>({time:1700000000+i*60,close:100+i}));
test('rightmost visible candle uses chart time rather than last loaded bar or a future replay bar',()=>{
 assert.equal(visibleCandleIndex(bars,{from:bars[1].time,to:bars[6].time},{from:1,to:6}),6);
 assert.equal(visibleCandleIndex(bars,{from:bars[6].time,to:bars[9].time},null),9);
 assert.equal(visibleCandleIndex(bars,null,{from:1,to:5.35}),5);
 assert.equal(visibleCandleIndex(bars,{from:bars[0].time-200,to:bars[0].time-60},null),-1);
 const revealed=replayVisible(bars,5);assert.equal(visibleCandleIndex(revealed,{from:bars[2].time,to:bars[9].time},null),5);
});
test('latest marker remains aligned and historical marker avoids collision without changing latest price',()=>{
 const current=placePriceMarker(120,400),historical=placePriceMarker(125,400,[current.y]);
 assert.equal(current.y,120);assert.equal(current.lineY,120);assert.equal(historical.lineY,125);
 assert.ok(Math.abs(historical.y-current.y)>=24);
 const up=placePriceMarker(-50,400),down=placePriceMarker(900,400);
 assert.equal(up.offscreen,'up');assert.equal(down.offscreen,'down');
 assert.equal(up.lineY,null);assert.equal(down.lineY,null);
 assert.ok(up.y>0&&down.y<400);
});
