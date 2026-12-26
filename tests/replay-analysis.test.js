import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {rsi,ema,sma,atr,macd,stochastic,roc,rocMomentum} from '../engine.js';
const code=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const chunk=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const handlers=chunk('function revealedReplayBar(){','function replayOrder(')+chunk('function analysisBars(){','function snapshot(')+chunk('function exportCSV(){','function importCSV(');
function harness(){
 const bars=Array.from({length:32},(_,i)=>({time:i+1,open:100,high:i>=28?540+i:110,low:90,close:i>=28?500+i:100,volume:100}));
 const sheets=[],downloads=[],toasts=[];
 const scope={currentBars:bars,displayBars:bars.slice(0,28),replay:{index:27,playing:true},replayPicking:false,feedInfo:{kind:'exchange',source:'Coinbase'},state:{interval:'1h'},quotes:{BTC:{last:999}},selected:()=>({id:'BTC',symbol:'BTC/USD',name:'Bitcoin',category:'Crypto',exchange:'Coinbase'}),symBadge:()=>'',esc:String,fmt:x=>String(x),dt:x=>'bar #'+x,rsi,ema,sma,atr,macd,stochastic,roc,rocMomentum,toast:s=>toasts.push(s),pauseReplay(){scope.replay.playing=false},openSheet:(name,title,html)=>sheets.push({name,title,html}),downloadText:(text,name,type)=>downloads.push({text,name,type})};
 const ctx=vm.createContext(scope);vm.runInContext(handlers,ctx);
 return {scope,sheets,downloads,toasts,run:s=>vm.runInContext(s,ctx)};
}
test('Replay details, indicators and downloads reveal only the displayed raw bars',()=>{
 const h=harness();h.run('details();technicals();exportCSV()');
 assert.match(h.sheets[0].html,/Replay as of bar #28/);assert.match(h.sheets[0].html,/detail-price">100</);assert.match(h.sheets[0].html,/Revealed candles:<\/strong> 28/);assert.ok(!h.sheets[0].html.includes('999'));assert.ok(!h.sheets[0].html.includes('bar #32'));
 assert.match(h.sheets[1].html,/Last historical close: 100 · bar #28/);assert.match(h.sheets[1].html,/Computed only from revealed candles/);
 assert.equal(h.downloads[0].text.split('\n').length,29);assert.equal(h.downloads[0].text.split('\n').at(-1).split(',')[0],'28');assert.equal(h.downloads[0].name,'gozie-BTC-USD-1h-replay-28.csv');assert.equal(h.scope.replay.playing,false);
 h.scope.replay.index=28;h.scope.displayBars=h.scope.currentBars.slice(0,29);
 h.run('details();technicals();exportCSV()');assert.match(h.sheets[2].html,/Replay as of bar #29/);assert.match(h.sheets[3].html,/Last historical close: 528 · bar #29/);assert.equal(h.downloads[1].text.split('\n').length,30);
});
test('Insufficient or mismatched revealed data must not fall back to hidden bars',()=>{
 const h=harness();h.scope.replay.index=24;h.scope.displayBars=h.scope.currentBars.slice(0,25);
 h.run('technicals()');assert.equal(h.sheets.length,0);assert.match(h.toasts.at(-1),/26 revealed/);
 h.scope.replay.index=25;h.run('details();technicals();exportCSV()');assert.equal(h.sheets.length,0);assert.equal(h.downloads.length,0);assert.match(h.toasts.at(-1),/updating/);
 h.scope.replayPicking=true;h.run('details();technicals();exportCSV()');assert.equal(h.sheets.length,0);assert.equal(h.downloads.length,0);assert.match(h.toasts.at(-1),/starting candle/);
});
test('Outside replay the full data export and live quote remain unchanged; biquote export always denied',()=>{
 const h=harness();h.scope.replay=null;h.run('details();technicals();exportCSV()');
 assert.match(h.sheets[0].html,/detail-price">999</);assert.match(h.sheets[1].html,/Last historical close: 531 · bar #32/);assert.equal(h.downloads[0].text.split('\n').length,33);assert.equal(h.downloads[0].name,'gozie-BTC-USD-1h.csv');
 h.scope.feedInfo={kind:'biquote'};h.run('exportCSV()');assert.equal(h.downloads.length,1);assert.match(h.toasts.at(-1),/raw data export is unavailable/);
});
