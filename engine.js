export const finite=v=>Number.isFinite(+v);
export function normalize(rows){const m=new Map();for(const r of rows){const b={time:Number(r.time),open:Number(r.open),high:Number(r.high),low:Number(r.low),close:Number(r.close),volume:Number(r.volume||0)};if(Object.values(b).every(Number.isFinite)&&b.time>0&&b.high>=Math.max(b.open,b.close,b.low)&&b.low<=Math.min(b.open,b.close,b.high))m.set(Math.trunc(b.time),b)}return [...m.values()].sort((a,b)=>a.time-b.time)}
export function aggregate(bars,sec){const m=new Map();for(const b of normalize(bars)){const t=Math.floor(b.time/sec)*sec;const a=m.get(t);if(a){a.high=Math.max(a.high,b.high);a.low=Math.min(a.low,b.low);a.close=b.close;a.volume+=b.volume}else m.set(t,{...b,time:t})}return [...m.values()]}
export function sma(values,n){let sum=0;return values.map((v,i)=>{sum+=v;if(i>=n)sum-=values[i-n];return i>=n-1?sum/n:null})}
export function ema(values,n){const seed=sma(values,n);let last;return values.map((v,i)=>{if(i<n-1)return null;last=last===undefined?seed[i]:last+(v-last)*2/(n+1);return last})}
export function rsi(values,n=14){let gain=0,loss=0;return values.map((v,i)=>{if(i===0)return null;const d=v-values[i-1];if(i<=n){gain+=Math.max(0,d);loss+=Math.max(0,-d);if(i<n)return null;gain/=n;loss/=n}else{gain=(gain*(n-1)+Math.max(0,d))/n;loss=(loss*(n-1)+Math.max(0,-d))/n}return loss===0?(gain===0?50:100):100-100/(1+gain/loss)})}
export function bands(values,n=20,k=2){const ma=sma(values,n);return ma.map((m,i)=>{if(m===null)return null;const s=Math.sqrt(values.slice(i-n+1,i+1).reduce((a,v)=>a+(v-m)**2,0)/n);return {mid:m,high:m+k*s,low:m-k*s}})}
export function atr(bars,n=14){const tr=bars.map((b,i)=>i?Math.max(b.high-b.low,Math.abs(b.high-bars[i-1].close),Math.abs(b.low-bars[i-1].close)):b.high-b.low);let last;const seed=sma(tr,n);return tr.map((v,i)=>i<n-1?null:(last=last===undefined?seed[i]:(last*(n-1)+v)/n))}
export function macd(values,fast=12,slow=26,signal=9){const a=ema(values,fast),b=ema(values,slow);const line=a.map((v,i)=>v===null||b[i]===null?null:v-b[i]);const start=line.findIndex(v=>v!==null);if(start<0)return {line,signal:line.slice(),hist:line.slice()};const s=Array(start).fill(null).concat(ema(line.slice(start),signal));return {line,signal:s,hist:line.map((v,i)=>v===null||s[i]===null?null:v-s[i])}}
export function vwap(bars){let volume=0,pv=0,day=null;return bars.map(b=>{const d=Math.floor(b.time/86400);if(day!==d){day=d;volume=0;pv=0}volume+=b.volume;pv+=(b.high+b.low+b.close)/3*b.volume;return volume?pv/volume:null})}
export function stochastic(bars,n=14){return bars.map((b,i)=>{if(i<n-1)return null;const w=bars.slice(i-n+1,i+1);const h=Math.max(...w.map(x=>x.high)),l=Math.min(...w.map(x=>x.low));return h===l?50:100*(b.close-l)/(h-l)})}
export function heikin(bars){let prev;return bars.map(b=>{let c=(b.open+b.high+b.low+b.close)/4,o=prev?(prev.open+prev.close)/2:(b.open+b.close)/2;return prev={...b,open:o,close:c,high:Math.max(b.high,o,c),low:Math.min(b.low,o,c)}})}
export function wma(values,n){const div=n*(n+1)/2;return values.map((v,i)=>i<n-1?null:values.slice(i-n+1,i+1).reduce((sum,x,j)=>sum+x*(j+1),0)/div)}
export function roc(values,n=12){return values.map((v,i)=>i<n||values[i-n]===0?null:100*(v/values[i-n]-1))}
export function donchian(bars,n=20){return bars.map((b,i)=>{if(i<n-1)return null;const w=bars.slice(i-n+1,i+1);const high=Math.max(...w.map(x=>x.high)),low=Math.min(...w.map(x=>x.low));return {high,low,mid:(high+low)/2}})}
export function rocMomentum(values,n=10){return values.map((v,i)=>i<n?null:v-values[i-n])}
export function backtest(input,{strategy='ema',fast=9,slow=21,capital=10000,risk=100,fee=0.1,slippage=0,stop=0,take=0,start=0,end=Infinity,closeEnd=true}={}){
 const bars=normalize(input),v=bars.map(b=>b.close);fast=+fast;slow=+slow;capital=+capital;risk=+risk;fee=+fee/100;slippage=+slippage/100;stop=+stop/100;take=+take/100;if(!['ema','sma','rsi'].includes(strategy)||![fast,slow,capital,risk,fee,slippage,stop,take].every(Number.isFinite)||!Number.isInteger(fast)||!Number.isInteger(slow)||fast<2||slow<=fast||capital<=0||risk<=0||risk>100||fee<0||fee>=1||slippage<0||slippage>=1||stop<0||stop>=1||take<0)throw Error('Check strategy parameters. Fast must be smaller than slow; costs and percentages must be valid.');
 if(bars.length<slow+3)throw Error('Not enough historical bars for the selected strategy.');
 const a=strategy==='sma'?sma(v,fast):ema(v,fast),b=strategy==='sma'?sma(v,slow):ema(v,slow),rs=rsi(v,fast);
 let cash=capital,pos=null,pending=null,peak=capital,maxDD=0,curve=[],trades=[],exposure=0;
 const sell=(price,bar,reason)=>{const fill=price*(1-slippage);const proceeds=pos.qty*fill*(1-fee);const pnl=proceeds-pos.cost;cash+=proceeds;trades.push({entryTime:pos.time,exitTime:bar.time,entry:pos.price,exit:fill,quantity:pos.qty,pnl,returnPct:pnl/pos.cost*100,reason});pos=null};
 let last=null;
 for(let i=1;i<bars.length;i++){const bar=bars[i];if(bar.time<start||bar.time>end)continue;last=bar;
 if(pending==='BUY'&&!pos&&bar.open>0){const budget=cash*risk/100,price=bar.open*(1+slippage),qty=budget/(price*(1+fee));cash-=budget;pos={qty,price,cost:budget,time:bar.time}}
 if(pending==='SELL'&&pos)sell(bar.open,bar,'Signal');pending=null;
 if(pos){exposure++;const s=stop?pos.price*(1-stop):null,t=take?pos.price*(1+take):null;if(s&&bar.low<=s)sell(Math.min(bar.open,s),bar,'Stop');else if(t&&bar.high>=t)sell(Math.max(bar.open,t),bar,'Target')}
 let eq=cash+(pos?pos.qty*bar.close*(1-fee):0);peak=Math.max(peak,eq);maxDD=Math.max(maxDD,100*(peak-eq)/peak);curve.push({time:bar.time,value:eq});
 let enter=false,exit=false;if(strategy==='rsi'){enter=rs[i-1]!==null&&rs[i]!==null&&rs[i-1]<30&&rs[i]>=30;exit=rs[i-1]!==null&&rs[i]!==null&&rs[i-1]>70&&rs[i]<=70}else if([a[i-1],a[i],b[i-1],b[i]].every(x=>x!==null)){enter=a[i-1]<=b[i-1]&&a[i]>b[i];exit=a[i-1]>=b[i-1]&&a[i]<b[i]}
 if(!pos&&enter)pending='BUY';if(pos&&exit)pending='SELL';
 }
 if(!last)throw Error('No candles in the chosen test date range.');if(pos&&closeEnd){sell(last.close,last,'End of data');curve[curve.length-1].value=cash}
 const final=cash+(pos?pos.qty*last.close*(1-fee):0),wins=trades.filter(t=>t.pnl>0),losses=trades.filter(t=>t.pnl<0),grossProfit=wins.reduce((s,t)=>s+t.pnl,0),grossLoss=-losses.reduce((s,t)=>s+t.pnl,0);
 maxDD=Math.max(maxDD,100*(peak-final)/peak);return {capital,final,net:final-capital,returnPct:100*(final/capital-1),maxDD,winRate:trades.length?100*wins.length/trades.length:0,profitFactor:grossLoss?grossProfit/grossLoss:grossProfit?Infinity:0,trades,curve,exposure:curve.length?100*exposure/curve.length:0,openPosition:!!pos};
}
export function csvBars(text){const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);const split=s=>s.split(',').map(x=>x.trim().replace(/^"|"$/g,''));const h=split(lines[0]).map(x=>x.toLowerCase());const idx=h.indexOf('time')>=0?h.indexOf('time'):h.indexOf('date')>=0?h.indexOf('date'):h.indexOf('timestamp');if(idx<0||!['open','high','low','close'].every(x=>h.includes(x)))throw Error('CSV needs time/date, open, high, low, close, and optional volume.');return normalize(lines.slice(1).map(line=>{const c=split(line),raw=c[idx];let time=/^\d+(\.\d+)?$/.test(raw)?Number(raw):Date.parse(raw)/1000;if(time>1e12)time/=1000;const result={time};for(const key of ['open','high','low','close','volume'])result[key]=c[h.indexOf(key)]||0;return result}))}

// CSV timestamps denote candle opens. Infer only an observed, consistent grid;
// gaps are allowed, but never fabricate bars or label finer data as available.
export function csvCadence(input) {
 const bars=normalize(input);
 if(bars.length<3)return {seconds:null,regular:false,gaps:false,label:'CSV raw (unknown cadence)'};
 const steps=bars.slice(1).map((b,i)=>b.time-bars[i].time);
 const seconds=Math.min(...steps);
 if(!Number.isSafeInteger(seconds)||seconds<=0||steps.some(d=>d%seconds!==0))
   return {seconds:null,regular:false,gaps:true,label:'CSV raw (irregular cadence)'};
 const regular=steps.every(d=>d===seconds);
 const units=[[604800,'W'],[86400,'D'],[3600,'h'],[60,'m'],[1,'s']];
 const [unit,suffix]=units.find(([u])=>seconds%u===0);
 return {seconds,regular,gaps:!regular,label:(seconds/unit)+suffix};
}
export function prepareImportedCandles(input,requestedSeconds=null,requestedLabel=null){
 const bars=normalize(input),cadence=csvCadence(bars);
 const raw=(reason='')=>({bars,seconds:cadence.seconds,label:cadence.label,cadence,reason,raw:true});
 if(!requestedSeconds)return raw();
 if(!cadence.seconds)return raw('The CSV has no reliably inferred candle interval. Showing original bars with their actual timestamps.');
 if(requestedSeconds===cadence.seconds)return {...raw(),label:requestedLabel||cadence.label};
 if(requestedSeconds<cadence.seconds||requestedSeconds%cadence.seconds!==0)
   return raw('This interval cannot be derived from the imported source bars. Showing the original '+cadence.label+' candles.');
 if(bars.some(b=>b.time%cadence.seconds!==0))
   return raw('The source candles are not aligned to the UTC grid required for safe aggregation. Showing the original candles.');
 const n=requestedSeconds/cadence.seconds;if(!Number.isSafeInteger(n)||n<2)
   return raw('Invalid aggregation interval. Showing original candles.');
 const buckets=new Map();
 for(const b of bars){const key=Math.floor(b.time/requestedSeconds)*requestedSeconds;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(b)}
 const complete=[];
 for(const [start,group] of buckets){
  // A partial or gapped bucket is not a complete candle. Do not carry it silently.
  if(group.length!==n||group.some((bar,i)=>bar.time!==start+i*cadence.seconds))continue;
  complete.push({time:start,open:group[0].open,high:Math.max(...group.map(b=>b.high)),low:Math.min(...group.map(b=>b.low)),close:group.at(-1).close,volume:group.reduce((sum,b)=>sum+b.volume,0)});
 }
 if(!complete.length)return raw('There are no complete aligned '+(requestedLabel||requestedSeconds+'s')+' candles. Showing original candles.');
 return {bars:complete,seconds:requestedSeconds,label:requestedLabel||requestedSeconds+'s',cadence,raw:false,reason:complete.length<buckets.size?'Skipped '+(buckets.size-complete.length)+' incomplete or gapped aggregate bucket(s).':''};
}

// Visibility and progression helpers used by the manual replay chart.
// The current cutoff is the only data boundary. No later bars are returned.
export function replayVisible(bars,index){if(!Number.isInteger(index)||index<0)return [];return bars.slice(0,Math.min(bars.length,index+1))}
export function replayForward(index,stride,last){if(!Number.isInteger(index)||!Number.isInteger(stride)||stride<1||!Number.isInteger(last)||index<0||last<index)return index;return Math.min(last,index+stride)}
export function replayIndexAtTime(bars,time,interval=0){if(!Number.isFinite(time)||!Number.isFinite(interval)||interval<0)return -1;return bars.findLastIndex(b=>b.time+interval<=time)}

// Pure helpers for the continuous, wrapping picker and precise chart interactions.
export function loopIndex(index,length){if(!Number.isFinite(index)||length<1)return 0;return ((Math.trunc(index)%length)+length)%length}
export function settleIndex(position,velocity){const projection=Math.max(-6,Math.min(6,Number.isFinite(velocity)?velocity*140:0));return Math.round(position+projection)}
export function nearestLoopIndex(position,itemIndex,length){return Math.round((position-itemIndex)/Math.max(1,length))*Math.max(1,length)+itemIndex}
