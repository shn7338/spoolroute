// Costs in one currency, to two decimals. One shipment. No mid-plate swaps.
function units(x,min,max,multiplier=10) {
  if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max||Math.abs(x*multiplier-Math.round(x*multiplier))>1e-7)
    throw new RangeError('Check quantity, weight and price ranges.');
  return Math.round(x*multiplier);
}
const cents=n=>units(n,0,100000,100);
export function compare({grams,qty,margin=5,reserve=3,refill,spooled}){
  const n=units(qty,1,100000,1);
  const plate=Math.ceil(units(grams,0.1,50000)*(1000+units(margin,0,100))/1000);
  const tail=units(reserve,0,1000);
  function price({net,unit,shipping=0,hardware=0}){
    const material=units(net,0.1,50000), fixed=cents(shipping)+cents(hardware);
    const cost=cents(unit);
    const perPack=Math.max(0,Math.floor((material-tail)/plate));
    if(perPack===0)return {perPack,gramsShort:(plate+tail-material)/10};
    const packs=Math.ceil(n/perPack),totalCents=packs*cost+fixed;
    return {perPack,packs,totalCents,free:(packs*(material-tail)-plate*n)/10,
      centsPerKg:Math.round(totalCents*10000/(packs*material))};
  }
  const a=price(refill),b=price(spooled);
  const savings=a.perPack&&b.perPack ? b.totalCents-a.totalCents : null;
  const limit=savings===null ? null : cents(refill.unit)+Math.floor(savings/a.packs);
  return {plate:plate/10,refill:a,spooled:b,savingsCents:savings,refillCeilingCents:limit===null||limit<0?null:limit};
}
