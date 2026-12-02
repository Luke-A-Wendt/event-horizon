import assert from 'node:assert/strict';
import {CpuCommandCanvas} from '../dist/cpu-commands.js';
import {CpuRenderer} from '../dist/cpu-renderer.js';
import {fixture} from './render-fixture.mjs';

for(const scene of ['earth-andromeda-bridge','janus-solar-tour','shuttle-space']){
 const view=fixture(),canvas=new CpuCommandCanvas();
 canvas.getBoundingClientRect=view.canvas.getBoundingClientRect;
 const r=new CpuRenderer(canvas,{autoStart:false,bindControls:false});
 try{
  r.loadScene(scene);r.sceneLoad=null;r.setQuality('high');
  const pod=r.objects.find(o=>o.hullModel==='janusPod');
  assert(pod);
  r.focusTarget(pod.id,'track');r.camera={...r.target};
  for(const lensing of [true,false]){
   r.update({lensing});canvas.beginFrame();r.render(1000,false,true);
   const commands=canvas.takeFrame().commands;
   assert(commands.some(c=>c[0]==='fillPolygon'),'The CPU path draws the ship mesh');
   assert(commands.length<20000);
   assert(!commands.some(c=>c[0]==='janusOptics'),'A focused shuttle never distorts the scene around its own hull');
   assert.equal(r.state.warp,false);
  }
 }finally{r.dispose();}
}
console.log('PASS: CPU command frames draw Janus without a centered aperture, both with and without scene lensing.');
