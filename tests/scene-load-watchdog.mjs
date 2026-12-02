import assert from 'node:assert/strict';
import {RenderHost} from '../dist/render-host.js';
import {renderSignature,snapshotRenderer} from '../dist/render-state.js';
import {installRenderWorker} from '../dist/render-worker.js';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {fixture} from './render-fixture.mjs';

const original=globalThis.Worker,workers=[];
globalThis.Worker=class {
 constructor(){this.listeners=new Map();this.messages=[];workers.push(this);}
 addEventListener(name,handler){this.listeners.set(name,handler);}
 postMessage(message){this.messages.push(message);}
 terminate(){this.terminated=true;}
 emit(data){this.listeners.get('message')?.({data});}
};
function setup(){
 const {canvas}=fixture();
 const decorate=node=>Object.assign(node,{transferControlToOffscreen:()=>({}),cloneNode:()=>decorate({...node,listeners:new Map()}),replaceWith(){}});
 const host=new RenderHost(decorate(canvas));let now=host.now();host.now=()=>now;
 function tick(ms){now+=ms;host.checkSceneLoad();}
 function advance(ms,onTick){
  for(let t=250;t<=ms;t+=250){tick(250);onTick?.(workers.at(-1));}
 }
 const ready=worker=>worker.emit({type:'ready',available:true});
 const finish=(worker,signature=renderSignature(host))=>worker.emit({type:'status',stats:{frameReady:true,renderedSignature:signature,sceneRevision:host.sceneRevision}});
 return {host,tick,advance,ready,finish};
}
try{
 // Never-ready worker, including background suspension, followed by a valid
 // first frame. An obsolete message cannot complete the replacement attempt.
 {
  const {host,advance,ready,finish}=setup();const first=workers.at(-1);
  host.loadScene('solar-system-natural');const revision=host.sceneRevision;
  advance(6500);assert(!first.terminated);
  document.hidden=true;document.emit('visibilitychange');advance(95000);document.hidden=false;document.emit('visibilitychange');
  advance(6500);
  const second=workers.at(-1);assert.notEqual(first,second);assert(first.terminated);
  assert.equal(host.getDiagnostics().recoveryAttempt,1);
  assert.equal(host.sceneRevision,revision);assert.equal(host.sceneId,'solar-system-natural');
  const init=second.messages.find(m=>m.type==='init');
  assert.equal(init.snapshot.objects.length,host.objects.length);assert(host.objects.length>500);
  ready(second);
  assert(!second.messages.some(m=>m.type==='state'&&m.snapshot.objects),'No second full catalog after the replacement worker accepts its snapshot');
  finish(first);assert.equal(host.sceneLoad.state,'loading');finish(second);
  assert.equal(host.sceneLoad.state,'ready');assert.equal(host.getDiagnostics().recoveryAttempt,0);
  host.dispose();
 }
 // Two silent workers produce an actionable failure without reloading or
 // silently changing rendering modes. One unanswered probe per worker.
 {
  const {host,advance}=setup(),first=workers.at(-1),base=workers.length;
  advance(45000);
  assert.equal(workers.length,base+1);assert.equal(host.sceneLoad.state,'failed');
  assert.match(host.sceneLoad.error,/restarted renderer/);
  assert.equal(first.messages.filter(m=>m.type==='frame-probe').length,1);
  assert.equal(workers.at(-1).messages.filter(m=>m.type==='frame-probe').length,1);
  assert(!host.cpu);assert.equal((await host.startup).workerFailed,true);host.dispose();
 }
 // A cold, blocking first GPU draw can legitimately take 20+ seconds.
 // A responding compiler can take longer still. Neither loses its context.
 for(const phase of ['drawing','compiling']){
  const {host,advance,ready,finish}=setup(),worker=workers.at(-1);ready(worker);
  worker.emit({type:'render-phase',phase,signature:renderSignature(host),sceneRevision:host.sceneRevision});
  let answered=0;
  advance(phase==='compiling'?50000:26000,w=>{
   const probe=w.messages.at(-1);
   if(phase==='compiling'&&probe?.type==='frame-probe'&&probe.id!==answered){answered=probe.id;w.emit({type:'probe-reply',id:probe.id});}
  });
  assert(!worker.terminated,phase);finish(worker);assert.equal(host.sceneLoad.state,'ready');host.dispose();
 }
 // A healthy worker can answer messages while an asynchronous GPU fence
 // never completes. It gets one fresh renderer within the cold-load budget.
 {
  const {host,advance,ready,finish}=setup(),worker=workers.at(-1);ready(worker);
  worker.emit({type:'render-phase',phase:'drawing',signature:renderSignature(host),sceneRevision:host.sceneRevision});
  advance(36000,w=>{const p=w.messages.at(-1);if(w===worker&&p?.type==='frame-probe')w.emit({type:'probe-reply',id:p.id});});
  const replacement=workers.at(-1);assert.notEqual(replacement,worker);ready(replacement);finish(replacement);
  assert.equal(host.sceneLoad.state,'ready');host.dispose();
 }
 // If WebGL disappears after the original startup promise already settled,
 // the retry UI must still receive a terminal result, even for a direct fallback.
 {
  const {host,ready}=setup(),worker=workers.at(-1);ready(worker);await host.startup;
  host.restartRendering();const next=workers.at(-1);host.canvas.getContext=()=>null;
  next.emit({type:'ready',available:false});
  await new Promise(resolve=>setTimeout(resolve,450));
  const state=host.getState();assert.equal(state.sceneLoadState,'failed');assert(!state.awaitingBackendChoice);
  assert.match(state.sceneLoadError,/could not restart/);host.dispose();
 }
}finally{if(original)globalThis.Worker=original;else delete globalThis.Worker;}

// Use the real worker/renderer and intentionally never deliver a single
// animation callback. The timer's first probe submits the frame and the next
// retires its fence; a backgrounded view or obsolete scene doesn't draw.
const f=fixture(),source=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true});
source.loadScene('bridge');source.sceneRevision=5;const snapshot=snapshotRenderer(source),signature=renderSignature(source);source.dispose();
const wf=fixture(),messages=[];
const w=installRenderWorker({postMessage:m=>messages.push(m),addEventListener(){},close(){}});
await w.handle({type:'init',snapshot,signature,canvas:wf.canvas,viewport:{width:320,height:240,dpr:1}});
let now=2000;w.renderer.now=()=>now;
const probe=(sig=signature)=>w.handle({type:'frame-probe',id:++now,signature:sig,sceneRevision:5});
await probe('stale');assert.equal(wf.draws,0);
await w.handle({type:'visibility',hidden:true});await probe();assert.equal(wf.draws,0);
await w.handle({type:'visibility',hidden:false});await probe();assert(wf.draws>0);
now+=1000;await probe();assert(messages.some(m=>m.type==='status'&&m.stats.frameReady&&m.stats.renderedSignature===signature));
assert.equal(w.renderer.time,snapshot.time);assert(wf.calls.finish===0);
wf.canvas.emit('webglcontextlost');assert(w.renderer.contextLost);
assert(!messages.some(m=>m.type==='render-error'&&m.message));
const restoredStart=messages.length;wf.canvas.emit('webglcontextrestored');now+=1000;await probe();now+=1000;await probe();
assert(messages.slice(restoredStart).some(m=>m.type==='status'&&m.stats.frameReady&&m.stats.renderedSignature===signature),'Transient context loss recovers in place');
await w.handle({type:'dispose'});
console.log('PASS: throttled frame callbacks, suspended time, duplicate catalog suppression, blocked startup and GPU fence recovery, cold GPU grace, exact-scene retry, stale messages and bounded failure.');
