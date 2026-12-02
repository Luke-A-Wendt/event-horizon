import assert from 'node:assert/strict';
import {fixture} from './render-fixture.mjs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {CpuRenderer} from '../dist/cpu-renderer.js';
import {janusAperture} from '../dist/janus-aperture.js';
import {createOpticalContext} from '../dist/optical-projection.js';

for(const Renderer of [BlackHoleRenderer,CpuRenderer])for(const scene of ['binary','solar-system']){
 const view=fixture(),r=new Renderer(view.canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  r.loadScene(scene);r.sceneLoad=null;r.state.paused=false;r.update({nebula:true,annotations:true});
  const earth=r.objects.find(o=>o.name==='Earth');
  const pod=r.addChildObject(earth?.id||'space','janusPod',earth?{orbitMeters:13e6}:{x:1e12});
  r.focusTarget(pod.id,'track');r.setNavigationMode(pod.id,'manual');
  assert.equal(r.startJanusExchange(pod.id,{addressLy:[120,400,250]}),false);
  r.lastTime=1000;
  for(let i=0;i<65;i++)r.advanceSimulation(r.lastTime+100);
  r.fillHoles();r.fillObjects();r.updateCameraFrame();
  assert.equal(janusAperture(r).side,0,'The pod stays in its original sky');
  assert.equal(janusAperture(r).active,false);
  assert(r.displayState().nebula&&r.clockSources().length);
  assert(r.getObjectClock(pod.id).gravityExcess>0);
  if(scene==='binary'){
   assert.equal(createOpticalContext(r).holes.length,2);assert(r.displayState().disk);
   assert(r.getHorizonProximity(pod.id));
  }else assert(r.objectFrames.some(o=>o.id===earth.id));
 }finally{r.dispose();}
}
console.log('PASS: a thruster-only pod in ordinary binary and planetary scenes cannot change charts and retains the local optics and clock gravity.');
