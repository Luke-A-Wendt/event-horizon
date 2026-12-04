import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {RenderHost} from '../dist/render-host.js';
import {restoreRenderer} from '../dist/render-state.js';
import {attitudeAngle} from '../dist/flight-attitude.js';
import {fixture} from './render-fixture.mjs';

const create=()=>new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
const copy=basis=>basis.map(axis=>axis.slice());
const shortDistance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
// The host calculated the intermediate poses even when the worker missed
// them. Sample the real compact mailbox and the frames used to draw the hull.
for(const scene of ['warp-excursion','bridge-nebulae'])for(const hz of [15,30]){
 const host=create(),worker=create(),dt=1/hz;
 try{
  let now=1000;host.now=()=>now;host.loadScene(scene);host.sceneLoad=null;host.lastTime=now;host.state.paused=false;
  const ship=host.objects.find(o=>o.type==='enterprise'),queue=host.flightSequences[ship.id];
  host.workerReady=true;host.mailbox={inflight:false,push(packet){restoreRenderer(worker,packet.snapshot);}};
  let anchor,last,turns=0;
  for(let i=0;i<100*hz&&turns<2;i++){
   if(i){now=1000+1000*i*dt;host.advanceSimulation(now);}
   host.fillObjects();host.updateCameraFrame();RenderHost.prototype.queueSnapshot.call(host);
   const hull=worker.getFocusFrame(ship.id),logical=host.getFocusFrame(ship.id);
   assert(attitudeAngle(logical.frame,hull.frame)<1e-6,scene+' parked attitude was lost in worker transport');
   if(last)assert(attitudeAngle(last,hull.frame)<1.2*dt,scene+' jumped during a route handoff');
   last=copy(hull.frame);
   const turn=queue.pointTurn;
   if(turn){
    assert(Math.abs(turn.wallSeconds-5)<1e-8,'reversing should take five viewer seconds');
    anchor??={basis:copy(turn.from),position:hull.position.slice(),start:i*dt-turn.elapsed};
    assert(shortDistance(hull.position,anchor.position)<1e-8,'the hull turns at rest');
    const u=turn.elapsed/5,angle=Math.PI*u*u*u*(10+u*(-15+6*u));
    assert(Math.abs(attitudeAngle(anchor.basis,hull.frame)-angle)<1e-6,'stationary quintic half-turn');
   }else if(anchor){
    assert(Math.abs(i*dt-anchor.start-5)<=dt+1e-7,'a full turnaround occupies five visible seconds');
    assert(Math.abs(attitudeAngle(anchor.basis,hull.frame)-Math.PI)<1e-6,'complete half-turn at each endpoint');
    anchor=null;turns++;
   }
  }
  assert.equal(turns,2);console.log('PASS:',scene,hz+' fps, both five-second endpoint turns reach the render worker.');
 }finally{host.dispose();worker.dispose();}
}
