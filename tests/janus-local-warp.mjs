import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {CpuRenderer} from '../dist/cpu-renderer.js';
import {fixture} from './render-fixture.mjs';
for(const Renderer of [BlackHoleRenderer,CpuRenderer]){
 const r=new Renderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  r.loadScene('earth-andromeda-bridge');r.sceneLoad=null;r.state.paused=false;r.lastTime=1000;
  const ship=r.objects.find(o=>o.hullModel==='janusPod');
  assert.equal(r.getJanusBridge(ship.id).currentKind,'gate');
  for(let i=0;i<24;i++){
   r.advanceSimulation(1100+100*i);r.fillObjects();r.updateCameraFrame();
   assert(!ship.warpEnabled&&!r.state.warp&&r.warpObjectId!==ship.id);
   assert(!r.getObjectClock(ship.id).protectedClock);
  }
  assert(r.setNavigationMode(ship.id,'manual'));
  assert.equal(r.getFlightState().flightMode,'impulse');
  assert(!r.setObjectWarp(ship.id,true));
  assert(!r.setFlightMode('warp'));
  assert(r.setFlightPower(1));assert.equal(r.getFlightState().thrustSettingG,.3);
 }finally{r.dispose();}
}
console.log('PASS: station-keeping Janus coasts without a warp field; taking the helm retains its 0.3g drive.');
