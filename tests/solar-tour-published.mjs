import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {fixture} from './render-fixture.mjs';
import {publishedWorker} from './published-worker-fixture.mjs';
import {renderSignature} from '../dist/render-state.js';

// Exercise the *packaged* foreground simulation as well as the worker. Stop
// just before the DOM entrypoint: all dependencies and their exports have
// exactly the scope/values they have in the hosted page.
const path=new URL('../dist/',import.meta.url);
const read=file=>readFileSync(new URL(file,path),'utf8');
const entry=JSON.parse(read('assets/entry-manifest.json')).current.find(n=>n.startsWith('entry-app-'));
assert(read('index.html').includes(entry),'The entry under test must be served.');
const web=read('assets/'+entry),end=web.lastIndexOf('// Module: app.js\n');
assert(end>0);
const f=fixture({width:900,height:660}),scope={window:globalThis.window,document:globalThis.document,ResizeObserver:globalThis.ResizeObserver,requestAnimationFrame:()=>1,cancelAnimationFrame(){},performance,structuredClone,AbortController,Blob,setTimeout,clearTimeout,console};
vm.runInNewContext(web.slice(0,end)+'globalThis.release={R:__modules["renderer.js"].BlackHoleRenderer,snapshot:__modules["render-state.js"].snapshotRenderer,workerBlob:__modules["render-worker-bundle.js"].renderWorkerBlob,presets:__modules["config.js"].SCENE_PRESETS};})();',scope,{filename:entry});
const {R,snapshot,presets,workerBlob}=scope.release;
const hostedWorker=new vm.Script(await workerBlob().text(),{filename:'hosted-render-worker.js'});
assert(!presets.some(p=>p.id==='kardashev-2'),'The public scene catalog must no longer list Type II.');
assert(presets.some(p=>p.id==='kardashev-1'));assert(presets.some(p=>p.id==='janus-solar-tour'));
const r=new R(f.canvas,{bindControls:false,autoStart:false,deferProgram:true});
const gpu=publishedWorker(false,900,660,hostedWorker),cpu=publishedWorker(true,390,700,hostedWorker);
function present(label,actor=null){
 r.fillHoles();r.fillObjects();r.updateCameraFrame();assert(r.validateFrameGeometry(),r.geometryError);
 const packet=actor?snapshot(r,{includeObjects:false,objectIds:[actor.id]}):snapshot(r);
 gpu.present(packet,label);cpu.present(packet,label);
}
try{
 r.loadScene('kardashev-1');present('Type I Earth');
 for(const id of ['janus-solar-tour','earth-andromeda-bridge','earth-proxima-gates','bridge']){
  r.loadScene(id);
  const pod=r.objects.find(o=>o.hullModel==='janusPod');
  const gates=r.objects.filter(o=>o.type==='gate');
  const placed=gates.length>0;
  assert.equal(r.focusId,pod.id);assert(r.state.paused&&!r.state.warp);
  if(id==='janus-solar-tour')assert(r.objects.length>=500,'Full Solar System catalog must be present.');
  const nearby=()=>r.getJanusBridge(pod.id);
  const side=()=>placed?nearby().exchanges:Number(r.getBridgeStage().far);
  const opening=()=>placed?Math.max(...gates.map(g=>r.gateOpenFor(g.id))):r.getBridgeStage().open;
  const initialSide=side();
  if(placed)assert(gates.some(g=>g.id===nearby().currentId),'Janus starts at a real, orbiting gate.');
  present(id+' at departure gate');
  let now=1000;r.now=()=>now;r.lastTime=now;r.sceneLoad=null;r.update({paused:false});
  let opened=false,crossed=false,cleared=false,approachSignature,approachPrograms;
  for(let tick=1;tick<=600&&!cleared;tick++){
   now+=100;r.advanceSimulation(now);r.fillObjects();
   assert(!pod.warpEnabled&&!r.state.warp);
   const open=opening();
   if(!opened&&open>.05&&open<.98){
    present(id+' opening from entry side',pod);opened=true;
    approachSignature=renderSignature(r);approachPrograms=gpu.hardware.programs.length;
   }
   if(!crossed&&side()!==initialSide){
    assert.equal(open,1,id+' crosses a fully open aperture');
    assert.equal(renderSignature(r),approachSignature,id+' crossing retains the loaded view');
    present(id+' emerging at exit gate',pod);crossed=true;
    assert.equal(gpu.hardware.programs.length,approachPrograms,id+' exit reuses the compiled approach program');
   }
   if(crossed&&open===0){
    present(id+' closed behind Janus',pod);cleared=true;
   }
  }
  assert(opened&&crossed&&cleared,id+' must present the opening, crossing and closing.');
 }
 // Exercise the same built controller and worker as the gallery. A crossing
 // changes the view through the mouth without changing the loading signature.
 for(const id of ['nearby-wormhole-loop','bridge-nebulae']){
  r.loadScene(id);present(id+' distant approach');
  const programs=gpu.hardware.programs.length;
  let now=1000,crossings=0,previous=r.getBridgeStage();
  r.now=()=>now;r.lastTime=now;r.sceneLoad=null;r.update({paused:false});
  for(let tick=0;tick<1400&&crossings<2;tick++){
   const signature=renderSignature(r);
   now+=100;r.advanceSimulation(now);r.fillObjects();
   const stage=r.getBridgeStage();
   assert.equal(stage.open,1,id+' remains open throughout the journey');
   assert(!stage.hardware);
   const crossed=id==='nearby-wormhole-loop'?stage.l<previous.l:stage.far!==previous.far;
   if(crossed){
    assert.equal(renderSignature(r),signature);
    present(id+' crossing '+(++crossings));
    assert.equal(gpu.hardware.programs.length,programs,id+' crossing reused its GPU program');
   }
   previous=stage;
  }
  assert.equal(crossings,2,id+' repeated its passage');
 }
}finally{gpu.dispose();cpu.dispose();r.dispose();}
console.log('PASS: packaged gates open and close, and both permanent bridges repeat on desktop GPU and mobile CPU renderers.');
