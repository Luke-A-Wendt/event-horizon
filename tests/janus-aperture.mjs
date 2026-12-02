import assert from 'node:assert/strict';
import {janusAperture,janusSkyAngle,sendJanusAperture} from '../dist/janus-aperture.js';
import {installJanusAperture} from '../dist/janus-aperture-glsl.js';
const pod={id:'pod',hullModel:'janusPod'};
const r={driveId:'pod',frameById:new Map([['pod',pod]]),janusRoutes:{pod:{stage:'orbit',lastChart:'sol'}}};
for(const chart of ['sol','m31','deep']){
 r.janusRoutes.pod.lastChart=chart;
 for(const stage of ['orbit','charge','settle']){
  r.janusRoutes.pod.stage=stage;
  const view=janusAperture(r);
  assert.equal(view.active,false,'Legacy route stages cannot create a cabin aperture');
  let angle;
  sendJanusAperture(r,null,1,1,{uniform1f:(u,x)=>{angle=x;}},{uJanusSkyAngle:1});
  assert.equal(angle,view.side);
  assert.equal(angle,janusSkyAngle(chart==='deep'?'deep:0,0,0':chart));
 }
}
r.lastJanusView='m31';r.janusRoutes.pod.lastChart='sol';r.driveId=null;r.objectFrames=[];
assert.equal(janusAperture(r).side,janusSkyAngle('m31'),'A free camera in the opposite chart sees its own star map while Janus remains parked');
const program=installJanusAperture('uniform vec2 uResolution;\nvec3 dir=unit(direction),c=vec3(.0008,.0014,.0025);');
assert(program.includes('float janusAngle=uJanusSkyAngle'));
assert.doesNotMatch(program,/uJanusLens|uJanusLocal|uJanusMouth/);
console.log('PASS: Janus selects its star chart; it has no cabin aperture or local field.');
