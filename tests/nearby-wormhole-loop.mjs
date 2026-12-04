import assert from 'node:assert/strict';
import {NEARBY_MOUTH_SEPARATION as separation,bridgeProperRadius,nearbyBridgeJourney,nearbyBridgeTime,nearbyBridgeOffset} from '../dist/bridge-math.js';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {enterpriseMotionReading} from '../dist/pilot-ui.js';
import {REFERENCE_RG_METERS} from '../dist/objects.js';
import {parseScene,serializeScene} from '../dist/scene-file.js';
import {restoreRenderer} from '../dist/render-state.js';
import {fixture} from './render-fixture.mjs';

const near=(actual,expected,tolerance=1e-8)=>assert(Math.abs(actual-expected)<tolerance,`${actual} != ${expected}`);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const lap=2*bridgeProperRadius(separation/2,1);
const coordinate=x=>x<separation/2?bridgeProperRadius(x,1):lap-bridgeProperRadius(separation-x,1);
for(const b of [1,3e-8,1e5]){
 let previous=nearbyBridgeJourney(0,b);
 for(let i=1;i<320;i++){
  const t=i*.2,p=nearbyBridgeJourney(t,b);
  near((coordinate(p.r/b)-coordinate(previous.r/b)+lap)%lap,.2);
  near(nearbyBridgeJourney(nearbyBridgeTime(p.r,b),b).r/b,p.r/b);
  assert.equal(p.properSpeed,b);assert.equal(p.properAcceleration,0);assert.equal(p.open,1);
  previous=p;
 }
}
// Local camera and pilot frames transport across either surface with the same
// forward and up on axis. A round trip at an angle recovers the full tetrad.
const axis=[0,0,1],basis=[[1,0,0],[0,1,0],axis];
for(const [start,offset] of [[[0,0,17.4],[0,0,.3]],[[.12,.03,.80],[.02,.01,-.56]]]){
 const pose=nearbyBridgeOffset(start,offset,axis,1,[...basis,offset]);
 assert(Math.abs(pose.position[2]-start[2])>10);
 const back=nearbyBridgeOffset(pose.position,pose.basis[3].map(x=>-x),axis,1,pose.basis);
 back.position.forEach((v,i)=>near(v,start[i]));
 for(let k=0;k<3;k++)back.basis[k].forEach((v,i)=>near(v,basis[k][i]));
}
for(const [width,height] of [[400,720],[900,650]]){
 const f=fixture({width,height}),r=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  r.loadScene('nearby-wormhole-loop');
  const id=r.bridgeObjectId,b=r.configCache.bridgeRadius,axis=r.configCache.primaryBasis[2],craft=r.objectById.get(id);
  const pos=id=>dot(r.getFocusFrame(id).position,axis)/b;
  const proj=id=>{
   const target=r.getFocusFrame(id),frame=r.cameraFrame,delta=target.position.map((x,i)=>x-frame.observer[i]);
   const depth=dot(delta,frame.forward),aspect=width/height,fov=.83*Math.max(1,1.35/aspect);
   assert(depth>0);
   return {x:.5+dot(delta,frame.right)/(depth*fov*aspect),y:.5-dot(delta,frame.up)/(depth*fov),radius:target.radius/(depth*fov*aspect)};
  };
  assert.equal(r.state.nebula,false);assert.equal(r.state.bridgeOtherNebula,false);assert(!r.hasBridgeHardware());
  let now=1000;r.now=()=>now;r.lastTime=now;r.sceneLoad=null;r.update({paused:false});
  const step=()=>{r.advanceSimulation(now+=50);r.fillObjects();r.updateCameraFrame();};
  let shipX=pos(id),eyeX=dot(r.cameraFrame.observer,axis)/b,crossings=0,eyeCrossings=0;
  for(let i=1;i<=680;i++){
   step();
   const x=pos(id),eye=dot(r.cameraFrame.observer,axis)/b;
   near((coordinate(x)-coordinate(shipX)+lap)%lap,.05);
   near(dot(r.getFocusFrame(id).frame[2],axis),1);
   if(shipX-x>10)crossings++;
   if(eyeX-eye>10){assert.equal(crossings,eyeCrossings+1);eyeCrossings++;}
   assert.equal(r.getBridgeStage().open,1);assert(r.validateFrameGeometry());
   assert.equal(r.sceneLoad,null);
   if(i===1||i===120){
    const ship=proj(id),mouth=proj('bridge-entry');
    for(const p of [ship,mouth]){assert(p.x-p.radius>.02&&p.x+p.radius<.98);assert(p.y>.12&&p.y<.8);}
    assert(ship.x-mouth.x>.32);
    const reading=enterpriseMotionReading(r,craft,r.getFlightState(),0);
    near(reading.speed,b*REFERENCE_RG_METERS,1e-5);assert(!reading.effectiveWarp);
   }
   shipX=x;eyeX=eye;
  }
  assert.equal(crossings,2);assert.equal(eyeCrossings,2);
  r.update({paused:true});const paused=pos(id);step();near(pos(id),paused);
  r.update({paused:false});
  // Give authority back just before a crossing, inside the three-second
  // manual-to-auto blend. No intermediate exterior position may skip a lap.
  while(pos(id)<separation-1.5)step();
  r.setNavigationMode(id,'manual');near(r.getFlightState().speedMetersPerSecond,b*REFERENCE_RG_METERS,1e-5);
  step();const handoff=pos(id);r.setNavigationMode(id,'auto');near(pos(id),handoff);
  let last=pos(id),gates=0;
  for(let i=0;i<65;i++){step();const x=pos(id);near((coordinate(x)-coordinate(last)+lap)%lap,.05);if(last-x>10)gates++;last=x;}
  assert.equal(gates,1);assert.equal(r.state.warp,false);
  for(const focus of ['bridge-entry','bridge-pair']){
   assert(r.focusTarget(focus));
   const saved=parseScene(serializeScene(r));assert.equal(saved.focusId,focus);
   const before=pos(id);restoreRenderer(r,saved);near(pos(id),before);
  }
  const a=proj('bridge'),z=proj('bridge-entry');assert(Math.abs(a.x-z.x)>.5);
  assert([a,z].every(p=>p.x-p.radius>.05&&p.x+p.radius<.95));
 }finally{r.dispose();}
}
console.log('PASS: constant-speed straight coast, reciprocal mouth transport, framed mobile/desktop cameras, repeated open crossings, save/restore and handoff.');
