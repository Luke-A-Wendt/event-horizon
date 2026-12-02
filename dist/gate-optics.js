import {janusSkyAngle} from './janus-aperture.js';
import {activeGate} from './gate-transit.js';
// Use the exit gate's local chart before subtracting positions. This keeps
// a metre-scale gate above an M31 planet precise on the Earth side as well.
const chartKey=frame=>frame.janusChart==='deep'?'deep:'+(frame.janusAddressLy||[0,0,0]).join(','):frame.janusChart||'sol';
const skyAngle=frame=>janusSkyAngle(chartKey(frame));
const worldTypes=new Set(['star','planet','moon','asteroid','planetoid']);
const position=frame=>frame.janusLocalPosition||frame.position;

const gateWorldCache=new WeakMap();
export function gateWorld(renderer,gate){
 if(!gate)return {host:null};
 const cached=gateWorldCache.get(gate);
 if(renderer.objectFrames&&cached?.frames===renderer.objectFrames&&cached.parent===gate.parentId&&cached.reference===gate.referenceId)return cached.world;
 const world=worldAtGate(renderer,gate);
 if(renderer.objectFrames)gateWorldCache.set(gate,{frames:renderer.objectFrames,parent:gate.parentId,reference:gate.referenceId,world});
 return world;
}

function worldAtGate(renderer,gate){
 // Placed gates may orbit a station or moon, or float in empty space. Prefer
 // their enclosing world; a free gate uses the largest visible angular disc
 // in its own chart. Never subtract positions from two galactic origins.
 const frames=renderer.frameById,visited=new Set();
 let host=frames.get(gate.referenceId)||frames.get(gate.parentId);
 while(host&&!worldTypes.has(host.type)&&!visited.has(host.id)){
  visited.add(host.id);host=frames.get(host.referenceId)||frames.get(host.parentId);
 }
 if(!host||!worldTypes.has(host.type)||!(host.radius>0)){
  host=null;
  const chart=chartKey(gate);
  let largest=0;
  for(const candidate of renderer.objects||[]){
   if(!worldTypes.has(candidate.type))continue;
   const body=frames.get(candidate.id);
   if(!body||chartKey(body)!==chart||!(body.radius>0))continue;
   const delta=position(body).map((v,i)=>v-position(gate)[i]);
   const size=body.radius/Math.max(body.radius,Math.hypot(...delta));
   if(size>largest){largest=size;host=body;}
  }
 }
 if(!host)return {host:null};
 const origin=position(gate),point=position(host),center=point.map((v,i)=>(v-origin[i])/host.radius);
 let star=frames.get(host.parentId);
 while(star&&star.type!=='star'&&!visited.has(star.id)){
  visited.add(star.id);star=frames.get(star.parentId);
 }
 const delta=star?.type==='star'?position(star).map((v,i)=>v-point[i]):[-.4,.8,.45];
 const norm=Math.hypot(...delta)||1;
 return {host,center,light:delta.map(v=>v/norm)};
}

export function gateView(renderer,gate){
 const peer=renderer.frameById.get(renderer.gatePeerFor?.(gate.id));
 if(!peer)return null;
 const passage=activeGate(renderer,gate.id)?.passage;
 // Outside axes match the two opposed berths. Inverting the Ellis chart
 // reverses its radial component; the oriented exit face maps it back into
 // the same world direction the pod is travelling.
 const start=passage?.start||[0,0,1],length=Math.hypot(...start)||1;
 const sign=passage?.exitGateId===gate.id?-1:1;
 const exitSky=skyAngle(peer);
 return {...gateWorld(renderer,peer),near:gateWorld(renderer,gate),axis:start.map(v=>v*sign/length),
  exitSky,skyRotation:exitSky-skyAngle(gate)};
}
