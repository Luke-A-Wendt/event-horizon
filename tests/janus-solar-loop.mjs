import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {REFERENCE_RG_METERS} from '../dist/objects.js';
import {fixture} from './render-fixture.mjs';
import {JANUS_SOLAR_TOUR} from '../dist/janus-solar-tour.js';

const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
try{
 r.loadScene(JANUS_SOLAR_TOUR.id);r.sceneLoad=null;r.state.paused=false;r.lastTime=1000;
 const pod=r.objectById.get(r.focusId),expected=JANUS_SOLAR_TOUR.janusRoute.destinations;
 const visits=[],links=new Set();
 let previousClock=0,exchanges=0;
 for(let tick=0;tick<=4000;tick++){
  if(tick)r.advanceSimulation(1000+100*tick);
  r.fillObjects();
  const state=r.getJanusBridge(pod.id),clock=r.getObjectClock(pod.id);
  assert(!r.state.warp&&!pod.warpEnabled);
  assert(clock.properSeconds>=previousClock);previousClock=clock.properSeconds;exchanges=state.exchanges;
  const gateId=state.stage==='gateApproach'?state.entryGateId:state.stage==='gateDeparture'?state.exitGateId:state.currentId;
  const gate=r.frameById.get(gateId),ship=r.frameById.get(pod.id);
  assert.equal(gate.type,'gate');
  const pos=f=>f.janusLocalPosition||f.position;
  const delta=pos(ship).map((x,i)=>x-pos(gate)[i]);
  const distance=Math.hypot(...delta)*REFERENCE_RG_METERS;
  assert(distance<=100.15,gate.name+' relative distance '+distance+' m');
  if(state.active){
   assert.notEqual(state.entryGateId,state.exitGateId);
   links.add(state.entryGateId+'–'+state.exitGateId);
  }else{
   assert.equal(state.currentKind,'gate');assert(r.objectById.get(gate.parentId)?.radiusMeters>0);
   if(visits.at(-1)!==gate.catalogId)visits.push(gate.catalogId);
   if(visits.length>expected.length)break;
  }
 }
 assert.deepEqual(visits,[...expected,expected[0]]);
 assert.equal(exchanges,expected.length);assert.equal(links.size,expected.length);
 console.log('PASS: Janus visits all twelve orbital gates, staying within 100 m of the active gate throughout the circuit.');
}finally{r.dispose();}
