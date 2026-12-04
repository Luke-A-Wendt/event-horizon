import assert from 'node:assert/strict';
import {fixture} from './render-fixture.mjs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {CpuRenderer} from '../dist/cpu-renderer.js';
import {objectRadiusMeters,JANUS_THRUST_MAX_G,OBJECT_DIMENSIONS} from '../dist/objects.js';
import {snapshotRenderer,restoreRenderer} from '../dist/render-state.js';
import {serializeScene,parseScene} from '../dist/scene-file.js';
import {speedForWarp,JANUS_YAW_ACCELERATION,FLIGHT_STANDARD_GRAVITY as G} from '../dist/flight-dynamics.js';
import {janusExhaust} from '../dist/janus-mesh.js';

const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false});
const mirror=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false});
try{
 r.loadScene('shuttle-space');const s=r.objects.find(o=>o.hullModel==='janusPod'),id=s.id;
 assert.equal(OBJECT_DIMENSIONS.janusPod.lengthMeters,5.4);assert.equal(objectRadiusMeters('janusPod')*1.60,5.4);
 assert(r.setNavigationMode(id,'manual'));r.state.paused=false;r.sceneLoad=null;r.lastTime=1000;
 const step=(n=1)=>{for(let i=0;i<n;i++){r.advanceSimulation(r.lastTime+100);r.fillObjects();r.updateCameraFrame();}};
 const f=()=>r.getFlightState();assert.equal(f().flightMode,'impulse');assert.equal(f().maxThrustG,JANUS_THRUST_MAX_G);
 assert(!r.warpMotionState().active);assert.equal(f().warpFactor,0);
 r.setFlightPower(99);assert.equal(f().thrustSettingG,.3);step(10);assert(Math.abs(f().speed-.3*G)<1e-5);
 assert.equal(r.getObjectClock(id).crewLoadG,.3);assert(s.clock.properSeconds>0);
 s.flight.thrust=2.7;s.flight.brakeInitialSpeed=2.7;s.flight.brakeSpeed=true;
 const legacy=parseScene(serializeScene(r)),restored=legacy.objects.find(o=>o.id===id).flight;
 assert.equal(restored.thrust,.3);assert.equal(restored.brakeInitialSpeed,.3);assert.deepEqual(restored.velocity,s.flight.velocity);
 restoreRenderer(mirror,legacy);assert.equal(mirror.getFlightState().thrustSettingG,.3);
 r.setFlightPower(.04);assert.equal(f().thrustSettingG,.04);
 r.setFlightPower(0);const coast=[...f().velocity],heading=[...f().basis[2]];
 r.setFlightHeading(65);step(2);assert.notDeepEqual(f().basis[2],heading);assert(f().steeringInput);
 step(70);assert.deepEqual(f().velocity,coast);assert(!r.warpMotionState().active);
 const p=f().position;assert(!r.setPodPropulsion(id,'warp'));assert(!r.setObjectWarp(id,true));assert(!r.setFlightMode('warp'));
 assert.deepEqual(f().position,p);assert.deepEqual(f().velocity,coast);assert(!r.warpMotionState().active);
 // Recreate a legacy warp save with a velocity retained from impulse mode.
 const prior=r.state.warp;r.state.warp=true;r.state.warpFactor=3;r.warpObjectId=id;
 s.warpEnabled=true;s.podPropulsion='warp';Object.assign(s.flight,{mode:'warp',warpSetting:3,speed:speedForWarp(3),impulseVelocity:coast});
 const saved=parseScene(serializeScene(r));restoreRenderer(mirror,saved);
 assert.equal(mirror.getFlightState().flightMode,'impulse');assert.deepEqual(mirror.getFlightState().velocity,coast);assert(!mirror.warpObjectId&&!mirror.state.warp);
 assert.deepEqual(mirror.getFlightState().position,p);assert.equal(mirror.getObjectClock(id).properSeconds,s.clock.properSeconds);
 s.podPropulsion='impulse';s.flight.mode='impulse';s.flight.speed=Math.hypot(...coast);s.flight.warpSetting=0;delete s.flight.impulseVelocity;
 r.state.warp=prior;r.state.warpFactor=0;s.warpEnabled=false;r.warpObjectId=null;
 restoreRenderer(mirror,snapshotRenderer(r,{includeObjects:false,objectIds:[id]}));
 assert.equal(mirror.getFlightState().flightMode,'impulse');assert.deepEqual(mirror.getFlightState().velocity,coast);
 assert.equal(parseScene(serializeScene(r)).objects.find(o=>o.id===id).podPropulsion,'impulse');
 const added=r.addChildObject('space','janusPod');assert.equal(added.type,'enterprise');assert.equal(added.hullModel,'janusPod');assert.equal(added.name,'NASA Janus');
 assert(r.setNavigationMode(added.id,'manual'));assert.equal(f().flightMode,'impulse');assert(!r.setPodPropulsion(id,'warp'),'a parked craft cannot commandeer the field');assert(!r.setPodPropulsion(added.id,'warp'));
 const explorer=r.objects.find(o=>o.type==='enterprise'&&!o.hullModel);
 assert(r.setObjectWarp(explorer.id,true));
 assert(r.setNavigationMode(added.id,'manual'));
 assert.equal(r.warpObjectId,explorer.id);assert(r.state.warp&&explorer.warpEnabled);
 assert(!r.getObjectClock(added.id).protectedClock);
 const simultaneous=parseScene(serializeScene(r));
 assert.equal(simultaneous.warpObjectId,explorer.id);assert(simultaneous.state.warp);

}finally{mirror.dispose();r.dispose();}
const cpu=new CpuRenderer(fixture().canvas,{autoStart:false,bindControls:false});
try{cpu.loadScene('shuttle-space');const pod=cpu.objects.find(o=>o.hullModel==='janusPod');assert(cpu.setNavigationMode(pod.id,'manual'));assert(cpu.setFlightPower(2));assert.equal(cpu.getFlightState().thrustSettingG,.3);assert(!cpu.setPodPropulsion(pod.id,'warp'));assert.equal(cpu.getFlightState().warpFactor,0);}finally{cpu.dispose();}
console.log('PASS: true-size addable Janus, steerable 0.3g impulse, thruster-only flight, legacy warp velocity migration, save/resume, CPU and worker pose snapshots.');

// Measure angular impulse from the actual held-orbit and free-flight helm.
// Uniform rotation and straight-line coasting require no firing.
for(const Renderer of [BlackHoleRenderer,CpuRenderer]){
 const sim=new Renderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  sim.loadScene('earth-andromeda-bridge');sim.sceneLoad=null;
  const pod=sim.objects.find(o=>o.hullModel==='janusPod');
  sim.setNavigationMode(pod.id,'manual');sim.state.paused=false;
  let now=1000;sim.now=()=>now;sim.lastTime=now;
  pod.flight.orbitHold=true;sim.setFlightHeading(-125);
  const tick=()=>{
   const previous=pod.flight.angularVelocity;now+=50;sim.advanceSimulation(now);sim.fillObjects();
   const frame=sim.frameById.get(pod.id),yaw=(pod.flight.angularVelocity-previous)/(.05*JANUS_YAW_ACCELERATION);
   assert(Math.abs(yaw)<=1+1e-8);assert(Math.abs(frame.warpYawJet-yaw)<1e-7);
   return frame;
  };
  let spin=false,coast=false,brake=false;
  for(let i=0;i<130;i++){
   const frame=tick(),jet=frame.warpYawJet;
   assert.equal(frame.warpImpulse,0);spin||=jet>.99;coast||=jet===0&&pod.flight.angularVelocity>.5;brake||=jet<-.99;
  }
  assert(spin&&coast&&brake);assert(Math.abs(sim.getFlightState().headingDegrees+125)<1e-8);
  sim.setFlightPower(.15);assert.equal(tick().warpImpulse,.5);sim.setFlightHeading(50);
  assert(tick().warpYawJet<0);sim.brakeFlight('speed');
  for(let i=0;i<25;i++)tick();
  assert.equal(tick().warpImpulse,0);const velocity=pod.flight.velocity.slice();
  for(let i=0;i<100;i++)tick();
  assert.deepEqual(pod.flight.velocity,velocity);
 }finally{sim.dispose();}
}
// Sample the outer tips of the four Canvas jets. The reaction is opposite
// the exhaust. Their lateral impulses cancel, and their yaw torques add.
for(const command of [-1,1]){
 const mesh=janusExhaust(0,command),tips=mesh.vertices.filter(p=>Math.abs(p[0])>.67);
 assert(tips.length>0);assert(tips.some(p=>p[2]>0)&&tips.some(p=>p[2]<0));
 assert(tips.some(p=>p[1]>0)&&tips.some(p=>p[1]<0));
 for(const [x,,z] of tips)assert.equal(Math.sign(-x*z),command);
}
assert.equal(janusExhaust(0,0).faces.length,0);
console.log('PASS: Janus spin-up, free yaw, counterthrust, throttle rundown and unpowered coast match both renderers.');
