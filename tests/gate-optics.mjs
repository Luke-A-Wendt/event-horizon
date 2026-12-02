import assert from 'node:assert/strict';
import {gateView} from '../dist/gate-optics.js';
import {BlackHoleRenderer,metricOctDirection} from '../dist/renderer.js';
import {fixture} from './render-fixture.mjs';

const source={id:'entry',janusChart:'sol'};
const exit={id:'exit',parentId:'planet',janusChart:'m31',position:[1e22,0,0],janusLocalPosition:[480000100,0,0]};
const host={id:'planet',type:'planet',radius:100,parentId:'star',position:[1e22,0,0],janusLocalPosition:[480000300,0,0]};
const star={id:'star',type:'star',janusLocalPosition:[480000300,400,0]};
const r={frameById:new Map([source,exit,host,star].map(o=>[o.id,o])),gatePeerFor:()=>exit.id};
const remote=gateView(r,source);
assert.deepEqual(remote.center,[2,0,0]);
assert.deepEqual(remote.light,[0,1,0]);
assert(remote.skyRotation>0);
exit.parentId='space';
assert.equal(gateView(r,source).host,null);
assert.equal(gateView(r,source).skyRotation,remote.skyRotation);
r.gatePeerFor=()=>null;
assert.equal(gateView(r,source),null);

// The station axis is a property of the route, independent of the camera. A
// reverse lookup swaps hosts, reverses the exterior normal and inverts sky rotation.
source.type=exit.type='gate';
source.parentId='moon';source.position=[20,0,0];
const moon={id:'moon',type:'moon',radius:4,position:[32,0,0],janusChart:'sol'};
host.janusChart='m31';exit.parentId=host.id;
r.frameById.set(moon.id,moon);
r.janusRoutes={pod:{stage:'gateApproach',passage:{entryGateId:source.id,exitGateId:exit.id,start:[0,-3,4]}}};
r.gatePeerFor=id=>id===source.id?exit.id:source.id;
const fromEarth=gateView(r,source),fromM31=gateView(r,exit);
assert.deepEqual(fromEarth.center,fromM31.near.center);
assert.deepEqual(fromM31.center,fromEarth.near.center);
assert.deepEqual(fromEarth.axis,[0,-.6,.8]);
assert.deepEqual(fromM31.axis,fromEarth.axis.map(v=>-v));
assert.equal(fromEarth.skyRotation,-fromM31.skyRotation);

// A gate can float freely or be attached to a station. Use world-space
// geometry in its chart regardless of the gate's position in the tree.
exit.parentId='space';r.objects=[host,moon];
assert.equal(gateView(r,source).host,host);
exit.parentId='station';r.frameById.set('station',{id:'station',type:'iss',parentId:host.id});
assert.equal(gateView(r,source).host,host);

// Exercise the ordinary render entry points across a complete chart change.
// During the first return leg, the same gate describes its new peer from the
// opposite end of the flight. The local host retains a render slot even when
// the camera sees it only along a bent ray.
for(const scene of ['earth-andromeda-bridge','janus-solar-tour']){
 const renderer=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  renderer.loadScene(scene);renderer.lastTime=1000;renderer.state.paused=false;
  const sides=new Set();
  for(let tick=1;tick<400;tick++){
   renderer.advanceSimulation(1000+100*tick);renderer.fillObjects();renderer.updateCameraFrame();
   const route=renderer.janusRoutes[renderer.focusId];
   if(!route?.passage||route.exchanges>1||renderer.gateOpenFor(route.passage.entryGateId)<.95)continue;
   const leaving=route.stage==='gateDeparture';
   const gate=renderer.frameById.get(leaving?route.passage.exitGateId:route.passage.entryGateId);
   const remote=gateView(renderer,gate),i=gate.index;
   assert(i>=0,scene+' current gate has an optical slot');
   assert(remote.near.host?.index>=0);
   assert.equal(renderer.renderObjects[remote.near.host.index].id,gate.parentId);
   const [x,y,localIndex]=renderer.gateFrameData.slice(i*3,i*3+3),oct=metricOctDirection(remote.axis);
   assert(Math.hypot(x-oct[0],y-oct[1])<1e-6);
   assert.equal(localIndex,remote.near.host.index);
   const peer=renderer.frameById.get(renderer.gatePeerFor(gate.id));
   assert.equal(remote.host.id,peer.parentId);
   sides.add(gate.id);
   if(sides.size===2&&route.stage==='gateApproach'&&route.exchanges===1)break;
  }
  assert.equal(sides.size,2);
 }finally{renderer.dispose();}
}
console.log('PASS: reciprocal gate orientation, local and destination worlds, optical slots across both active charts.');
