import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makeFootprint,mountFootprint} from './footprint.mjs';
const a=6000000,t=(id,event,price,side,qty,received=event)=>({id,event,price,side,qty,received});
const ticks=[t(2,a+2000,.77204,'sell',7),t(1,a+1000,.77201,'buy',10),
 t(3,a+3000,.7723,'buy',1),t(3,a+3000,.7723,'buy',1),
 t(6,a+4000,.799,'sell',9,a+200000),t(4,a+121000,.771,'sell',3)];
test('price levels preserve side and quantity with chronological OHLC and empty minutes',()=>{
 const [c,gap,last]=makeFootprint(ticks,a+125000,a,3);
 assert.equal(c.open,.77201);assert.equal(c.close,.7723);
 assert.equal(c.high,.7723);assert.equal(c.low,.77201);assert.equal(c.partial,false);
 assert.deepEqual(c.rows,[{level:.7723,buy:1,sell:0},{level:.772,buy:10,sell:7}]);assert.equal(gap.n,0);
 assert.deepEqual(last.rows,[{level:.771,buy:0,sell:3}]);assert.equal(last.partial,true);
});
test('connection restarts exclude old trades, partial minute is marked',()=>{
 const [c]=makeFootprint(ticks,a+5000,a+1500,1);
 assert.equal(c.open,.77204);assert.equal(c.n,2);assert.equal(c.partial,true);
});
test('tapping a candle updates volume rows without changing candle focus or replacing buttons',()=>{
 class Node {
  constructor(){this.attributes={};this.children=[];this.style={setProperty(){}};}
  setAttribute(k,v){this.attributes[k]=v;} append(...v){this.children.push(...v);}
  replaceChildren(...v){this.children=v;}
 }
 globalThis.document={createElement:()=>new Node(),createElementNS:()=>new Node()};
 const nodes=Object.fromEntries(['candles','levels','summary','range'].map(name=>['[data-'+name+']',new Node()]));
 const update=mountFootprint({querySelector:s=>nodes[s]});
 update(makeFootprint(ticks,a+125000,a,3));
 const [first,gap,last]=nodes['[data-candles]'].children;
 assert.equal(gap.disabled,true);assert.equal(last.attributes['aria-pressed'],'true');
 first.onclick();
 assert.equal(nodes['[data-candles]'].children[0],first);
 assert.equal(first.attributes['aria-pressed'],'true');
 assert.match(nodes['[data-summary]'].textContent,/7 sold \/ 11 bought/);
 assert.deepEqual(nodes['[data-levels]'].children[1].children.map(n=>n.textContent),['7','$0.7720','10']);
 update([]);assert.equal(nodes['[data-candles]'].children.length,0);
});
