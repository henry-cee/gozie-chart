import {normalize,aggregate} from './engine.js?v=20';
export const INTERVALS={'1m':60,'2m':120,'3m':180,'5m':300,'10m':600,'15m':900,'30m':1800,'45m':2700,'1h':3600,'2h':7200,'3h':10800,'4h':14400,'6h':21600,'8h':28800,'12h':43200,'1D':86400,'1W':604800,'1M':2592000};
const coin=(id,name,icon,color)=>({id:'CB:'+id,symbol:id.replace('-','/'),name,category:'Crypto',exchange:'Coinbase',product:id,icon,color});
const fx=(symbol,name,icon,color)=>({id:'TD:'+symbol,symbol,name,category:'Forex',exchange:'Twelve Data',query:symbol,icon,color});
const other=(symbol,name,category,icon,color,query=symbol)=>({id:'TD:'+symbol,symbol,name,category,exchange:'Twelve Data',query,icon,color});
export const catalog=[
 coin('BTC-USD','Bitcoin / US Dollar','₿','#f4a545'),coin('ETH-USD','Ethereum / US Dollar','◆','#8b9cff'),coin('SOL-USD','Solana / US Dollar','S','#86f6c8'),coin('XRP-USD','XRP / US Dollar','X','#b8d8ff'),coin('ADA-USD','Cardano / US Dollar','A','#8eb6ff'),coin('DOGE-USD','Dogecoin / US Dollar','Ð','#f2c16e'),coin('AVAX-USD','Avalanche / US Dollar','A','#ff7983'),coin('LINK-USD','Chainlink / US Dollar','L','#719dff'),coin('LTC-USD','Litecoin / US Dollar','Ł','#a9b4da'),coin('BCH-USD','Bitcoin Cash / US Dollar','B','#94e69c'),coin('DOT-USD','Polkadot / US Dollar','P','#ef9dcf'),coin('UNI-USD','Uniswap / US Dollar','U','#f496d3'),coin('ATOM-USD','Cosmos / US Dollar','A','#adb3ec'),coin('AAVE-USD','Aave / US Dollar','A','#b4a5f6'),coin('SHIB-USD','Shiba Inu / US Dollar','S','#f4b37a'),coin('NEAR-USD','NEAR / US Dollar','N','#baf7e0'),coin('OP-USD','Optimism / US Dollar','O','#f78f91'),coin('ARB-USD','Arbitrum / US Dollar','A','#8abcdc'),coin('SUI-USD','Sui / US Dollar','S','#73bff5'),coin('PEPE-USD','Pepe / US Dollar','P','#9de086'),
 other('XAU/USD','Gold / US Dollar','Commodities','Au','#f6c35e'),other('XAG/USD','Silver / US Dollar','Commodities','Ag','#cbd5e5'),other('WTI','WTI Crude Oil','Commodities','O','#bbceb1'),other('BRENT','Brent Crude Oil','Commodities','B','#d7a77b'),
 fx('USD/NGN','US Dollar / Nigerian Naira','₦','#9beab2'),fx('EUR/USD','Euro / US Dollar','€','#a5bafa'),fx('GBP/USD','British Pound / US Dollar','£','#b5a6f0'),fx('USD/JPY','US Dollar / Japanese Yen','¥','#f4b4a5'),fx('AUD/USD','Australian Dollar / US Dollar','A','#e3d0a3'),fx('USD/CAD','US Dollar / Canadian Dollar','C','#f2a7af'),fx('USD/CHF','US Dollar / Swiss Franc','F','#f3a7a8'),fx('NZD/USD','New Zealand Dollar / US Dollar','N','#c0bda4'),fx('EUR/JPY','Euro / Japanese Yen','E','#c5ccf4'),fx('GBP/JPY','British Pound / Japanese Yen','G','#d6aff2'),fx('USD/ZAR','US Dollar / South African Rand','R','#8dd8a5'),fx('USD/GHS','US Dollar / Ghanaian Cedi','G','#e4c16b'),
 ...[['AAPL','Apple Inc.','A'],['MSFT','Microsoft Corporation','M'],['NVDA','NVIDIA Corporation','N'],['TSLA','Tesla Inc.','T'],['AMZN','Amazon.com Inc.','A'],['META','Meta Platforms Inc.','M'],['GOOGL','Alphabet Inc.','G'],['NFLX','Netflix Inc.','N'],['JPM','JPMorgan Chase','J'],['AMD','Advanced Micro Devices','A'],['COIN','Coinbase Global','C'],['PLTR','Palantir Technologies','P']].map(([s,n,i])=>other(s,n,'Stocks',i,'#a7bfe8')),
 ...[['SPY','SPDR S&P 500 ETF'],['QQQ','Invesco QQQ Trust'],['DIA','SPDR Dow Jones ETF'],['GLD','SPDR Gold Shares'],['IWM','iShares Russell 2000 ETF']].map(([s,n])=>other(s,n,'Funds',s[0],'#c2b4f1')),
 ...[['SPX','S&P 500 Index'],['NDX','Nasdaq 100 Index'],['DJI','Dow Jones Industrial Average'],['VIX','Cboe Volatility Index'],['DXY','US Dollar Index']].map(([s,n])=>other(s,n,'Indices',s[0],'#97d5e1'))];
export const defaultWatch=['CB:BTC-USD','TD:XAG/USD','TD:USD/NGN','TD:XAU/USD'];
function timeoutSignal(signal,ms=15000){if(typeof AbortSignal.any==='function')return AbortSignal.any([AbortSignal.timeout(ms),...(signal?[signal]:[])]);return signal||AbortSignal.timeout(ms)}
async function get(url,signal){const r=await fetch(url,{mode:'cors',signal:timeoutSignal(signal),cache:'no-store'});if(!r.ok){const e=Error('Market provider returned '+r.status+'.');e.status=r.status;e.retryAfter=Number(r.headers?.get('Retry-After'))||0;throw e;}return r.json()}
function duration(interval){if(INTERVALS[interval])return INTERVALS[interval];let m=String(interval).match(/^(\d+)(m|h|D|W)$/);if(!m)return 0;const value=+m[1]*({m:60,h:3600,D:86400,W:604800}[m[2]]);return Number.isFinite(value)&&value>=60&&value<=2678400?value:0}
export {duration};
function coinBaseGranularity(sec){const allowed=[60,300,900,3600,21600,86400];return allowed.filter(x=>x<=sec&&sec%x===0).at(-1)||60}
// Exchange-derived weekly/monthly candles use calendar boundaries, not
// epoch-anchored 7-day/30-day approximations.
export function marketBucketStart(time,interval){
 const sec=duration(interval);if(interval==='1M'){const d=new Date(time*1000);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)/1000}
 if(String(interval).endsWith('W')){const monday=Date.UTC(1970,0,5)/1000;return monday+Math.floor((time-monday)/sec)*sec}
 return Math.floor(time/sec)*sec;
}
export function marketBucketEnd(time,interval){
 if(interval==='1M'){const d=new Date(time*1000);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)/1000}
 return marketBucketStart(time,interval)+duration(interval);
}
function aggregateMarket(rows,interval){
 const sec=duration(interval);if(interval!=='1M'&&!String(interval).endsWith('W'))return aggregate(rows,sec);
 const m=new Map();for(const b of normalize(rows)){const time=marketBucketStart(b.time,interval),a=m.get(time);if(a){a.high=Math.max(a.high,b.high);a.low=Math.min(a.low,b.low);a.close=b.close;a.volume+=b.volume}else m.set(time,{...b,time})}return [...m.values()];
}

// Public indicative OTC prices (not exchange-licensed or guaranteed tradable).
// https://biquote.io/docs/ · https://api.biquote.io/terms.html
const publicPairs=new Set(['XAUUSD','XAGUSD','USDNGN','EURUSD','GBPUSD','USDJPY','AUDUSD','USDCAD','USDCHF','NZDUSD','EURJPY','GBPJPY','USDZAR','USDGHS']);
export function publicMarketSymbol(asset){const symbol=String(asset?.query||asset?.symbol||'').replaceAll('/','').toUpperCase();return asset?.id==='TD:'+String(asset.symbol||'')&&(!asset.exchange||asset.exchange==='Twelve Data')&&publicPairs.has(symbol)?symbol:null}
const publicIntervals={'1m':60,'5m':300,'15m':900,'30m':1800,'1h':3600,'4h':14400,'1d':86400};
// A personal plan can allow Gold and EUR/USD while denying Silver. Keep
// those decisions by symbol and credential for this session only.
let fallbackCredential=null;const deniedMarkets=new Map();
export function clearProviderFallbacks(){fallbackCredential=null;deniedMarkets.clear()}
function denialFor(asset,key){
 if(!key)return null;
 if(fallbackCredential!==key){fallbackCredential=key;deniedMarkets.clear()}
 const denied=deniedMarkets.get(asset.id);if(denied&&denied.until>Date.now())return denied;
 if(denied)deniedMarkets.delete(asset.id);return null;
}
function providerAccessDenied(e){return [401,403].includes(e?.status)||/available starting with|upgrade (?:your|now|to)|subscription plan|not (?:authorized|entitled)|access denied|permission denied|invalid api.?key/i.test(e?.message||'')}
export function expectedFeedKind(asset,key){
 if(asset?.id?.startsWith('CB:'))return 'exchange';
 if(!asset?.id?.startsWith('TD:'))return null;
 if(publicMarketSymbol(asset)&&(!key||denialFor(asset,key)))return 'biquote';
 return key?'provider':null;
}
async function publicCandles(asset,interval,signal,{endTime=null}={}){
 const symbol=publicMarketSymbol(asset),sec=duration(interval);
 const base=Object.keys(publicIntervals).filter(k=>publicIntervals[k]<=sec&&sec%publicIntervals[k]===0).at(-1);
 if(!base)throw Error('This timeframe is not available on the public feed.');
 const q=new URLSearchParams({interval:base,limit:'1000'});
 if(Number.isFinite(endTime)&&endTime>0)q.set('to',new Date(endTime*1000).toISOString());
 const x=await get('https://biquote.io/api/'+symbol+'/ohlc?'+q,signal);
 if(x.symbol!==symbol||x.interval!==base||!Array.isArray(x.bars))throw Error('Unexpected public market response.');
 const rows=normalize(x.bars.map(b=>({time:Date.parse(b.openTime)/1000,open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume})));
 const clipped=Number.isFinite(endTime)?rows.filter(b=>b.time<=endTime):rows;const bars=publicIntervals[base]===sec?clipped:aggregateMarket(clipped,interval);
 if(!bars.length)throw Error('No historical candles available for this instrument and interval.');
 return {bars,source:'biquote · indicative OTC',kind:'biquote',interval};
}
export async function publicQuotes(assets,signal){
 const symbols=new Map(assets.map(a=>[publicMarketSymbol(a),a]).filter(([s])=>s));
 if(!symbols.size)return [];
 const q=new URLSearchParams();for(const symbol of symbols.keys())q.append('symbols',symbol);
 const res=await get('https://biquote.io/api/latest?'+q,signal);
 return [...symbols].flatMap(([symbol,a])=>{const x=res[symbol];if(!x||x.symbol!==symbol||!Number.isFinite(+x.mid)||+x.mid<=0)return [];const closed=x.stale===true||x.marketState!=='open';return [[a,{last:+x.mid,change:closed?NaN:+x.dayDiffPercent,open:NaN,high:+x.high,low:+x.low,volume:NaN,time:Date.parse(x.timestamp),source:'biquote · indicative OTC',marketState:x.marketState,stale:closed}]]});
}
export async function candleData(asset,interval,key,signal,{pages=2,endTime=null,historySize=1000,allowPublicFallback=true}={}){
 const sec=duration(interval);if(!sec)throw Error('Unsupported interval.');
 if(asset.id.startsWith('CB:')){
  const base=coinBaseGranularity(sec),maxPages=Math.max(1,Math.min(100,Math.trunc(pages)||1)),cap=maxPages*300;
  let result=[],end=Math.floor(Math.min(Number.isFinite(endTime)?endTime:Date.now()/1000,Date.now()/1000)/base)*base;
  // All older batches start at the requested timeframe's bucket boundary,
  // so custom intervals do not overwrite each other with partial OHLC bars.
  const lower=end-(cap-1)*base,bucket=marketBucketStart(lower,interval),first=bucket<lower?marketBucketEnd(bucket,interval):bucket;
  for(let j=0;j<maxPages&&end>=first;j++){
   if(signal?.aborted)throw new DOMException('Aborted','AbortError');
   const start=Math.max(first,end-base*299);
   const q=new URLSearchParams({granularity:base,start:new Date(start*1000).toISOString(),end:new Date(Math.min(end+base-1,Number.isFinite(endTime)?endTime:Date.now()/1000)*1000).toISOString()});
   const arr=await get('https://api.exchange.coinbase.com/products/'+encodeURIComponent(asset.product)+'/candles?'+q,signal);if(!Array.isArray(arr))throw Error('Unexpected Coinbase candle response.');
   // Coinbase may return bars preceding start; never let those create a
   // partial bucket or introduce rows outside the requested historical range.
   result.push(...arr.filter(x=>x[0]>=start&&x[0]<=end).map(x=>({time:x[0],low:x[1],high:x[2],open:x[3],close:x[4],volume:x[5]})));end=start-base;if(maxPages>2&&j+1<maxPages&&end>=first)await new Promise(resolve=>setTimeout(resolve,115));
  }
  return {bars:base===sec?normalize(result):aggregateMarket(result,interval),source:'Coinbase Exchange',kind:'exchange',interval};
 }
 if(asset.id.startsWith('TD:')){
  const canFallback=allowPublicFallback&&!Number.isFinite(endTime)&&!!publicMarketSymbol(asset),denial=canFallback?denialFor(asset,key):null;
  if(!key&&publicMarketSymbol(asset))return publicCandles(asset,interval,signal,{endTime});
  if(denial){const r=await publicCandles(asset,interval,signal,{endTime});return {...r,fallbackReason:denial.reason}}

  if(!key)throw Error('Connect your own authorized Twelve Data API key in Data connections to access this instrument.');
  const supported={'1m':'1min','5m':'5min','15m':'15min','30m':'30min','45m':'45min','1h':'1h','2h':'2h','4h':'4h','8h':'8h','1D':'1day','1W':'1week','1M':'1month'};
  const fallback=Object.keys(supported).filter(k=>duration(k)<=sec&&sec%duration(k)===0).sort((a,b)=>duration(b)-duration(a))[0];
  const gran=supported[interval]||supported[fallback];if(!gran)throw Error('This interval is not covered by the provider.');
  const query=new URLSearchParams({symbol:asset.query||asset.symbol,interval:gran,outputsize:String(Math.max(1,Math.min(5000,Math.trunc(historySize)||1000))),timezone:'UTC',apikey:key});if(asset.exchange&&asset.exchange!=='Twelve Data')query.set('exchange',asset.exchange);if(endTime&&Number.isFinite(endTime))query.set('end_date',new Date(endTime*1000).toISOString().replace('T',' ').slice(0,19));
  try{const r=await get('https://api.twelvedata.com/time_series?'+query,signal);
  if(r.status==='error'||!Array.isArray(r.values)){const e=Error(r.message?'Twelve Data: '+String(r.message).replaceAll(key,'[key]').slice(0,240):'Unable to retrieve this market.');e.status=Number(r.code)||0;throw e;}
  const namedBroker=String(asset.exchange||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(['OANDA','FOREXCOM','PEPPERSTONE','ICMARKETS','VANTAGE','EIGHTCAP','FXCM','EXNESS','DUKASCOPY'].includes(namedBroker)&&String(r.meta?.exchange||'').toUpperCase().replace(/[^A-Z0-9]/g,'')!==namedBroker)throw Error('Provider did not confirm the requested broker source.');
  let rows=r.values.map(b=>({time:Date.parse(b.datetime.replace(' ','T')+(b.datetime.length>10?'Z':'T00:00:00Z'))/1000,open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume}));
  const normalized=normalize(rows),earliest=normalized[0]?.time;const bars=supported[interval]?normalized:aggregateMarket(normalized,interval).filter(b=>b.time>=earliest);
  return {bars,source:'Twelve Data • '+(r.meta?.exchange||asset.category),kind:'provider',interval};
  }catch(e){
   if(!canFallback||signal?.aborted||!providerAccessDenied(e))throw e;
   const reason='Twelve Data access is restricted for this symbol; using biquote indicative OTC data.';
   deniedMarkets.set(asset.id,{reason,until:Date.now()+15*60000});
   const r=await publicCandles(asset,interval,signal,{endTime});return {...r,fallbackReason:reason};
  }
 }
 throw Error('No online data feed is configured for this asset.');
}
export function forwardWindowBars(asset,interval,key){
 const sec=duration(interval);if(!sec)return 0;
 if(asset.id.startsWith('CB:'))return Math.max(1,Math.min(1800,Math.floor(8*300/(sec/coinBaseGranularity(sec)))-2));
 if(asset.id.startsWith('TD:')&&key){
  const gran=[60,300,900,1800,2700,3600,7200,14400,28800,86400].filter(x=>x<=sec&&sec%x===0).at(-1)||60;
  return Math.max(1,Math.min(2000,Math.floor(5000/(sec/gran))-2));
 }
 return 0;
}
export async function coinQuote(asset,signal){const r=await get('https://api.exchange.coinbase.com/products/'+encodeURIComponent(asset.product)+'/stats',signal);const last=+r.last,open=+r.open;if(!Number.isFinite(last)||!Number.isFinite(open)||open<=0)throw Error('Quote unavailable');return {last,change:100*(last/open-1),open,high:+r.high,low:+r.low,volume:+r.volume,time:Date.now(),source:'Coinbase Exchange'}}
export async function getCoinbaseSymbols(signal){const r=await get('https://api.exchange.coinbase.com/products',signal);return r.filter(p=>p.status==='online'&&!p.trading_disabled&&['USD','USDC','EUR','GBP'].includes(p.quote_currency)).map(p=>coin(p.id,p.display_name||p.id,p.base_currency[0],'#99e3c1'))}
export async function searchProvider(query,key,signal){if(!key||query.trim().length<2)return [];const r=await get('https://api.twelvedata.com/symbol_search?'+new URLSearchParams({symbol:query,apikey:key,outputsize:'30'}),signal);return Array.isArray(r.data)?r.data.map(x=>({...other(x.symbol,x.instrument_name||x.symbol,(/foreign|currency/i.test(x.instrument_type)?'Forex':/etf|fund/i.test(x.instrument_type)?'Funds':/crypto/i.test(x.instrument_type)?'Crypto':/index/i.test(x.instrument_type)?'Indices':'Stocks'),x.symbol[0],'#b3c9f0',x.symbol),id:'TD:'+x.symbol+':'+(x.exchange||''),exchange:x.exchange||'Twelve Data'})):[]}
export function connectTrades(asset,onTrade,onState){if(!asset.id.startsWith('CB:'))return ()=>{};let socket,timer,closed=false,retries=0;function connect(){if(closed)return;socket=new WebSocket('wss://ws-feed.exchange.coinbase.com');socket.onopen=()=>{retries=0;socket.send(JSON.stringify({type:'subscribe',product_ids:[asset.product],channels:['ticker']}));onState('connected')};socket.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.type==='ticker'&&d.product_id===asset.product){const price=+d.price,time=Date.parse(d.time)/1000,size=+d.last_size;if(Number.isFinite(price)&&Number.isFinite(time))onTrade({price,time,size:Number.isFinite(size)?size:0,vol:+d.volume_24h})}}catch{}};socket.onerror=()=>onState('polling');socket.onclose=()=>{if(!closed){onState('polling');timer=setTimeout(connect,Math.min(30000,3000*2**retries++))}}}try{connect()}catch{onState('polling')}return ()=>{closed=true;clearTimeout(timer);try{socket?.close()}catch{}}}
