import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {fixture} from './render-fixture.mjs';
import {REFERENCE_RG_METERS} from '../dist/objects.js';

const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
const id='earth-andromeda-bridge';
try{
 r.loadScene(id);r.sceneLoad=null;r.state.paused=false;r.lastTime=1000;
 const pod=r.objects.find(o=>o.hullModel==='janusPod'),worlds=['earth','aster-vale'].map(key=>r.objects.find(o=>o.catalogId===key));
 const gates=worlds.map(world=>r.objects.find(o=>o.type==='gate'&&o.parentId===world.id));
 assert(gates.every(Boolean));assert.equal(r.focusId,pod.id);
 let previous=0,crossings=0,underPower=false,seenPhases=[];
 const visits=[],skies=[],seenPairs=new Set();
 for(let tick=0;tick<=1000;tick++){
  if(tick)r.advanceSimulation(1000+tick*100);
  r.fillObjects();
  const route=r.getJanusBridge(pod.id),clock=r.getObjectClock(pod.id);
  assert.equal(r.focusId,pod.id);assert(!r.state.warp&&!pod.warpEnabled);
  assert(clock.properSeconds>=previous,'Cabin clock is monotone across a crossing');
  assert(clock.properSeconds-previous<3,'The short local pass does not charge time for the intergalactic separation');
  if(route.active){
   const thrust=clock.crewLoadG;
   assert(thrust>=0&&thrust<=.3);
   if(thrust>.001&&clock.speedMetersPerSecond>.01)underPower=true;
   if(seenPhases.at(-1)?.name!==route.stage)seenPhases.push({name:route.stage,ticks:0});
   seenPhases.at(-1).ticks++;
   const gate=r.frameById.get(route.stage==='gateApproach'?route.entryGateId:route.exitGateId);
   const coord=f=>f.janusLocalPosition||f.position;
   const ship=coord(r.frameById.get(pod.id)),edge=coord(gate);
   assert(Math.hypot(...ship.map((v,i)=>v-edge[i]))*REFERENCE_RG_METERS<=100.1);
  }
  previous=clock.properSeconds;
  if(route.entryGateId&&route.exitGateId)seenPairs.add(route.entryGateId+'–'+route.exitGateId);
  const sky=r.lastJanusView;
  if(sky!==skies.at(-1))skies.push(sky);
  const local=new Set(r.objectFrames.map(o=>o.catalogId));
  assert(local.has('nasa-janus'));
  assert.equal(local.has('sun'),sky==='sol');assert.equal(local.has('m31-lyra'),sky==='m31');
  if(!route.active){
   assert.equal(route.currentKind,'gate');
   if(visits.at(-1)!==route.currentId)visits.push(route.currentId);
   if(visits.length===3&&route.exchanges===2){crossings=route.exchanges;break;}
  }
 }
 assert.equal(crossings,2);assert(underPower);
 assert.deepEqual(seenPhases.map(p=>p.name),['gateApproach','gateDeparture','gateApproach','gateDeparture']);
 for(const phase of seenPhases)assert(Math.abs(phase.ticks*.1-10)<=.11,phase.name+' time '+phase.ticks*.1);
 assert.deepEqual(visits,[gates[0].id,gates[1].id,gates[0].id]);assert.deepEqual(skies,['sol','m31','sol']);
 assert.deepEqual(seenPairs,new Set([gates[0].id+'–'+gates[1].id,gates[1].id+'–'+gates[0].id]));
 r.loadScene('shuttle-space');const parked=r.objects.find(o=>o.hullModel==='janusPod');assert(!r.getJanusBridge(parked.id).auto);
 r.loadScene(id);const reset=r.getJanusBridge(r.focusId);assert.equal(reset.exchanges,0);assert.equal(reset.currentLabel,'Earth gate');
 assert.equal(r.getObjectClock(r.focusId).properSeconds,0);
 console.log('PASS: two ten-second local passes per crossing, 0.3g crew exposure, chart selection and replay on Earth–Andromeda.');
}finally{r.dispose();}
