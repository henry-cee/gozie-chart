// Broker data is never relabeled from a different feed. The external chart
// viewer uses licensed TradingView widgets; Exness archives use actual BID ticks.
export const BROKER_PAIRS=[
 ['XAUUSD','Gold / US Dollar'],['XAGUSD','Silver / US Dollar'],['EURUSD','Euro / US Dollar'],['GBPUSD','British Pound / US Dollar'],['USDJPY','US Dollar / Japanese Yen'],['AUDUSD','Australian Dollar / US Dollar'],['USDCAD','US Dollar / Canadian Dollar'],['USDCHF','US Dollar / Swiss Franc'],['NZDUSD','New Zealand Dollar / US Dollar'],['EURJPY','Euro / Japanese Yen'],['GBPJPY','British Pound / Japanese Yen'],['EURGBP','Euro / British Pound'],['AUDJPY','Australian Dollar / Japanese Yen'],['EURCHF','Euro / Swiss Franc'],['GBPCAD','British Pound / Canadian Dollar'],['AUDCAD','Australian Dollar / Canadian Dollar'],['EURAUD','Euro / Australian Dollar'],['EURCAD','Euro / Canadian Dollar'],['GBPCHF','British Pound / Swiss Franc'],['GBPAUD','British Pound / Australian Dollar'],['NZDJPY','New Zealand Dollar / Japanese Yen'],['CADJPY','Canadian Dollar / Japanese Yen'],['CHFJPY','Swiss Franc / Japanese Yen'],['AUDNZD','Australian Dollar / New Zealand Dollar'],['USDZAR','US Dollar / South African Rand'],['USDMXN','US Dollar / Mexican Peso'],['USDNOK','US Dollar / Norwegian Krone'],['USDSEK','US Dollar / Swedish Krona'],['USDTRY','US Dollar / Turkish Lira'],['USDNGN','US Dollar / Nigerian Naira']
];
export const LIVE_BROKERS=[['OANDA','OANDA'],['FOREXCOM','FOREX.com'],['PEPPERSTONE','Pepperstone'],['ICMARKETS','IC Markets'],['VANTAGE','Vantage'],['EIGHTCAP','Eightcap']];
// Each hosted market below was verified against the actual provider widget.
const verifiedLivePairs=new Set(['XAUUSD','XAGUSD','EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURJPY','EURGBP']);
export function availableLiveBrokers(pair){return verifiedLivePairs.has(pair)?LIVE_BROKERS:[]}
// Match compact symbols, slash notation, names and broker-qualified queries.
const searchKey=value=>String(value??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function symbolSearchMatches(query,...fields){
 const words=String(query??'').toLowerCase().match(/[a-z0-9]+/g)||[],keys=fields.map(searchKey),joined=keys.join('');
 if(!words.length)return true;
 const compact=words.join('');
 return keys.some(k=>k.includes(compact))||joined.includes(compact)||words.every(word=>keys.some(k=>k.includes(word)));
}
export function brokerSearchResults(query,category='All'){
 if(!String(query??'').trim()&&category==='All')return [];
 const rows=[];
 for(const [pair,name] of BROKER_PAIRS){
  const kind=pair.startsWith('XA')?'Commodities':'Forex';
  if(category!=='All'&&category!==kind&&category!=='Imported')continue;
  if(category!=='Imported')for(const [broker,label] of availableLiveBrokers(pair)){
   if(symbolSearchMatches(query,pair,name,label,broker))rows.push({id:'VIEW:'+broker+':'+pair,pair,name,broker,label,category:kind,kind:'hosted'});
  }
  if(EXNESS_ARCHIVE_PAIRS.has(pair)&&symbolSearchMatches(query,pair,name,'EXNESS','Exness historical archive'))rows.push({id:brokerAssetId('EXNESS',pair),pair,name,broker:'EXNESS',label:'Exness',category:kind,kind:'archive'});
 }
 return rows.sort((a,b)=>Number(searchKey(query)===searchKey(b.pair)||searchKey(query)===searchKey(b.name))-Number(searchKey(query)===searchKey(a.pair)||searchKey(query)===searchKey(a.name)));
}

export const EXNESS_ARCHIVE_PAIRS=new Set(BROKER_PAIRS.map(([id])=>id).filter(id=>id!=='USDNGN'));
export const IMPORT_BROKERS=[['EXNESS','Exness'],...LIVE_BROKERS,['FXCM','FXCM'],['DUKASCOPY','Dukascopy'],['OTHER','Other broker']];
const pairMap=new Map(BROKER_PAIRS);
export function brokerPair(q){const s=String(q||'').toUpperCase().replace(/[^A-Z]/g,'');return pairMap.has(s)?s:'XAUUSD'}
export function pairName(symbol){return pairMap.get(symbol)||symbol}
export function pairDisplay(symbol){return symbol.slice(0,3)+'/'+symbol.slice(3)}
export function brokerAssetId(broker,pair,base=60){return 'CSV:BROKER:'+broker+':'+pair+':'+base}
export function brokerLabel(broker){return IMPORT_BROKERS.find(x=>x[0]===broker)?.[1]||broker}
const MAX_ZIP=24*1024*1024,MAX_RAW=96*1024*1024;
const fail=m=>{throw Error(m)};
export function exnessDailyPath(symbol,date){
 if(!pairMap.has(symbol)||!/^\d{4}-\d{2}-\d{2}$/.test(date))fail('Invalid archive instrument/date.');
 const [y,m,d]=date.split('-');
 if(new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)fail('Invalid archive date.');
 return 'https://ticks.ex2archive.com/ticks/'+symbol+'/'+y+'/'+m+'/'+d+'/Exness_'+symbol+'_'+y+'_'+m+'_'+d+'.zip';
}
async function archiveFetch(url,signal){
 const timeout=typeof AbortSignal.any==='function'?AbortSignal.any([AbortSignal.timeout(60000),...(signal?[signal]:[])]):signal;
 const r=await fetch(url,{mode:'cors',signal:timeout,cache:'no-store',credentials:'omit'});
 if(!r.ok){const e=Error('Exness archive returned '+r.status+'.');e.status=r.status;throw e}
 return r;
}
export function listArchiveDays(entries,year,month){
 if(!Array.isArray(entries))fail('Unexpected Exness archive listing.');
 return entries.filter(x=>x?.type==='directory'&&/^\d{2}$/.test(x.name)&&+x.name>=1&&+x.name<=31)
 .map(x=>year+'-'+month+'-'+x.name).filter(d=>{try{return new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d}catch{return false}}).sort().reverse();
}
export async function exnessArchiveDays(symbol,signal,limit=3,now=new Date()){
 if(!pairMap.has(symbol))fail('Unsupported Exness instrument.');
 const n=Math.max(1,Math.min(20,Math.trunc(limit)||3)),dates=[];
 for(let i=0;i<3&&dates.length<n;i++){
  const t=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-i,1)),y=t.getUTCFullYear(),m=String(t.getUTCMonth()+1).padStart(2,'0');
  try{const r=await archiveFetch('https://ticks.ex2archive.com/ticks/'+symbol+'/'+y+'/'+m+'/',signal);
   dates.push(...listArchiveDays(await r.json(),y,m).filter(d=>d<now.toISOString().slice(0,10)));
  }catch(e){if(e.status!==404)throw e}
 }
 return dates.slice(0,n).sort();
}
// Read a single expected CSV file through the ZIP central directory. No ZIP
// library / third-party code is loaded into the workspace.
export function zipCSVEntry(buffer,expected){
 const v=new DataView(buffer),size=v.byteLength;
 if(size<22||size>MAX_ZIP)fail('Archive file exceeds the daily download limit or is invalid.');
 let eocd=-1;for(let i=size-22;i>=Math.max(0,size-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===size){eocd=i;break}
 if(eocd<0||v.getUint16(eocd+4,true)||v.getUint16(eocd+6,true))fail('Unsupported ZIP archive.');
 const n=v.getUint16(eocd+10,true),end=v.getUint32(eocd+16,true);
 if(n<1||n>20||end>=eocd)fail('Unsupported ZIP directory.');
 let offset=end;
 for(let i=0;i<n;i++){
  if(offset+46>eocd||v.getUint32(offset,true)!==0x02014b50)fail('Invalid ZIP directory entry.');
  const flags=v.getUint16(offset+8,true),method=v.getUint16(offset+10,true),compressed=v.getUint32(offset+20,true),raw=v.getUint32(offset+24,true),nl=v.getUint16(offset+28,true),xl=v.getUint16(offset+30,true),cl=v.getUint16(offset+32,true),local=v.getUint32(offset+42,true);
  if(offset+46+nl+xl+cl>eocd)fail('Invalid ZIP filename.');
  const name=new TextDecoder().decode(new Uint8Array(buffer,offset+46,nl));offset+=46+nl+xl+cl;
  if(name!==expected)continue;
  if(flags&1||![0,8].includes(method)||raw>MAX_RAW||compressed>MAX_ZIP||local+30>size||v.getUint32(local,true)!==0x04034b50)fail('Unsupported or oversized daily archive.');
  const from=local+30+v.getUint16(local+26,true)+v.getUint16(local+28,true);
  if(from+compressed>size||from+compressed>end)fail('Truncated ZIP archive.');
  return {bytes:new Uint8Array(buffer,from,compressed),method,raw};
 }
 fail('The archive did not contain the expected broker/symbol CSV.');
}
export function exnessTickAggregator(symbol,date){
 const buckets=new Map(),start=Date.parse(date+'T00:00:00Z'),stop=start+86400000;let header=false,accepted=0;
 return {
  line(row){
   if(!row.trim())return;
   if(!header){const names=row.replace(/^\uFEFF/,'').trim().replaceAll('"','').split(',');if(names.join(',')!=='Exness,Symbol,Timestamp,Bid,Ask')fail('Unexpected Exness tick format.');header=true;return}
   const match=row.match(/^"exness","([^"]+)","(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?Z)",([^,]+),([^,]+)\s*$/i);
   if(!match)return;
   if(match[1]!==symbol)fail('Unexpected symbol in Exness archive.');
   const ms=Date.parse(match[2].replace(' ','T')),p=Number(match[3]);
   if(!Number.isFinite(ms)||ms<start||ms>=stop||!Number.isFinite(p)||p<=0)return;
   const time=Math.floor(ms/60000)*60;let b=buckets.get(time);
   if(!b)buckets.set(time,b={time,open:p,high:p,low:p,close:p,volume:0,first:ms,last:ms});
   else{b.high=Math.max(b.high,p);b.low=Math.min(b.low,p);if(ms<b.first){b.first=ms;b.open=p}if(ms>=b.last){b.last=ms;b.close=p}}
   accepted++;
  },
  result(){if(!header||!accepted)return [];return [...buckets.values()].sort((a,b)=>a.time-b.time).map(({first,last,...b})=>b)}
 };
}
export async function readExnessDay(buffer,symbol,date,signal){
 const expected='Exness_'+symbol+'_'+date.replaceAll('-','_')+'.csv',entry=zipCSVEntry(buffer,expected);
 const stream=new Blob([entry.bytes]).stream(),reader=(entry.method===8?stream.pipeThrough(new DecompressionStream('deflate-raw')):stream).getReader();
 const decoder=new TextDecoder(),agg=exnessTickAggregator(symbol,date);let remainder='',length=0;
 try{while(true){
  if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  const {done,value}=await reader.read();if(done)break;
  length+=value.byteLength;if(length>MAX_RAW||length>entry.raw)fail('Daily archive expanded beyond its declared size.');
  const lines=(remainder+decoder.decode(value,{stream:true})).split(/\r?\n/);remainder=lines.pop();if(remainder.length>2048)fail('Invalid archive CSV line.');
  for(const line of lines)agg.line(line);
 }
 if(length!==entry.raw)fail('Truncated daily archive.');
 agg.line(remainder+decoder.decode());return agg.result();
 }finally{await reader.cancel().catch(()=>{})}
}
export async function fetchExnessDay(symbol,date,signal){
 const r=await archiveFetch(exnessDailyPath(symbol,date),signal);
 if(Number(r.headers.get('Content-Length'))>MAX_ZIP)fail('This daily file is too large for mobile. Import broker candle CSV instead.');
 const reader=r.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_ZIP)fail('This daily file is too large for automatic loading.');chunks.push(value)}}
 finally{await reader.cancel().catch(()=>{})}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
 return readExnessDay(bytes.buffer,symbol,date,signal);
}

// Native historical imports accept explicit UTC OHLC/MT5 exports and FXCM's
// published BID columns. No broker account credentials enter this function.
function brokerTime(raw,offset,format='iso'){
 const s=String(raw||'').trim();
 if(/^\d{10,13}$/.test(s)){const n=Number(s);return s.length>=12?Math.floor(n/1000):n}
 if(/(?:Z|[+-]\d\d:\d\d)$/i.test(s)){const t=Date.parse(s.replace(' ','T'));return Number.isFinite(t)?Math.floor(t/1000):NaN}
 let m,year,month,day,h,min,sec;
 if(format==='fxcm'){
  m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?$/);if(!m)return NaN;[,month,day,year,h,min,sec]=m;offset=0;
 }else if(format==='duka'){
  m=s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})[ T](\d{2}):(\d{2}):(\d{2})(?:\.\d+)?$/);if(!m)return NaN;[,day,month,year,h,min,sec]=m;offset=0;
 }else{
  m=s.match(/^(\d{4})[-.\/](\d{2})[-.\/](\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/);if(!m)return NaN;[,year,month,day,h='00',min='00',sec='00']=m;
 }
 const local=Date.UTC(+year,+month-1,+day,+h,+min,+sec),d=new Date(local);
 if(d.getUTCFullYear()!==+year||d.getUTCMonth()!==+month-1||d.getUTCDate()!==+day||d.getUTCHours()!==+h||d.getUTCMinutes()!==+min||d.getUTCSeconds()!==+sec)return NaN;
 return local/1000-offset*3600;
}
export function parseBrokerOHLC(text,utcOffset=0){
 const all=String(text).replace(/^\uFEFF/,'').trim().split(/\r?\n/),header=all.shift()||'',delim=header.includes('\t')?'\t':header.includes(';')?';':',';
 const cols=header.split(delim).map(x=>x.toLowerCase().replace(/[<>"\s_-]/g,'')),ix=(...names)=>cols.findIndex(x=>names.includes(x));
 const date=ix('date'),time=ix('time','timestamp','datetime','gmttime','utctime','localtime'),bid=ix('bidopen')>=0,duka=ix('gmttime')>=0,keys=(bid?['bidopen','bidhigh','bidlow','bidclose']:['open','high','low','close']).map(k=>ix(k));
 if((time<0&&date<0)||keys.includes(-1))fail('Use broker OHLC candles CSV/TSV, not an account statement or raw ticks.');
 const offset=Number(utcOffset);if(!Number.isFinite(offset)||offset<-12||offset>14)fail('Enter the export’s UTC offset in hours.');
 const result=new Map();
 for(const row of all){
  const a=row.split(delim).map(x=>x.trim().replace(/^"|"$/g,''));
  const stamp=date>=0&&time>=0?a[date]+' '+a[time]:a[time>=0?time:date];
  const t=brokerTime(stamp,offset,bid?'fxcm':duka?'duka':'iso');
  if(keys.some(i=>!a[i]))continue;
  const [open,high,low,close]=keys.map(i=>+a[i]);
  if(!Number.isFinite(t)||![open,high,low,close].every(x=>Number.isFinite(x)&&x>0)||high<Math.max(open,close,low)||low>Math.min(open,close,high))continue;
  result.set(t,{time:t,open,high,low,close,volume:0});
 }
 if(result.size<2)fail('No valid broker candles found. Check the OHLC format and UTC offset.');
 return {bars:[...result.values()].sort((a,b)=>a.time-b.time),basis:bid?'Bid OHLC':'OHLC',invalid:all.length-result.size}
}

export function widgetSymbol(broker,pair){
 if(!LIVE_BROKERS.some(([id])=>id===broker)||!pairMap.has(pair))fail('Invalid broker or market.');
 return broker+':'+pair;
}
export function widgetInterval(interval){
 const options={'1m':'1','2m':'2','3m':'3','5m':'5','10m':'10','15m':'15','30m':'30','45m':'45','1h':'60','2h':'120','3h':'180','4h':'240','6h':'360','8h':'480','12h':'720','1D':'D','1W':'W','1M':'M'};
 return options[interval]||'15';
}
export function brokerWidgetURL(broker,pair,interval,theme){
 const symbol=widgetSymbol(broker,pair);
 const config={autosize:true,symbol,interval:widgetInterval(interval),timezone:'Etc/UTC',theme:theme==='light'?'light':'dark',style:'1',locale:'en',allow_symbol_change:false,calendar:false,support_host:'https://www.tradingview.com',hide_side_toolbar:false,hide_top_toolbar:false,hide_legend:false,details:false,hotlist:false,withdateranges:true,width:'100%',height:'100%'};
 return 'https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en#'+encodeURIComponent(JSON.stringify(config));
}
