import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {replayForward} from '../engine.js';
import {duration} from '../market.js';
const code=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const chunk=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const handlers=chunk('function syncDrawingViewport(){','const nativeDrawingGesture')+
 chunk('function pauseReplay(){','function startReplaySelection()')+
 chunk('function replayBarEnd(','function lastReplayable()')+
 chunk('function syncReplayDrawingControls(){','function updateReplayControls()')+
 chunk('function stepReplay(){','function saveReplaySession()')+
 chunk('function revealedReplayBar(){','function replayTradeSettings()');
function harness(){
 const bars=Array.from({length:102},(_,i)=>({time:i+1,close:i===100?200:100}));
 const nodes=new Map(),toasts=[],ranges=[];
 const node=id=>{if(!nodes.has(id))nodes.set(id,{disabled:false,setAttribute(){},querySelector:()=>node('step')});return nodes.get(id)};
 const scope={duration,state:{interval:'1m'},feedInfo:{kind:'exchange'},currentBars:bars,displayBars:bars.slice(0,100),replay:{index:99,playing:true},replayPicking:false,replayStride:1,replaySpeedMs:1000,replayTimer:1,replayTrade:{cash:10000,qty:0,fee:0,history:[]},drawingViewport:null,drawingRenderPending:false,currentTool:'trend',editDrag:null,normalChartScroll:{},normalChartScale:{},chartHost:{classList:{add(){},remove(){}}},chart:{priceScale:()=>({options:()=>({autoScale:true}),getVisibleRange:()=>({from:50,to:250}),setVisibleRange(){},setAutoScale(){}}),timeScale:()=>({options:()=>({shiftVisibleRangeOnNewBar:true}),getVisibleLogicalRange:()=>({from:10,to:101}),setVisibleLogicalRange:r=>ranges.push(r)}),applyOptions(){}},$:node,ico:s=>s,toast:s=>toasts.push(s),cancelReplayRequest(){},updateLatestButton(){},queueHistory(){},updateReplay(){},renderLists(){},replayTradingSheet(){},clearInterval(){},setInterval:()=>42,replayForward,lastReplayable:()=>101,
 renderChart(){if(scope.drawingViewport){scope.drawingRenderPending=true;return}scope.displayBars=bars.slice(0,scope.replay.index+1)}};
 node('replayQty').value='1';
 const ctx=vm.createContext(scope);
 vm.runInContext(handlers,ctx);
 return {scope,node,toasts,ranges,run:s=>vm.runInContext(s,ctx)};
}
test('acquiring a drawing lock pauses replay and prevents any queued or manual step until release',()=>{
 const h=harness(),{scope:s}=h;
 h.run('syncDrawingViewport()');
 assert.ok(s.drawingViewport);
 assert.equal(s.replay.playing,false);
 assert.equal(h.node('replayPlay').disabled,true);
 assert.equal(h.node('step').disabled,true);
 h.run('stepReplay();togglePlayback();stepReplay()');
 assert.equal(s.replay.index,99);
 assert.equal(s.displayBars.at(-1).time,100);
 assert.equal(h.ranges.length,0);
 assert.equal(s.drawingRenderPending,false);
 s.currentTool='crosshair';h.run('syncDrawingViewport()');
 assert.equal(h.node('replayPlay').disabled,false);
 assert.equal(h.node('step').disabled,false);
 assert.equal(s.replay.index,99);
 assert.equal(s.replay.playing,false);
 h.run('stepReplay()');
 assert.equal(s.replay.index,100);
 assert.equal(s.displayBars.at(-1).close,200);
 assert.equal(h.ranges.length,1);
});
test('existing object edits also pause, and an explicit step resumes without catching up',()=>{
 const h=harness(),{scope:s}=h;s.currentTool='crosshair';s.editDrag={};
 h.run('syncDrawingViewport();stepReplay();stepReplay()');
 assert.equal(s.replay.index,99);
 s.editDrag=null;h.run('syncDrawingViewport();stepReplay()');
 assert.equal(s.replay.index,100);
 assert.equal(s.replay.playing,false);
});
test('a simulated replay order cannot fill against an unrevealed candle',()=>{
 const h=harness(),{scope:s}=h;
 s.replay.index=100;h.run("replayOrder('BUY')");
 assert.equal(s.replayTrade.history.length,0);
 assert.match(h.toasts.at(-1),/revealed candle/);
 s.displayBars=s.currentBars.slice(0,101);
 h.run("replayOrder('BUY')");
 assert.equal(s.replayTrade.history[0].price,200);
 assert.equal(s.replayTrade.history[0].time,s.displayBars.at(-1).time);
});
