import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
function node(extra={}){
 const classes=new Set(),attrs=new Map();
 return {hidden:false,textContent:'',style:{},isConnected:true,classes,attrs,classList:{
  toggle(name,on){if(on)classes.add(name);else classes.delete(name)},
  add(name){classes.add(name)},contains(name){return classes.has(name)},remove(name){classes.delete(name)}
 },setAttribute(name,value){attrs.set(name,value)},removeAttribute(name){attrs.delete(name)},...extra};
}
function shell(saved={},type='reload',mobile=true,reducedMotion=false){
 const body=node(),splash=node(),meta={content:'#111111'},timers=[],events=new Map();
 body.classes.add('boot-pending');
 const pages=['watchlist','chart','me'].map(page=>node({dataset:{page}}));
 const wheels=Object.fromEntries(['symbolWheel','intervalWheel'].map(id=>{
  const rows=Array.from({length:5},()=>node());
  return [id,node({rows,querySelectorAll:()=>rows})]
 }));
 const marks=['chartBrand','watchBrand','desktopWatchBrand'].map(id=>{const events=new Map();return node({id,events,addEventListener:(name,cb)=>events.set(name,cb)})});
 const nodes={splash,...wheels,chartBrand:marks[0]};
 const document={body,getElementById:id=>nodes[id],querySelector:()=>meta,querySelectorAll:s=>s==='.bottomnav button'?pages:s==='.gozie-mark'?marks:[],addEventListener:(name,cb)=>events.set(name,cb),removeEventListener:name=>events.delete(name)};
 const context={window:{},document,performance:{getEntriesByType:()=>[{type}]},matchMedia:q=>({matches:q==='(max-width:850px)'?mobile:q==='(prefers-reduced-motion:reduce)'&&reducedMotion}),localStorage:{getItem:()=>JSON.stringify(saved)},setTimeout:(f,ms)=>{timers.push({f,ms});return timers.length},clearTimeout:id=>{if(timers[id-1])timers[id-1].cancelled=true},requestAnimationFrame:f=>f()};
 for(const script of scripts)vm.runInNewContext(script,context);
 return {body,splash,meta,timers,pages,wheels,marks,window:context.window,events};
}
test('reload shell paints saved theme, page, instrument and favorite interval before modules or market data',()=>{
 const r=shell({theme:'light',lastPage:'chart',symbol:'TD:ABC:EX',interval:'1h',customAssets:[{id:'TD:ABC:EX',symbol:'ABC'}],lists:[{id:'custom',symbols:['CB:BTC-USD','TD:ABC:EX','TD:XAG/USD']}],activeList:'custom',favoriteIntervals:['15m','1h','4h']});
 assert.equal(r.splash.hidden,true);
 assert.ok(r.body.classes.has('light'));
 assert.equal(r.meta.content,'#ffffff');
 assert.equal(r.pages[1].attrs.get('aria-current'),'page');
 assert.equal(r.wheels.symbolWheel.rows[2].textContent,'ABC');
 assert.equal(r.wheels.symbolWheel.rows[1].textContent,'BTCUSD');
 assert.equal(r.wheels.symbolWheel.rows[3].textContent,'XAGUSD');
 assert.equal(r.wheels.intervalWheel.rows[2].textContent,'1h');
 assert.equal(r.wheels.intervalWheel.rows[1].textContent,'15m');
 assert.equal(r.wheels.intervalWheel.rows[3].textContent,'4h');
 r.window.__gozieBoot.finish();assert.equal(r.window.__gozieBoot,null);assert.ok(!r.body.classes.has('boot-pending'));assert.equal(r.events.size,0)
});
test('first launch retains branding briefly, not until chart engine or candles have loaded',()=>{
 const r=shell({},'navigate');
 assert.ok(r.body.classes.has('list-page'));
 assert.equal(r.splash.hidden,false);
 assert.equal(r.timers[0].ms,220);
 r.timers[0].f();assert.equal(r.splash.hidden,true);
 assert.equal(r.pages[0].attrs.get('aria-current'),'page');
 assert.match(html,/made by Gozie/);
 assert.match(html,/<script id="chartEngine" async src="\.\/vendor\/chart\.js"/);
 assert.match(html,/<button class="mobile-refresh"[^>]*><span data-icon="refresh"><svg/);
});

test('Watchlist logos always show their name, and the chart logo toggles with a five-second timeout',()=>{
 const r=shell(),[chart,watch,desktop]=r.marks;
 assert.match(html,/<span id="watchBrand" class="gozie-mark watch-brand-mark is-expanded permanent-mark">/);
 assert.match(html,/<span id="desktopWatchBrand" class="gozie-mark desktop-watch-brand-mark is-expanded permanent-mark">/);
 assert.equal(watch.events.size,0);assert.equal(desktop.events.size,0);
 const tap=()=>chart.events.get('click')({stopPropagation(){}});
 tap();assert.equal(chart.attrs.get('aria-expanded'),'true');assert.ok(chart.classes.has('is-expanded'));const first=r.timers.at(-1);assert.equal(first.ms,5000);
 tap();assert.equal(chart.attrs.get('aria-expanded'),'false');assert.ok(!chart.classes.has('is-expanded'));assert.equal(first.cancelled,true);
 tap();assert.equal(chart.attrs.get('aria-expanded'),'true');const second=r.timers.at(-1);assert.equal(second.ms,5000);second.f();assert.equal(chart.attrs.get('aria-expanded'),'false');
});

test('desktop watchlist refresh uses the same full reload action and is available before app startup',()=>{
 assert.match(html,/<button class="watch-refresh desktop-watch-refresh" data-action="refresh-watchlist"/);
 assert.match(html,/\.panel-title \.watch-refresh/);
 const r=shell();let reloaded=false;
 // The production click handler recognizes both native Watchlist buttons.
 const code=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(code,/function refreshWatchlistButton\(\).*querySelectorAll\('\.watch-refresh'\).*window\.location\.reload\(\)/);
});

test('desktop splash displays on first visit and refresh, then disappears independently of chart startup',()=>{
 for(const type of ['navigate','reload']){
  const r=shell({theme:'light'},type,false);
  assert.equal(r.splash.hidden,false);
  assert.equal(r.body.classes.has('list-page'),false);
  assert.equal(r.timers[0].ms,1400);
  assert.equal(r.timers[1].ms,700);
  r.window.__gozieBoot.finish();
  assert.equal(r.splash.hidden,false);
  r.timers[1].f();
  assert.equal(r.timers[0].cancelled,true);
  assert.equal(r.splash.hidden,true);
 }
 const r=shell({},'navigate',false);
 r.timers[0].f();
 assert.equal(r.splash.hidden,true);
 assert.equal(shell({},'reload',false,true).splash.hidden,true);
});
