import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkRange,getRange} from './target-range.mjs';
const round=1797124500;
const candle=(timestamp,low,high,close)=>({timestamp:String(timestamp),low:String(low),high:String(high),close:String(close)});
const bars=(...ohlc)=>({data:{pair:'XRP/USD',ohlc}});
const previous=bars(candle(round-900,.78,.79,.785),candle(round,.72,.81,.80));
test('exact closed 15m range and closed one-minute low sweep and reclaim',()=>{
 const r=checkRange(previous,bars(candle(round,.779,.786,.781),candle(round+60,.77,.82,.8)),round+80);
 assert.equal(r.state,'UP');assert.equal(r.prior.lo,.78);assert.equal(r.at,round+60);
});
test('high rejection may require a second completed candle',()=>{
 const r=checkRange(previous,bars(candle(round,.785,.792,.791),candle(round+60,.784,.791,.787)),round+155);
 assert.equal(r.state,'DOWN');assert.equal(r.at,round+120);
});
test('a wick crossing both bounds is ambiguous, not a direction',()=>{
 assert.equal(checkRange(previous,bars(candle(round,.779,.791,.785)),round+60).state,'AMBIGUOUS');
});
test('staying outside or simply touching is not a reclaim',()=>{
 assert.equal(checkRange(previous,bars(candle(round,.779,.784,.7795)),round+60).state,'OUTSIDE');
 assert.equal(checkRange(previous,bars(candle(round,.78,.788,.782)),round+60).state,'NONE');
 assert.equal(checkRange(previous,bars(candle(round,.779,.785,.78)),round+60).state,'NONE');
});
test('missing bars, wrong pair, duplicate timestamp, malformed data fail closed',()=>{
 const c=candle(round,.779,.785,.782);
 assert.equal(checkRange(previous,bars(candle(round+60,.779,.785,.783)),round+123).state,'UNAVAILABLE');
 assert.equal(checkRange(bars(candle(round,.779,.785,.783)),bars(c),round+60).state,'UNAVAILABLE');
 assert.equal(checkRange(previous,bars(c,c),round+60).state,'UNAVAILABLE');
 assert.equal(checkRange(previous,{data:{pair:'XRP/EUR',ohlc:[c]}},round+60).state,'UNAVAILABLE');
 assert.equal(checkRange(previous,bars({...c,low:''}),round+60).state,'UNAVAILABLE');
});
test('new round waits for the first close and boundary race does not use an old range',async()=>{
 assert.equal(checkRange(previous,bars(candle(round,.779,.785,.782)),round+55).state,'WAITING');
 const times=[round*1000,(round+900)*1000],requests=[];
 const fetcher=async(url,opts)=>{requests.push(url);assert.equal(opts.credentials,'omit');return {ok:true,json:async()=>previous};};
 assert.equal((await getRange({now:()=>times.shift(),fetcher})).state,'UNAVAILABLE');
 assert.equal(requests.length,2);
 assert.ok(requests.every(u=>u.searchParams.get('exclude_current_candle')==='true'));
});
