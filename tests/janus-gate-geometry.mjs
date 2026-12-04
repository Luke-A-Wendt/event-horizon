import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {bridgeProperRadius} from '../dist/bridge-math.js';
import {GATE_VERTICES} from '../dist/bridge-gate-layout.js';
import {REFERENCE_RG_METERS} from '../dist/objects.js';
import {fixture} from './render-fixture.mjs';
import {holdGate} from '../dist/gate-transit.js';

const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const length=v=>Math.hypot(...v);
const unit=v=>v.map(x=>x/length(v));
const DT=.1;

// Measure the visible cabin and the current exterior, independently of the
// itinerary's declared range, leg duration, velocity, or thrust telemetry.
function nearestMouth(r,hull){
 if(r.state.bridge){
  const p=hull.position,radius=length(p),b=r.configCache.bridgeRadius;
  const gap=bridgeProperRadius(radius,b);
  return {id:gap>=0?'near':'far',meters:Math.abs(gap)*REFERENCE_RG_METERS,
   faceMeters:bridgeProperRadius(b*GATE_VERTICES[0][2],b)*REFERENCE_RG_METERS,
   center:p.map(v=>v*b/(2*radius)),open:r.getBridgeStage().open};
 }
 const here=hull.janusLocalPosition||hull.position;
 let nearest;
 for(const g of r.objectFrames.filter(o=>o.type==='gate')){
  const meters=length(sub(g.janusLocalPosition||g.position,here))*REFERENCE_RG_METERS;
  if(!nearest||meters<nearest.meters)nearest={id:g.id,meters,center:g.position,
   faceMeters:g.radius*REFERENCE_RG_METERS*GATE_VERTICES[0][2]/3.38,open:r.gateOpenFor(g.id)};
 }
 assert(nearest,'The active chart has a physical gate.');
 return nearest;
}

for(const scene of ['bridge','earth-proxima-gates','earth-andromeda-bridge','janus-solar-tour']){
 const r=new BlackHoleRenderer(fixture({width:900,height:660}).canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  let now=1000;r.now=()=>now;r.loadScene(scene);r.sceneLoad=null;r.lastTime=now;
  const pod=r.objects.find(o=>o.hullModel==='janusPod');
  assert.equal(r.focusId,pod.id);assert.equal(r.state.speed,1);
  r.state.paused=false;
  const samples=[],crossings=[];
  for(let frame=0;frame<1000;frame++){
   if(frame){now+=100;r.advanceSimulation(now);}
   r.fillObjects();r.updateCameraFrame();
   const hull=r.getFocusFrame(pod.id),mouth=nearestMouth(r,hull),camera=r.cameraFrame;
   assert(mouth.meters<=100.005,scene+' cabin is '+mouth.meters+' metres from its gate');
   const reading=r.getObjectClock(pod.id);
   assert(reading.crewLoadG>=0&&reading.crewLoadG<=.300001,scene+' accelerometer displays '+reading.crewLoadG+'g');
   if(!r.state.bridge&&r.getJanusBridge(pod.id).currentKind==='gate'&&!r.getJanusBridge(pod.id).active){
    assert(reading.crewLoadG<.001,scene+' gate-relative hold must coast with its orbiting station');
   }
   const nose=hull.frame[2]; // The Janus window and pilot face local +Z.
   const prev=samples.at(-1);
   if(prev&&prev.id!==mouth.id){
    assert.equal(mouth.open,1,scene+' crossed a partially closed mouth');
    assert(Math.max(mouth.meters,prev.meters)<2,scene+' switched exits before reaching the throat');
    crossings.push(frame);
   }
   const signed=mouth.meters*(crossings.length%2?-1:1);
   const toward=sub(mouth.center,hull.position);
   const eyeToGate=sub(mouth.center,camera.observer);
   const depth=dot(eyeToGate,camera.forward);
   const inView=depth>0&&Math.abs(dot(eyeToGate,camera.right))<depth*.83*(900/660)/2&&Math.abs(dot(eyeToGate,camera.up))<depth*.83/2;
   if(!r.state.bridge){
    const route=r.janusRoutes[pod.id],nearEye=length(eyeToGate)*REFERENCE_RG_METERS;
    // As the camera actually passes the opening, its center passes under the
    // eye and then briefly falls behind it. Look out along the receiving lane.
    if(route.stage==='gateApproach'&&nearEye>8||route.stage==='gateDeparture'&&route.elapsed>=5.5||route.stage==='orbit')
     assert(inView,scene+' exterior view lost the active station');
    if(mouth.meters<2){
     const eyeOffset=sub(camera.observer,hull.position).map(x=>x*REFERENCE_RG_METERS);
     assert(length(eyeOffset)>hull.radius*REFERENCE_RG_METERS*.8,scene+' exterior eye clipped the hull');
     assert(nearEye<5,scene+' exterior observer missed the lensed throat when exchanging charts');
     assert(Math.abs(dot(eyeOffset,nose))<.1,scene+' camera changed charts before it reached the crossing plane');
     assert(dot(camera.forward,nose)>.995,scene+' view faced away from the receiving system');
    }
   }
   samples.push({...mouth,nose:[...nose],camera:[...camera.forward],signed,inView});
   if(prev){
    assert(dot(nose,prev.nose)>Math.cos(.30),scene+' cabin orientation jumped');
    assert(dot(camera.forward,prev.camera)>Math.cos(.30),scene+' camera orientation jumped');
    if(prev.id===mouth.id&&mouth.meters<prev.meters-.02&&mouth.meters>2){
     assert(dot(nose,unit(toward))>.995,scene+' enters the bridge sideways or backwards');
    }
   }
   if(crossings.length===2&&frame>=crossings[1]+135)break;
  }
  assert.equal(crossings.length,2,scene+' must traverse two successive passages.');
  for(const crossing of crossings){
   // Locate the actual parked endpoints on either side of each crossing.
   // A 2 mm window absorbs gate-relative subtraction at Solar System scale.
   const inbound=samples.slice(Math.max(0,crossing-145),crossing);
   const outbound=samples.slice(crossing,crossing+135);
   const entryRadius=Math.max(...inbound.map(s=>s.meters));
   const exitRadius=Math.max(...outbound.map(s=>s.meters));
   const hullRadius=r.objectRadius(pod)*REFERENCE_RG_METERS;
   assert(entryRadius>inbound[0].faceMeters+hullRadius&&exitRadius>outbound.at(-1).faceMeters+hullRadius,scene+' must clear each pentagonal face at its berth');
   const entryEnd=inbound.findLastIndex(s=>s.meters>=entryRadius-.002);
   const exitStart=outbound.findIndex(s=>s.meters>=exitRadius-.002);
   const entrySeconds=(inbound.length-entryEnd)*DT,exitSeconds=exitStart*DT;
   assert(Math.abs(entrySeconds-10)<.65,scene+' actual approach takes '+entrySeconds+' s');
   assert(Math.abs(exitSeconds-10)<.65,scene+' actual departure takes '+exitSeconds+' s');
   const middle=inbound.filter(s=>s.meters>.25*entryRadius&&s.meters<.75*entryRadius);
   assert(middle.length&&middle.every(s=>s.inView),scene+' default view loses the gate during approach');
  }
  let peakSpeed=0,peakAcceleration=0;
  for(let i=1;i<samples.length;i++){
   const speed=(samples[i].signed-samples[i-1].signed)/DT;
   peakSpeed=Math.max(peakSpeed,Math.abs(speed));
   if(i>=2){
    const previousSpeed=(samples[i-1].signed-samples[i-2].signed)/DT;
    peakAcceleration=Math.max(peakAcceleration,Math.abs(speed-previousSpeed)/DT);
   }
  }
  assert(peakSpeed<25,scene+' gate-relative speed '+peakSpeed+' m/s');
  assert(peakAcceleration<.3*9.80665+.15,scene+' gate-relative acceleration '+peakAcceleration+' m/s²');
  console.log(scene+' passed two gate crossings, '+Math.max(...samples.map(s=>s.meters)).toFixed(2)+' m max range, '+peakSpeed.toFixed(2)+' m/s peak, '+(peakAcceleration/9.80665).toFixed(3)+'g peak.');
 }finally{r.dispose();}
}

for(const scene of ['janus-solar-tour','earth-andromeda-bridge']){
 const r=new BlackHoleRenderer(fixture({width:390,height:780}).canvas,{autoStart:false,bindControls:false,deferProgram:true});
 try{
  r.loadScene(scene);r.sceneLoad=null;
  const pod=r.objects.find(o=>o.hullModel==='janusPod'),route=r.janusRoutes[pod.id];
  for(const [i,gate] of r.objects.filter(o=>o.type==='gate').entries()){
   assert(holdGate(r,pod,gate,route,[0,0,i%2?84:-84]));
   r.fillObjects();r.updateCameraFrame();
   const host=r.frameById.get(gate.parentId),camera=r.cameraFrame;
   const delta=sub(host.position,camera.observer),range=length(delta);
   const angularRadius=Math.asin(host.radius/range),toward=unit(delta);
   assert(angularRadius>.29&&angularRadius<.49,gate.name+' has a visible exterior orbital host');
   assert(dot(toward,camera.forward)>.93,gate.name+' host stays in the default tracking view');
   assert(r.renderObjects.some(o=>o.id===host.id),gate.name+' includes its host in the GPU selection');
  }
 }finally{r.dispose();}
}
console.log('PASS: every orbital gate on the Solar and Andromeda itineraries frames its parent at a large angular size.');
