import test from 'node:test';
import assert from 'node:assert/strict';
import {duration,candleData,catalog,publicMarketSymbol,publicQuotes} from '../market.js';
test('interval parsing and unsupported interval',()=>{assert.equal(duration('15m'),900);assert.equal(duration('7m'),420);assert.equal(duration('12h'),43200);assert.equal(duration('0m'),0);assert.equal(duration('1s'),0)});
test('provider-required markets do not invent data without credentials',async()=>{const a=catalog.find(x=>x.symbol==='AAPL');await assert.rejects(candleData(a,'15m','',undefined),/authorized Twelve Data/);});

test('public gold candles use real provider response and correct interval without credentials',async()=>{
 const previous=globalThis.fetch;const a=catalog.find(x=>x.symbol==='XAU/USD');
 try{globalThis.fetch=async url=>{assert.match(url,/biquote\.io\/api\/XAUUSD\/ohlc\?interval=4h/);return {ok:true,json:async()=>({symbol:'XAUUSD',interval:'4h',bars:[{openTime:'2026-12-24T12:00:00Z',open:10,high:12,low:9,close:11,volume:0}]})}};const r=await candleData(a,'4h','');assert.equal(r.kind,'biquote');assert.equal(r.bars[0].close,11);assert.equal(r.bars[0].time,Date.parse('2026-12-24T12:00:00Z')/1000)}finally{globalThis.fetch=previous}
});
test('public quote marks a closed market stale, preserving actual last midpoint',async()=>{
 const previous=globalThis.fetch;const a=catalog.find(x=>x.symbol==='USD/NGN');
 try{globalThis.fetch=async url=>{assert.match(url,/symbols=USDNGN/);return {ok:true,json:async()=>({USDNGN:{symbol:'USDNGN',mid:1400,dayDiffPercent:2,marketState:'closed',stale:true,timestamp:'2026-12-25T00:00:00Z'}})}};const [[asset,q]]=await publicQuotes([a]);assert.equal(asset.id,a.id);assert.equal(q.last,1400);assert.equal(q.stale,true);assert.ok(Number.isNaN(q.change))}finally{globalThis.fetch=previous}
});
