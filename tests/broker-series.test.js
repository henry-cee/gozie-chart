import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {brokerAssetId,brokerLabel,pairDisplay,pairName,parseBrokerOHLC} from '../brokers.js';
import {normalize,prepareImportedCandles} from '../engine.js';
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const part=app.slice(app.indexOf('function localBrokerSeries('),app.indexOf('async function downloadBrokerArchive('));
function fixture(start=0,price=3000,step=60){
 const time=Date.UTC(2026,10,1)/1000;
 return Array.from({length:3},(_,i)=>({time:time+start+i*step,open:price+i,high:price+i+1,low:price+i-1,close:price+i,volume:0}));
}
const source=basis=>'OANDA · '+basis+' · user imported broker candles', gold='XAUUSD', broker='OANDA';
function harness(){
 let seq=0,allow=true;const assets=[],list={symbols:[]},storage=new Map(),drawings={},dialogs=[],imported={};
 const h={assets,imported,drawings,getAsset:id=>assets.find(a=>a.id===id),uid:()=>String(++seq),normalize,prepareImportedCandles,brokerAssetId,brokerLabel,pairDisplay,pairName,confirm:message=>{dialogs.push(message);return allow},archivePut:async(k,d)=>storage.set(k,structuredClone(d)),hydrateImportedAsset:async a=>{const data=storage.get(a.archiveKey);if(data)imported[a.id]=structuredClone(data)},addAsset:a=>{if(!assets.some(x=>x.id===a.id))assets.push(a)},activeList:()=>list,save(){},renderLists(){}};
 vm.runInContext(part,vm.createContext(h));
 return {h,storage,dialogs,drawings,list,deny:()=>{allow=false},save:(rows,opt={},basis='OHLC')=>h.saveBrokerChart(broker,gold,rows,source(basis),{basis,...opt})};
}
test('same broker, pair, and unknown-basis OHLC default to separate charts even with overlapping timestamps',async()=>{
 const a=harness(),first=await a.save(fixture()),second=await a.save(fixture(60,3005));
 assert.notEqual(first.a.id,second.a.id);assert.notEqual(first.a.archiveKey,second.a.archiveKey);assert.notEqual(first.a.name,second.a.name);
 assert.equal(a.list.symbols.length,2);assert.equal(a.storage.size,2);assert.equal(a.dialogs.length,0);
 assert.deepEqual(a.h.imported[first.a.id].bars.map(b=>b.close),[3000,3001,3002]);
 assert.deepEqual(a.h.imported[second.a.id].bars.map(b=>b.close),[3005,3006,3007]);
});
test('explicit same-series append previews overlap; does not replace chart ID, archive key or drawings',async()=>{
 const a=harness(),first=await a.save(fixture()),id=first.a.id;a.drawings[id]=[{type:'trend'}];
 delete a.h.imported[id]; // simulate reload and lazy hydrate
 const next=await a.save(fixture(60,3005),{appendId:id});
 assert.equal(next.a.id,id);assert.equal(next.a.archiveKey,first.a.archiveKey);assert.equal(a.list.symbols.length,1);
 assert.match(a.dialogs[0],/1 new candles, 2 overlapping timestamps. 2 overlapping candle/);
 assert.deepEqual(next.bars.map(b=>b.close),[3000,3005,3006,3007]);assert.deepEqual(a.drawings[id],[{type:'trend'}]);
});
test('cancel leaves prior archive intact; mismatch basis, broker archive, or resolution refuse to append',async()=>{
 const a=harness(),first=await a.save(fixture()),id=first.a.id;a.deny();
 await assert.rejects(()=>a.save(fixture(60,3005),{appendId:id}),/cancelled/);
 await assert.rejects(()=>a.save(fixture(),{appendId:id},'Mid OHLC'),/different price basis/);
 await assert.rejects(()=>a.save(fixture(0,3000,300),{appendId:id}),/same broker, instrument and source interval/);
 const official=await a.h.saveBrokerChart('EXNESS',gold,fixture(),'Exness · Pro BID tick archive · UTC',{baseSeconds:60});
 await assert.rejects(()=>a.h.saveBrokerChart('EXNESS',gold,fixture(),'Exness · OHLC · user imported broker candles',{basis:'OHLC',appendId:official.a.id}),/same broker, instrument and source interval/);
 assert.deepEqual(a.storage.get(first.a.archiveKey).bars.map(b=>b.close),[3000,3001,3002]);
});
test('known BID header cannot be mislabeled; generic headers only adopt basis explicitly supplied',()=>{
 const {h}=harness();
 assert.equal(h.importedBasis('Bid OHLC'),'Bid OHLC');
 assert.throws(()=>h.importedBasis('Bid OHLC','Ask OHLC'),/explicit BID/);
 assert.equal(h.importedBasis('OHLC'),'OHLC');assert.equal(h.importedBasis('OHLC','Mid OHLC'),'Mid OHLC');
});
test('legacy ID stays available for explicit append; official archive retains stable ID',async()=>{
 const a=harness(),legacy=brokerAssetId(broker,gold)+':local-ohlc',old={id:legacy,broker,brokerPair:gold,archiveKey:'old',name:'Old OANDA chart'};
 a.h.assets.push(old);a.h.imported[legacy]={bars:fixture(),base:60,source:source('OHLC')};
 const merged=await a.save(fixture(180,3003),{appendId:legacy});assert.equal(merged.a.id,legacy);
 assert.equal(merged.bars.length,6);assert.equal(a.h.localBrokerSeries(broker,gold).length,1);
 const oldArchive=await a.h.saveBrokerChart('EXNESS',gold,fixture(),'Exness · Pro BID tick archive · UTC',{baseSeconds:60});
 const newArchive=await a.h.saveBrokerChart('EXNESS',gold,fixture(180,3003),'Exness · Pro BID tick archive · UTC',{baseSeconds:60});
 assert.equal(oldArchive.a.id,newArchive.a.id);assert.equal(newArchive.bars.length,6);assert.equal(a.h.localBrokerSeries('EXNESS',gold).length,0);
});
