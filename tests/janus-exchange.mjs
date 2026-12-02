import assert from 'node:assert/strict';
import {fixture} from './render-fixture.mjs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {restoreRenderer,snapshotRenderer} from '../dist/render-state.js';
import {serializeScene,parseScene} from '../dist/scene-file.js';

const make=()=>new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
const r=make(),copy=make(),worker=make();
try{
 r.loadScene('shuttle-space');
 const pod=r.objects.find(o=>o.hullModel==='janusPod');
 assert(r.setNavigationMode(pod.id,'manual'));
 const start=pod.flight.position.slice();
 for(const target of [{addressLy:[2500000,0,0]}, {position:[42e6,19,730e6]}, 'janus-departure',pod.id]){
  assert.equal(r.startJanusExchange(pod.id,target),false,'Leaving the current chart requires an actual gate pair');
 }
 assert.deepEqual(pod.flight.position,start);
 assert.equal(r.getJanusBridge(pod.id).exchanges,0);
 assert(!r.getJanusExchangeVisual(pod.id));
 restoreRenderer(copy,parseScene(serializeScene(r)));
 restoreRenderer(worker,snapshotRenderer(r));
 for(const vessel of [r,copy,worker]){
  const crew=vessel.objectById.get(pod.id);
  assert.equal(vessel.driveId,pod.id);
  assert.deepEqual(crew.flight.position,start);
  assert.equal(crew.flight.mode,'impulse');
  assert(!vessel.state.warp);
  assert(!vessel.getJanusExchangeVisual(pod.id));
  assert(vessel.objectFrames.length>1,'Other ships remain in formation');
 }
 console.log('PASS: unsupported personal jumps leave the crew and formation in place across worker and file restores.');
}finally{r.dispose();copy.dispose();worker.dispose();}
