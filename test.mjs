import {plan,lengthFor} from './plan.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const example=JSON.parse(readFileSync(new URL('./example.json',import.meta.url)));
assert.deepEqual(example, JSON.parse(readFileSync(new URL('./skills/filament-planner/scripts/example.json',import.meta.url))));
assert.equal(plan(example).required,217.5);
assert.equal(plan(example).placed,4);
const run=(caps,weights)=>plan({spools:caps.map(gross=>({gross,tare:0})),jobs:weights.map(grams=>({grams})),reserve:0,margin:0});
assert.equal(run([80,70],[110]).placed,0);
assert.equal(run([10,10],[6,5,3,2,2,2]).placed,6);
assert.equal(run([10],[10]).placed,1);
assert.equal(run([9.9],[10]).extraRoll,10);
assert.equal(run([0],[1]).placed,0);
assert.equal(run([0.3],[0.1,0.2]).placed,2);
assert.equal(run([10],[8,4,5]).required,17);
assert.equal(run([10],[8,4,5]).extraRoll,8);
assert.equal(run(Array(8).fill(5),Array(12).fill(2)).placed,12);
assert.ok(Math.abs(lengthFor(100,1.75,1.24)-33.53)<0.02);
for (const bad of [{margin:-2},{reserve:1.111},{spools:[]},{jobs:[]},{jobs:[{qty:13,grams:1}]},{spools:[{gross:2,tare:3}]},{jobs:[{grams:null}]}]) assert.throws(()=>plan({...example,...bad}));
function brute(caps,jobs,i=0) {
  if (i===jobs.length) return 0;
  let max=brute(caps,jobs,i+1);
  for(let j=0;j<caps.length;j++) if(caps[j]>=jobs[i]){
    caps[j]-=jobs[i];
    max=Math.max(max,10000+jobs[i]+brute(caps,jobs,i+1));
    caps[j]+=jobs[i];
  }
  return max;
}
let seed=23;
const random=n=>(seed=seed*16807%2147483647)%n;
for(let test=0;test<800;test++){
  const caps=Array.from({length:1+random(4)},()=>random(24)), jobs=Array.from({length:1+random(7)},()=>1+random(16));
  const p=run(caps,jobs), got=p.spools.flatMap(s=>s.assigned);
  assert.equal(got.length,new Set(got).size);
  assert.equal(got.length,p.placed);
  p.spools.forEach((s,i)=>{
    assert.equal(s.planned,s.assigned.reduce((sum,j)=>sum+jobs[j],0));assert.ok(s.planned<=caps[i]);
  });
  assert.equal(p.placed*10000+p.required-p.extraRoll,brute(caps,jobs));
}
console.log('Edge cases and 800 independent exhaustive comparisons passed.');
