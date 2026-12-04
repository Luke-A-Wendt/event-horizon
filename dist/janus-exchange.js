import {gateAvailability,gatePair,findGatePair,isGateStage,gateStageSeconds,beginGate,sampleGate,holdGate} from './gate-transit.js';
import {planJanusManeuver,sampleJanusManeuver} from './janus-maneuver.js';
// The itinerary stores local orbital stops and links between external gates.
// Each side of an intergalactic passage retains its own precision chart.
import {OBJECT_CLASS,REFERENCE_RG_METERS} from './objects.js';
import {JANUS_GATE_RANGE} from './janus-gate-lane.js';
import {janusLapSample,janusScheduledRate,advanceJanusChart,syncJanusLocal} from './janus-local.js';
import {setJanusChart} from './janus-charts.js';
const RG=REFERENCE_RG_METERS;
const DWELL=7.5;
const virtualHosts=['primary','secondary','planet','tidalStar'];
function body(r,id){
 const object=r.objectById?.get(id)||r.objects.find(o=>o.id===id);
 if(object||!virtualHosts.includes(id))return object;
 const frame=r.getFocusFrame(id);
 if(!frame)return null;
 const type=frame.type==='hole'?(frame.whiteHole?'whitehole':'blackhole'):frame.type;
 return {id,type,name:frame.name||frame.label||({planet:'Environment planet',tidalStar:'Disrupting star',primary:'Primary black hole',secondary:'Binary companion'})[id],massSolar:frame.massSolar,radiusMeters:(frame.physicalRadius||frame.radius)*RG};
}
const pad=o=>!!o&&(o.type==='waypoint'||o.type==='gate'||OBJECT_CLASS[o.type]>=2&&o.type!=='space');
const canTarget=(r,id,craft)=>{const o=body(r,id);if(!pad(o))return false;for(let p=o;p;p=body(r,p.parentId))if(p.id===craft)return false;return true;};
const desc=(r,id)=>body(r,id)?.name||'Local space';
const nowBody=(r,o)=>o.placement==='orbit'&&(!o.flight||o.flight.orbitHold||r.driveId!==o.id)&&pad(body(r,o.parentId))?o.parentId:o.waypointHoldId||null;
const pointStop=o=>o?.type==='waypoint'||o?.type==='gate';
const normalTime=t=>((t%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
function lapSeconds(r,pod){
 const sample=janusLapSample(r,pod),rate=janusScheduledRate(r);
 return sample?.simulatorPeriod>0&&rate>0?sample.simulatorPeriod/rate:DWELL;
}
const lapCount=(p,i)=>p.laps?.[i]??1;
const visitRadius=(r,pod,p,i)=>p.radii?.[i]||ringRadius(r,body(r,p.stops[i]),pod);
const stageSpan=(r,pod,p)=>isGateStage(p)?gateStageSeconds(p):p.stage==='local'?p.localLeg.seconds:orbitSpan(r,pod,p);
function orbitSpan(r,pod,p){
 if(!p?.auto)return DWELL;
 if(p.locationId!==p.stops[p.cursor]||!p.locationId)return 0;
 if(body(r,p.locationId)?.type==='gate')return 2;
 if(pointStop(body(r,p.locationId)))return 1.2;
 return lapSeconds(r,pod)*lapCount(p,p.cursor);
}
function route(r,id,create=false){
 const pod=body(r,id);if(pod?.hullModel!=='janusPod')return null;
 const present=r.janusRoutes?.[id];if(present||!create)return present||null;
 const p={craftId:id,stops:[],cursor:0,auto:false,loop:false,stage:'orbit',elapsed:0,exchanges:0,
  initiatedByAuto:false,sourceId:null,destinationId:null,locationId:nowBody(r,pod),locationName:null,coordinate:null,coordinateName:null,oldOffset:null,lastChart:r.frameById?.get(id)?.janusChart||'sol',addressLy:null,targetAddressLy:null,targetChart:null,home:null};
 (r.janusRoutes??={})[id]=p;return p;
}
export function ensureJanusParking(r,pod){
 if(pod?.hullModel!=='janusPod'||pod.placement!=='orbit'||!pad(body(r,pod.parentId)))return false;
 const p=route(r,pod.id,true);
 if(p?.stage!=='orbit')return false;
 const previous=p.locationId;
 if(!p.stops.length||p.stops.length===1&&p.stops[0]===previous&&!p.gatePairs?.[0]){
  p.locationId=pod.parentId;p.stops=[pod.parentId];p.laps=[1];p.radii=[pod.orbitMeters||pod.radius*r.massScale*RG];p.cursor=0;
 }
 return syncJanusLocal(r,pod,p);
}
export function parkJanusAtGate(r,pod,station,berth){
 const p=route(r,pod?.id,true);if(!p||station?.type!=='gate')return false;
 r.fillObjects();resetStage(p);
 if(!holdGate(r,pod,station,p,berth))return false;
 syncJanusLocal(r,pod,p);r.fillObjects();return true;
}
export function setupJanusRoutes(r,preset){
 r.janusRoutes={};const setup=preset.janusRoute;if(!setup){for(const pod of r.objects)if(pod.hullModel==='janusPod')ensureJanusParking(r,pod);return;}
 const craft=r.objects.find(o=>o.catalogId===setup.craftKey);if(!craft)return;
 const stops=setup.destinations.map(key=>r.objects.find(o=>o.catalogId===key)?.id).filter(Boolean);
 const p=route(r,craft.id,true);if(!p||!stops.length)return;
 const gates=stops.every(id=>body(r,id)?.type==='gate');
 if(gates){
  parkJanusAtGate(r,craft,body(r,stops[0]));
  p.gatePairs=stops.map((exit,i)=>i||setup.loop?gatePair(r,stops[(i+stops.length-1)%stops.length],exit):null);
 }
 p.stops=stops;p.laps=stops.map(()=>setup.laps??1);p.cursor=Math.max(0,stops.indexOf(p.locationId));p.radii=stops.map((id,i)=>pointStop(body(r,id))?null:i===p.cursor&&id===p.locationId?craft.orbitMeters:ringRadius(r,body(r,id),craft));p.auto=true;p.loop=!!setup.loop;syncJanusLocal(r,craft,p);
}
export function janusTargets(r,id){
 const old=r.janusTargetCache;
 if(old?.id===id&&old.objects===r.objects&&old.count===r.objects.length&&old.revision===r.geometryRevision)return old.items;
 const candidates=r.objects.concat(virtualHosts.map(key=>body(r,key)).filter(Boolean));
 const items=candidates.filter(o=>canTarget(r,o.id,id)).map(o=>({id:o.id,name:o.name||o.type,label:o.name||o.type,type:o.type,gate:o.type==='gate',kind:pointStop(o)?'waypoint':'orbit',waypoint:pointStop(o)}));
 r.janusTargetCache={id,objects:r.objects,count:r.objects.length,revision:r.geometryRevision,items};return items;
}
export function isJanusAtBerth(p){
 if(p?.stage!=='orbit'||!p.berth)return false;
 const range=Math.hypot(...p.berth);
 return range>=.05&&range<=JANUS_GATE_RANGE+.01&&(p.localSpeed||0)<=.2;
}
function status(r,pod,p){
 const at=nowBody(r,pod),loc=at||p?.locationId||null,currentLabel=loc?desc(r,loc):p?.locationName||'Local space';
 const stage=p?.stage||'orbit', active=stage!=='orbit',timer=p?.elapsed||0,span=p?stageSpan(r,pod,p):DWELL;
 return {craftId:pod.id,stage,progress:Math.min(1,timer/Math.max(1e-10,span)),remainingSeconds:Math.max(0,span-timer),laps:p?.auto&&loc?lapCount(p,p.cursor):0,
  entryGateId:p?.passage?.entryGateId||null,exitGateId:p?.passage?.exitGateId||null,active,auto:!!p?.auto,loop:!!p?.loop,exchanges:p?.exchanges||0,currentId:loc||null,currentLabel,
  currentKind:loc?(body(r,loc)?.type==='gate'?(active||isJanusAtBerth(p)?'gate':'space'):pointStop(body(r,loc))?'waypoint':'orbit'):p?.locationName?'coordinates':'space',
  sourceId:active?p.sourceId:loc,destinationId:active?p.destinationId:p?.stops[nextIndex(p)]||null,
  sourceLabel:active?desc(r,p.sourceId):currentLabel,destinationLabel:active&&p.coordinate?p.coordinateName:desc(r,active?p.destinationId:p?.stops[nextIndex(p)]),
  targets:p?.home?[...janusTargets(r,pod.id),{id:'janus-departure',label:'First departure point',kind:'waypoint'}]:janusTargets(r,pod.id),
  addressLy:p?.addressLy||null,stops:p?.stops.slice()||[]};
}
export function janusBridgeState(r,id){
 const pod=body(r,id||r.driveId||r.selectedId);return pod?.hullModel==='janusPod'?status(r,pod,route(r,pod.id)):null;
}
function nextIndex(p){
 if(!p?.stops.length)return -1;
 if(p.stops[p.cursor]!==p.locationId)return p.cursor;
 return p.cursor+1<p.stops.length?p.cursor+1:p.loop?0:-1;
}
// One itinerary feeds the bridge, the map, the shared Flight playlist editor
// and the save file. An edit can change the next visit without tearing down a
// bridge that is already exchanging the two surroundings.
export function janusSequence(r,id){
 const pod=body(r,id);if(pod?.hullModel!=='janusPod')return null;
 const p=route(r,id),nodes=(p?.stops||[]).map((targetId,i)=>pointStop(body(r,targetId))?{targetId,kind:'waypoint',...p.gatePairs?.[i]}:{targetId,...p.gatePairs?.[i],kind:'orbit',extraLaps:lapCount(p,i),radiusMeters:visitRadius(r,pod,p,i)});
 return {craftId:id,nodes,index:p?.cursor||0,loop:!!p?.loop,active:!!p?.auto,holding:!p?.auto,legsCompleted:p?.exchanges||0,propulsion:'impulse'};
}
export function setJanusSequence(r,id,nodes,opt={}){
 if(!Array.isArray(nodes)||nodes.length>64||nodes.some(n=>!n||!canTarget(r,n.targetId,id)||n.extraLaps!=null&&(!Number.isInteger(n.extraLaps)||n.extraLaps<0||n.extraLaps>99)))return false;
 for(const n of nodes){
  if((n.entryGateId!=null||n.exitGateId!=null)&&(!gatePair(r,n.entryGateId,n.exitGateId)||!([n.exitGateId,body(r,n.exitGateId)?.parentId].includes(n.targetId))))return {error:'Choose two distinct gates and an arrival at the exit gate or its host.'};
 }
 nodes=nodes.map(n=>n.exitGateId?{...n,targetId:n.exitGateId,radiusMeters:undefined}:n);
 if(opt.flyNow&&nodes.length===1&&nodes[0].entryGateId){
  const n=nodes[0],pod=body(r,id);
  if(!pod||pod.hullModel!=='janusPod')return false;
  if(route(r,id)?.stage&&route(r,id).stage!=='orbit')return {error:'Finish the current maneuver first.'};
  r.fillObjects();
  const reason=gateAvailability(r,pod,body(r,n.targetId),n);if(reason)return {error:reason};
 }
 const p=route(r,id,true);if(!p)return false;
 const pod=body(r,id);
 if(opt.flyNow&&r.navigationModes?.[id]==='manual')r.setNavigationMode(id,'auto');
 for(const n of nodes)if(n.radiusMeters!=null){
  const t=body(r,n.targetId);if(pointStop(t)||!Number.isFinite(n.radiusMeters)||n.radiusMeters<safeRadius(r,t,pod)||n.radiusMeters>1e17)return {error:'Choose a parking radius above the surface and outside the rings.'};
 }
 const old=p.stops,prior=p.cursor,anchor=(p.stage==='orbit'?p.locationId:p.destinationId)||old[prior],ids=nodes.map(n=>n.targetId);
 // Identical consecutive visits count as separate laps; preserve which copy
 // is being flown when an unrelated row is inserted or removed.
 const occurrence=old.slice(0,prior+1).filter(x=>x===anchor).length;
 const indices=ids.map((x,i)=>x===anchor?i:-1).filter(i=>i>=0);
 p.stops=ids;p.gatePairs=nodes.map(n=>n.entryGateId?{entryGateId:n.entryGateId,exitGateId:n.exitGateId}:null);p.laps=nodes.map(n=>n.extraLaps??1);p.radii=nodes.map(n=>pointStop(body(r,n.targetId))?null:n.radiusMeters??(p.locationId===n.targetId&&pod.orbitMeters>0?pod.orbitMeters:ringRadius(r,body(r,n.targetId),pod)));
 p.cursor=old.length&&indices.length?indices[Math.max(0,Math.min(indices.length-1,occurrence-1))]:Math.min(prior,Math.max(0,ids.length-1));
 p.loop=opt.loop??p.loop;
 if(!ids.length)p.auto=false;
 if(opt.active!=null)p.auto=!!opt.active&&!!ids.length;
 if(!opt.flyNow&&p.stage==='orbit'&&ids[p.cursor]===p.locationId&&pod.placement==='orbit'&&Math.abs(visitRadius(r,pod,p,p.cursor)-pod.orbitMeters)>1)beginGuided(r,p,p.locationId,p.cursor);
 if(opt.flyNow&&ids.length===1&&p.stage==='orbit'){
  const pod=body(r,id);p.locationId=nowBody(r,pod)||(body(r,p.locationId)?.type==='gate'?p.locationId:null);
  const move=!!p.gatePairs?.[0]||p.locationId!==ids[0]||pod.placement==='orbit'&&Math.abs(visitRadius(r,pod,p,0)-pod.orbitMeters)>1;
  if(move&&!beginGuided(r,p,ids[0],0))return false;
  p.auto=true;r.state.paused=false;
 }
 return janusSequence(r,id);
}
export function setJanusItinerary(r,id,ids,loop){
 return Array.isArray(ids)&&!!setJanusSequence(r,id,ids.map(targetId=>({targetId})),{loop});
}
export function setJanusLoop(r,id,on){const p=route(r,id,true);if(!p)return false;p.loop=!!on;return true;}
export function setJanusAuto(r,id,on){
 const p=route(r,id,true);if(!p||on&&!p.stops.length)return false;
 if(on&&p.berth&&p.stage==='orbit'&&!isJanusAtBerth(p)){p.auto=false;return false;}
 if(on&&r.navigationModes?.[id]==='manual')r.setNavigationMode(id,'auto');
 if(on&&p.stage==='orbit'){const pod=body(r,id);p.locationId=nowBody(r,pod)||(body(r,p.locationId)?.type==='gate'?p.locationId:null);if(!p.auto)p.elapsed=0;}p.auto=!!on;return true;
}
export function handJanusToPilot(r,id){
 const p=route(r,id);if(!p)return;
 if(isGateStage(p)||p.stage==='local'||p.berth){
  const pod=body(r,id),frame=r.frameById.get(id),velocity=p.localVelocity?.slice()||[0,0,0];
  if(frame){
   pod.drivePosition=(frame.janusLocalPosition||frame.position).slice();
   pod.driveBasis=frame.frame.map(v=>v.slice());
   [pod.x,pod.y,pod.z]=pod.drivePosition.map(v=>v*RG);
   Object.assign(pod,{placement:'local',parentId:'space',referenceId:null});delete pod.orbitMeters;
  }
  resetStage(p);
  if(p.berth&&body(r,p.locationId)?.type==='gate'){p.localVelocity=velocity;p.localSpeed=Math.hypot(...velocity);}
  else{delete p.berth;p.locationId=null;}
 }
 p.auto=false;p.elapsed=p.stage==='orbit'?0:p.elapsed;
}
function resetStage(p){delete p.passage;delete p.localLeg;delete p.localSpeed;delete p.localThrustG;delete p.localVelocity;delete p.localYawJet;delete p.arrivalRadius;Object.assign(p,{stage:'orbit',elapsed:0,initiatedByAuto:false,sourceId:null,destinationId:null,coordinate:null,coordinateName:null,oldOffset:null,targetAddressLy:null,targetChart:null});}
// Legacy files may still call the former onboard exchange command.
export function startJanusExchange(){return false;}
export function startGateTransit(r,id,entryGateId,exitGateId){
 const pod=body(r,id);
 if(pod?.hullModel!=='janusPod'||r.state.bridge||!gatePair(r,entryGateId,exitGateId))return {error:'Choose Janus and two distinct gates.'};
 return setJanusSequence(r,id,[{targetId:exitGateId,entryGateId,exitGateId}],{flyNow:true,loop:false});
}
function safeRadius(r,dest,pod){
 const R=r.objectRadius(dest)*RG,rings=r.objects.filter(o=>o.parentId===dest.id&&['ring','disk'].includes(o.type));
 return Math.max(R+12*r.objectRadius(pod)*RG,10,...rings.map(o=>1.20*r.objectRadius(o)*RG));
}
function beginGuided(r,p,targetId,index){
 const pod=body(r,p.craftId),t=body(r,targetId),rad=pointStop(t)?0:visitRadius(r,pod,p,index);
 r.fillObjects();
 const explicit=p.gatePairs?.[index],pair=explicit||findGatePair(r,pod,p.locationId,t);
 if(pair&&(explicit||p.locationId!==targetId)){
  // If the occupied stop was removed from a linked loop, join its next stop
  // once from the actual berth. Preserve the edited loop for future laps.
  const join=p.auto&&p.loop&&p.berth&&!p.stops.includes(p.locationId)&&p.stops.length>1&&
   p.stops.every((id,i)=>p.gatePairs?.[i]?.exitGateId===id&&p.gatePairs[i].entryGateId===p.stops[(i+p.stops.length-1)%p.stops.length]);
  const passage=join?gatePair(r,p.locationId,pair.exitGateId):pair;
  if(!passage||!beginGate(r,pod,p,body(r,pair.exitGateId),passage))return false;
  p.stops[index]=pair.exitGateId;
  (p.gatePairs??=p.stops.map(()=>null))[index]=pair;
  if(p.radii)p.radii[index]=null;
  return true;
 }
 if(t.type==='gate'||p.berth)return false;
 const m=planJanusManeuver(r,pod,p,t,rad);
 if(m){
  Object.assign(p,{stage:'local',elapsed:0,sourceId:nowBody(r,pod),destinationId:t.id,localLeg:m,arrivalRadius:rad||null,initiatedByAuto:true});
  sampleJanusManeuver(r,pod,p);syncJanusLocal(r,pod,p);return true;
 }
 return false;
}
export function startJanusGo(r,id,targetId){
 const p=route(r,id,true);if(!p||p.stage!=='orbit'||!canTarget(r,targetId,id))return false;
 if(!setJanusSequence(r,id,[{targetId}],{loop:false,flyNow:true}))return false;
 return true;
}
function ringRadius(r,dest,pod){
 const R=r.objectRadius(dest)*RG,rings=r.objects.filter(o=>o.parentId===dest.id&&['ring','disk'].includes(o.type));
 return Math.max(1.7*R,R+12*r.objectRadius(pod)*RG,10,...rings.map(o=>1.20*r.objectRadius(o)*RG));
}
function arrivalPhase(r,pod){
 // Match the longitude and therefore the orbital tangent across the atlas
 // handoff. No need to rotate the pilot, chase camera, or mounted cabin.
 return normalTime(r.currentPhase(pod));
}
// Optical mouths belong to gate objects. The pod never emits one.
export function janusExchangeOptics(){return null;}
function finishLocalArrival(r,p){
 const pod=body(r,p.craftId),dest=body(r,p.destinationId),source=body(r,p.sourceId);
 if(!pod||!dest&&!p.coordinate)return false;
 r.fillObjects();const before=r.frameById.get(pod.id),origin=r.frameById.get(source?.id);
 const phase=arrivalPhase(r,pod),f=r.driveId===pod.id&&pod.flight,attitude=before.frame.map(v=>v.slice());
 p.oldOffset=origin?(origin.janusLocalPosition||origin.position).map((v,i)=>v-(before.janusLocalPosition||before.position)[i]):[0,0,0];
 if(!nowBody(r,pod)&&!p.home){const pos=(before.janusLocalPosition||before.position).map(v=>v*RG);p.home={position:pos,chart:p.lastChart||'sol',addressLy:p.addressLy?.slice()||null};}
 const arrivalChart=dest?r.frameById.get(dest.id)?.janusChart||'sol':p.targetChart||p.lastChart||'sol';
 const destPoint=p.coordinate||(dest.type==='waypoint'?[dest.x,dest.y,dest.z]:null);
 delete pod.drivePosition;delete pod.driveBasis;delete pod.driveReturn;delete pod.driveRestore;delete pod.waypointHoldId;delete pod.waypointHoldBasis;
 Object.assign(pod,{epoch:r.time,phase,parentId:destPoint?'space':dest.id,placement:destPoint?'local':'orbit',referenceId:null,heightMeters:0,height:0,
  motion:'orbit',routeParkingHeightMeters:0,warpEnabled:false});
 if(destPoint){[pod.x,pod.y,pod.z]=destPoint;delete pod.orbitMeters;if(dest?.type==='waypoint'){pod.waypointHoldId=dest.id;pod.waypointHoldBasis=attitude;}}
 else pod.orbitMeters=p.arrivalRadius||ringRadius(r,dest,pod);
 if(r.warpObjectId===pod.id){r.state.warpFactor=0;r.state.warp=false;r.warpObjectId=null;}
 if(f){Object.assign(f,{mode:'impulse',warpSetting:0,thrust:0,orbitHold:!destPoint,brakeSpeed:false,brakeTurn:false,curvature:0,torsion:0,
  velocity:[0,0,0],speed:0,angularVelocity:0,visualJet:0,headingTarget:f.headingAngle||0,basis:attitude});delete f.impulseVelocity;delete f.coastDirection;pod.podPropulsion='impulse';}
 if(p.auto&&f){r.driveId=null;delete pod.flight;}
 p.lastChart=arrivalChart;p.addressLy=arrivalChart==='deep'?(r.getFocusFrame(dest?.id)?.janusAddressLy||p.targetAddressLy||p.addressLy)?.slice()||null:null;
 setJanusChart(r,dest?.id||arrivalChart);
 r.refreshConfiguration();r.fillObjects();const frame=r.frameById.get(pod.id);
 if(f&&r.driveId===pod.id){f.position=frame.position.map(v=>v*RG);pod.drivePosition=frame.position.slice();pod.driveBasis=attitude;
  if(destPoint)f.velocity=[0,0,0];
  f.escapeAnchor=(dest&&!destPoint?r.getFocusFrame(dest.id).position:frame.position).map(v=>v*RG);
  f.escapeRadiusMeters=destPoint?Math.max(100,r.objectRadius(pod)*200*RG):pod.orbitMeters*8;
 }
 // Keep the user's view and boom distance. A free camera outside the
 // exchanged neighbourhood remains behind; a tracked view follows the pod.
 r.clockSweepStarts?.delete(pod.id);
 p.locationId=dest?.id||null;p.locationName=p.coordinate?p.coordinateName:null;
 resetStage(p);syncJanusLocal(r,pod,p);
 r.lastGeometryTime=null;r.fillObjects();r.updateCameraFrame();return true;
}
export function advanceJanusExchanges(r,seconds){
 if(!(seconds>0)||!Number.isFinite(seconds)||r.state.paused)return;
 for(const p of Object.values(r.janusRoutes||{})){
  const pod=body(r,p.craftId);if(!pod)continue;
  if(!p.auto&&p.stage==='orbit'){
   advanceJanusChart(r,pod,p,seconds);
   if(p.berth&&p.localSpeed>0&&pod.id!==r.driveId){
    // A released helm continues to coast in the gate frame.
    p.berth=p.berth.map((m,i)=>m+p.localVelocity[i]*seconds);
    r.lastGeometryTime=NaN;
   }
   continue;
  }
  let left=seconds;
  while(left>0){
   if(!p.auto&&p.stage==='orbit'){advanceJanusChart(r,pod,p,left);break;}
   const d=stageSpan(r,pod,p),step=Math.min(left,Math.max(0,d-p.elapsed));
   advanceJanusChart(r,pod,p,step);left-=step;p.elapsed+=step;
   if(isGateStage(p)){
    const dest=body(r,p.destinationId);
    if(!dest||!gatePair(r,p.passage.entryGateId,p.passage.exitGateId)){resetStage(p);p.auto=false;break;}
    sampleGate(r,pod,p);
   }
   if(p.stage==='local'){sampleJanusManeuver(r,pod,p);syncJanusLocal(r,pod,p);}
   if(p.elapsed<d-1e-9)break;
   if(p.stage==='gateAlign'){p.stage='gateApproach';p.elapsed=0;}
   else if(p.stage==='gateApproach'){
    const f=r.frameById.get(p.passage.exitGateId);
    p.lastChart=f.janusChart||'sol';p.addressLy=f.janusAddressLy?.slice()||null;
    Object.assign(pod,{placement:'local',parentId:'space',referenceId:null,warpEnabled:false});delete pod.orbitMeters;
    pod.drivePosition=(f.janusLocalPosition||f.position).slice();
    [pod.x,pod.y,pod.z]=pod.drivePosition.map(x=>x*RG);
    p.stage='gateDeparture';p.locationId=p.passage.exitGateId;p.elapsed=0;p.exchanges++;
    // Only the pod's pose and viewing chart changed. Its incremental worker
    // snapshot carries both. Rebuilding the catalog here would resend every
    // planet and moon precisely as the observer looks out of the exit.
    setJanusChart(r,p.passage.exitGateId);r.fillObjects();
   }else if(p.stage==='gateDeparture'){
    const station=body(r,p.passage.exitGateId);
    holdGate(r,pod,station,p,p.berth);resetStage(p);syncJanusLocal(r,pod,p);
   }else if(p.stage==='local'){if(!finishLocalArrival(r,p)){resetStage(p);p.auto=false;}}
   else {const i=nextIndex(p),id=p.stops[i];
    if(i<0){p.auto=false;p.elapsed=0;continue;}
    if(id===p.locationId&&(!pod.orbitMeters||Math.abs(visitRadius(r,pod,p,i)-pod.orbitMeters)<1)){p.cursor=i;p.elapsed=0;
     // A closed list of zero-duration visits has no event to advance to.
     if(!p.stops.some((v,k)=>v!==id||lapCount(p,k)>0)){p.auto=false;}continue;}
    if(!beginGuided(r,p,id,i)){p.auto=false;p.elapsed=0;continue;}p.cursor=i;
   }
  }
 }
}
export function reconcileJanusRoutes(r){
 for(const [id,p] of Object.entries(r.janusRoutes||{})){
  if(body(r,id)?.hullModel!=='janusPod'){delete r.janusRoutes[id];continue;}
  if(p.passage&&!gatePair(r,p.passage.entryGateId,p.passage.exitGateId)||p.destinationId&&!canTarget(r,p.destinationId,id)||p.sourceId&&!body(r,p.sourceId)){handJanusToPilot(r,id);resetStage(p);p.auto=false;}
  if(p.locationId&&!body(r,p.locationId)){p.locationId=null;delete p.berth;}
  const keep=p.stops.map((s,i)=>canTarget(r,s,id)&&(!p.gatePairs?.[i]||gatePair(r,p.gatePairs[i].entryGateId,p.gatePairs[i].exitGateId))?i:-1).filter(i=>i>=0);if(p.gatePairs)p.gatePairs=keep.map(i=>p.gatePairs[i]);p.laps=keep.map(i=>lapCount(p,i));p.radii=keep.map(i=>p.radii?.[i]??null);p.stops=keep.map(i=>p.stops[i]);p.cursor=Math.min(p.cursor,Math.max(0,p.stops.length-1));if(!p.stops.length)p.auto=false;
 }
}
