// Radial Janus passage in the Ellis chart. All pilot distances are signed
// proper metres from the throat; only the optical renderer uses isotropic r.
import {REFERENCE_RG_METERS} from './objects.js';
import {JANUS_GATE_STANDOFF,JANUS_GATE_PASS_SECONDS,janusGateLane,janusGateTurn} from './janus-gate-lane.js';
import {bridgeIsotropicRadius,bridgeProperRadius} from './bridge-math.js';
import {attitudeAngle} from './flight-attitude.js';
import {buildTransferCurve} from './travel-math.js';
import {PROXIMA_GATE_SCENE_ID} from './proxima-gate-layout.js';
const duration=2*JANUS_GATE_PASS_SECONDS;
const scale=(v,s)=>v.map(x=>x*s);
const far=id=>['bridge-proxima-gate','bridge-far-world'].includes(id);
export function usesFixedJanusGate(r,craft){
 return craft?.hullModel==='janusPod'&&r.state.bridge&&(r.sceneId==='bridge'||r.sceneId===PROXIMA_GATE_SCENE_ID);
}
export function fixedJanusStops(r){
 return r.sceneId===PROXIMA_GATE_SCENE_ID?['bridge-earth-gate','bridge-proxima-gate']:['bridge-near-world','bridge-far-world'];
}
// On the orbital route the tender waits on the space-facing side of its gate.
// The local primary is then in the background as the pod enters the throat.
export function fixedJanusLane(r,position=r.objectById.get(r.bridgeObjectId)?.drivePosition){
 const z=r.configCache.primaryBasis[2];
 return position?(position.reduce((sum,v,i)=>sum+v*z[i],0)<0?-1:1):(r.sceneId===PROXIMA_GATE_SCENE_ID?-1:1);
}
export function fixedJanusPose(r,targetId,lane=fixedJanusLane(r)){
 const [x,y,z]=r.configCache.primaryBasis,sign=far(targetId)?-1:1,b=r.configCache.bridgeRadius*REFERENCE_RG_METERS;
 return {position:scale(z,lane*bridgeIsotropicRadius(sign*JANUS_GATE_STANDOFF,b)),basis:[scale(x,-sign*lane),[...y],scale(z,-sign*lane)]};
}
function lagAt(t){
 // v/c never exceeds 6e-8. Integrating v²/(2c²) for the smoothstep lane
 // avoids subtracting two nearly equal clocks; omitted terms are below 1e-26s.
 const u=t/duration,integral=u**5*(1/5+u*(-2/3+u*(6/7+u*(-.5+u/9))));
 return (60*JANUS_GATE_STANDOFF/(duration*299792458))**2*duration*.5*integral;
}
export function fixedJanusPlan(r,craft,target,start,preview=false){
 const sign=far(target.id)?1:-1,b=r.configCache.bridgeRadius*REFERENCE_RG_METERS;
 const radius=Math.hypot(...start.position),offset=-sign*bridgeProperRadius(radius,b);
 const z=r.configCache.primaryBasis[2],lane=fixedJanusLane(r,start.position);
 const sideError=Math.hypot(...start.position.map((v,i)=>v-radius*lane*z[i]));
 if(sideError>1e-4||Math.abs(offset)>JANUS_GATE_STANDOFF+.01)return {error:'Bring Janus to a gate’s approach lane before starting the passage.'};
 if(offset>=JANUS_GATE_STANDOFF-.000001)return {error:'Janus is already stationed at this gate.'};
 let lo=0,hi=duration;
 for(let i=0;i<45;i++){const t=(lo+hi)/2;if(janusGateLane(t).offset<offset)lo=t;else hi=t;}
 const resumed=offset<=-JANUS_GATE_STANDOFF+.000001?0:(lo+hi)/2;
 // A saved mid-pass pose can rejoin the same lane. A manually piloted
 // pod must match its direction and speed before handing back the helm;
 // issuing Go must never turn the window or reverse velocity in one frame.
 if(!preview&&craft.flight&&!craft.flight.orbitHold){
  const current=fixedJanusSample(r,{janusGatePass:{sign,b,resumed,offset,lane},elapsed:0,distanceMeters:1});
  const velocity=craft.flight.velocity||[0,0,0];
  if(attitudeAngle(start.basis,current.basis)>.01||Math.hypot(...velocity.map((v,i)=>v-current.velocity[i]))>.2)return {error:'Match the gate lane’s heading and speed before engaging guidance.'};
 }
 const end=fixedJanusPose(r,target.id,lane),points=[start.position,end.position],curve=buildTransferCurve(points);
 const distance=JANUS_GATE_STANDOFF-offset,seconds=duration-resumed,lag=lagAt(duration)-lagAt(resumed);
 const part={...curve,points,impulse:true,warpFactor:0,plan:{type:'shuttle',distanceMeters:distance,peakSpeed:janusGateLane(JANUS_GATE_PASS_SECONDS).speed,coordinateSeconds:seconds,properSeconds:seconds-lag,dilationSeconds:lag}};
 return {craftId:craft.id,craftType:craft.type,type:craft.type,mode:'Thrusters · gate passage',warpFactor:0,targetId:target.id,targetName:target.name,waypoint:true,wallSeconds:seconds,distanceMeters:distance,orbitRadiusMeters:0,pathPoints:preview?[]:points,parts:[part],points,...curve,crossing:offset<0,impulse:true,alignHold:0,endPose:end,endPhase:0,startPose:start,initialSpeed:janusGateLane(resumed).speed,initialThrust:0,coordinateSeconds:seconds,properSeconds:seconds-lag,dilationSeconds:lag,estimatedDilationSeconds:lag,janusGatePass:{sign,b,resumed,offset,lane}};
}
export function fixedJanusSample(r,t){
 const {sign,b,resumed,offset,lane=1}=t.janusGatePass,time=Math.min(duration,resumed+t.elapsed),motion=janusGateLane(time);
 const angle=Math.PI*janusGateTurn(time),[x,y,z]=r.configCache.primaryBasis;
 const forward=scale(z,-sign*lane),right=scale(x,-sign*lane),co=Math.cos(angle),si=Math.sin(angle);
 const basis=[right.map((v,i)=>v*co-forward[i]*si),[...y],forward.map((v,i)=>v*co+right[i]*si)];
 const position=scale(z,lane*bridgeIsotropicRadius(-sign*motion.offset,b)),lag=lagAt(time)-lagAt(resumed);
 const acceleration=motion.acceleration/9.80665,speed=motion.speed;
 return {position,basis,velocity:scale(forward,speed),time,sample:{coordinateSeconds:t.elapsed,properSeconds:t.elapsed-lag,dilationSeconds:lag,distanceMeters:motion.offset-offset,distanceFraction:(motion.offset-offset)/t.distanceMeters,speedMetersPerSecond:speed,rapidity:Math.atanh(speed/299792458),lorentzFactor:1/Math.sqrt(1-(speed/299792458)**2),accelerationSign:Math.sign(acceleration),bridgeProperG:Math.abs(acceleration)}};
}

// The previous Proxima preset used four stops and a full orbit at each world.
// Reopen its saved default tour at the gate on the same side, retaining its
// clock and loop setting. Authored routes and an occupied manual helm are left
// at their original poses.
export function migrateFixedJanusTour(r){
 const pod=r.objects.find(o=>o.id===r.bridgeObjectId),q=r.flightSequences?.[pod?.id];
 if(!usesFixedJanusGate(r,pod)||!q?.resumeOnPlay||!pod.drivePosition)return;
 const stops=fixedJanusStops(r),ids=q.nodes.map(n=>n.targetId).join(',');
 const previousProxima=ids==='bridge-near-world,bridge-earth-gate,bridge-far-world,bridge-proxima-gate';
 const b=r.configCache.bridgeRadius,proper=bridgeProperRadius(Math.hypot(...pod.drivePosition),b)*REFERENCE_RG_METERS;
 const previousResearch=r.sceneId==='bridge'&&ids===stops.join(',')&&Math.abs(proper)>JANUS_GATE_STANDOFF+.01;
 if(!previousProxima&&!previousResearch)return;
 const index=proper<0?1:0,target=stops[index],pose=fixedJanusPose(r,target);
 q.nodes=stops.map(targetId=>({targetId,kind:'waypoint',warpFactor:0}));q.index=1-index;
 r.bridgeParking[pod.id]={targetId:target,phase:0};
 pod.drivePosition=scale(pose.position,1/REFERENCE_RG_METERS);pod.driveBasis=pose.basis;
 if(pod.flight)Object.assign(pod.flight,{position:pose.position,basis:pose.basis,speed:0,velocity:[0,0,0],thrust:0,angularVelocity:0,visualJet:0,orbitHold:true});
}
