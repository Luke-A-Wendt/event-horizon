// Only local displacements are interpolated. At the throat the pod adopts
// the exit station's moving reference frame with the same relative velocity.
import {attitudeAngle,blendAttitude,turnEase,TURN_SECONDS} from './flight-attitude.js';
import {REFERENCE_RG_METERS} from './objects.js';
import {GATE_EDGES,GATE_VERTICES} from './bridge-gate-layout.js';
import {FLIGHT_LIGHT_SPEED,FLIGHT_STANDARD_GRAVITY} from './flight-dynamics.js';
import {JANUS_GATE_PASS_SECONDS,JANUS_GATE_STANDOFF,JANUS_GATE_RANGE,janusGateLane,janusGateTurn} from './janus-gate-lane.js';
const RG=REFERENCE_RG_METERS;
const local=f=>f.janusLocalPosition||f.position;
const chart=f=>(f.janusChart||'sol')+':'+String(f.janusAddressLy||'');
const gate=o=>o?.type==='gate';
const mul=(v,s)=>v.map(n=>n*s);
const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
const norm=v=>Math.hypot(...v);
const unit=v=>mul(v,1/norm(v));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const isGateStage=p=>p?.stage==='gateAlign'||p?.stage==='gateApproach'||p?.stage==='gateDeparture';
export const gateStageSeconds=p=>p.stage==='gateAlign'?TURN_SECONDS:JANUS_GATE_PASS_SECONDS;
export function gateBerthBasis(offset){
 const forward=norm(offset)>0?unit(mul(offset,-1)):[0,0,1];
 const up=Math.abs(forward[1])>.995?[0,0,1]:[0,1,0],right=unit(cross(up,forward));
 return [right,cross(forward,right),forward];
}
export function gateAnchorId(p){
 if(!p?.berth)return null;
 if(isGateStage(p))return p.stage==='gateDeparture'?p.passage.exitGateId:p.passage.entryGateId;
 return p.stage==='orbit'?p.locationId:null;
}
export function gatePair(r,a,b){
 if(a===b)return null;
 return gate(r.objectById.get(a))&&gate(r.objectById.get(b))?{entryGateId:a,exitGateId:b}:null;
}
function rangeVector(here,station){
 return local(here).map((n,i)=>(n-local(station)[i])*RG);
}
export function findGatePair(r,pod,location,target){
 const gates=r.objects.filter(gate),here=r.frameById.get(pod.id);
 if(!here)return null;
 const exit=gate(target)?target:gates.find(g=>g.parentId===target.id);
 if(!exit)return null;
 const eligible=gates.filter(g=>g.id!==exit.id&&chart(r.frameById.get(g.id))===chart(here));
 let entry=eligible.find(g=>g.id===location)||eligible.find(g=>g.parentId===location);
 if(!entry)entry=eligible.find(g=>norm(rangeVector(here,r.frameById.get(g.id)))<=JANUS_GATE_RANGE+.01);
 return entry?gatePair(r,entry.id,exit.id):null;
}
export function activeGate(r,id){
 for(const p of Object.values(r.janusRoutes||{}))if(isGateStage(p)&&[p.passage.entryGateId,p.passage.exitGateId].includes(id))return p;
 return null;
}
export function gateOpening(r,id){
 const p=activeGate(r,id);if(!p||p.stage==='gateAlign')return 0;
 return p.stage==='gateApproach'?turnEase(p.elapsed/4):1-turnEase((p.elapsed-6)/4);
}
// Closest approach to the finite rail segment on a radial flight. Reject a
// user-placed obstructed lane; authored berths face open pentagons.
function clearPass(station,offset,hullRadius){
 const scale=station.radius*RG/3.38,length=norm(offset)/scale,ray=unit(offset);
 if(hullRadius>=scale)return false;
 const clamp=(n,limit)=>Math.max(0,Math.min(n,limit));
 const clearance=.26+hullRadius/scale;
 return GATE_EDGES.every(([a,b])=>{
  const start=GATE_VERTICES[a],edge=GATE_VERTICES[b].map((x,i)=>x-start[i]);
  const across=edge.map((n,i)=>n-dot(edge,ray)*ray[i]);
  let u=clamp(-dot(start,across)/Math.max(1e-20,dot(across,across)),1);
  const along=clamp(dot(start,ray)+u*dot(edge,ray),length);
  u=clamp((along*dot(ray,edge)-dot(start,edge))/dot(edge,edge),1);
  return norm(start.map((n,i)=>n+u*edge[i]-along*ray[i]))>clearance;
 });
}
export function gateAvailability(r,pod,target,pair){
 const entry=r.frameById.get(pair.entryGateId),exit=r.frameById.get(pair.exitGateId),here=r.frameById.get(pod.id),end=r.frameById.get(target.id);
 if(!entry||!exit||!here||!end)return 'A selected gate is missing.';
 if(chart(entry)!==chart(here))return 'The entry gate must be in the current chart.';
 if(chart(exit)!==chart(end))return 'The destination must be in the exit chart.';
 if(activeGate(r,pair.entryGateId)||activeGate(r,pair.exitGateId))return 'A selected gate is already in use.';
 const offset=rangeVector(here,entry),separation=norm(offset);
 if(separation>JANUS_GATE_RANGE+.01)return 'Move Janus within 100 m of the entry gate, or add Janus at that gate in Objects.';
 if(separation<.05)return 'Move Janus away from the center of the entry gate before starting a pass.';
 const hullRadius=r.objectRadius(pod)*RG;
 if(!clearPass(entry,offset,hullRadius)||!clearPass(exit,mul(offset,-1),hullRadius))return 'Line Janus up with an open face of both gates.';
 const relative=here.velocity.map((v,i)=>(v-(entry.velocity?.[i]||0))*FLIGHT_LIGHT_SPEED/18);
 if(norm(relative)>.2)return 'Match speed with the entry gate before starting the pass.';
 return null;
}
function updatePod(r,pod,station,offset,basis){
 pod.driveBasis=basis;
 pod.drivePosition=local(station).map((n,i)=>n+offset[i]/RG);
 [pod.x,pod.y,pod.z]=mul(pod.drivePosition,RG);
 r.lastGeometryTime=NaN;
}
export function holdGate(r,pod,station,p,berth=[0,0,-JANUS_GATE_STANDOFF]){
 const frame=r.frameById.get(station.id);if(!frame)return false;
 Object.assign(pod,{placement:'local',parentId:'space',referenceId:null,warpEnabled:false});
 delete pod.orbitMeters;delete pod.driveReturn;delete pod.waypointHoldId;delete pod.waypointHoldBasis;
 p.berth=berth.slice();p.locationId=station.id;p.lastChart=frame.janusChart||'sol';p.addressLy=frame.janusAddressLy?.slice()||null;
 updatePod(r,pod,frame,p.berth,gateBerthBasis(p.berth));return true;
}
export function beginGate(r,pod,p,target,pair){
 r.fillObjects();if(gateAvailability(r,pod,target,pair))return false;
 const entry=r.frameById.get(pair.entryGateId),here=r.frameById.get(pod.id);
 const start=p.berth&&p.locationId===entry.id?p.berth.slice():rangeVector(here,entry);
 const basis=here.frame.map(v=>v.slice());
 p.passage={...pair,start,basis,phase:r.currentPhase(pod),localLane:true};
 Object.assign(pod,{placement:'local',parentId:'space',referenceId:null,warpEnabled:false});
 delete pod.orbitMeters;delete pod.driveReturn;delete pod.waypointHoldId;delete pod.waypointHoldBasis;
 p.stage=attitudeAngle(basis,gateBerthBasis(start))>.001?'gateAlign':'gateApproach';
 p.elapsed=0;p.sourceId=entry.id;p.locationId=entry.id;p.destinationId=target.id;p.initiatedByAuto=true;
 p.berth=start.slice();
 sampleGate(r,pod,p);return true;
}
export function sampleGate(r,pod,p){
 const {entryGateId,exitGateId,start,basis}=p.passage,leaving=p.stage==='gateDeparture';
 const station=r.frameById.get(leaving?exitGateId:entryGateId);
 const incoming=gateBerthBasis(start),forward=incoming[2];
 const aligning=p.stage==='gateAlign',elapsed=(leaving?JANUS_GATE_PASS_SECONDS:0)+(aligning?0:p.elapsed);
 const lane=janusGateLane(elapsed,norm(start)),turn=janusGateTurn(elapsed);
 p.berth=mul(forward,lane.offset);p.localVelocity=mul(forward,lane.speed);
 p.localSpeed=lane.speed;p.localThrustG=Math.abs(lane.acceleration)/FLIGHT_STANDARD_GRAVITY;
 const attitude=aligning?blendAttitude(basis,incoming,turnEase(p.elapsed/TURN_SECONDS)):
  turn>0?blendAttitude(incoming,gateBerthBasis(forward),turn):incoming;
 updatePod(r,pod,station,p.berth,attitude);
}
