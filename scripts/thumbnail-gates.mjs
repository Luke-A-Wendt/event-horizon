// Photograph the actual pass. The planets, open mouths and vehicle in these
// cards come from the live scene at the selected instant.
const dot=(a,b)=>a.reduce((value,x,i)=>value+x*b[i],0);
const unit=v=>v.map(x=>x/Math.hypot(...v));
const position=frame=>frame.janusLocalPosition||frame.position;

function advanceUntil(r,predicate){
 r.sceneLoad=null;r.state.paused=false;r.lastTime=1000;
 for(let tick=0;tick<=1800;tick++){
  if(tick)r.advanceSimulation(1000+tick*50);
  r.fillObjects();
  if(predicate())return;
 }
 throw Error('Gate photograph did not reach the requested pass in '+r.sceneId);
}

export function orbitalGateCard(r,isAndromeda){
 const pod=r.objects.find(o=>o.hullModel==='janusPod');
 let passage;
 advanceUntil(r,()=>{
  passage=r.getJanusBridge(pod.id);
  return isAndromeda
   ?passage.stage==='gateDeparture'&&passage.exchanges===1&&passage.progress>=.65
   :passage.stage==='gateApproach'&&passage.exchanges===0&&passage.progress>=.50;
 });
 const gate=r.frameById.get(isAndromeda?passage.exitGateId:passage.entryGateId);
 const host=r.frameById.get(gate.parentId);
 const outward=unit(position(gate).map((x,i)=>x-position(host)[i]));
 const tangent=unit([outward[2],0,-outward[0]]);
 const stationShot=!isAndromeda;
 const offset=stationShot?-.55:.23;
 const eye=unit(outward.map((x,i)=>x+tangent[i]*offset+(i===1?.17:0)));
 r.focusTarget(stationShot?gate.id:pod.id,'track',false,true);
 const target=r.getFocusFrame();
 const basis=r.focusReferenceFrame?.id===target.id?r.focusReferenceFrame.basis:target.frame;
 const aim=basis.map(axis=>dot(eye,axis));
 r.target.yaw=Math.atan2(aim[0],aim[2]);r.target.pitch=Math.asin(aim[1]);
 r.target.focusDistance=stationShot?3.15:8.4;r.target.lookYaw=stationShot?.08:.23;r.target.lookPitch=0;
}

export function fixedGateCard(r,pose){
 const fixed=r.sceneId==='bridge';
 advanceUntil(r,()=>{
  const s=r.getBridgeStage();
  if(!fixed&&pose==='gate')return s.far&&r.transfer?.janusGatePass&&r.transfer.elapsed>=13.15;
  if(pose==='proxima')return s.far&&s.open<.15;
  if(pose==='crossing')return s.far&&s.open>=.999;
  return !s.far&&s.open>=.96;
 });
 // Look back through the Proxima mouth as the cabin clears the throat.
 if(!fixed&&pose==='gate'){
  r.target.focusDistance=7.4;r.target.yaw=.04;r.target.pitch=.07;
 }
}

export function classicGateView(r){
 const view={...r.cameraFrame};
 const b=r.configCache.bridgeRadius,[x,y,z]=r.configCache.primaryBasis;
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 view.observer=x.map((v,i)=>b*(2.35*v+.72*y[i]+8.2*z[i]));
 view.forward=unit(view.observer.map(v=>-v));view.right=unit(cross(view.forward,y));view.up=cross(view.right,view.forward);
 // This eye is outside the tracked pod and has no hull inspection override.
 r.focusId=null;view.eyeOrigin=[0,0,0];view.eyeOffset=view.observer;view.inspectIndex=-1;view.hideIndex=-1;
 return view;
}


export function nearbyMouthsView(r){
 // Look obliquely along the flight line so the two open mouths have
 // separate silhouettes. The live scene opens in the ship camera.
 const [x,y,z]=r.configCache.primaryBasis,b=r.configCache.bridgeRadius;
 const observer=x.map((v,i)=>b*(3.6*v+.95*y[i]-4.2*z[i]));
 const toMouths=z.map((v,i)=>2.7*b*v-observer[i]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const forward=unit(toMouths),right=unit(cross(forward,y)),up=cross(right,forward);
 r.focusId=null;
 return {...r.cameraFrame,observer,forward,right,up,eyeOrigin:[0,0,0],eyeOffset:observer,inspectIndex:-1,hideIndex:-1};
}
