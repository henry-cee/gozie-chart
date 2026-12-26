// Run the real browser's replay request handlers with a deterministic mocked
// market provider. It can deliver results after cancellation, reproducing race
// conditions without requiring market API credentials or internet access.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {normalize,replayIndexAtTime} from '../engine.js';
import {duration} from '../market.js';

const code=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const chunk=(from,to)=>code.slice(code.indexOf(from),code.indexOf(to,code.indexOf(from)));
const handlers=chunk('let replayRequest=null;','function replaySheet()')+
 chunk('function replayBarEnd(','function lastReplayable()')+
 chunk('function stopReplay(reload=true)','function replayStartMenu()')+
 chunk('async function replayAtTime(t)','function replaySpeedSheet()')+
 chunk('async function loadReplayHistory()','function replayTradingSheet()');
const bar=(time,price)=>({time,open:price,high:price,low:price,close:price,volume:1});
const result=(bars,interval='15m')=>({bars,interval,kind:'exchange',source:'Test only'});
const start=1700000000;
const btc=[bar(start,100),bar(start+900,101),bar(start+1800,102)];
const oldBtc=[bar(start-1800,97),bar(start-900,99)];
const eth=[bar(start,10),bar(start+900,11),bar(start+1800,12)];
const clone=structuredClone;
function harness(){
 const calls=[],toasts=[],saved=[],activations=[],nodes=new Map(),state={symbol:'CB:BTC-USD',interval:'15m'};
 let ctx;
 const node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false});return nodes.get(id)};
 const scope={AbortController,Date,Math,Number,state,selected:()=>({id:state.symbol}),apiKey:'',fetchToken:1,replay:{index:1,initialIndex:0,playing:false},replayPicking:false,replayTrade:{history:[]},replayInitialIndex:0,replayPointer:null,currentBars:clone(btc),feedInfo:result(clone(btc)),imported:{},normalize,replayIndexAtTime,duration,Map,matchingArchive:async()=>null,matchingRecentCache:()=>null,HISTORY_MEMORY_LIMIT:100000,drawingViewport:null,forwardWindowBars:()=>200,renderLists:()=>{},toast:m=>toasts.push(m),pauseReplay:()=>{},clearDrawingSelection:()=>{},renderChart:()=>{},updateReplay:()=>{},renderMobileIntervals:()=>{},document:{body:{classList:{remove(){}}}},$:node,loadChart:()=>{},closeSheet:()=>vm.runInContext('cancelReplayRequest()',ctx),startReplaySelection:()=>{},lastReplayable:()=>scope.currentBars.length-1,save:()=>{},
  activateReplay:(index,options)=>{activations.push({index,options});scope.replay={index,initialIndex:index,playing:false};vm.runInContext('cancelReplayRequest()',ctx)},
  saveReplaySession:()=>{saved.push(scope.currentBars[scope.replay.index].close);scope.replayTrade.history=[]},
  candleData:(asset,interval,key,signal,opts)=>new Promise((resolve,reject)=>calls.push({asset,interval,key,signal,opts,resolve,reject}))
 };
 ctx=vm.createContext(scope);vm.runInContext(handlers,ctx);
 return {scope,calls,toasts,saved,activations,run:s=>vm.runInContext(s,ctx)};
}
test('older BTC request cannot merge into ETH after symbol switch, even if cancelled fetch resolves',async()=>{
 const h=harness(),p=h.run('loadReplayHistory()');assert.equal(h.calls.length,1);
 h.run('stopReplay(false)');h.scope.state.symbol='CB:ETH-USD';h.scope.fetchToken++;h.scope.currentBars=clone(eth);h.scope.feedInfo=result(clone(eth));
 assert.equal(h.calls[0].signal.aborted,true);
 h.calls[0].resolve(result(oldBtc));await p;
 assert.deepEqual(h.scope.currentBars,eth);assert.equal(h.activations.length,0);assert.ok(!h.toasts.some(t=>t.includes('extended')));
});
test('date requests delivered out of order only activate latest date',async()=>{
 const h=harness(),p=h.run('replayAtTime('+ (start-1800)+')'),q=h.run('replayAtTime('+ (start-3600)+')');
 assert.equal(h.calls[0].signal.aborted,true);
 const latest=[bar(start-4500,70),bar(start-3600,71),bar(start-2700,72)];
 h.calls[1].resolve(result(latest));await q;
 h.calls[0].resolve(result([...oldBtc,btc[0]]));await p;
 assert.deepEqual(h.scope.currentBars,latest);assert.equal(h.activations.length,1);assert.equal(h.scope.replay.index,1);
});
test('interval request cancelled by exit cannot reactivate replay',async()=>{
 const h=harness(),p=h.run("switchReplayInterval('5m')");
 await new Promise(setImmediate);h.run('stopReplay(false)');assert.equal(h.calls[0].signal.aborted,true);
 h.calls[0].resolve(result([bar(start,90),bar(start+300,91),bar(start+600,92)],'5m'));await p;
 assert.equal(h.scope.replay,null);assert.equal(h.scope.state.interval,'15m');assert.deepEqual(h.scope.currentBars,btc);
});
test('a newer interval switch supersedes an older one',async()=>{
 const h=harness(),p=h.run("switchReplayInterval('5m')");await new Promise(setImmediate);const q=h.run("switchReplayInterval('1m')");await new Promise(setImmediate);
 assert.equal(h.calls[0].signal.aborted,true);
 const latest=[bar(start+1200,91),bar(start+1740,92),bar(start+1800,93)];
 h.calls[1].resolve(result(latest,'1m'));await q;
 h.calls[0].resolve(result([bar(start,30),bar(start+300,31),bar(start+1800,32)],'5m'));await p;
 assert.equal(h.scope.state.interval,'1m');assert.deepEqual(h.scope.currentBars,latest);assert.equal(h.activations.length,0);assert.equal(h.scope.replay.index,1);
});
test('a successful history merge preserves both replay start and currently revealed bar',async()=>{
 const h=harness(),p=h.run('loadReplayHistory()');h.calls[0].resolve(result(oldBtc));await p;
 assert.deepEqual(h.scope.currentBars,[...oldBtc,...btc]);assert.equal(h.scope.replay.index,3);assert.equal(h.scope.replay.initialIndex,2);
});
test('successful date jump records old session against old candle series before replacing it',async()=>{
 const h=harness();h.scope.replayTrade.history=[{time:start}];
 const p=h.run('replayAtTime('+(start-1800)+')');h.calls[0].resolve(result([...oldBtc,btc[0]]));await p;
 assert.deepEqual(h.saved,[101]);assert.equal(h.scope.replay.index,0);assert.equal(h.activations.length,1);
});
test('stale rejected request does not present an error in the new context',async()=>{
 const h=harness(),p=h.run('loadReplayHistory()');h.run('stopReplay(false)');h.calls[0].reject(Error('Stale response'));await p;
 assert.ok(!h.toasts.includes('Stale response'));
});

test('coarse timeframe and return to original preserve the same absolute replay clock, session, and revealed index',async()=>{
 const h=harness(),s=h.scope,session=s.replay,trade=s.replayTrade;
 // 15-minute candle ends at start+1800; 1-hour candle ending later is hidden.
 const p=h.run("switchReplayInterval('1h')");await new Promise(setImmediate);
 const coarse=[bar(start-5400,40),bar(start-1800,45),bar(start+1800,999),bar(start+5400,1000)];
 h.calls[0].resolve(result(coarse,'1h'));await p;
 assert.equal(s.state.interval,'1h');assert.equal(s.replay,session);assert.equal(s.replayTrade,trade);assert.equal(s.replay.clock,start+1800);assert.equal(s.replay.markPrice,101);
 assert.equal(s.currentBars[s.replay.index].close,45);
 await h.run("switchReplayInterval('15m')");
 assert.equal(s.state.interval,'15m');assert.equal(s.replay,session);assert.equal(s.replay.clock,start+1800);assert.equal(s.replay.markPrice,101);assert.equal(s.replay.index,1);assert.equal(h.calls.length,1);
});
test('a named source cannot silently switch to a generic data source during replay',async()=>{
 const h=harness();const s=h.scope;s.feedInfo={...s.feedInfo,kind:'provider'};s.apiKey='fixture-key';
 const p=h.run("switchReplayInterval('5m')");await new Promise(setImmediate);
 h.calls[0].resolve({...result([bar(start,10),bar(start+300,20),bar(start+600,30)],'5m'),kind:'biquote'});await p;
 assert.equal(s.state.interval,'15m');assert.equal(s.replay.index,1);assert.match(h.toasts.at(-1),/same market source/);
});

function providerFixture(kind='provider',key='fixture-key'){
 const h=harness(),s=h.scope;s.state.symbol='TD:XAU/USD';s.apiKey=key;
 s.feedInfo={...s.feedInfo,kind,source:kind==='provider'?'Twelve Data · Forex':'biquote · indicative OTC'};
 s.replay.sourceKind=kind;s.replay.clock=start+1800;s.replay.markPrice=101;
 s.replayTrade={history:[{time:start,side:'BUY',qty:1,price:100}],cash:900,qty:1,initial:1000};
 return h;
}
for(const [action,expression,bars] of [
 ['date','replayAtTime('+(start-1800)+')',[...oldBtc,btc[0]]],
 ['older','loadReplayHistory()',oldBtc],
 ['later','loadReplayForward()',[bar(start+2700,105),bar(start+3600,106)]]
]){
 test(action+' replay request rejects a different source and preserves time, history and account',async()=>{
  const h=providerFixture(),s=h.scope,prev={bars:clone(s.currentBars),feed:clone(s.feedInfo),replay:clone(s.replay),trade:clone(s.replayTrade)};
  const p=h.run(expression);assert.equal(h.calls.length,1);assert.equal(h.calls[0].opts.allowPublicFallback,false);
  h.calls[0].resolve({...result(bars),kind:'biquote',source:'biquote'});await p;
  assert.deepEqual(s.currentBars,prev.bars);assert.deepEqual(s.feedInfo,prev.feed);assert.deepEqual(s.replay,prev.replay);assert.deepEqual(s.replayTrade,prev.trade);
  assert.equal(h.activations.length,0);assert.equal(h.saved.length,0);assert.match(h.toasts.at(-1),/same market source/);
 });
}
test('an established generic provider replay with no key makes no keyless fallback request',async()=>{
 const h=providerFixture('provider','');const s=h.scope,prev=clone(s.currentBars);
 await h.run('loadReplayHistory()');assert.equal(h.calls.length,0);assert.deepEqual(s.currentBars,prev);
 assert.match(h.toasts.at(-1),/Reconnect the authorized data provider/);
});
test('an existing explicit biquote replay remains keyless even if a provider key is present',async()=>{
 const h=providerFixture('biquote','fixture-key');const p=h.run('loadReplayHistory()');assert.equal(h.calls[0].key,'');assert.equal(h.calls[0].opts.allowPublicFallback,false);
 h.calls[0].resolve({...result(oldBtc),kind:'biquote',source:'biquote'});await p;
 assert.deepEqual(h.scope.currentBars,[...oldBtc,...btc]);assert.equal(h.scope.replay.sourceKind,'biquote');assert.equal(h.scope.replay.clock,start+1800);
});
test('same-source older data succeeds without changing the replay clock or saved account',async()=>{
 const h=providerFixture(),p=h.run('loadReplayHistory()');h.calls[0].resolve({...result(oldBtc),kind:'provider'});await p;
 assert.deepEqual(h.scope.currentBars,[...oldBtc,...btc]);assert.equal(h.scope.replay.clock,start+1800);assert.equal(h.scope.replayTrade.history.length,1);
});
