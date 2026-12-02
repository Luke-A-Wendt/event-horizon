import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {fixture} from './render-fixture.mjs';
import {parseScene,serializeScene} from '../dist/scene-file.js';
import {restoreRenderer} from '../dist/render-state.js';
const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
try{
 r.loadScene('empty-space');r.sceneLoad=null;
 const [a,b,c]=[1000,3600,8100].map((x,i)=>r.addChildObject('space','gate',{x,z:24,name:'Gate '+(i+1)}).id);
 const pod=r.addJanusAtGate(b);
 assert(r.startGateTransit(pod.id,a,a).error);
 assert.match(r.startGateTransit(pod.id,a,c).error,/100 m/);
 assert.equal(r.getJanusBridge(pod.id).currentId,b);
 const pairs=[[b,c],[c,a],[a,b]],nodes=pairs.map(([entryGateId,exitGateId])=>({targetId:exitGateId,entryGateId,exitGateId}));
 assert(r.setFlightSequence(pod.id,nodes,{active:true,loop:false}));
 assert.deepEqual(r.getFlightSequence(pod.id).nodes.map(n=>[n.entryGateId,n.exitGateId]),pairs);
 let now=1000;r.now=()=>now;r.lastTime=now;r.state.paused=false;
 const second=r.addChildObject('space','janusPod');
 let lastCount=0,restored=false;const passed=[];
 for(let i=0;i<3000;i++){
  now+=50;r.advanceSimulation(now);r.fillObjects();
  const p=r.getJanusBridge(pod.id);
  if(p.stage==='gateApproach'&&p.progress>.5&&!restored){
   assert(r.setNavigationMode(second.id,'manual'));
   const previous=r.getFlightSequence(second.id);
   assert(r.startGateTransit(second.id,b,c).error,'Busy gates reject a second pilot');
   assert.equal(r.getNavigationState(second.id).mode,'manual');
   assert.deepEqual(r.getFlightSequence(second.id),previous);
   r.setNavigationMode(second.id,'auto');r.setFreeDrive(false);
   const doc=parseScene(serializeScene(r));restoreRenderer(r,doc);r.lastTime=now;r.sceneLoad=null;r.state.paused=false;restored=true;
  }
  if(p.exchanges!==lastCount){
   assert.equal(p.exchanges,lastCount+1);lastCount++;
   passed.push([p.entryGateId,p.exitGateId]);
   assert.equal(r.gateOpenFor(p.entryGateId),1);assert.equal(r.gatePeerFor(p.exitGateId),p.entryGateId);
   assert.equal(r.gateOpenFor([a,b,c].find(g=>!passed.at(-1).includes(g))),0);
  }
  if(lastCount===3&&!p.active&&!p.auto){assert.equal(p.currentId,b);break;}
 }
 assert(restored);assert.deepEqual(passed,pairs);
 assert.equal(r.getJanusBridge(pod.id).currentId,b);assert.equal(r.getJanusBridge(pod.id).auto,false);
 console.log('PASS: three explicit gate passages, exclusive pairing, full aperture at crossing, save/resume, and final hold.');
}finally{r.dispose();}
