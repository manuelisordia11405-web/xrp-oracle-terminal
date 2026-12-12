import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const js=html.split('<script>').at(-1).split('</script>')[0];
function setup(){
 const fields=new Map();
 const timers=new Map();
 let id=0, socket;
 const now=1797043430000;
 function field(k){
  if(!fields.has(k)) fields.set(k,{value:'',textContent:'',handlers:{},
    addEventListener(n,f){this.handlers[n]=f;},focus(){}});
  return fields.get(k);
 }
 class WS {
  constructor(){socket=this;this.handlers={};}
  addEventListener(n,f){this.handlers[n]=f;}
  close(){}
 }
 runInNewContext(js,{document:{getElementById:field,addEventListener(){}},WebSocket:WS,Date:class extends Date{static now(){return now;}},
 setTimeout:(f,ms)=>{timers.set(++id,{f,ms});return id;},clearTimeout:i=>timers.delete(i)});
 const set=(target,quote)=>{field('paperTarget').value=target;field('paperQuote').value=quote;field('paperForm').handlers.input();};
 const submit=()=>field('paperForm').handlers.submit({preventDefault(){}});
 const side=()=>field('paperSide').textContent, detail=()=>field('paperDetail').textContent;
 const trade=(price,age)=>socket.handlers.message({data:JSON.stringify({event:'trade',channel:'live_trades_xrpusd',
   data:{price_str:price,microtimestamp:String((now-age)*1000)}})});
 return {set,submit,side,detail,trade,timers};
}
test('removes empty confidence and static signal banner, displays directional comparisons',()=>{
 assert.doesNotMatch(html,/>NO SIGNAL<|>Settlement confidence</);
 const a=setup();
 a.set('.7763','.7772');assert.equal(a.side(),'UP SIDE');assert.match(a.detail(),/\$0.0009 above/);
 a.set('.7763','.7762');assert.equal(a.side(),'DOWN SIDE');
 a.set('.7763','.7763');assert.equal(a.side(),'AT TARGET');
 a.set('.7763','bad');assert.match(a.side(),/Check/);
});
test('fresh Bitstamp trade has age expiry and stale events are ignored',()=>{
 const a=setup();a.set('.7763','');a.submit();a.trade('.7772',12500);
 assert.equal(a.side(),'Checking Bitstamp XRP/USD');
 a.trade('.7762',4000);assert.equal(a.side(),'DOWN SIDE');assert.match(a.detail(),/Bitstamp/);
 const [{f,ms}]=a.timers.values();assert.equal(ms,8001);f();
 assert.equal(a.side(),'Quote expired');
});
test('a changed target prevents an in-flight response from filling the panel',()=>{
 const a=setup();a.set('.7763','');a.submit();a.set('.775','');a.trade('.7762',0);
 assert.equal(a.side(),'Ready to check price');
});
