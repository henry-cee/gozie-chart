import test from 'node:test';
import assert from 'node:assert/strict';
import {candleData,catalog,marketBucketStart,marketBucketEnd} from '../market.js';
import {HISTORY_TARGET,HISTORY_FLOOR,historyReached,mergeCandles,archiveGap,earlierCandles,historySourceKey,parseHistoricalCSV,prepareArchiveCandles} from '../history.js';
const b=(time,price)=>({time,open:price,high:price+1,low:price-1,close:price,volume:1});
test('history target counts unique actual candles or reaches the year 2000; live refresh never replaces old rows',()=>{
 const old=Array.from({length:20000},(_,i)=>b(1700000000+i*60,100+i/100));
 const updates=[{...old.at(-1),close:old.at(-1).close+.1},b(old.at(-1).time+60,301)];
 const all=mergeCandles(old,updates);
 assert.equal(all.length,20001);assert.equal(all[0].time,old[0].time);assert.equal(all.at(-2).close,updates[0].close);assert.equal(historyReached(all),true);
 assert.equal(historyReached(old.slice(0,100)),false);assert.equal(historyReached([b(HISTORY_FLOOR,100)]),true);
 assert.deepEqual(earlierCandles([old[0],old[1]],old[1].time),[old[0]]);
 assert.notEqual(historySourceKey({id:'TD:XAU/USD'},'1h','provider'),historySourceKey({id:'TD:XAU/USD'},'1h','biquote'));
 assert.deepEqual(archiveGap([b(1000,1)],[b(1300,1)],60),{before:1300,until:1000});
});
test('Coinbase paginates within 300-candle windows and excludes pre-start rows; derived two-minute buckets are complete',async()=>{
 const old=globalThis.fetch,a=catalog[0],calls=[],end=1700000040;
 try{
  globalThis.fetch=async url=>{const q=new URL(url).searchParams,start=Date.parse(q.get('start'))/1000,finish=Date.parse(q.get('end'))/1000,sec=+q.get('granularity');calls.push({start,finish,sec});assert.ok(Math.floor((finish-start)/sec)+1<=300);
   const rows=[];for(let t=start-sec;t<=finish;t+=sec)rows.push([t,99,101,100,100,1]);return{ok:true,json:async()=>rows.reverse()};};
  const a1=await candleData(a,'2m','',undefined,{pages:2,endTime:end});
  assert.ok(a1.bars.length>=299);assert.ok(a1.bars.slice(0,-1).every(x=>x.volume===2));
  const oldest=a1.bars[0].time;
  const a2=await candleData(a,'2m','',undefined,{pages:2,endTime:oldest-1});
  assert.ok(a2.bars.every(x=>x.time<oldest));assert.ok(a2.bars.every(x=>x.volume===2));
  assert.equal(a2.bars.at(-1).time+120,oldest);assert.ok(calls.every(c=>c.sec===60));
 }finally{globalThis.fetch=old}
});
test('Twelve Data older pages request up to 5,000 points with an end date while preserving symbol and exchange',async()=>{
 const old=globalThis.fetch;try{
  const a={id:'TD:AAPL:NASDAQ',symbol:'AAPL',query:'AAPL',exchange:'NASDAQ'};
  globalThis.fetch=async url=>{const q=new URL(url).searchParams;assert.equal(q.get('outputsize'),'5000');assert.equal(q.get('interval'),'1h');assert.equal(q.get('exchange'),'NASDAQ');assert.equal(q.get('end_date'),'2025-01-01 10:00:00');return{ok:true,json:async()=>({values:[{datetime:'2025-01-01 09:00:00',open:'10',high:'11',low:'9',close:'10'}],meta:{exchange:'NASDAQ'}})}};
  assert.equal((await candleData(a,'1h','private-test-key',undefined,{endTime:Date.parse('2025-01-01T10:00:00Z')/1000,historySize:5000})).bars.length,1);
 }finally{globalThis.fetch=old}
});
test('HistData headerless M1 imports as bid OHLC with fixed EST, and 20k standard CSV rows are not truncated',()=>{
 const hist=parseHistoricalCSV('20000501 000000;1;2;1;2;0\n20000501 000100;2;3;1;2;0');assert.equal(hist.bars[0].time,Date.parse('2000-05-01T05:00:00Z')/1000);assert.match(hist.source,/Bid/);
 const csv='time,open,high,low,close,volume\n'+Array.from({length:HISTORY_TARGET},(_,i)=>[HISTORY_FLOOR+60*i,100,101,99,100,1].join(',')).join('\n');
 assert.equal(parseHistoricalCSV(csv).bars.length,HISTORY_TARGET);
});

test('weekly and monthly market history aligns to real calendar boundaries',()=>{const t=Date.parse('2024-02-29T12:00:00Z')/1000;assert.equal(marketBucketStart(t,'1M'),Date.parse('2024-02-01T00:00:00Z')/1000);assert.equal(marketBucketEnd(t,'1M'),Date.parse('2024-03-01T00:00:00Z')/1000);assert.equal(marketBucketStart(t,'1W'),Date.parse('2024-02-26T00:00:00Z')/1000)});

test('large source cadence avoids argument-spread overflow and observed market sessions aggregate without fabricated bars',()=>{
 const start=Date.parse('2020-01-06T00:00:00Z')/1000;
 const daily=Array.from({length:160000},(_,i)=>b(start+i*60,100));
 const r=prepareArchiveCandles({source:'Local OHLCV CSV',bars:daily},60,'1m');assert.equal(r.bars.length,160000);
 const week=7*86400;
 const inputs=Array.from({length:21},(_,i)=>i%7<5?b(start+i*86400,100+i):null).filter(Boolean);
 const v=prepareArchiveCandles({source:'HistData',bars:inputs},week,'1W');
 assert.equal(v.bars.length,2);assert.equal(v.bars[0].time,start);assert.equal(v.bars[0].volume,5);assert.equal(v.bars[0].open,100);assert.equal(v.bars[0].close,104);assert.match(v.reason,/not filled/);
});
