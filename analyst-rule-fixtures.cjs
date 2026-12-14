'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const script=fs.readFileSync(__dirname+'/round-analyst.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
vm.runInThisContext(script.split('const SCALE=')[0]);
const g=globalThis;
const assert=require('node:assert/strict');
const n=1760000000000, q=(price,venue="A",t=n)=>({price,venue,pair:"XRP/USD",observedAt:t}), a=(patch)=>g.XRPAnalyst.analyze({now:n,closeAt:n+100000,target:0.7855,spot:q(.786),...patch}), has=(x,c)=>x.warnings.some(w=>w.code===c);
const cases=[
  ["normal observation only",()=>a().headline==="No settlement call. Observations only."],
  ["tie",()=>has(a({spot:q(.78549)}),"AT_TARGET")],
  ["near",()=>has(a({spot:q(.78542)}),"NEAR_TARGET")],
  ["expired",()=>a({closeAt:n}).warnings[0].code==="ROUND_EXPIRED"],
  ["stale",()=>has(a({spot:q(.785,n,n-20001)}),"SPOT_UNAVAILABLE")],
  ["future quote",()=>has(a({spot:q(.785,"A",n+1)}),"SPOT_UNAVAILABLE")],
  ["rolling conflict",()=>has(a({rolling:{price:.78,seconds:60,samples:60,observedAt:n}}),"SPOT_PROXY_CONFLICT")],
  ["partial rolling",()=>!has(a({rolling:{price:.78,seconds:60,samples:59,observedAt:n}}),"SPOT_PROXY_CONFLICT")],
  ["venue conflict",()=>has(a({comparison:q(.782,"B")}),"VENUE_CONFLICT")],
  ["same venue ignored",()=>!has(a({comparison:q(.782," a ")}),"VENUE_CONFLICT")],
  ["reversal",()=>has(a({history:[q(.78,"A",n-2000),q(.79,"A",n-1000),q(.786)]}),"REVERSAL_WATCH")],
  ["failed breakout",()=>has(a({range:{low:.78,high:.787,broke:"above",reclaimed:true,evidence:true,observedAt:n}}),"FAILED_BREAKOUT_WATCH")],
  ["pressure conflict",()=>has(a({history:[q(.78,"A",n-2000),q(.781,"A",n-1000),q(.786)],pressure:{complete:true,buy:4,sell:8,samples:12,observedAt:n}}),"PRESSURE_CONFLICT")],
  ["no pressure if incomplete",()=>a({pressure:{buy:5,sell:7,samples:2,observedAt:n}}).observations.find(o=>o.code==="PRESSURE").status==="unavailable"],
  ["invalid input",()=>g.XRPAnalyst.analyze(null).warnings[0].code==="ROUND_TIME_UNAVAILABLE"],
];
for(const [name,test] of cases) assert.ok(test(),name);
console.log(cases.length+' synthetic cases passed');

