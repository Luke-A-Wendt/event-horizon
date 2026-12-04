import './fixtures/shuttle-bridge.mjs';
import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {GATE_LEG_SECONDS} from '../dist/paired-gate-flight.js';
import {fixture} from './render-fixture.mjs';

const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
try{
 r.loadScene('test-shuttle-bridge');r.state.paused=false;r.sceneLoad=null;
 const craft=r.objects.find(o=>o.type==='shuttle');r.stopFlightSequence(craft.id);
 function depart(target){
  assert(r.startTravel(target,{craftId:craft.id}));
  for(let i=0;i<600&&!r.transfer;i++)r.advanceChartStages(.1);
  assert(r.transfer?.active,'The shuttle leaves its parking arc');return r.transfer;
 }
 function reach(route,elapsed){
  while(r.transfer===route&&elapsed-route.elapsed>1e-10)r.advanceChartStages(Math.min(.1,elapsed-route.elapsed));
 }
 const outbound=depart('bridge-far-world');assert(outbound.pairedGate&&outbound.crossing);
 const [first,second]=outbound.parts,crossing=outbound.turnSeconds+GATE_LEG_SECONDS+(first.apertureTime?.extra||0);
 const gateSpeed=second.initialSpeed;assert(gateSpeed>0);assert.equal(first.burn.finalSpeed,gateSpeed);
 reach(outbound,crossing-.001);
 assert.equal(outbound.phaseName,'Approaching gate');assert.equal(craft.flight.thrust,0);
 assert(Math.abs(craft.flight.speed-gateSpeed)<1e-5);
 const previous=craft.flight.basis[2].slice(),clock=craft.clock.properSeconds;
 reach(outbound,crossing+.001);assert.equal(outbound.phaseName,'Passing through gate');
 assert(Math.abs(craft.flight.speed-gateSpeed)<.01,'Same nonzero crossing speed on both sides');
 assert(previous.reduce((dot,x,i)=>dot+x*craft.flight.basis[2][i],0)>.99999);
 assert(craft.clock.properSeconds>=clock);
 reach(outbound,outbound.wallSeconds);assert(!r.transfer);assert.equal(r.bridgeParking[craft.id].targetId,'bridge-far-world');
 const stop=depart('bridge-throat');assert(!stop.crossing);reach(stop,stop.wallSeconds);
 assert(!r.transfer);assert.equal(craft.flight.speed,0);assert.equal(r.bridgeParking[craft.id].targetId,'bridge-throat');
}finally{r.dispose();}
console.log('PASS: matched nonzero speed, heading and clock across a two-sided gate passage, with a zero-speed arrival at an explicitly selected throat.');
