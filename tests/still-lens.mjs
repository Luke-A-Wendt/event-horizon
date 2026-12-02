import assert from 'node:assert/strict';
import {addStillReflections} from '../dist/still-lens.js';

const w=480,h=270,cx=65,cy=182;
const base=new Float32Array(w*h*3),scatter=new Float32Array(base.length);
const at=(image,x,y)=>Array.from(image.subarray(3*(y*w+x),3*(y*w+x)+3));
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 if(Math.hypot(x-cx,y-cy)<18)base.set([64000,39000,22000],3*(y*w+x));
}
const original=base.slice();
await addStillReflections(base,scatter,w,h);
assert.deepEqual(base,original,'A still can be resolved again from the original linear-light samples');
for(const scale of [-.54,.27]){
 const x=Math.floor(w*.5+(cx-w*.5)*scale),y=Math.floor(h*.5+(cy-h*.5)*scale);
 const [r,g,b]=at(scatter,x,y);
 assert(r>100&&r>g&&g>b,'A warm off-axis emitter creates a warm, axis-aligned pupil reflection');
}
assert(at(scatter,cx,cy)[0]<0,'The source contributes a small fraction of its light to the ghost');
assert.deepEqual(at(scatter,10,12),[0,0,0],'Remote black sky remains black');
for(const value of [0,340,52000]){
 scatter.fill(0);base.fill(value);await addStillReflections(base,scatter,w,h);
 assert(!scatter.some(n=>n!==0),'A uniform exposure or a fully obscured emitter contributes no ghost');
}
let checks=0;
await assert.rejects(addStillReflections(base,scatter,w,h,()=>{if(++checks===3)throw Error('cancelled');}),/cancelled/);
console.log('PASS: visible-emitter reflections, color, optical-axis geometry, obscuration, flat fields, source conservation and cancellation.');
