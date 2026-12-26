import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {commitWorkspaceRestore} from '../engine.js';
const stateKey='gozie-state-v1',importedKey='gozie-imported-v1';
const oldState='{"symbol":"CSV:old","drawings":{"old":[1]}}',oldData='{"CSV:old":{"bars":[1,2]}}';
const nextState={symbol:'CSV:new',drawings:{new:[2]}},nextData={'CSV:new':{bars:[3,4]}};
function memory(fail=[],initial=new Map([[stateKey,oldState],[importedKey,oldData]])){
 let calls=0;
 return {data:initial,getItem:key=>initial.get(key)??null,setItem(key,val){if(fail.includes(++calls))throw Error('quota');initial.set(key,val)},removeItem(key){if(fail.includes(++calls))throw Error('quota');initial.delete(key)}};
}
test('first storage-write failure leaves both existing workspace keys byte-for-byte intact',()=>{
 const s=memory([1]);assert.throws(()=>commitWorkspaceRestore(s,nextState,nextData),/preserved/);
 assert.equal(s.getItem(stateKey),oldState);assert.equal(s.getItem(importedKey),oldData);
});
test('second storage-write failure rolls back the first key and keeps original CSV candles',()=>{
 const s=memory([2]);assert.throws(()=>commitWorkspaceRestore(s,nextState,nextData),/preserved/);
 assert.equal(s.getItem(stateKey),oldState);assert.equal(s.getItem(importedKey),oldData);
});
test('rollback restores key absence in an empty browser',()=>{
 const s=memory([2],new Map());assert.throws(()=>commitWorkspaceRestore(s,nextState,nextData),/preserved/);
 assert.equal(s.getItem(stateKey),null);assert.equal(s.getItem(importedKey),null);
});
test('successful restore commits both matching replacement records',()=>{
 const s=memory();commitWorkspaceRestore(s,nextState,nextData);
 assert.deepEqual(JSON.parse(s.getItem(stateKey)),nextState);
 assert.deepEqual(JSON.parse(s.getItem(importedKey)),nextData);
});
test('failed rollback is reported distinctly; never claims the old workspace was preserved',()=>{
 const s=memory([2,3]);assert.throws(()=>commitWorkspaceRestore(s,nextState,nextData),/recovery could not be verified/);
 assert.equal(s.getItem(importedKey),oldData);
});

const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const handler=app.slice(app.indexOf("$('importInput').addEventListener"),app.indexOf('function install()',app.indexOf("$('importInput').addEventListener")));
const validState={symbol:'CSV:new',interval:'15m',lists:[{symbols:['CSV:new']}],customAssets:[{id:'CSV:new'}],indicators:[],alerts:[],layouts:[],drawings:{'CSV:new':[{type:'trend'}]}};
const validBackup={format:'gozie-chart-workspace-1',state:validState,imported:nextData};
function restoreHarness(fail=[],backup=validBackup){
 const storage=memory(fail);let restore,reloads=0;const toasts=[];
 const scope={state:JSON.parse(oldState),imported:JSON.parse(oldData),DEFAULT:{},structuredClone,localStorage:storage,confirm:()=>true,commitWorkspaceRestore,location:{reload(){reloads++}},toast:s=>toasts.push(s),$:()=>({addEventListener(_,fn){restore=fn}})};
 vm.runInContext(handler,vm.createContext(scope));
 return {scope,storage,toasts,reloads:()=>reloads,run:()=>restore({target:{files:[{size:100,text:async()=>JSON.stringify(backup)}]}})};
}
test('failed restore handler leaves active in-memory workspace and persistent state unchanged',async()=>{
 for(const fail of [[1],[2]]){
  const h=restoreHarness(fail);await h.run();
  assert.equal(h.reloads(),0);
  assert.deepEqual(h.scope.state,JSON.parse(oldState));
  assert.deepEqual(h.scope.imported,JSON.parse(oldData));
  assert.equal(h.storage.getItem(stateKey),oldState);
  assert.equal(h.storage.getItem(importedKey),oldData);
  assert.match(h.toasts.at(-1),/preserved/);
 }
});
test('existing workspace-1 backup restores both records and reloads only after successful writes',async()=>{
 const h=restoreHarness();await h.run();
 assert.equal(h.reloads(),1);
 assert.deepEqual(JSON.parse(h.storage.getItem(stateKey)),validState);
 assert.deepEqual(JSON.parse(h.storage.getItem(importedKey)),nextData);
});
test('backup missing an imported instrument dataset is rejected before any write or reload',async()=>{
 const h=restoreHarness([],{...validBackup,imported:{}});await h.run();
 assert.equal(h.reloads(),0);
 assert.equal(h.storage.getItem(stateKey),oldState);
 assert.equal(h.storage.getItem(importedKey),oldData);
 assert.match(h.toasts.at(-1),/missing historical candle data/);
});
