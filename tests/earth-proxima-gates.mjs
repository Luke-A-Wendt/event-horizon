import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {restoreRenderer} from '../dist/render-state.js';
import {parseScene,serializeScene} from '../dist/scene-file.js';
import {bridgeProperRadius} from '../dist/bridge-math.js';
import {bridgeWorldSphere,bridgeFlatWorldSphere} from '../dist/bridge-glsl.js';
import {bridgeWorldLayout} from '../dist/proxima-gate-layout.js';
import {REFERENCE_RG_METERS} from '../dist/objects.js';
import {fixture} from './render-fixture.mjs';

const f=fixture(),r=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true});
try{
 r.loadScene('earth-proxima-gates');r.sceneLoad=null;r.fillObjects();r.updateCameraFrame();
 const pod=r.objects.find(o=>o.hullModel==='janusPod'),ids=['bridge-earth-gate','bridge-proxima-gate'];
 assert.equal(r.focusId,pod.id);assert.deepEqual(r.getFlightSequence(pod.id).nodes.map(n=>n.targetId),ids);
 assert(r.getFlightSequence(pod.id).nodes.every(n=>n.kind==='waypoint'));assert(!r.getBridgeParkingOrbit(pod.id));
 r.requestProgram();r.render();
 const [earth,earthR,star,starR]=f.uniforms.get('uBridgeWorldLayout').args,[moon,moonR]=f.uniforms.get('uBridgeMoon').args;
 assert.equal(earth/earthR,3);assert.equal(star/starR,3);
 assert(Math.abs((moon-earth)*6371/earthR-384400)<.1);
 assert(Math.abs(moonR/earthR-1737/6371)<.01&&star>starR);
 const axis=r.configCache.primaryBasis[2],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 function checkBerth(far){
  const camera=r.cameraFrame,b=r.configCache.bridgeRadius,layout=bridgeWorldLayout(far,r.sceneId);
  const sphere=far?bridgeFlatWorldSphere(camera.observer,b,axis,layout):bridgeWorldSphere(false,b,axis,layout);
  const delta=sphere.center.map((v,i)=>v-camera.observer[i]),range=Math.hypot(...delta);
  assert(dot(camera.forward,delta)/range>.93,'Orbital host is in view at the berth');
  assert(sphere.radius/range>.26&&sphere.radius/range<.36,'Orbital host subtends about a third of a radian in radius');
 }
 checkBerth(false);
 let now=1000;r.state.paused=false;r.lastTime=now;r.now=()=>now;
 const travel=()=>{now+=50;r.advanceSimulation(now);r.fillObjects();r.updateCameraFrame();};
 for(let i=1;i<=800;i++){
  travel();const leg=Math.floor((i-1)/400),t=(i-400*leg)*.05,sgn=leg?-1:1,stage=r.getBridgeStage();
  const dist=bridgeProperRadius(Math.hypot(...pod.drivePosition),r.configCache.bridgeRadius)*REFERENCE_RG_METERS;
  assert(Math.abs(dist)<=84.000001);assert(!r.getBridgeParkingOrbit(pod.id));
  assert.equal(Math.abs(dist)<1e-8,[200,600].includes(i));
  if(t<10){assert(dist*sgn>0);assert(dot(pod.driveBasis[2],axis)*sgn>.999999);}
  if(t>10)assert(dist*sgn<0);
  if(Math.abs(t-10)<1){assert.equal(stage.open,1);assert(pod.flight.speed>15);}
  if(t===20){checkBerth(leg===0);assert.equal(stage.open,0);assert.equal(pod.flight.speed,0);assert(dot(pod.driveBasis[2],axis)*sgn<-.999999);}
  assert(!r.state.warp&&pod.flight.thrust<=.300001);assert(r.validateFrameGeometry(),r.geometryError);
  if(i===286){
   const copy=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
   try{
    restoreRenderer(copy,parseScene(serializeScene(r)));copy.sceneLoad=null;copy.state.paused=false;copy.lastTime=now;
    copy.advanceSimulation(now+50);copy.advanceSimulation(now+100);
    assert(Math.abs(copy.transfer.janusGatePass.resumed-t)<1e-7);
    assert.equal(copy.transfer.targetId,ids[1]);
   }finally{copy.dispose();}
  }
 }
 assert.equal(r.getBridgeStage().far,false);assert.equal(r.getFlightSequence(pod.id).legsCompleted,2);
 r.render();const [earthAngle,proximaAngle]=f.uniforms.get('uBridgeOrbitPhase').args;
 const seconds=pod.clock.coordinateSeconds;
 assert(Math.abs(earthAngle/seconds-Math.sqrt(1.32712440018e20*3.00349e-6/(3*6371e3)**3))<1e-10);
 assert(Math.abs(proximaAngle/seconds-Math.sqrt(1.32712440018e20*.1221/(3*.1542*696340000)**3))<1e-10);
 const before=pod.drivePosition.slice();r.setNavigationMode(pod.id,'manual');
 assert.deepEqual(pod.drivePosition,before);assert(r.startTravel('bridge-far-world',{craftId:pod.id}).error);
 assert.equal(r.navigationModes[pod.id],'manual');
}finally{r.dispose();}
console.log('PASS: short Earth–Proxima gate passes and return, signed metric distance, nose attitude, aperture, SI thrust and saved flight.');
