import test from 'node:test';
import assert from 'node:assert/strict';
import {WorkspaceNavigation} from '../navigation.js';

function harness(page='watchlist'){
 const states=[],restores=[];let cursor=0,queued=null;
 const browser={
  replaceState(s){states[cursor]=structuredClone(s)},
  pushState(s){states.splice(cursor+1);states[++cursor]=structuredClone(s)},
  go(n){assert.equal(queued,null,'one traversal at a time');queued=cursor+n}
 };
 const nav=new WorkspaceNavigation(browser,{epoch:'test-session',page,onRestore:(next,prev)=>restores.push([next.page,next.sheet,next.focus,prev.sheet])});
 function flush(){if(queued===null)return;cursor=queued;queued=null;nav.pop(states[cursor])}
 function hardware(n=-1){browser.go(n);flush()}
 return {nav,states,restores,flush,hardware,cursor:()=>cursor,queued:()=>queued};
}
test('Android/browser Back returns from nested settings to parent sheets, then prior tab',()=>{
 const h=harness();h.nav.page('chart');h.nav.sheet('hub');h.nav.sheet('settings');h.nav.sheet('data');
 assert.equal(h.states.length,5);h.hardware();assert.equal(h.nav.active.sheet,'settings');
 h.hardware();assert.equal(h.nav.active.sheet,'hub');h.hardware();assert.equal(h.nav.active.sheet,null);assert.equal(h.nav.active.page,'chart');
 h.hardware();assert.equal(h.nav.active.page,'watchlist');assert.equal(h.nav.active.parent,null);
});
test('same-sheet refresh does not grow history; browser forward can restore a previous sheet',()=>{
 const h=harness();h.nav.sheet('symbols');h.nav.sheet('symbols');h.nav.sheet('symbols');
 assert.equal(h.states.length,2);
 h.nav.sheet('broker-view');h.hardware();assert.equal(h.nav.active.sheet,'symbols');
 h.hardware(1);assert.equal(h.nav.active.sheet,'broker-view');
});
test('in-app Back synchronizes exactly one level without a duplicate restore',()=>{
 const h=harness();h.nav.sheet('hub');h.nav.sheet('settings');h.nav.sheet('data');
 assert.ok(h.nav.back());assert.equal(h.nav.active.sheet,'settings');assert.equal(h.restores.length,1);
 h.flush();assert.equal(h.cursor(),2);assert.equal(h.restores.length,1);
 h.hardware();assert.equal(h.nav.active.sheet,'hub');
});
test('internal dismissal followed immediately by chart tab does not resurrect overlays or leave app',()=>{
 const h=harness();h.nav.sheet('symbols');h.nav.sheet('custom');
 h.nav.dismissSheets();h.nav.page('chart');
 assert.equal(h.nav.active.page,'chart');assert.equal(h.queued(),0);
 h.flush();assert.equal(h.nav.active.sheet,null);assert.equal(h.nav.active.page,'chart');assert.equal(h.states.length,2);
 h.hardware();assert.equal(h.nav.active.page,'watchlist');assert.equal(h.nav.active.sheet,null);
});
test('explicit return to an ancestor sheet does not push a duplicate',()=>{
 const h=harness();h.nav.sheet('symbols');h.nav.sheet('broker-view');h.nav.sheet('symbols');assert.equal(h.nav.active.sheet,'symbols');
 h.flush();assert.equal(h.cursor(),1);h.hardware();assert.equal(h.nav.active.sheet,null);
});
test('Android Back and explicit exit leave chart focus before changing pages',()=>{
 const h=harness('chart');h.nav.toggleFocus();assert.equal(h.nav.active.focus,true);
 h.hardware();assert.equal(h.nav.active.focus,false);assert.equal(h.nav.active.page,'chart');
 h.nav.toggleFocus();h.nav.toggleFocus();assert.equal(h.nav.active.focus,false);h.flush();assert.equal(h.cursor(),0);
});
test('reload-safe old app entries restore their page, never a stale form or secret',()=>{
 const h=harness();h.nav.pop({gozieNavigation:'previous-session',id:9,page:'me'});
 assert.equal(h.nav.active.page,'me');assert.equal(h.nav.active.sheet,null);assert.deepEqual(Object.keys(h.states[0]).sort(),['gozieNavigation','id','page']);
 assert.equal(h.nav.pop(null),false,'do not trap an unrelated browser entry');
});

for(const page of ['chart','watchlist'])test('native search selection from '+page+' keeps the exact Search route before chart and subsequent overlays',()=>{
 const h=harness(page);h.nav.sheet('symbols');const search=h.nav.active;
 search.snapshot={query:'XAUUSD',filter:'Commodities',scroll:125};
 const chart=h.nav.nativeSearchResult();assert.equal(h.nav.active.page,'chart');assert.equal(chart.parent,search);assert.equal(chart.nativeResult,true);
 h.nav.sheet('settings');h.nav.dismissSheets();h.flush();assert.equal(h.nav.active,chart);
 h.hardware();assert.equal(h.nav.active,search);assert.deepEqual(h.nav.active.snapshot,{query:'XAUUSD',filter:'Commodities',scroll:125});
 h.hardware(1);assert.equal(h.nav.active,chart);h.hardware();h.hardware();
 assert.equal(h.nav.active.page,page);assert.equal(h.nav.active.parent,null);
});
