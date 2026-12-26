import {normalize,csvBars,prepareImportedCandles} from './engine.js?v=22';
import {marketBucketStart,marketBucketEnd} from './market.js?v=22';
export const HISTORY_TARGET=20000;
export const HISTORY_FLOOR=Date.UTC(2000,0,1)/1000;
export const HISTORY_MEMORY_LIMIT=100000;
export const HISTORY_IMPORT_LIMIT=50*1024*1024;
export function historyReached(bars,target=HISTORY_TARGET){
 return bars.length>=target||!!bars.length&&bars[0].time<=HISTORY_FLOOR;
}
// Sorted, unique real rows. Later input wins on overlapping open/update bars.
export function mergeCandles(previous,incoming,limit=HISTORY_MEMORY_LIMIT){
 const merged=normalize([...previous,...incoming]);return merged.length>limit?merged.slice(-limit):merged;
}
export function historySourceKey(asset,interval,kind){return ['online',asset.id,interval,kind].join('|')}
export function earlierCandles(rows,before){return normalize(rows).filter(b=>b.time<before)}
export function archiveGap(previous,recent,seconds){
 if(!previous.length||!recent.length)return null;
 const last=previous.at(-1).time,first=recent[0].time;
 return first>last+Math.max(1,seconds)?{before:first,until:last}:null;
}
// IndexedDB rather than localStorage's small synchronous quota. All files and
// market histories remain on the user's device; no credential is stored here.
let databasePromise;
function database(){
 if(databasePromise)return databasePromise;
 databasePromise=new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(Error('Large browser storage is unavailable.'));return}
  const r=indexedDB.open('gozie-history-v1',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('series'))r.result.createObjectStore('series')};
  r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();databasePromise=null};resolve(r.result)};
  r.onerror=()=>reject(r.error||Error('Browser history storage is unavailable.'));
  r.onblocked=()=>reject(Error('Close other GOZIE CHART tabs and retry.'));
 }).catch(e=>{databasePromise=null;throw e});return databasePromise;
}
export async function archiveGet(key){
 const db=await database();return new Promise((resolve,reject)=>{const r=db.transaction('series','readonly').objectStore('series').get(key);r.onsuccess=()=>resolve(r.result??null);r.onerror=()=>reject(r.error)});
}
export async function archivePut(key,value){
 const db=await database();return new Promise((resolve,reject)=>{const t=db.transaction('series','readwrite');t.objectStore('series').put(value,key);t.oncomplete=()=>resolve();t.onerror=t.onabort=()=>reject(t.error||Error('Unable to save historical data.'))});
}
export async function archiveClear(){
 const db=await database();return new Promise((resolve,reject)=>{const t=db.transaction('series','readwrite');t.objectStore('series').clear();t.oncomplete=()=>resolve();t.onerror=t.onabort=()=>reject(t.error||Error('Unable to clear historical data.'))});
}
// Atomically merge recent prices with previously stored historical rows; a
// delayed poll cannot replace a large archive with its small response.
export async function archiveMerge(key,bars,info){
 const db=await database();return new Promise((resolve,reject)=>{
  const t=db.transaction('series','readwrite'),store=t.objectStore('series'),r=store.get(key);
  r.onsuccess=()=>{const old=r.result;const merged=mergeCandles(old?.bars||[],bars);store.put({bars:merged,source:info.source,kind:info.kind,gap:info.gap?{...info.gap}:null,time:Date.now()},key)};
  t.oncomplete=()=>resolve();t.onerror=t.onabort=()=>reject(t.error||Error('Unable to save historical data.'));
 });
}
// HistData's headerless Generic ASCII M1 format is bid OHLC and fixed UTC-5,
// not browser-local time or daylight-saving adjusted.
export function parseHistoricalCSV(text){
 const clean=String(text).replace(/^\uFEFF/,'').trim(),first=clean.split(/\r?\n/,1)[0]||'';
 if(/^\d{8} \d{6};/.test(first)){
  const rows=clean.split(/\r?\n/).map(row=>{const [stamp,open,high,low,close,volume]=row.trim().split(';'),m=stamp?.match(/^(\d{4})(\d{2})(\d{2}) (\d{2})(\d{2})(\d{2})$/);if(!m||[open,high,low,close].some(x=>!x?.trim()))return {};
   const [,yr,mo,day,h,min,sec]=m;return{time:Date.UTC(+yr,+mo-1,+day,+h+5,+min,+sec)/1000,open,high,low,close,volume}});
  return {bars:normalize(rows),source:'HistData Generic ASCII · Bid · UTC−5'};
 }
 return {bars:csvBars(clean),source:'Local OHLCV CSV'};
}

// Imported market sessions often omit weekends and holidays. For the new
// explicitly labeled import format, aggregate only observed OHLC, never
// synthesize missing bars, and exclude incomplete leading/trailing periods.
// Legacy CSVs retain the original strict aggregation contract.
export function prepareArchiveCandles(data,seconds=null,label=null){
 const strict=prepareImportedCandles(data.bars,seconds,label);
 if(!data.source||!seconds||!strict.cadence.seconds||seconds<=strict.cadence.seconds||seconds%strict.cadence.seconds!==0)return strict;
 const original=normalize(data.bars),step=strict.cadence.seconds;
 if(original.some(b=>b.time%step!==0)||!label)return strict;
 const map=new Map();
 for(const b of original){const time=marketBucketStart(b.time,label);if(!Number.isFinite(time))return strict;
  const a=map.get(time);if(a){a.high=Math.max(a.high,b.high);a.low=Math.min(a.low,b.low);a.close=b.close;a.volume+=b.volume;a.observations++}
  else map.set(time,{...b,time,observations:1});
 }
 const first=original[0]?.time,last=original.at(-1)?.time;
 const rows=[...map.values()].filter(b=>b.time>=marketBucketStart(first,label)&&b.time>=first&&marketBucketEnd(b.time,label)<=last+step)
   .map(({observations,...b})=>b);
 if(!rows.length)return strict;
 return{bars:rows,seconds,label,cadence:strict.cadence,raw:false,reason:'Aggregated available source candles; market closures and missing bars are not filled.'};
}
