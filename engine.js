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
export function csvCadence(input,alreadyNormalized=false) {
 const bars=alreadyNormalized?input:normalize(input);
 if(bars.length<3)return {seconds:null,regular:false,gaps:false,label:'CSV raw (unknown cadence)'};
 const steps=bars.slice(1).map((b,i)=>b.time-bars[i].time);
 const seconds=steps.reduce((min,d)=>Math.min(min,d),Infinity);
 if(!Number.isSafeInteger(seconds)||seconds<=0||steps.some(d=>d%seconds!==0))
   return {seconds:null,regular:false,gaps:true,label:'CSV raw (irregular cadence)'};
 const regular=steps.every(d=>d===seconds);
 const units=[[604800,'W'],[86400,'D'],[3600,'h'],[60,'m'],[1,'s']];
 const [unit,suffix]=units.find(([u])=>seconds%u===0);
 return {seconds,regular,gaps:!regular,label:(seconds/unit)+suffix};
}
export function prepareImportedCandles(input,requestedSeconds=null,requestedLabel=null){
 const bars=normalize(input),cadence=csvCadence(bars,true);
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

// Workspace restore is staged, and neither browser storage key is changed in
// memory before both durable writes succeed. Web Storage writes are atomic per
// key, not across keys; restore previous raw values if the later write fails.
export function commitWorkspaceRestore(storage,nextState,nextImported){
 const entries=[['gozie-state-v1',JSON.stringify(nextState)],['gozie-imported-v1',JSON.stringify(nextImported)]];
 const original=new Map(),completed=[];
 try{for(const [key] of entries)original.set(key,storage.getItem(key))}
 catch{throw Error('Browser storage is unavailable. Your current workspace was not changed.')}
 try{
  for(const [key,value] of entries){storage.setItem(key,value);completed.push([key,value])}
 }catch{
  let rollbackUncertain=false;
  for(const [key,value] of completed.reverse()){
   try{
    // Never overwrite a concurrent tab's different value.
    if(storage.getItem(key)!==value){rollbackUncertain=true;continue}
    const prev=original.get(key);
    if(prev===null)storage.removeItem(key);else storage.setItem(key,prev)
   }catch{rollbackUncertain=true}
  }
  try{for(const [key] of entries)if(storage.getItem(key)!==original.get(key))rollbackUncertain=true}
  catch{rollbackUncertain=true}
  if(rollbackUncertain)throw Error('Restore failed and storage recovery could not be verified. Do not reload; export your current workspace backup first.')
  throw Error('Backup could not fit in browser storage. Your current workspace was preserved.')
 }
}

// Screen-space virtual handles retain their underlying time/price axis identity.
// The two stored corners can be in either order (upward or downward rectangles).
export function boxHandles(a,b){
 if(!a||!b)return [];
 const x0=a.x,x1=b.x,y0=a.y,y1=b.y,mx=(x0+x1)/2,my=(y0+y1)/2;
 return [
  {x:x0,y:y0,xIndex:0,yIndex:0},{x:x1,y:y0,xIndex:1,yIndex:0},
  {x:x1,y:y1,xIndex:1,yIndex:1},{x:x0,y:y1,xIndex:0,yIndex:1},
  {x:mx,y:y0,xIndex:null,yIndex:0,square:true},{x:x1,y:my,xIndex:1,yIndex:null,square:true},
  {x:mx,y:y1,xIndex:null,yIndex:1,square:true},{x:x0,y:my,xIndex:0,yIndex:null,square:true}
 ];
}
export function resizeBox(points,handle,anchor){
 const out=points.map(p=>({...p}));
 if(handle.xIndex!==null)out[handle.xIndex].time=anchor.time;
 if(handle.yIndex!==null)out[handle.yIndex].price=anchor.price;
 return out;
}
export function closestHandle(handles,point,tolerance=16){
 return handles.reduce((best,h,i)=>{if(!h)return best;const distance=Math.hypot(h.x-point.x,h.y-point.y);return distance<=tolerance&&(!best||distance<best.distance)?{...h,index:h.index??i,distance}:best},null);
}
// Index by actual candle timestamps without scanning all candles per point.
// Between existing candles, preserve the exact relative time when changing
// timeframes, and extrapolate only outside the loaded history.
export function logicalAtTime(bars,time,interval){
 if(!bars.length||!Number.isFinite(time))return null;
 const n=bars.length,step=Math.max(1,interval||1);
 if(time<=bars[0].time)return (time-bars[0].time)/step;
 if(time>=bars[n-1].time)return n-1+(time-bars[n-1].time)/step;
 let lo=0,hi=n-1;while(hi-lo>1){const mid=(hi+lo)>>1;if(bars[mid].time<=time)lo=mid;else hi=mid}
 if(bars[lo].time===time)return lo;
 const span=bars[hi].time-bars[lo].time;
 return lo+(time-bars[lo].time)/span;
}
export function timeAtLogical(bars,logical,interval,snap=true){
 if(!bars.length||!Number.isFinite(logical))return null;
 const n=bars.length,step=Math.max(1,interval||1),i=snap?Math.round(logical):logical;
 if(i<=0)return Math.round(bars[0].time+i*step);
 if(i>=n-1)return Math.round(bars[n-1].time+(i-n+1)*step);
 const a=Math.floor(i),f=i-a;return Math.round(bars[a].time+(bars[a+1].time-bars[a].time)*f);
}
// Independent entry, target, stop and duration anchors. A position may
// extend to either side of its entry anchor. At a crossing, clamp to one tick
// or one bar rather than jumping back to the original position.
export const positionMinInterval=interval=>Number.isFinite(interval)?Math.max(1,interval):1;
export function validPositionDuration(points,interval){
 const entry=points?.[0],end=points?.[3];
 return !!entry&&!!end&&Number.isFinite(entry.time)&&Number.isFinite(end.time)&&Math.abs(end.time-entry.time)>=positionMinInterval(interval);
}
export function roundPriceTick(price,tick=.01){
 if(!Number.isFinite(price)||!Number.isFinite(tick)||tick<=0)return price;
 return Number((Math.round(price/tick)*tick).toPrecision(15));
}
export function resizePosition(points,index,anchor,isLong,minInterval=1,tick=.01){
 const out=points.map(p=>({...p})),[entry,target,stop,end]=out,sign=isLong?1:-1;
 if(!end)return out;
 const duration=(value,fixed,previous)=>!Number.isFinite(value)?previous:Math.abs(value-fixed)>=positionMinInterval(minInterval)?value:fixed+(Math.sign(value-fixed)||Math.sign(previous-fixed)||1)*positionMinInterval(minInterval);
 const step=Number.isFinite(tick)&&tick>0?tick:.01,price=roundPriceTick(anchor.price,step),relative=(base,s)=>Number((base+s*step).toPrecision(15));
 if(index===0){
  if(anchor.time!==entry.time)entry.time=duration(anchor.time,end.time,entry.time);
  if(Number.isFinite(price)&&anchor.price!==entry.price){
   const lo=relative(Math.min(target.price,stop.price),1),hi=relative(Math.max(target.price,stop.price),-1);
   if(lo<=hi)entry.price=Math.max(lo,Math.min(hi,price));
  }
  target.time=stop.time=entry.time;end.price=entry.price;
 }else if(index===1&&Number.isFinite(price)&&anchor.price!==target.price){target.price=sign>0?Math.max(relative(entry.price,1),price):Math.min(relative(entry.price,-1),price)}
 else if(index===2&&Number.isFinite(price)&&anchor.price!==stop.price){stop.price=sign>0?Math.min(relative(entry.price,-1),price):Math.max(relative(entry.price,1),price)}
 else if(index===3&&anchor.time!==end.time)end.time=duration(anchor.time,entry.time,end.time);
 return out;
}
// When tick-sized zones overlap on a phone, choose the outward price handle
// from the first drag direction; otherwise retain the nearest visible handle.
export function positionTouchHandle(handles,point,delta,isLong,radius=18){
 const candidates=handles.filter(h=>Math.hypot(h.x-point.x,h.y-point.y)<=radius);
 const nearest=closestHandle(candidates,point,radius);
 if(!nearest||!delta)return nearest;
 const coincident=candidates.filter(h=>Math.hypot(h.x-nearest.x,h.y-nearest.y)<9);
 if(coincident.length<2)return nearest;
 if(Math.abs(delta.x)>Math.abs(delta.y)*1.2){
  return coincident.find(h=>h.index===3&&Math.abs(h.x-point.x)<=Math.abs(nearest.x-point.x)+2)||coincident.find(h=>h.index===0)||nearest;
 }
 const outward=delta.y<0?(isLong?1:2):(isLong?2:1);
 return coincident.find(h=>h.index===outward)||coincident.find(h=>h.index===0)||nearest;
}
export function positionDrawingStats(d,bars=[]){
 const [entry,target,stop,end]=d.points||[];if(!entry||!target||!stop)return null;
 const sign=d.type==='short'?-1:1,reward=(target.price-entry.price)*sign,risk=(entry.price-stop.price)*sign,account=Math.max(0,Number(d.account??1000)),lot=Math.max(1e-12,Number(d.lotSize??1)),leverage=Math.max(1,Number(d.leverage??10000)),budget=Math.max(0,Math.min(account,d.riskMode==='cash'?Number(d.riskAmount??d.riskPct??25):account*Number(d.riskPct??25)/100));
 const qty=risk>0&&entry.price>0?Math.min(budget/(risk*lot),account*leverage/(entry.price*lot)):0,riskCash=qty*risk*lot;
 const start=Math.min(entry.time,end?.time??entry.time),finish=end?Math.max(entry.time,end.time):Infinity;
 let last=null,enteredAt=null,closedAt=null,closedPnL=null;
 let lo=0,hi=bars.length;while(lo<hi){const mid=(lo+hi)>>1;if(bars[mid].time<start)lo=mid+1;else hi=mid;}
 for(let i=lo;i<bars.length;i++){const b=bars[i];
  if(b.time>finish)break;
  last=b;
  if(!Number.isFinite(b.high)||!Number.isFinite(b.low))continue;
  if(enteredAt===null&&b.low<=entry.price&&b.high>=entry.price)enteredAt=b.time;
  if(enteredAt===null||closedAt!==null)continue;
  const stopHit=sign>0?b.low<=stop.price:b.high>=stop.price,targetHit=sign>0?b.high>=target.price:b.low<=target.price;
  // OHLC cannot reveal the sequence inside a candle. Stop has priority if
  // both levels are touched, a conservative visualization rather than fills.
  if(stopHit||targetHit){closedAt=b.time;closedPnL=stopHit?-risk:reward;break}
 }
 if(!last&&bars.length&&start>bars.at(-1).time)last=bars.at(-1);
 return{reward,risk,ratio:risk>0?reward/risk:null,qty,account,riskCash,targetAmount:account+qty*reward*lot,stopAmount:account-riskCash,openPnL:closedAt===null&&last?(last.close-entry.price)*sign:null,closedPnL,enteredAt,closedAt};
}

// The last candle in the loaded/revealed series is independent of the
// rightmost candle intersecting the horizontal viewport.
export function visibleCandleIndex(bars,timeRange,logicalRange){
 if(!bars?.length)return -1;
 if(Number.isFinite(timeRange?.to)&&Number.isFinite(timeRange?.from)){
  let lo=0,hi=bars.length;while(lo<hi){const m=(lo+hi)>>1;if(bars[m].time<=timeRange.to)lo=m+1;else hi=m}
  const i=lo-1;return i>=0&&bars[i].time>=timeRange.from?i:-1;
 }
 if(!Number.isFinite(logicalRange?.to)||!Number.isFinite(logicalRange?.from))return -1;
 const i=Math.min(bars.length-1,Math.floor(logicalRange.to+.5));return i>=0&&i>=Math.ceil(logicalRange.from-.5)?i:-1;
}
// Place a market marker near its real vertical coordinate, retaining the
// current-price label at priority. Offscreen values are pinned with direction
// rather than misrepresented as a horizontal line inside the pane.
export function placePriceMarker(y,paneHeight,used=[],height=21,gap=3){
 if(!Number.isFinite(y)||!Number.isFinite(paneHeight)||paneHeight<height+2)return null;
 const half=height/2,min=half+1,max=paneHeight-half-1,desired=Math.min(max,Math.max(min,y)),step=height+gap;
 const fits=v=>v>=min&&v<=max&&used.every(o=>Math.abs(o-v)>=step-0.01);
 let pos=desired;
 if(!fits(pos)){
  const candidates=[min,max,...used.flatMap(o=>[o-step,o+step])].filter(fits).sort((a,b)=>Math.abs(a-desired)-Math.abs(b-desired));
  if(candidates.length)pos=candidates[0];else return null;
 }
 return {y:pos,offscreen:y<0?'up':y>paneHeight?'down':null,lineY:y>=0&&y<=paneHeight?y:null};
}
