import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../dist/geometry-bridges.js',import.meta.url),'utf8');
const {BRIDGE_STUDIES,transfer,mouth,mapCamera,makeView}=await import('data:text/javascript;base64,'+Buffer.from(code+'\nexport {transfer,mouth,mapCamera,makeView};').toString('base64'));
const a=mouth('A','B',[-2,1,.4],.74,1,'white'),b=mouth('B','A',[2,1,0],-.82,1,'white'),eye=makeView([.2,1,-8],[0,0,1]);
const inverse=mapCamera(mapCamera(eye,a,b),b,a);
for(const key of ['p','d','right','up'])inverse[key].forEach((x,i)=>assert(Math.abs(x-eye[key][i])<1e-12));
function canvas(){let saves=0;const labels=[],stats={calls:0,clips:0,maxDepth:0},target={labels,stats,
 save(){stats.maxDepth=Math.max(stats.maxDepth,++saves);},restore(){assert(saves>0);saves--;},clip(){stats.clips++;},
 createRadialGradient(){return{addColorStop(){}};},createLinearGradient(){return{addColorStop(){}};},
 fillText(label){labels.push(label);},validate(){assert.equal(saves,0);}};
 return new Proxy(target,{get(o,k){return k in o?o[k]:(...args)=>{stats.calls++;for(const v of args)if(typeof v==='number')assert(Number.isFinite(v));};}});
}
for(const study of BRIDGE_STUDIES){
 let clips=0;
 for(const [width,height] of [[360,680],[900,570]])for(const t of [0,study.duration*.5,study.duration*.9]){
  const c=canvas(),params=Object.fromEntries((study.controls||[]).map(p=>[p.key,p.value]));
  study.draw(c,width,height,t,params);c.validate();assert(c.labels.length>0);assert(c.stats.calls<35000);clips=Math.max(clips,c.stats.clips);
 }
 console.log(study.id,'clips',clips);
}
