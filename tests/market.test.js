import test from 'node:test';
import assert from 'node:assert/strict';
import {duration,candleData,catalog,publicMarketSymbol,publicQuotes,expectedFeedKind,clearProviderFallbacks} from '../market.js';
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

test('plan-denied silver falls back to real OTC bars; gold retains its own provider and historical queries never fall back',async()=>{
 const original=globalThis.fetch,requests=[],key='fixture-only',silver=catalog.find(a=>a.symbol==='XAG/USD'),gold=catalog.find(a=>a.symbol==='XAU/USD');
 try{
  clearProviderFallbacks();globalThis.fetch=async url=>{requests.push(url);const u=new URL(url);
   if(u.hostname==='api.twelvedata.com'){if(u.searchParams.get('symbol')==='XAG/USD')return{ok:true,json:async()=>({status:'error',code:403,message:'This symbol is available starting with the Grow or Venture plan.'})};
    return{ok:true,json:async()=>({status:'ok',values:[{datetime:'2026-12-24 12:00:00',open:4000,high:4001,low:3999,close:4000}],meta:{exchange:'Metals'}})};}
   return{ok:true,json:async()=>({symbol:'XAGUSD',interval:'1h',bars:[{openTime:'2026-12-24T12:00:00Z',open:30,high:31,low:29,close:30,volume:0}]})};
  };
  const denied=await candleData(silver,'1h',key);assert.equal(denied.kind,'biquote');assert.match(denied.fallbackReason,/restricted/);assert.equal(denied.bars[0].close,30);assert.equal(expectedFeedKind(silver,key),'biquote');
  const count=requests.length;await candleData(silver,'1h',key);assert.equal(requests.length,count+1);assert.match(requests.at(-1),/biquote/);
  const authorized=await candleData(gold,'1h',key);assert.equal(authorized.kind,'provider');assert.equal(authorized.bars[0].close,4000);assert.equal(expectedFeedKind(gold,key),'provider');
  const before=requests.length;await assert.rejects(candleData(silver,'1h',key,undefined,{endTime:Date.parse('2026-12-24T00:00:00Z')/1000}),/Grow/);assert.equal(requests.length,before+1);
  clearProviderFallbacks();assert.equal(expectedFeedKind(silver,key),'provider');
 }finally{clearProviderFallbacks();globalThis.fetch=original}
});
