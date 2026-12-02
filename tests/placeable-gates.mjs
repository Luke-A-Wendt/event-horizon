import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {CpuRenderer} from '../dist/cpu-renderer.js';
import {CpuCommandCanvas} from '../dist/cpu-commands.js';
import {parseScene,serializeScene} from '../dist/scene-file.js';
import {OBJECT_TYPES,OBJECT_KIND} from '../dist/objects.js';
import {fixture} from './render-fixture.mjs';

assert(OBJECT_TYPES.some(o=>o.id==='gate'));
for(const Renderer of [BlackHoleRenderer,CpuRenderer]){
 const f=fixture(),canvas=Renderer===CpuRenderer?new CpuCommandCanvas():f.canvas;
 if(Renderer===CpuRenderer)canvas.getBoundingClientRect=f.canvas.getBoundingClientRect;
 const r=new Renderer(canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  r.loadScene('empty-space');r.sceneLoad=null;
  const near=r.addChildObject('space','gate'),far=r.addChildObject('space','gate');
  assert.notEqual(near.x,far.x);assert.notEqual(near.name,far.name);
  const planet=r.addChildObject('space','planet'),orbital=r.addChildObject(planet.id,'gate',{orbitMeters:8e6,radiusMeters:48});
  assert.equal(orbital.parentId,planet.id);
  assert.equal(r.addChildObject(near.id,'planet'),false);
  assert.equal(r.addChildObject('space','janusPod').hullModel,'janusPod');
  r.fillObjects();r.focusTarget(near.id,'track',false,true);r.updateCameraFrame();
  assert.equal(r.getFocusFrame().id,near.id);assert(r.shaderFeatures().gateObjects);
  const tree=r.getObjectTree().find(n=>n.id===near.id);
  assert(tree.canTrack&&!tree.canBoard);
  assert.deepEqual(parseScene(serializeScene(r)).objects.filter(o=>o.type==='gate').map(o=>o.name),[near.name,far.name,orbital.name]);
  assert.equal(r.colorData[4*r.getFocusFrame().index+3],OBJECT_KIND.gate);
  if(Renderer===CpuRenderer){
   const frame=r.getFocusFrame();assert(r.networkGateLayers(frame).some(l=>l.type==='gate-face'));
   frame.bodyParams[0]=1;
   assert(r.networkGateLayers(frame).some(l=>l.type==='gate-throat'));
  }
 }finally{r.dispose();}
}
console.log('PASS: gate catalog, distinct placement, orbital parenting, Janus creation, save/load and rendered cage/aperture.');
