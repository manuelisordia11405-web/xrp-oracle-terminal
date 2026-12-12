const MIN = 60000, STEP = 10000;
export function makeFootprint(trades, now, since = -Infinity, count = 12) {
  const last = Math.floor(now/MIN)*MIN, first = last-(count-1)*MIN;
  const minutes = Array.from({length:count},(_,i)=>({at:first+i*MIN, rows:new Map(), n:0}));
  const seen = new Set();
  for (const t of trades.filter(t=>t && Number.isFinite(t.event)).sort((a,b)=>a.event-b.event||(a.id??0)-(b.id??0))) {
    if(t.event<Math.max(first,since)||t.event>now||(t.received!=null&&t.received>now)||
       !Number.isFinite(t.price)||t.price<=0||!Number.isFinite(t.qty)||t.qty<=0||
       !['buy','sell'].includes(t.side)||(t.id!=null&&seen.has(t.id))) continue;
    if(t.id!=null) seen.add(t.id);
    const c=minutes[Math.floor((t.event-first)/MIN)];
    if(!c.n){c.open=c.high=c.low=t.price;c.buy=c.sell=0;}
    c.high=Math.max(c.high,t.price); c.low=Math.min(c.low,t.price);
    c.close=t.price; c.n++; c[t.side]+=t.qty;
    const level=Math.round(t.price*STEP), v=c.rows.get(level)??{level:level/STEP,buy:0,sell:0};
    v[t.side]+=t.qty;c.rows.set(level,v);
  }
  return minutes.map(c=>({...c,partial:c.at<since||c.at===last,rows:[...c.rows.values()].sort((a,b)=>b.level-a.level)}));
}
const money = x=>'$'+x.toFixed(5), qty=x=>new Intl.NumberFormat('en-US',{maximumSignificantDigits:5}).format(x);
const time=x=>new Date(x).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
const el=(tag,text)=>Object.assign(document.createElement(tag),text==null?{}:{textContent:text});
function svg(tag,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  return node;
}
export function mountFootprint(section) {
  const chart=section.querySelector('[data-candles]'), details=section.querySelector('[data-levels]');
  const summary=section.querySelector('[data-summary]'), range=section.querySelector('[data-range]');
  let selected=null,lastKey='', current=[], buttons=new Map();
  const select = at => {selected=at;lastKey='';render(current);};
  function render(candles){
    current=candles;
    const shown=candles.filter(c=>c.n);
    if(!shown.length){
      if(lastKey!=='empty'){chart.replaceChildren();details.replaceChildren();summary.textContent='Waiting for trades.';range.textContent='';buttons.clear();}
      lastKey='empty';selected=null;return;
    }
    if(!shown.some(c=>c.at===selected)) selected=shown.at(-1).at;
    const key=JSON.stringify([selected,candles]);
    if(key===lastKey)return;
    lastKey=key;
    const low=Math.min(...shown.map(c=>c.low)), high=Math.max(...shown.map(c=>c.high)), span=high-low||.0001;
    const y=p=>118-(p-low)/span*108;
    range.textContent=money(low)+' to '+money(high);
    chart.style.setProperty('--count',candles.length);
    const active=new Set(candles.map(c=>c.at));
    for(const [at,b] of buttons) if(!active.has(at)){b.remove();buttons.delete(at);}
    for(const c of candles){
      let b=buttons.get(c.at);
      if(!b){b=el('button');b.type='button';b.onclick=()=>select(c.at);buttons.set(c.at,b);chart.append(b);}
      b.disabled=!c.n;b.setAttribute('aria-pressed',String(c.at===selected));
      b.setAttribute('aria-label',time(c.at)+(c.n?', '+(c.close>=c.open?'up':'down')+', '+c.n+' trades':', no captured trades'));
      const g=svg('svg',{viewBox:'0 0 24 128','aria-hidden':'true'});
      if(c.n){
        const color=c.close>=c.open?'#52dfad':'#ff8194';
        g.append(svg('line',{x1:12,x2:12,y1:y(c.high),y2:y(c.low),stroke:color,'stroke-width':2}),
          svg('rect',{x:5,width:14,y:Math.min(y(c.open),y(c.close)),height:Math.max(3,Math.abs(y(c.open)-y(c.close))),fill:color}));
      }
      b.replaceChildren(g);
    }
    const c=shown.find(c=>c.at===selected);
    summary.textContent=time(c.at)+' · '+c.n+' trades'+(c.partial?' · partial candle':'')+
      ' · '+money(c.open)+' → '+money(c.close)+' · '+qty(c.sell)+' sold / '+qty(c.buy)+' bought';
    details.replaceChildren(...c.rows.map(r=>{
      const row=el('tr'), sell=el('td',qty(r.sell)), price=el('th','$'+r.level.toFixed(4)), buy=el('td',qty(r.buy));
      price.scope='row';if(r.sell>r.buy)sell.className='dominant';if(r.buy>r.sell)buy.className='dominant';
      row.append(sell,price,buy);return row;
    }));
  }
  render([]);
  return render;
}
