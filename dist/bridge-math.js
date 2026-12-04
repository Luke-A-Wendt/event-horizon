// Ellis ultrastatic wormhole in one isotropic chart. This is a traversable
// comparison model, not the nontraversable Einstein–Rosen bridge of vacuum GR.
// World lengths use the renderer's fixed reference gravitational radius.
export function bridgeIsotropicRadius(properRadius, throatRadius) {
 const b=Math.max(Number.MIN_VALUE,Math.abs(throatRadius)),l=Number(properRadius)||0;
 const root=Math.hypot(l,b);
 return l>=0?(l+root)/2:b*b/(2*(root-l));
}
export function bridgeProperRadius(radius, throatRadius) {
 const r=Math.max(Number.MIN_VALUE,Math.abs(radius)),b=Math.abs(throatRadius);
 return r-b*b/(4*r);
}
export function bridgeConformal(radius, throatRadius) {
 const r=Math.max(Number.MIN_VALUE,Math.abs(radius)),b=Math.abs(throatRadius);
 return 1+b*b/(4*r*r);
}
// Proper length along a straight isotropic-chart ray integrates
// (1 + b²/(4r²)) ds. Invert monotonically without stepping through the
// far-side coordinate pole, even when the stopping distance is very large.
function bridgeRayIntegral(start,direction,b){
 const a=start.reduce((v,x,i)=>v+x*direction[i],0),impact=Math.hypot(...start.map((x,i)=>x-a*direction[i])),k=b*b*.25;
 const path=s=>impact>Math.max(1e-18,Math.abs(a)*1e-12)
  ?s+k/impact*Math.atan2(impact*s,impact*impact+a*(a+s))
  :a<0&&s>=-a?Infinity:s+k*s/(a*(a+s));
 return {path,pole:a<0&&impact<=Math.abs(a)*1e-12?-a:Infinity};
}
export function bridgeRayDistance(start,end,b){
 const delta=end.map((x,i)=>x-start[i]),s=Math.hypot(...delta);
 return s?bridgeRayIntegral(start,delta.map(x=>x/s),b).path(s):0;
}
export function bridgeRayStep(start,direction,b,properLength){
 if(!(properLength>0))return 0;
 const {path,pole}=bridgeRayIntegral(start,direction,b);
 let lo=0,hi=Math.min(properLength,pole);
 for(let i=0;i<72;i++){const mid=(lo+hi)*.5;if(path(mid)<properLength)lo=mid;else hi=mid;}
 return (lo+hi)*.5;
}
export function bridgeGradient(position, throatRadius) {
 const radius2=Math.max(1e-30,position.reduce((n,x)=>n+x*x,0)),b2=throatRadius*throatRadius;
 const scale=-2*b2/(radius2*(4*radius2+b2));
 return position.map(x=>x*scale);
}
// Proper acceleration magnitude for a trajectory with known local speed and
// direction in the ultrastatic Ellis metric -c²dt² + (scale F)² dx².
// k is the Euclidean curvature vector dT/ds of the drawn track; a geodesic
// obeys k = grad_perp ln F. Only their difference needs lateral thrust.
export function bridgeTrackLoadG(p,T,k,b,scale,v,parallelG=0){
 const beta=v/299792458;
 if(!(scale>0&&beta>=0&&beta<1))return null;
 const grad=bridgeGradient(p,b),along=grad.reduce((sum,x,i)=>sum+x*T[i],0);
 const curvature=Math.hypot(...k.map((x,i)=>x-grad[i]+along*T[i]))/(scale*bridgeConformal(Math.hypot(...p),b));
 return Math.hypot(parallelG,(v*v/((1-beta)*(1+beta)))*curvature/9.80665);
}
export function bridgePath(time, throatRadius, travel=true) {
 const phase=travel?Math.max(0,time)*.12:0,l=6*throatRadius*Math.cos(phase);
 return {l,r:bridgeIsotropicRadius(l,throatRadius),inward:Math.sin(phase)>=0,properSpeed:travel?-6*throatRadius*.12*Math.sin(phase):0,properAcceleration:travel?-(.12**2)*l:0};
}

// A single exterior with two excised isotropic spheres. Reflect across the
// common axial plane when identifying their surfaces, so a radial traveler
// emerging from one is already pointed toward the other. Each local exterior
// uses the Ellis scale of the nearer mouth. This is an illustrative gluing.
export const NEARBY_MOUTH_SEPARATION=18;
const nearbyMidpoint=NEARBY_MOUTH_SEPARATION/2;
const nearbyHalfLength=bridgeProperRadius(nearbyMidpoint,1);
const nearbyLap=2*nearbyHalfLength,nearbyStart=nearbyLap*.30;
export function nearbyBridgeJourney(time,b){
 // Coordinates run from b/2 at the exit to (separation-1/2)b at the entry.
 // Invert proper distance analytically. One proper throat radius per second
 // gives the same measured speed and heading on every lap, even at the seam.
 const along=((Math.max(0,time)+nearbyStart)%nearbyLap);
 const afterExit=along<nearbyHalfLength;
 const r=bridgeIsotropicRadius(afterExit?along:nearbyLap-along,1);
 return {r:b*(afterExit?r:NEARBY_MOUTH_SEPARATION-r),l:b*along,
  properSpeed:b,properAcceleration:0,inward:false,open:1,far:false,phase:'Coasting between mouths'};
}
export function nearbyBridgeTime(axialPosition,b){
 const x=Math.max(.5,Math.min(NEARBY_MOUTH_SEPARATION-.5,axialPosition/b));
 const s=x<=nearbyMidpoint?bridgeProperRadius(x,1):nearbyLap-bridgeProperRadius(NEARBY_MOUTH_SEPARATION-x,1);
 return (s-nearbyStart+nearbyLap)%nearbyLap;
}
export function nearbyBridgeScale(position,axis,b){
 return bridgeConformal(Math.min(Math.hypot(...position),Math.hypot(...position.map((p,i)=>p-NEARBY_MOUTH_SEPARATION*b*axis[i]))),b);
}
export function nearbyBridgeOffset(start,offset,axis,b,basis){
 let position=start,remaining=Math.hypot(...offset),frame=basis;
 if(!remaining||!(b>0))return {position,basis:frame};
 let direction=offset.map(x=>x/remaining);
 const dot=(a,c)=>a.reduce((v,x,i)=>v+x*c[i],0);
 const reflect=(v,n)=>{const twice=2*dot(v,n);return v.map((x,i)=>x-twice*n[i]);};
 const radius=b/2,separation=b*NEARBY_MOUTH_SEPARATION;
 // A normal camera arm or a pilot time step intersects at most one surface.
 // Allow long inspection offsets to pass through repeated images as well.
 for(let crossings=0;crossings<16&&remaining>0;crossings++){
  let hit=null,distance=remaining;
  for(const center of [0,separation]){
   const q=position.map((p,i)=>p-center*axis[i]),h=dot(q,direction);
   if(h>=0)continue;
   const c=dot(q,q)-radius*radius,disc=h*h-c;
   if(disc<=0)continue;
   const t=Math.max(0,c/(-h+Math.sqrt(disc)));
   if(t>distance)continue;
   distance=t;
   hit={center,normal:q.map((v,i)=>(v+t*direction[i])/radius)};
  }
  if(!hit)break;
  const n=hit.normal,len=Math.hypot(...n),normal=n.map(x=>x/len);
  const mapped=reflect(normal,axis);
  position=axis.map((a,i)=>a*(separation-hit.center)+mapped[i]*radius);
  const transport=v=>reflect(reflect(v,normal),axis);
  direction=transport(direction);
  if(frame)frame=frame.map(transport);
  remaining-=distance;
 }
 return {position:position.map((x,i)=>x+remaining*direction[i]),basis:frame};
}

// Cinematic gate construction, not a time-dependent Einstein-equation solution.
// The throat is fully open throughout the crossing, and closes only after the
// traveler has crossed to the other mouth. The closing gate restores a flat
// local chart; the cinematic transfer deliberately uses little translation. Existing round trips retain
// their original path. No additional mutable timer is needed for scene saves.
// Hull model: radius .305R, half-length .9R. The gate diameter is twice
// the hull width; ±1.3R clears the full hull and the standard orbit eye.
export const HEIGHLINER_PASSAGE=Object.freeze({hullRadius:.305,halfLength:.9,throatRadius:.61,endpoint:1.3});
export function bridgeJourney(time,throatRadius,lifecycle='steady'){
 const t=Math.max(0,Number(time)||0),smooth=x=>{const q=Math.max(0,Math.min(1,x));return q*q*(3-2*q);};
 if(lifecycle!=='open-transit-close')return {...bridgePath(t,throatRadius),open:1,phase:'Open bridge',far:false};
 const departure=7,arrival=departure+Math.PI/.12,closed=arrival+5,legDuration=closed+5;
 // The existing outward passage is repeated in reverse. Turn only after the
 // gate is fully closed; use a smooth in-place half-turn, with no position jump.
 const leg=Math.floor(t/legDuration),local=t-leg*legDuration,returning=leg%2===1,direction=returning?-1:1;
 const phaseTime=Math.max(0,Math.min(Math.PI/.12,local-departure)),l=direction*(HEIGHLINER_PASSAGE.endpoint/HEIGHLINER_PASSAGE.throatRadius)*throatRadius*Math.cos(phaseTime*.12),path={l,r:bridgeIsotropicRadius(l,throatRadius)};
 const destination=returning?'Caladan':'Arakas',turn=smooth((local-closed)/3),headingAngle=(returning?Math.PI:0)+Math.PI*turn;
 const moving=local>=departure&&local<arrival;
 return {...path,properSpeed:moving?-direction*(HEIGHLINER_PASSAGE.endpoint/HEIGHLINER_PASSAGE.throatRadius)*throatRadius*.12*Math.sin(.12*phaseTime):0,properAcceleration:moving?-(.12**2)*l:0,inward:!returning,headingAngle,open:local<departure?smooth((local-2)/5):local<arrival?1:1-smooth((local-arrival)/5),far:l<0,phase:local<2?'Preparing passage':local<departure?'Opening bridge':local<arrival?'Crossing to '+destination:local<closed?'Closing bridge':turn<1?'Turning for the return':'Arrived at '+destination};
}

// Standard eye for other ship bridge presets.
// It occupies the standard chase-6 position, but looks at the vehicle center
// and retains normal drag-to-orbit controls.
export const BRIDGE_VEHICLE_CAMERA=Object.freeze({mode:'track',lookYaw:0,lookPitch:0,yaw:Math.PI,pitch:Math.atan2(1.44,4.32),focusDistance:Math.hypot(1.44,4.32)});

// The radial crossing keeps the Einstein–Rosen mouth on the ship's axis on
// either side. At rest the hull supplies a continuous frame for the turn,
// when a tangent inferred from velocity would be undefined.
export const BRIDGE_HULL_CAMERAS=Object.freeze({
 'bridge':Object.freeze({...BRIDGE_VEHICLE_CAMERA,pitch:.20,focusDistance:5.4}),
 'earth-proxima-gates':Object.freeze({...BRIDGE_VEHICLE_CAMERA,pitch:.20,focusDistance:5.4}),
 'bridge-nebulae':Object.freeze({...BRIDGE_VEHICLE_CAMERA,yaw:Math.PI-.18,pitch:.22,focusDistance:5}),
 'nearby-wormhole-loop':Object.freeze({...BRIDGE_VEHICLE_CAMERA,yaw:Math.PI-.48,pitch:.27,lookYaw:-.22,lookPitch:.115,focusDistance:6.3})
});

// Geometric throat radius during gate construction. On the departure chart
// it grows from zero. After transit, its reciprocal gives the same shrinking
// throat in the inverted arrival chart without moving the nearby traveler.
export function bridgeMetricScale(open,far=false){const radius=Math.max(1e-4,Math.min(1,Number(open)||0));return far?1/radius:radius;}

// A proximity-operated research gate. It is entirely open before the craft
// reaches the throat and closes only after it clears the opening on either
// side. Its phase is derived from the live pose, so pause/save/manual flight
// and render-worker snapshots cannot desynchronize an extra gate timer.
export function bridgeResearchGateStage(position,throatRadius,velocity,hardware=false,standoff=null){
 const b=Math.max(1e-30,throatRadius),r=Math.max(1e-30,Math.hypot(...(position||[0,0,6*b]))),l=bridgeProperRadius(r,b),distance=Math.abs(l)/b;
 const ramp=standoff?(Math.abs(l)/standoff-.38)/.52:(distance-1.25)/2.25;
 const t=Math.max(0,Math.min(1,ramp)),open=1-t*t*(3-2*t);
 // The sign of d|l|/dt reverses at the throat and on the return leg.
 const outward=velocity&&position?Math.sign(l)*position.reduce((sum,x,i)=>sum+x*velocity[i],0):0;
 return {r,l,open,far:l<0,phase:open<=0?'Gate on standby':open>=1?'Gate open':outward<0?'Opening gate':outward>0?'Closing gate':'Gate partially open'};
}

// A robust Gaussian line integral used by the jet sampler. This independent
// numerical counterpart makes subpixel, oblique jet crossings testable.
export function gaussianSegmentIntegral(start, end, width) {
 const d=start.map((x,i)=>end[i]-x),d2=d.reduce((s,x)=>s+x*x,0),w=Math.max(1e-12,width);
 if(d2<1e-8*w*w)return Math.exp(-start.reduce((s,x,i)=>s+(x+d[i]*.5)**2,0)/(w*w));
 const center=-start.reduce((s,x,i)=>s+x*d[i],0)/d2;
 const closest=start.map((x,i)=>x+d[i]*center),exponent=-closest.reduce((s,x)=>s+x*x,0)/(w*w),scale=Math.sqrt(d2)/w;
 const erf=x=>{const sign=Math.sign(x),a=Math.abs(x),t=1/(1+.3275911*a);return sign*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-a*a));};
 return Math.exp(exponent)*Math.sqrt(Math.PI)/(2*scale)*(erf(scale*(1-center))-erf(-scale*center));
}
