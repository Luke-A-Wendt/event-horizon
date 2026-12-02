import assert from 'node:assert/strict';
import {ORBIT_STUDIES} from '../dist/geometry-orbits.js';

// Probe the actual render entry point and its plotted tracer paths. This
// catches unit conversions, sign errors and inverted classifications.
function frame(id,t,params={}){
 const messages=[],tracks=[];
 let points=[];
 const base={
  globalAlpha:1,lineWidth:1,
  createRadialGradient:()=>({addColorStop(){}}),
  beginPath(){points=[];},
  moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},
  stroke(){if(points.length>5)tracks.push(points);},
  fillText(text){messages.push(text);}
 };
 const ctx=new Proxy(base,{get(o,k){return o[k]??(()=>{});}});
 const scene=ORBIT_STUDIES.find(s=>s.id===id);
 scene.draw(ctx,500,500,t,params);
 return {messages,tracks};
}
const tides=frame('tidal-stretching',18);
assert(tides.messages.some(s=>s.includes('Radial length  ×1.95')&&s.includes('Transverse  ×0.65')));
const classified=frame('photon-sphere',18).tracks;
const pixelRadius=(p,scale)=>Math.hypot(p[0]-250,p[1]-210)/scale;
const finishRadius=(track,scale)=>pixelRadius(track.at(-1),scale);
assert.equal(classified.length,3);
assert(finishRadius(classified[0],160/12)<2.01);
assert(finishRadius(classified[2],160/12)>13);
assert(classified[1].length>2*classified[0].length);
const perturbed=frame('isco-stability',18).tracks;
assert.equal(perturbed.length,3);
assert(finishRadius(perturbed[0],160/9.4)<2.01);
assert(finishRadius(perturbed[1],160/9.4)<2.01);
assert(perturbed[2].every(p=>pixelRadius(p,160/9.4)>6));
const noSpin=frame('kerr-orbit-comparison',8,{spin:0});
assert(noSpin.messages.slice(0,2).every(s=>s.includes('6.00 M')&&s.includes('92.3 M')));
assert(frame('kerr-ergosphere',3,{spin:.9,height:.12}).messages.includes('Inside static limit   ·   must corotate'));
assert(frame('kerr-ergosphere',3,{spin:0,height:.12}).messages.includes('Outside static limit   ·   hovering possible'));
console.log('PASS: radial tidal stretch, trapped/scattered rays, marginal/stable/plunging orbits, Schwarzschild limit and Kerr static limit.');
