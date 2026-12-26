// All capacity tests are integer tenths of a gram. Round each plate up only once.
function number(v, lower, upper, scale, field) {
  const n = v * scale;
  if (typeof v !== 'number' || !Number.isFinite(n) || v < lower || v > upper || Math.abs(n - Math.round(n)) > 1e-8)
    throw new RangeError(field + ' must be ' + lower + '–' + upper + (scale === 1 ? ' (whole numbers).' : ' (one decimal at most).'));
  return Math.round(n);
}
export function plan({spools, jobs, margin=5, reserve=3}) {
  const extra = number(margin,0,100,10,'Extra %');
  const hold = number(reserve,0,1000,10,'Reserve');
  if (!Array.isArray(spools) || !spools.length || spools.length>8) throw new RangeError('Use 1–8 spools.');
  if (!Array.isArray(jobs) || !jobs.length || jobs.length>12) throw new RangeError('Use 1–12 plates.');
  const rolls=spools.map(({gross,tare},i)=>{
    const net=number(gross,0,50000,10,'Loaded weight') - number(tare,0,50000,10,'Empty weight');
    if(net<0) throw new RangeError('Spool '+(i+1)+' weighs less than its empty reel. Check the weights.');
    return {i,net,cap:Math.max(0,net-hold)};
  }).sort((a,b)=>a.cap-b.cap);
  const plates=jobs.flatMap(({grams,qty=1},i)=>{
    const g=number(grams,0.1,50000,10,'Grams per plate');
    return Array.from({length:number(qty,1,12,1,'Quantity')},()=>({i,g,need:Math.ceil(g*(1000+extra)/1000)}));
  });
  if (plates.length>12) throw new RangeError('Plan up to 12 whole plates per batch. Reduce quantity or split the queue.');
  // Reachable masks after each spool. Save the first route so smaller spools get a chance first.
  const size=1<<plates.length, full=size-1, cost=new Int32Array(size), count=new Uint8Array(size);
  for(let m=1;m<=full;m++){
    const bit=m & -m;
    cost[m]=cost[m^bit]+plates[31-Math.clz32(bit)].need;
    count[m]=count[m^bit]+1;
  }
  const prev=new Int32Array(size), by=new Int32Array(size), reachable=[0];
  let best=0;
  for (const r of rolls) {
    const limit=reachable.length;
    for(let j=limit-1;j>=0 && best!==full;j--){
      const used=reachable[j], free=full^used;
      for(let s=free;s;s=(s-1)&free){
        const m=used|s;
        if (cost[s]>r.cap || by[m]) continue;
        by[m]=r.i+1; prev[m]=used; reachable.push(m);
        if (count[m]>count[best] || (count[m]===count[best] && cost[m]>cost[best])) best=m;
        if(best===full) break;
      }
    }
  }
  const result=rolls.sort((a,b)=>a.i-b.i).map(r=>({net:r.net/10,usable:r.cap/10,assigned:[],planned:0,free:r.cap/10}));
  for(let m=best;m;m=prev[m]){
    const r=result[by[m]-1], group=m^prev[m];
    r.planned=cost[group]/10; r.free=Math.round(r.usable*10-cost[group])/10;
    plates.forEach((p,j)=>{if(group&(1<<j)) r.assigned.push(j)});
  }
  const unplaced=plates.map((_,i)=>i).filter(i=>!(best&(1<<i)));
  const remaining=cost[full^best];
  return {placed:count[best],total:plates.length,required:cost[full]/10,
    plates:plates.map(p=>({job:p.i,grams:p.g/10,planned:p.need/10})),spools:result,
    unplaced,extraRoll:remaining ? (remaining+hold)/10 : 0};
}
export function lengthFor(grams, diameter, density){
  if(![grams,diameter,density].every(n=>typeof n==='number' && Number.isFinite(n) && n>0))
    throw new RangeError('Enter positive grams, diameter and density.');
  return grams/(Math.PI*(diameter/2)**2*density);
}
