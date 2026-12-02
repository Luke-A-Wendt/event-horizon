import assert from 'node:assert/strict';
import {gateRay} from '../dist/gate-ray.js';
import {bridgeGradient,bridgeIsotropicRadius} from '../dist/bridge-math.js';

const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const add=(v,w,h)=>v.map((x,i)=>x+w[i]*h);
const unit=v=>v.map(x=>x/Math.hypot(...v));
const reflect=(v,n)=>add(v,n,-2*dot(v,n));
const diff=(v,w)=>Math.hypot(...v.map((x,i)=>x-w[i]));
const axis=[0,0,1],reverse=[0,0,-1];

// Independent fine-step integration using the reference bridge's isotropic
// conformal gradient and tangent inversion. Stop far into either sky.
function reference(l,ray){
 let p=[0,0,bridgeIsotropicRadius(l,1)],v=ray;
 const force=(p,v)=>{const g=bridgeGradient(p,1);return add(g,v,-dot(g,v));};
 for(let j=0;j<12000;j++){
  const r=Math.hypot(...p);
  if(r>5000)return {direction:v,peer:false};
  if(r<.00005)return {direction:reflect(reflect(v,unit(p)),axis),peer:true};
  const h=r*.004,midV=unit(add(v,force(p,v),h*.5)),midP=add(p,v,h*.5);
  v=unit(add(v,force(midP,midV),h));p=add(p,midV,h);
 }
 throw Error('Reference ray did not reach either sky');
}
for(const l of [0,1,2.5,7.5]){
 for(const angle of [.02,.06,.21,.47,.67,1.,1.34,1.73,2.21,2.69,3.11]){
  const v=[Math.sin(angle),0,-Math.cos(angle)],res=gateRay([0,0,l],v,1,axis),ref=reference(l,v);
  assert.equal(res.peer,ref.peer,'sky classification for '+[l,angle]);
  assert(diff(res.direction,ref.direction)<.001,'direction of escaped ray for '+[l,angle,diff(res.direction,ref.direction)]);
 }
}
// Identical observer directions on either side of the shared crossing plane
// see the same ray, but label its endpoint in the opposite chart.
for(const x of [0,.23,.96]){
 for(const angle of [.02,.35,.81,1.1,1.4,2.05,2.72]){
  const v=unit([Math.sin(angle),.13,Math.cos(angle)]);
  const a=gateRay([x,0,0],v,1,axis),b=gateRay([x,0,0],v,1,reverse);
  assert.notEqual(a.peer,b.peer);assert(diff(a.direction,b.direction)<1e-6);
 }
}
const unchanged=[1,0,0];assert.deepEqual(gateRay([0,0,25],unchanged,1,axis),{direction:unchanged,peer:false});
console.log('PASS: placed-gate directions and both sky families agree with integrated reference rays; both charts and camera offsets meet at the throat.');
