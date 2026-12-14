'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/round-analyst.html','utf8'), script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const elements={}, intervals=[];
let now=Date.parse('2026-01-02T01:44:00Z');
class ClockDate extends Date{static now(){return now;}}
function element(type=''){return {type,value:'',checked:false,dataset:{},textContent:'',children:[],on:{},
addEventListener(n,f){this.on[n]=f},replaceChildren(...kids){this.children=kids}};}
for(const m of html.matchAll(/<([a-z]+)\b([^>]*?)\bid="([^"]+)"([^>]*)>/gi)){
elements[m[3]]=element((m[2]+m[4]).match(/\btype="([^"]+)"/)?.[1]||m[1]);
}
elements.zone.value='az';
vm.runInNewContext(script,{Date:ClockDate, document:{
getElementById:id=>elements[id], createElement:element,addEventListener(){}
},setInterval(fn){intervals.push(fn)}});
const edit=(id,v)=>{elements[id].value=v;elements[id].on.input?.()};
const check=id=>{elements[id].checked=true;elements[id].on.input?.()};
const click=id=>elements[id].on.click();
const read=id=>elements[id].textContent;
const warnings=()=>elements.warnings.children.map(i=>i.textContent).join('\n');
const quote=(name,value,source)=>{edit(name,value);edit(name+'Source',source);click('save'+name[0].toUpperCase()+name.slice(1));};
edit('target','.7855');edit('close','2026-02-30T18:45');click('pin');assert.match(read('pinResult'),/valid quarter-hour/);
edit('close','2026-01-01T18:45');click('pin');assert.match(read('pinResult'),/2026-01-02T01:45/);
quote('primary','.7855','Chart A');assert.match(read('reading'),/NO CALL/);assert.match(warnings(),/not an official settlement tie/);
quote('primary','.7854','Chart A');assert.match(warnings(),/one display tick/);
quote('primary','.78538','Chart A');assert.match(read('reading'),/below target/);
quote('comparison','.78567','Chart B');assert.match(read('reading'),/NO CALL/);assert.match(warnings(),/readings disagree/);
edit('ticker','KXXRP15M-26JAN012045-45');click('pin');edit('officialTarget','.7856');edit('officialSource','Example');check('officialRound');assert.match(warnings(),/Target mismatch/);
edit('target','.7857');assert.match(read('reading'),/No round pinned/);assert.equal(elements.officialTarget.value,'');assert.equal(elements.primary.value,'');
edit('target','.7855');edit('ticker','');edit('close','2026-01-01T19:00');click('pin');assert.match(warnings(),/not started/);
edit('zone','utc');edit('close','2026-01-02T01:45');edit('ticker','KXXRP15M-26JAN012045-45');click('pin');assert.match(read('pinResult'),/2026-01-02T01:45/);
quote('primary','.78531','Chart A');
now+=61000;intervals[0]();assert.match(warnings(),/Expired round/);assert.match(warnings(),/Primary spot is stale/);assert.match(read('reading'),/NO CALL/);
edit('officialTarget','.7855');edit('officialFinal','.7855');edit('officialSource','Example');check('officialRound');check('officialRule');
assert.match(warnings(),/cannot be scored/);check('officialPrecision');assert.match(warnings(),/exact tie: YES/);
assert.match(warnings(),/differ relative to the target/);
edit('ticker','KXXRP15M-26JAN012030-30');click('pin');assert.match(read('pinResult'),/do not match/);
edit('ticker','KXXRP15M-26JAN012045-45');now=Date.parse('2026-01-02T01:44:50Z');click('pin');
edit('primaryAge','61');quote('primary','.78522','Chart A');assert.match(warnings(),/stale or outside/);
edit('primaryAge','0');quote('primary','.78548','Chart A');assert.match(read('analystHeadline'),/NO CALL/);
edit('rolling','.78575');edit('rollingAge','0');check('rollingComplete');click('saveAdvanced');
assert.match(elements.analystWarnings.children.map(x=>x.textContent).join(' '),/rolling proxy disagree/);
assert.match(read('analystWhy'),/latest trade is one moment/);
assert.match(read('currentStory'),/above the entered target/);
assert.match(read('analystMissingLead'),/disagree/);
click('readStatus');assert.match(read('speechStatus'),/unavailable/);
function snap(buy,sell,rolling) {
 edit('methodLabel','Synthetic same venue and window');check('methodComparable');
 edit('buy',buy);edit('sell',sell);edit('pressureSamples','20');edit('pressureAge','0');check('pressureComplete');
 edit('rolling',rolling);edit('rollingAge','0');check('rollingComplete');
 click('saveAdvanced');
}
snap('30','170','.78580');
now+=3000;snap('90','110','.78561');
let developing=elements.analystChanges.children.map(x=>x.textContent).join(' ');
assert.match(developing,/Selling pressure weakened.*85%.*55%/);
assert.match(developing,/moved closer to the target/);
assert.match(developing,/UTC/);
now+=1000;snap('95','105','.78541');
assert.match(elements.analystChanges.children.map(x=>x.textContent).join(' '),/Observed event.*reached or crossed/);
edit('ticker','KXXRP15M-26JAN012030-30');
assert.equal(elements.analystChanges.children.length,0);
assert.doesNotMatch(html,/<(?:script[^>]*\bsrc|link|iframe|img)\b|\b(?:fetch|WebSocket|localStorage)\s*\(/i);
console.log('PASS: manual safeguards and rule-analyst fixture assertions through the actual HTML inline script and event handlers (DOM test double).');
