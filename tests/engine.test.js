import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,aggregate,sma,ema,rsi,macd,atr,heikin,backtest,csvBars} from '../engine.js';
const bar=(time,close,open=close,high=Math.max(open,close),low=Math.min(open,close))=>({time,open,high,low,close,volume:2});
test('normalizes, deduplicates and sorts without accepting malformed OHLC',()=>{assert.deepEqual(normalize([bar(30,3),bar(10,1),bar(10,2),bar(20,7,7,2,1)]).map(b=>[b.time,b.close]),[[10,2],[30,3]])});
test('aggregates actual OHLCV with open/close in correct time order',()=>{const b=aggregate([bar(120,4,2,5,1),bar(180,8,4,9,3)],120);assert.equal(b.length,1);assert.deepEqual(b[0],{time:120,open:2,high:9,low:1,close:8,volume:4})});
test('moving averages and indicators do not expose warmup values',()=>{assert.deepEqual(sma([1,2,3,4],3),[null,null,2,3]);assert.deepEqual(ema([1,2,3,4],3),[null,null,2,3]);assert.deepEqual(rsi([1,2,3,4],2),[null,null,100,100]);assert.equal(macd(Array.from({length:40},(_,i)=>i),2,3,2).line.at(-1),.5);assert.equal(atr([bar(1,1,1,2,0),bar(2,2,1,3,1)],2).at(-1),2)});
test('Heikin Ashi never mutates market bars',()=>{let b=[bar(60,6,2,8,1),bar(120,9,6,10,5)];let copy=structuredClone(b);let h=heikin(b);assert.deepEqual(b,copy);assert.equal(h[0].close,4.25);assert.equal(h[0].open,4)});
const signal=[10,9,8,7,8,10,12,13,9,8,7,10,12,13].map((c,i)=>bar((i+1)*60,c));
test('backtest fills at next available candle, not signal candle',()=>{const r=backtest(signal,{strategy:'sma',fast:2,slow:3,capital:1000,fee:0,risk:100,slippage:0});assert.ok(r.trades.length>=1);assert.equal(r.trades[0].entryTime,signal[6].time);assert.equal(r.trades[0].entry,signal[6].open);assert.ok(r.curve.every(x=>Number.isFinite(x.value)));assert.ok(r.maxDD>=0)});
test('fees and slippage reduce result and invalid input rejected',()=>{const params={strategy:'sma',fast:2,slow:3,capital:1000,risk:100};const no=backtest(signal,{...params,fee:0,slippage:0}),cost=backtest(signal,{...params,fee:1,slippage:1});assert.ok(cost.final<no.final);assert.throws(()=>backtest(signal,{...params,fast:4,slow:2}),/parameters/);assert.throws(()=>backtest(signal,{...params,start:999999}),/No candles/)});
test('CSV parses UTC, excludes invalid rows and respects optional volume',()=>{const b=csvBars('time,open,high,low,close,volume\n2026-12-01T10:00:00Z,1,3,1,2,4\n2026-12-01T10:15:00Z,2,4,1,3,5\nbad,3,4,1,3,5');assert.equal(b.length,2);assert.equal(b[0].close,2);assert.equal(b[1].volume,5);assert.throws(()=>csvBars('hello,world\n1,2'),/CSV needs/)});

import {csvCadence,prepareImportedCandles} from '../engine.js';
test('daily CSV cannot be labeled as 15 minute data',()=>{
 const daily=Array.from({length:10},(_,i)=>bar(86400*(i+1),100+i));
 const r=prepareImportedCandles(daily,900,'15m');
 assert.equal(r.label,'1D');assert.equal(r.seconds,86400);assert.equal(r.bars.length,10);assert.ok(r.reason);assert.equal(r.raw,true);
});
test('four aligned 15-minute bars produce one complete 1h bar, partial second hour excluded',()=>{
 const rows=[3600,4500,5400,6300,7200,8100].map((t,i)=>bar(t,10+i,9+i,11+i,8+i));
 const r=prepareImportedCandles(rows,3600,'1h');
 assert.equal(r.label,'1h');assert.equal(r.bars.length,1);assert.deepEqual(r.bars[0],{time:3600,open:9,high:14,low:8,close:13,volume:8});assert.match(r.reason,/Skipped 1/);
});
test('reject non-divisible aggregation and irregular/unknown cadence',()=>{
 const rows=[3600,4500,5400,6300].map(t=>bar(t,10));
 assert.equal(prepareImportedCandles(rows,1200,'20m').label,'15m');
 const irregular=[3600,4500,5500,6300].map(t=>bar(t,10));
 assert.match(csvCadence(irregular).label,/irregular/);assert.equal(prepareImportedCandles(irregular,3600,'1h').bars.length,4);
 assert.match(csvCadence(rows.slice(0,2)).label,/unknown/);
});
test('gaps within an aggregate bucket are not passed off as a complete candle',()=>{
 const rows=[3600,4500,6300,7200,8100,9000,9900].map(t=>bar(t,10));
 const r=prepareImportedCandles(rows,3600,'1h');
 assert.equal(r.cadence.gaps,true);assert.deepEqual(r.bars.map(x=>x.time),[7200]);assert.match(r.reason,/Skipped 1/);
});
import {replayVisible,replayForward,replayIndexAtTime} from '../engine.js';
test('manual replay hides all future bars and reveals exactly one on single-step',()=>{
 const rows=[60,120,180,240,300].map((t,i)=>bar(t,10+i));
 const i=replayIndexAtTime(rows,180);assert.equal(i,2);
 assert.deepEqual(replayVisible(rows,i).map(x=>x.time),[60,120,180]);
 const j=replayForward(i,1,4);assert.equal(j,3);
 assert.deepEqual(replayVisible(rows,j).map(x=>x.time),[60,120,180,240]);
 assert.equal(replayForward(j,10,4),4);assert.equal(replayForward(4,1,4),4);
});
test('replay interval switch requires complete historical candle before cutoff',()=>{
 const rows=[3600,7200,10800].map(t=>bar(t,10));
 assert.equal(replayIndexAtTime(rows,10000,3600),0);
 assert.equal(replayIndexAtTime(rows,7000,3600),-1);
});

import {loopIndex,settleIndex,nearestLoopIndex} from '../engine.js';
test('rolling picker wraps across both ends and chooses the nearest matching copy',()=>{
 assert.equal(loopIndex(-1,5),4);
 assert.equal(loopIndex(5,5),0);
 assert.equal(loopIndex(12,5),2);
 assert.equal(nearestLoopIndex(4.8,0,5),5);
 assert.equal(nearestLoopIndex(-1.2,4,5),-1);
});
test('rolling picker settles to a row and bounds momentum',()=>{
 assert.equal(settleIndex(2.7,0),3);
 assert.equal(settleIndex(5,100),11);
 assert.equal(settleIndex(5,-100),-1);
});
