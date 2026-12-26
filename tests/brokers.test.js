import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {BROKER_PAIRS,LIVE_BROKERS,brokerAssetId,brokerWidgetURL,exnessDailyPath,listArchiveDays,zipCSVEntry,readExnessDay,parseBrokerOHLC} from '../brokers.js';
import {publicMarketSymbol,candleData,publicQuotes,expectedFeedKind,clearProviderFallbacks} from '../market.js';
function zip(name,text){
 const filename=Buffer.from(name),raw=Buffer.from(text),compressed=deflateRawSync(raw),head=Buffer.alloc(30),cd=Buffer.alloc(46),end=Buffer.alloc(22);
 head.writeUInt32LE(0x04034b50);head.writeUInt16LE(8,8);head.writeUInt32LE(compressed.length,18);head.writeUInt32LE(raw.length,22);head.writeUInt16LE(filename.length,26);
 cd.writeUInt32LE(0x02014b50);cd.writeUInt16LE(8,10);cd.writeUInt32LE(compressed.length,20);cd.writeUInt32LE(raw.length,24);cd.writeUInt16LE(filename.length,28);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(cd.length+filename.length,12);end.writeUInt32LE(head.length+filename.length+compressed.length,16);
 const b=Buffer.concat([head,filename,compressed,cd,filename,end]);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)
}
test('six distinct named broker chart URLs use only the isolated official embed endpoint',()=>{
 assert.equal(LIVE_BROKERS.length,6);assert.ok(BROKER_PAIRS.length>=25);
 for(const [broker] of LIVE_BROKERS){
  const u=new URL(brokerWidgetURL(broker,'XAUUSD','4h','light'));assert.equal(u.origin,'https://www.tradingview-widget.com');const c=JSON.parse(decodeURIComponent(u.hash.slice(1)));
  assert.equal(c.symbol,broker+':XAUUSD');assert.equal(c.interval,'240');assert.equal(c.theme,'light');assert.equal(c.allow_symbol_change,false);assert.equal(u.searchParams.get('locale'),'en');
 }
 assert.throws(()=>brokerWidgetURL('unknown','XAUUSD','1m','light'));
 assert.notEqual(brokerAssetId('OANDA','XAUUSD'),brokerAssetId('EXNESS','XAUUSD'));
});
test('Exness archive daily list is validated and tick prices aggregate real bid OHLC without gap filling',async()=>{
 assert.deepEqual(listArchiveDays([{name:'23',type:'directory'},{name:'bad',type:'directory'},{name:'31',type:'directory'},{name:'30',type:'file'},{name:'01',type:'directory'}],2026,'11'),['2026-11-23','2026-11-01']);
 assert.match(exnessDailyPath('XAUUSD','2026-12-23'),/\/2026\/12\/23\/Exness_XAUUSD_2026_12_23.zip$/);
 assert.throws(()=>exnessDailyPath('XAUUSD','2026-02-31'));
 const lines=['"Exness","Symbol","Timestamp","Bid","Ask"','"exness","XAUUSD","2026-12-23 00:00:45.150Z",101,105','"exness","XAUUSD","2026-12-23 00:00:00.100Z",100,104','"exness","XAUUSD","2026-12-23 00:00:20.000Z",99,104','"exness","XAUUSD","2026-12-23 00:02:01.000Z",102,104'];
 const file=zip('Exness_XAUUSD_2026_12_23.csv',lines.join('\n'));const bars=await readExnessDay(file,'XAUUSD','2026-12-23');
 assert.deepEqual(bars.map(({open,high,low,close,volume})=>({open,high,low,close,volume})),[{open:100,high:101,low:99,close:101,volume:0},{open:102,high:102,low:102,close:102,volume:0}]);assert.equal(bars[1].time-bars[0].time,120);
 assert.throws(()=>zipCSVEntry(file,'wrong.csv'));
 await assert.rejects(()=>readExnessDay(zip('Exness_XAUUSD_2026_12_23.csv',lines.join('\n').replace('"XAUUSD"','"EURUSD"')),'XAUUSD','2026-12-23'),/Unexpected symbol/);
});
test('MT5 and FXCM imports retain timestamp and bid prices; local UTC offset is explicit',()=>{
 const m=parseBrokerOHLC('<DATE>\t<TIME>\t<OPEN>\t<HIGH>\t<LOW>\t<CLOSE>\t<TICKVOL>\n2026.12.21\t23:57:00\t100\t104\t99\t101\t500\n2026.12.22\t00:01:00\t101\t105\t100\t104\t800',2);
 assert.equal(new Date(m.bars[0].time*1000).toISOString(),'2026-12-21T21:57:00.000Z');assert.equal(m.bars[1].time-m.bars[0].time,240);assert.equal(m.bars[0].volume,0);
 const f=parseBrokerOHLC('DateTime,BidOpen,BidHigh,BidLow,BidClose,AskOpen,AskHigh,AskLow,AskClose\n07/16/2017 21:02:00.000,1.1,1.2,1.0,1.15,1.2,1.3,1.1,1.2\n07/16/2017 21:03:00.000,1.15,1.3,1.1,1.2,1.3,1.4,1.2,1.3',6);
 assert.equal(f.basis,'Bid OHLC');assert.equal(f.bars[0].close,1.15);assert.equal(new Date(f.bars[0].time*1000).toISOString(),'2017-07-16T21:02:00.000Z');
});
test('named broker provider IDs never receive generic OTC fallbacks or late generic quotes',async()=>{
 const generic={id:'TD:XAU/USD',symbol:'XAU/USD',query:'XAU/USD',exchange:'Twelve Data'};
 const named={...generic,id:'TD:XAU/USD:OANDA',exchange:'OANDA'};
 assert.equal(publicMarketSymbol(generic),'XAUUSD');assert.equal(publicMarketSymbol(named),null);assert.equal(expectedFeedKind(named,''),null);
 const original=globalThis.fetch,requests=[];clearProviderFallbacks();
 try{
  globalThis.fetch=async url=>{requests.push(String(url));if(String(url).includes('twelvedata'))return new Response(JSON.stringify({status:'error',code:403,message:'not entitled'}));return new Response(JSON.stringify({XAUUSD:{symbol:'XAUUSD',mid:999,timestamp:'2026-12-23T10:00:00Z'}}))};
  await assert.rejects(()=>candleData(named,'1h','test-key'),/not entitled/);
  assert.equal(requests.length,1);assert.match(requests[0],/exchange=OANDA/);
  const results=await publicQuotes([generic,named]);assert.equal(results.length,1);assert.equal(results[0][0].id,generic.id);
 }finally{globalThis.fetch=original;clearProviderFallbacks()}
});
test('a successful response that does not identify the named broker is rejected',async()=>{
 const a={id:'TD:XAU/USD:OANDA',symbol:'XAU/USD',query:'XAU/USD',exchange:'OANDA'},old=globalThis.fetch;
 try{
  globalThis.fetch=async()=>new Response(JSON.stringify({meta:{exchange:'Forex'},values:[{datetime:'2026-12-23 00:00:00',open:'100',high:'102',low:'99',close:'101'}]}));
  await assert.rejects(()=>candleData(a,'1h','test'),/did not confirm the requested broker source/);
 }finally{globalThis.fetch=old}
});

test('symbol search directly lists independent verified broker rows for exact, partial and named queries',async()=>{
 const {brokerSearchResults}=await import('../brokers.js');
 for(const query of ['XAUUSD','XAU/USD','xau','gold','Gold / US Dollar']){
  const rows=brokerSearchResults(query),gold=rows.filter(x=>x.pair==='XAUUSD');
  assert.equal(gold.filter(x=>x.kind==='hosted').length,6,query);
  assert.equal(gold.filter(x=>x.kind==='archive').length,1,query);
  assert.equal(new Set(gold.map(x=>x.id)).size,7);
 }
 const o=brokerSearchResults('OANDA:XAUUSD');assert.deepEqual(o.map(r=>r.id),['VIEW:OANDA:XAUUSD']);
 assert.deepEqual(brokerSearchResults('Gold FOREX.com').map(r=>r.id),['VIEW:FOREXCOM:XAUUSD']);
 assert.equal(brokerSearchResults('EUR/USD').filter(r=>r.kind==='hosted').length,6);
 assert.equal(brokerSearchResults('XAGUSD').filter(r=>r.kind==='hosted').length,6);
 assert.equal(brokerSearchResults('GBPJPY').filter(r=>r.kind==='hosted').length,0);
 assert.equal(brokerSearchResults('XAUUSD','Crypto').length,0);
 assert.equal(brokerSearchResults('XAUUSD','Imported').length,1);
 assert.equal(brokerSearchResults('BTCUSD').length,0);
 assert.equal(brokerSearchResults('noSuchSymbolABC').length,0);
});
