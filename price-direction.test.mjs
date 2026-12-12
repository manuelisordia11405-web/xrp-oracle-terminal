import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const js=html.split('<script>').at(-1).split('</script>')[0];
function setup(){
 const fields=new Map();
 const timers=new Map(), intervals=new Map();
 let id=0, socket;
 let now=1797043430000;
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
 runInNewContext(js,{document:{getElementById:field,addEventListener(){},visibilityState:'visible'},WebSocket:WS,Date:class extends Date{static now(){return now;}},
 setTimeout:(f,ms)=>{timers.set(++id,{f,ms});return id;},clearTimeout:i=>timers.delete(i),
 setInterval:f=>{intervals.set(++id,f);return id;},clearInterval:i=>intervals.delete(i)});
 const change=(key,v)=>{const input=field(key);input.value=v;field('paperForm').handlers.input({target:input});};
 const set=(target,quote)=>{change('paperTarget',target);change('paperQuote',quote);};
 const submit=()=>field('paperForm').handlers.submit({preventDefault(){}});
 const side=()=>field('paperSide').textContent, detail=()=>field('paperDetail').textContent;
 const trade=(price,age)=>socket.handlers.message({data:JSON.stringify({event:'trade',channel:'live_trades_xrpusd',
   data:{price_str:price,microtimestamp:String((now-age)*1000)}})});
 return {set,change,submit,side,detail,trade,timers,field,now:()=>now,advance:ms=>{now+=ms;},tick:()=>{for(const f of intervals.values())f();},getSocket:()=>socket};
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
 const [{f,ms}]=a.timers.values();assert.equal(ms,8001);a.advance(ms);f();
 assert.equal(a.side(),'Quote expired');
});
test('a changed target prevents an in-flight response from filling the panel',()=>{
 const a=setup();a.set('.7763','');a.submit();a.set('.775','');a.trade('.7762',0);
 assert.equal(a.side(),'Ready to check price');
});


test('target changes discard the old manual quote and fresh quote always requests a trade',()=>{
 const a=setup();
 a.set('.7763','.7772');assert.equal(a.side(),'UP SIDE');
 a.advance(15*60000);a.change('paperTarget','.7780');
 assert.equal(a.field('paperQuote').value,'');assert.equal(a.side(),'Ready to check price');
 a.change('paperQuote','.7779');assert.equal(a.side(),'DOWN SIDE');
 a.submit();
 assert.equal(a.field('paperQuote').value,'');assert.equal(a.side(),'Checking Bitstamp XRP/USD');
 assert.ok(a.getSocket());
});
test('manual snapshot shows entry time and expires, while a formatting-only target edit cannot extend it',()=>{
 const a=setup();
 a.set('.7763','.7772');
 assert.match(a.detail(),/Manual snapshot entered .* UTC; not a live quote/);
 const [{f,ms}]=a.timers.values();assert.equal(ms,60000);
 a.change('paperTarget','0.776300');assert.equal(a.timers.size,1);
 a.advance(ms);f();
 assert.equal(a.side(),'Manual snapshot expired');assert.equal(a.field('paperQuote').value,'');
});
test('changed current target never changes the armed or frozen checkpoint target',()=>{
 const a=setup();
 a.set('.7763','.7772');
 a.field('tenClose').value=new Date(a.now()+605000).toISOString();
 a.field('tenArm').handlers.click();
 assert.ok(a.field('paperMismatch').hidden);
 a.change('paperTarget','.7780');a.change('paperQuote','.7772');
 assert.equal(a.side(),'DOWN SIDE');
 assert.match(a.field('paperMismatch').textContent,/armed checkpoint uses \$0.7763.*this panel uses \$0.7780/);
 a.trade('.7772',0);a.advance(5000);a.tick();
 assert.match(a.field('tenStatus').textContent,/^UP · 10-minute/);
 assert.match(a.field('tenDetail').textContent,/Target \$0.7763/);
 assert.match(a.field('paperMismatch').textContent,/saved checkpoint uses \$0.7763/);
});
