const M=60, Q=900;
const unavailable = reason=>({state:'UNAVAILABLE',reason});
function normalize(payload,step){
 if(payload?.data?.pair!=='XRP/USD'||!Array.isArray(payload?.data?.ohlc))return null;
 const result=new Map();
 for(const row of payload.data.ohlc){
  if(!row) return null;
  const at=Number(row.timestamp),lo=Number(row.low),hi=Number(row.high),c=Number(row.close);
  if(!Number.isSafeInteger(at)||at<=0||at%step||result.has(at)||
     ![lo,hi,c].every(x=>Number.isFinite(x)&&x>0)||c<lo||c>hi)return null;
  result.set(at,{at,lo,hi,c});
 }
 return result;
}
export function checkRange(fifteen,one,asOf){
 if(!Number.isSafeInteger(asOf)||asOf<Q*2)return unavailable('Invalid observation time.');
 const round=Math.floor(asOf/Q)*Q, asOfMinute=Math.floor(asOf/M)*M;
 const prior=normalize(fifteen,Q)?.get(round-Q);
 if(!prior||prior.hi<=prior.lo)return unavailable('The exact prior 15-minute candle was not available.');
 const rows=normalize(one,M);
 if(!rows)return unavailable('The one-minute candle data could not be validated.');
 const range={prior,round,asOf};
 if(asOfMinute===round)return {state:'WAITING',...range};
 let pending=null, latest=null, last=null;
 for(let at=round;at<asOfMinute;at+=M){
  const row=rows.get(at);if(!row)return unavailable('One or more closed minutes are missing. Try again.');
  last=row;
  const lower=row.lo<prior.lo, upper=row.hi>prior.hi, inside=row.c>prior.lo&&row.c<prior.hi;
  if(lower&&upper){pending=null;latest={state:'AMBIGUOUS',at:at+M};continue;}
  if(lower)pending='UP';
  if(upper)pending='DOWN';
  if(inside&&pending){
   latest={state:pending,at:at+M};pending=null;
  }
 }
 if(last.c<prior.lo||last.c>prior.hi)return {state:'OUTSIDE',...range,at:last.at+M};
 return {...range,state:'NONE',...(latest??{})};
}
export function rangeSummary(x){
 const labels={UP:'UP WATCH · prior low reclaimed',DOWN:'DOWN WATCH · prior high rejected',OUTSIDE:'Outside the prior range · no reclaim',NONE:'No break and reclaim on closed candles',AMBIGUOUS:'Both bounds crossed in one candle · order unknown',WAITING:'Waiting for the first 1-minute candle to close',UNAVAILABLE:'Prior-range check unavailable'};
 return labels[x.state];
}
export async function getRange({now=Date.now,fetcher=fetch,signal}={}){
 const start=Math.floor(now()/1000);
 const [q,m]=await Promise.all([900,60].map(async step=>{
  const url=new URL('https://www.bitstamp.net/api/v2/ohlc/xrpusd/');
  url.search=new URLSearchParams({step:String(step),limit:step===900?'2':'16',exclude_current_candle:'true',end:String(start)});
  const res=await fetcher(url,{cache:'no-store',credentials:'omit',signal});
  if(!res.ok)throw Error('Bitstamp unavailable');
  return res.json();
 }));
 if(Math.floor(now()/900000)!==Math.floor(start/900))return unavailable('A new 15-minute window started. Run a new check.');
 return checkRange(q,m,start);
}
