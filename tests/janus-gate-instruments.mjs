import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {installPilotControls,formatFlightSpeed} from '../dist/pilot-ui.js';
import {gateAnchorId} from '../dist/gate-transit.js';
import {fixture} from './render-fixture.mjs';
import {uiDomFixture} from './ui-dom-fixture.mjs';

const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
const dom=uiDomFixture(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'));
globalThis.document=dom;dom.body=dom.querySelector('body');globalThis.window=dom.createElement('window');
Object.assign(window,{innerWidth:390,innerHeight:700,devicePixelRatio:1,matchMedia:()=>({matches:false})});
Object.defineProperty(Object.getPrototypeOf(dom),'parentElement',{configurable:true,get(){return this.parentNode;}});
const create=dom.createElement;
dom.createElement=t=>{const el=create(t);if(t==='progress')Object.defineProperty(el,'max',{writable:true,value:1});return el;};
const el=id=>dom.getElementById(id);
const ui=installPilotControls({mount:el('pilotControls'),renderer:()=>r,state:()=>r.state,refresh(){}});
try{
 for(const id of ['earth-andromeda-bridge','janus-solar-tour','earth-proxima-gates','bridge']){
  let now=1000;r.now=()=>now;r.loadScene(id);r.sceneLoad=null;r.lastTime=now;r.state.paused=false;
  const pod=r.objects.find(o=>o.hullModel==='janusPod');
  let max=0,seenZero=false,seenIntermediate=false,orbitalFrames=0;
  for(let tick=0;tick<=270;tick++){
   if(tick){now+=100;r.advanceSimulation(now);}
   r.fillObjects();const clock=r.getObjectClock(pod.id);
   const relative=r.state.bridge?clock.speedMetersPerSecond:clock.gateRelativeSpeedMetersPerSecond;
   assert(Number.isFinite(relative)&&relative>=0&&relative<=15.751,id+' cockpit speed '+relative);
   max=Math.max(max,relative);seenZero||=relative<1e-5;seenIntermediate||=relative>2&&relative<10;
   if(!r.state.bridge){
    const frame=r.getFocusFrame(pod.id),distant=Math.hypot(...frame.velocity)*299792458/18;
    assert(Math.abs(clock.distantSpeedMetersPerSecond-distant)<.002,id+' orbital velocity must remain a distant-frame measurement');
    const route=r.janusRoutes[pod.id],station=r.frameById.get(gateAnchorId(route));
    assert(station);
    const gateVelocity=station.velocity.map(x=>x*299792458/18);
    const expectedSpeed=Math.hypot(...gateVelocity.map((x,i)=>x+(route.localVelocity?.[i]||0)));
    assert(Math.abs(clock.distantSpeedMetersPerSecond-expectedSpeed)<.002,id+' gate orbit plus local passage');
    if(Math.hypot(...gateVelocity)>relative)orbitalFrames++;
   }
   if(!tick||tick%10===0||relative>15.749){
    ui.update();assert.equal(el('pilotLegSpeedLabel').textContent,'GATE-RELATIVE SPEED',id);
    assert.equal(el('pilotLegSpeed').textContent,'v = '+formatFlightSpeed(relative),id);
    assert.match(el('pilotLegSpeed').title,/relative to the gate/i);
   }
  }
  assert(seenZero&&seenIntermediate&&max>15.749,id+' must show rest, acceleration and smooth sub-16 m/s transit');
  if(!r.state.bridge)assert.equal(orbitalFrames,271,id+' must retain the gate’s orbital motion throughout the passage');
 }
}finally{ui.dispose();r.dispose();}
console.log('PASS: all four gate cockpits display the gate-relative 0–15.75 m/s pass, with local orbital velocities retained in distant-frame telemetry.');
