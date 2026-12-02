import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../dist/geometry-metrics.js',import.meta.url),'utf8');
const {METRIC_STUDIES}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
function draw(scene,t,settings,w=350,h=450){
 const labels=[];let depth=0;
 const c=new Proxy({fillText:s=>labels.push(s),save:()=>depth++,restore:()=>assert(depth-->0),
 createRadialGradient:(x,y,r,x2,y2,r2)=>{assert(r>=0&&r2>=0);return {addColorStop(){}};},createLinearGradient:()=>({addColorStop(){}})},
 {get(o,k){return k in o?o[k]:(...args)=>{for(const arg of args)if(typeof arg==='number')assert(Number.isFinite(arg));};}});
 scene.draw(c,w,h,t,settings);assert.equal(depth,0);return labels.join('\n');
}
for(const s of METRIC_STUDIES)for(const [w,h] of [[350,450],[850,135],[1024,650]])for(const t of [0,.49,.99999])for(const v of [s.controls[0].min,s.controls[0].max]){
 const output=draw(s,t*s.duration,{[s.controls[0].key]:v},w,h);assert(output.length>50);
}
const byId=Object.fromEntries(METRIC_STUDIES.map(s=>[s.id,s]));
assert.match(draw(byId['rindler-horizon'],19.99,{}),/Pulses received 4 \/ 5/);
assert.match(draw(byId['charged-black-hole'],0,{charge:0}),/Outer 2.000 M.*No inner horizon/);
assert.match(draw(byId['charged-black-hole'],0,{charge:1}),/Outer 1.000 M.*Inner 1.000 M/);
assert.match(draw(byId['de-sitter-horizon'],0,{radius:.5}),/Arrival at Ht = 0.69/);
assert.match(draw(byId['de-sitter-horizon'],0,{radius:1}),/never reaches/);
assert.match(draw(byId['flrw-expansion'],17.9999,{redshift:1}),/λ 900 nm/);
assert.match(draw(byId['cosmic-string-lensing'],11,{tension:1}),/0.259″/);
console.log('PASS: 5 metric experiments, both control limits, mobile and desktop plots, horizon roots, optical splitting, redshift and causal arrivals.');
