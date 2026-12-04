/* Frenet–Serret kinematics for an explicitly prescribed craft worldline.
 * SI speed/curvature/torsion; this does not solve a self-consistent warp metric. */
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const FLIGHT_LIGHT_SPEED=299792458;
export const FLIGHT_WARP_MAX=9.9999;
export const FLIGHT_WARP_RATE=.45;
// Standard gravity is an educational acceleration unit, not a claim about
// the real Space Shuttle's propulsion or sustained acceleration capability.
export const FLIGHT_STANDARD_GRAVITY=9.80665;
export const SHUTTLE_THRUST_MAX_G=1;
// Fictional Enterprise inertial dampeners permit this illustrative impulse range.
export const ENTERPRISE_THRUST_MAX_G=1000;
export const SHUTTLE_THRUST_STEP_G=.1;
export function shuttleThrustSetting(value){return impulseThrustSetting(value);}
export function impulseThrustSetting(value,maxG=SHUTTLE_THRUST_MAX_G){const step=maxG<1?.01:maxG>=10?1:SHUTTLE_THRUST_STEP_G;return Number((Math.round(clamp(Number(value)||0,0,maxG)/step)*step).toFixed(2));}
const WARP_NINE_SPEED=9**(10/3),WARP_SPEED_CAP=199516;
// Below nine this is the familiar TNG reference convention. The finite
// interpolation above nine is a display choice, never a canonical speed law
// or the infinite-velocity limit at W=10.
export function speedForWarp(factor){const w=clamp(Number(factor)||0,0,FLIGHT_WARP_MAX);return FLIGHT_LIGHT_SPEED*(w<=9?w**(10/3):WARP_NINE_SPEED*Math.exp((w-9)/.9999*Math.log(WARP_SPEED_CAP/WARP_NINE_SPEED)));}
export function warpForSpeed(speed){const ratio=Math.max(0,Number(speed)||0)/FLIGHT_LIGHT_SPEED;return ratio<=WARP_NINE_SPEED?ratio**.3:clamp(9+.9999*Math.log(ratio/WARP_NINE_SPEED)/Math.log(WARP_SPEED_CAP/WARP_NINE_SPEED),9,FLIGHT_WARP_MAX);}
// Cinematic milestones, independent of the craft's physical speed convention.
// Warp ten scrolls at the former warp-eight rate; trail shape still reaches
// white, elongated streaks. Every integer has its own progression; soft interpolation avoids a threshold
// jump near nine. Long exposure is angular, not limited to one tiny star cell.
export const WARP_STAR_MILESTONES=Object.freeze([
 [0,0,0,0],[.001,0,0,0],[.008,0,.0004,0],[.017,.035,.002,0],
 [.042,.09,.006,.02],[.090,.18,.015,.06],[.170,.32,.030,.14],
 [.295,.50,.055,.25],[.480,.72,.100,.42],[.650,.87,.180,.72],[.850,1,.300,1]
].map(Object.freeze));
export function warpStarVisuals(beta=0){
 const w=warpForSpeed(clamp(Number(beta)||0,0,WARP_SPEED_CAP)*FLIGHT_LIGHT_SPEED),i=Math.min(9,Math.floor(w)),x=clamp(w-i,0,1),t=x*x*(3-2*x),a=WARP_STAR_MILESTONES[i],b=WARP_STAR_MILESTONES[i+1],value=k=>a[k]+(b[k]-a[k])*t;
 return {warp:w,rate:value(0),elongation:value(1),trailRadians:value(2),whiteness:value(3)};
}
export function warpStarRate(beta=0){return warpStarVisuals(beta).rate;}
// The optical exposure clock is measured in screen seconds in both Auto and Drive.
export function advanceWarpOptics(flight,dt){
 if(!(dt>0))return flight;
 // Smooth visual warp, not the enormous SI speed range: a jump to warp ten
 // must visibly pass through the lower milestones instead of leaping to nine.
 const previousBeta=Math.max(0,flight.starBeta||0),beta=flight.speed/FLIGHT_LIGHT_SPEED;
 const previousWarp=warpForSpeed(previousBeta*FLIGHT_LIGHT_SPEED),targetWarp=warpForSpeed(beta*FLIGHT_LIGHT_SPEED);
 flight.starBeta=speedForWarp(previousWarp+(targetWarp-previousWarp)*(1-Math.exp(-4*dt)))/FLIGHT_LIGHT_SPEED;
 flight.starPhase=((flight.starPhase||0)+(warpStarRate(previousBeta)+warpStarRate(flight.starBeta))*.5*dt)%1024;
 flight.gridPhase=((flight.gridPhase||0)+.12*Math.log1p(flight.starBeta)*dt)%4096;return flight;
}
export function flightControlRates(flight,options={}){
 const warp=options.warp===true,v=Math.max(0,Number(flight.speed)||0),scale=Math.max(v,warp?FLIGHT_LIGHT_SPEED:60);
 const factor=warpForSpeed(v),dw=FLIGHT_WARP_RATE;
 const speedRate=warp?(factor<=9?FLIGHT_LIGHT_SPEED*(10/3)*factor**(7/3):v*Math.log(WARP_SPEED_CAP/WARP_NINE_SPEED)/.9999)*dw:Math.max(Math.max(1,options.lengthMeters||100)*.4,v*1.5);
 return {warpRate:warp?dw:0,speedRate,curvatureRate:.08/scale,torsionRate:.06/scale,maxCurvature:.65/scale,maxTorsion:.50/scale};
}
export function orthonormalFrame(frame){const T=unit(frame[2]),guess=frame[1],N0=guess.map((v,i)=>v-T[i]*dot(guess,T)),N=unit(Math.hypot(...N0)>1e-10?N0:cross(T,Math.abs(T[1])<.9?[0,1,0]:[1,0,0])),B=unit(cross(N,T));return [B,unit(cross(T,B)),T];}
function rotate(v,axis,angle){const c=Math.cos(angle),s=Math.sin(angle),d=dot(axis,v),q=cross(axis,v);return v.map((x,i)=>x*c+q[i]*s+axis[i]*d*(1-c));}
export function integrateFrenet(flight,dt,input={},options={}){
 dt=clamp(Number(dt)||0,0,1);if(dt===0)return flight;const maxSpeed=options.maxSpeed||speedForWarp(FLIGHT_WARP_MAX),controlled=options.controlled===true;
 const rates=flightControlRates(flight,options);
 if(options.warp===true){if(input.speed)flight.speed=speedForWarp(warpForSpeed(flight.speed)+(input.speed||0)*rates.warpRate*dt);}
 else flight.speed=clamp((flight.speed||0)+(input.speed||0)*rates.speedRate*dt,0,maxSpeed);
 const nextRates=flightControlRates(flight,options);
 flight.curvature=(flight.curvature||0)+(input.curvature||0)*nextRates.curvatureRate*dt;
 flight.torsion=(flight.torsion||0)+(input.torsion||0)*nextRates.torsionRate*dt;
 // Interactive steering uses bounded angular rates, not ship-sized circles
// at thousands of c. Pure kinematics callers retain their exact κ and τ.
 if(controlled){flight.curvature=clamp(flight.curvature,-nextRates.maxCurvature,nextRates.maxCurvature);flight.torsion=clamp(flight.torsion,-nextRates.maxTorsion,nextRates.maxTorsion);}
 let frame=orthonormalFrame(flight.basis),position=[...flight.position];
 // Closed-form constant-control helix integral. It remains bounded work even
 // at large v*kappa, with no frame-dependent iteration or lost path length.
 const [N,B,T]=frame,w=T.map((v,i)=>v*flight.torsion+B[i]*flight.curvature),wn=Math.hypot(...w),ds=flight.speed*dt;
 if(wn>1e-30){const axis=w.map(v=>v/wn),theta=wn*ds,angle=theta%(2*Math.PI),parallel=dot(axis,T),q=cross(axis,T),sin=Math.sin(angle),oneMinusCos=2*Math.sin(angle*.5)**2;position=position.map((v,i)=>v+axis[i]*parallel*ds+(T[i]-axis[i]*parallel)*sin/wn+q[i]*oneMinusCos/wn);frame=frame.map(v=>rotate(v,axis,angle));}
 else position=position.map((v,i)=>v+T[i]*ds);
 flight.position=position;flight.basis=orthonormalFrame(frame);flight.travelCompression=1;return flight;
}
export function predictedFlightPath(flight,length,segments=20){const p={...flight,position:[...flight.position],basis:flight.basis.map(v=>[...v]),speed:Math.max(1,length),curvature:flight.curvature,torsion:flight.torsion},points=[[...p.position]];for(let i=0;i<segments;i++){integrateFrenet(p,1/segments,{}, {lengthMeters:1,maxSpeed:Math.max(1,length)});points.push([...p.position]);}return points;}

// A Shuttle uses special-relativistic thrust in a local inertial reference
// frame. This deliberately omits gravitational clock shifts and frame transport.
// Its forward unit vector is interpreted in the instantaneously comoving frame
// related to the scene frame by a rotation-free boost; attitude remains a simple
// planar control, not a full relativistic rigid-body attitude solver.
const SUBLUMINAL_SPEED=FLIGHT_LIGHT_SPEED*(1-8*Number.EPSILON);
const c2=FLIGHT_LIGHT_SPEED*FLIGHT_LIGHT_SPEED;
function finiteVelocity(flight,T=flight.basis[2]){
 const v=flight.velocity?.length===3&&flight.velocity.every(Number.isFinite)?[...flight.velocity]:T.map(x=>x*Math.max(0,Number(flight.speed)||0));
 const speed=Math.hypot(...v);return speed>SUBLUMINAL_SPEED?v.map(x=>x/speed*SUBLUMINAL_SPEED):v;
}
function properVelocity(v){const beta=Math.min(1-8*Number.EPSILON,Math.hypot(...v)/FLIGHT_LIGHT_SPEED),gamma=1/Math.sqrt((1-beta)*(1+beta));return v.map(x=>x*gamma);}
function ordinaryVelocity(u){const gamma=Math.hypot(1,...u.map(x=>x/FLIGHT_LIGHT_SPEED)),v=u.map(x=>x/gamma),speed=Math.hypot(...v);return speed>SUBLUMINAL_SPEED?v.map(x=>x/speed*SUBLUMINAL_SPEED):v;}
// du/dt for a supplied proper-acceleration vector (u = gamma v).
function properImpulse(u,a){const gamma=Math.hypot(1,...u.map(x=>x/FLIGHT_LIGHT_SPEED)),projection=dot(u,a)/(c2*gamma*(gamma+1));return a.map((x,i)=>x/gamma+u[i]*projection);}
function coordinateAcceleration(v,a){const beta=Math.min(1-8*Number.EPSILON,Math.hypot(...v)/FLIGHT_LIGHT_SPEED),invGamma=Math.sqrt((1-beta)*(1+beta)),projection=dot(v,a)/c2;return a.map((x,i)=>invGamma*invGamma*(x-v[i]*projection/(1+invGamma)));}
export function shuttleRelativity(flight,options={}){
 const velocity=finiteVelocity(flight),speed=Math.hypot(...velocity),beta=speed/FLIGHT_LIGHT_SPEED,invGamma=Math.sqrt(Math.max(0,(1-beta)*(1+beta))),properAcceleration=(flight.brakeSpeed?clamp(flight.thrust||0,0,options.maxThrustG??SHUTTLE_THRUST_MAX_G):impulseThrustSetting(flight.thrust,options.maxThrustG))*FLIGHT_STANDARD_GRAVITY,vector=coordinateAcceleration(velocity,flight.basis[2].map(x=>x*properAcceleration));
 return {velocity,speed,beta,lorentzFactor:1/Math.max(invGamma,1e-15),properAcceleration,coordinateAcceleration:Math.hypot(...vector),coordinateAccelerationVector:vector};
}
function clockLagRate(velocity){const b=Math.min(1,Math.hypot(...velocity)/FLIGHT_LIGHT_SPEED),b2=b*b;return b2/(1+Math.sqrt(Math.max(0,(1-b)*(1+b))));}
function addClockValue(flight,key,compensationKey,increment){const y=increment-(flight[compensationKey]||0),before=flight[key]||0,total=before+y;flight[compensationKey]=(total-before)-y;flight[key]=total;}
function advanceFlightClocks(flight,dt,lag=0){
 addClockValue(flight,'coordinateTimeSeconds','coordinateTimeCompensation',dt);
 // Accumulate the small difference directly instead of subtracting two nearly
 // equal clock readings. At ordinary Shuttle speeds it can be nanoseconds.
 addClockValue(flight,'timeLagSeconds','timeLagCompensation',Math.max(0,Math.min(dt,lag)));
}
export function resetFlightClocks(flight){flight.coordinateTimeSeconds=0;flight.timeLagSeconds=0;flight.coordinateTimeCompensation=0;flight.timeLagCompensation=0;}

// Heading is relative to the attitude at Drive entry. Choose the shortest
// rotation to the slider target; held keys move that target, not angular speed.
export function setPlanarHeading(flight,radians){
 if(!flight||!Number.isFinite(radians))return false;
 const heading=Number.isFinite(flight.headingAngle)?flight.headingAngle:0;
 flight.jetStart=heading;flight.headingAngle=heading;flight.headingTarget=heading+Math.atan2(Math.sin(radians-heading),Math.cos(radians-heading));flight.brakeTurn=false;return true;
}
function planarTurn(flight,dt,input,controlled,poweredYaw=false){
 if(!controlled&&!Number.isFinite(flight.headingTarget)){
  if(flight.brakeTurn){const w=flight.angularVelocity||0;flight.angularVelocity=Math.sign(w)*Math.max(0,Math.abs(w)-.24*dt);if(!flight.angularVelocity)flight.brakeTurn=false;}
  else flight.angularVelocity=clamp((flight.angularVelocity||0)+(input.curvature||0)*.16*dt,-.65,.65);
  return flight.angularVelocity;
 }
 const heading=Number.isFinite(flight.headingAngle)?flight.headingAngle:0;
 let target=Number.isFinite(flight.headingTarget)?flight.headingTarget:heading;
 if(input.curvature){target+=(input.curvature||0)*.60*dt;flight.brakeTurn=false;}
 if(flight.brakeTurn){
  const previous=flight.angularVelocity||0,w=Math.sign(previous)*Math.max(0,Math.abs(previous)-.24*dt);
  flight.headingAngle=heading+w*dt;flight.headingTarget=flight.headingAngle;flight.angularVelocity=w;if(!w)flight.brakeTurn=false;return w;
 }
 const error=Math.atan2(Math.sin(target-heading),Math.cos(target-heading)),desired=clamp(error*4,-.65,.65),previous=flight.angularVelocity||0;
 target=heading+error;
 // In warp Drive the bow jets supply the signed angular impulse. Cap the
 // requested rate change to the installed angular acceleration, and do not
 // keep applying torque merely because the hull already has angular velocity.
 const demand=(desired-previous)*(-Math.expm1(-8*dt))/dt;
 const rate=previous+(poweredYaw?warpYawCommand(demand)*WARP_YAW_ALPHA:demand)*dt;
 let angle=rate*dt;
 if(Math.sign(angle)===Math.sign(error)&&Math.abs(angle)>Math.abs(error)||Math.abs(error)<1e-6)angle=error;
 const span=target-(flight.jetStart??heading),progress=span?(heading+angle/2-(flight.jetStart??heading))/span:1;
 flight.visualJet=Math.abs(error)>1e-4&&progress>=0&&progress<1?Math.sign(span)*(progress<.5?1:-1)*Math.min(1,Math.abs(span)*7):0;
 flight.headingTarget=target;flight.headingAngle=heading+angle;flight.angularVelocity=angle/dt;
 return flight.angularVelocity;
}

// A fictional regulated cruise drive moves the hull slowly inside the bubble.
// Guidance specifies one total coordinate velocity; the local impulse component
// is part of that total, never added to the route distance a second time.
export const WARP_LOCAL_CRUISE_MPS=12;
export function warpCruiseSplit(speed){
 const total=Math.max(0,Number(speed)||0),local=Math.min(WARP_LOCAL_CRUISE_MPS,total);
 return {local,shift:total-local};
}
// A positive right-handed torque about body +Y pushes the nose toward +X.
// The deadband only suppresses roundoff while coasting at a steady yaw rate.
const WARP_YAW_ALPHA=2; // rad/s² at full nose-jet duty in the Drive model
export function warpYawCommand(alpha){
 const magnitude=Math.abs(alpha);return magnitude>1e-7?Math.sign(alpha)*Math.min(1,magnitude/WARP_YAW_ALPHA):0;
}
function warpBodyRates(f,sign){
 const d=f.coastDirection||[0,0,1],v=f.speed*sign,{local}=warpCruiseSplit(f.speed);
 // Carry a non-forward entry velocity through a manual takeover. The warp
 // shift compensates its direction; the conventional nozzle stays hull-fixed.
 return {local,shift:[d[0]*v,d[1]*v,d[2]*v-local]};
}
export function warpVelocity(f){
 const {local,shift}=warpBodyRates(f,f.travelDirection||1),[right,up,nose]=f.basis;
 return nose.map((n,i)=>shift[0]*right[i]+shift[1]*up[i]+shift[2]*n+local*n);
}
export function integratePlanar(flight,dt,input={},options={}){
 dt=clamp(Number(dt)||0,0,1);if(!dt)return flight;
 if(!options.warp)return integrateShuttlePlanar(flight,dt,input,options);
 if(options.clockStep)options.clockStep.localSeconds=dt;
 advanceFlightClocks(flight,dt);
 if(input.speed)flight.brakeSpeed=false;if(input.curvature)flight.brakeTurn=false;
 if(flight.brakeSpeed){flight.speed=options.warp?speedForWarp(Math.max(0,warpForSpeed(flight.speed)-1.5*dt)):Math.max(0,(flight.speed||0)-Math.max(10,flight.brakeInitialSpeed/2)*dt);if(flight.speed<1e-6){flight.speed=0;flight.brakeSpeed=false;}}
 else if(options.warp){if(input.speed)flight.speed=Math.min(options.maxSpeed??Infinity,speedForWarp(warpForSpeed(flight.speed)+input.speed*FLIGHT_WARP_RATE*dt));}
 else flight.speed=clamp((flight.speed||0)+(input.speed||0)*flightControlRates(flight,options).speedRate*dt,0,options.maxSpeed||12000);
 const priorRate=flight.angularVelocity||0;
 planarTurn(flight,dt,input,options.controlled===true,true);
 flight.visualJet=warpYawCommand((flight.angularVelocity-priorRate)/dt);
 flight.torsion=0;flight.curvature=flight.speed>0?flight.angularVelocity/flight.speed:0;
 const [N,B,T]=orthonormalFrame(flight.basis),w=flight.angularVelocity,a=w*dt;
 const forward=Math.abs(w)>1e-12?Math.sin(a)/w:dt,side=Math.abs(w)>1e-12?2*Math.sin(a*.5)**2/w:0;
 const {local,shift}=warpBodyRates(flight,1);
 // Integrate each displacement in the same turning body frame. For an
 // ordinary straight run these reduce to v_local*dt and v_shift*dt.
 flight.position=flight.position.map((x,i)=>{
  const impulse=local*(N[i]*side+T[i]*forward);
  const transport=N[i]*(shift[0]*forward+shift[2]*side)+B[i]*shift[1]*dt+T[i]*(shift[2]*forward-shift[0]*side);
  return x+(transport+impulse);
 });
 flight.basis=[rotate(N,B,a),B,rotate(T,B,a)];flight.velocity=warpVelocity(flight);flight.travelCompression=1;
 return advanceWarpOptics(flight,dt);
}

// Two opposed pairs of Janus side ports form a pure yaw couple. Plan a
// bounded spin-up, coast and counterburn from the current angular velocity.
// The same impulses which turn the hull set the displayed nozzle duty.
export const JANUS_YAW_ACCELERATION=.8; // rad/s² for a full couple
function turnJanus(f,dt,input){
 const a=JANUS_YAW_ACCELERATION,heading=f.headingAngle||0,initial=f.angularVelocity||0;
 let target=f.headingTarget??heading;
 if(input.curvature){target+=input.curvature*.60*dt;f.brakeTurn=false;}
 const stoppingAngle=initial*Math.abs(initial)/(2*a);
 const error=f.brakeTurn?stoppingAngle:Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
 // A new target can lie inside the stopping distance. The first burn then
 // brakes through zero, taking the craft back toward the desired heading.
 const direction=Math.sign(error-stoppingAngle)||Math.sign(initial)||1;
 const start=direction*initial,distance=direction*error;
 const peak=Math.min(.65,Math.sqrt(Math.max(0,a*distance+start*start/2)));
 const spinTime=Math.max(0,(peak-start)/a),brakeTime=peak/a;
 const coastTime=peak>0?Math.max(0,(distance-(2*peak*peak-start*start)/(2*a))/peak):0;
 const spin=Math.min(dt,spinTime),coast=Math.min(dt-spin,coastTime);
 const brake=Math.min(Math.max(0,dt-spin-coast),brakeTime);
 const finished=dt>=spinTime+coastTime+brakeTime;
 const angle=finished?error:direction*(spin*(start+.5*a*spin)+coast*peak+brake*(peak-.5*a*brake));
 f.angularVelocity=finished?0:initial+direction*a*(spin-brake);
 f.headingAngle=heading+angle;f.headingTarget=heading+error;
 if(finished)f.brakeTurn=false;
 const duty=(f.angularVelocity-initial)/(a*dt);
 f.visualJet=Math.abs(duty)>1e-7?clamp(duty,-1,1):0;
 return angle/dt;
}

// Inertial translation and body attitude are independent: turning rotates the
// next proper thrust, not the existing velocity. Analytic rotating-thrust
// integrals retain the low-speed trajectory. Their relativistic boost is
// evaluated at the midpoint; with <=1000 g and <=1-second steps, changes in
// rapidity per step are tiny. Work remains bounded, without substep loops.
export function integrateShuttlePlanar(flight,dt,input={},options={}){
 dt=clamp(Number(dt)||0,0,1);if(!dt)return flight;
 if(input.curvature)flight.brakeTurn=false;
 if(flight.brakeSpeed){flight.thrust=Math.max(0,clamp(flight.thrust||0,0,options.maxThrustG??SHUTTLE_THRUST_MAX_G)-clamp(flight.brakeInitialSpeed||flight.thrust||.1,.1,options.maxThrustG??SHUTTLE_THRUST_MAX_G)*dt/1.2);if(flight.thrust===0)flight.brakeSpeed=false;}
 else flight.thrust=impulseThrustSetting(flight.thrust,options.maxThrustG);
 const w=options.janus?turnJanus(flight,dt,input):planarTurn(flight,dt,input,options.controlled===true);
 const [N,B,T]=orthonormalFrame(flight.basis),x=w*dt,x2=x*x;
 const velocity=finiteVelocity(flight,T),u0=properVelocity(velocity),acceleration=flight.thrust*FLIGHT_STANDARD_GRAVITY;
 const small=Math.abs(x)<1e-3,sinc=small?1-x2/6+x2*x2/120:Math.sin(x)/x,cosc=small?x*(.5-x2/24+x2*x2/720):2*Math.sin(x*.5)**2/x;
 const along=small?.5-x2/24+x2*x2/720:2*Math.sin(x*.5)**2/x2,side=small?x*(1/6-x2/120+x2*x2/5040):(x-Math.sin(x))/x2;
 const half=x*.5,half2=half*half,hsinc=Math.abs(half)<1e-3?1-half2/6+half2*half2/120:Math.sin(half)/half,hcosc=Math.abs(half)<1e-3?half*(.5-half2/24+half2*half2/720):2*Math.sin(half*.5)**2/half;
 const halfImpulse=T.map((v,i)=>acceleration*dt*.5*(v*hsinc+N[i]*hcosc)),midKick=properImpulse(u0,halfImpulse),um=u0.map((v,i)=>v+midKick[i]),vm=ordinaryVelocity(um);
 const impulse=T.map((v,i)=>acceleration*dt*(v*sinc+N[i]*cosc)),kick=properImpulse(um,impulse),u1=u0.map((v,i)=>v+kick[i]);
 // Preserve a coasting vector bit-for-bit instead of repeatedly converting it.
 const nextVelocity=acceleration>0?ordinaryVelocity(u1):velocity;
 const restDisplacement=T.map((v,i)=>acceleration*dt*dt*(v*along+N[i]*side)),correction=coordinateAcceleration(vm,restDisplacement);
 let displacement=velocity.map((v,i)=>v*dt+correction[i]);const distance=Math.hypot(...displacement),maximum=SUBLUMINAL_SPEED*dt;if(distance>maximum)displacement=displacement.map(v=>v/distance*maximum);
 flight.position=flight.position.map((v,i)=>v+displacement[i]);
 const stepLag=options.clockExempt?0:dt*(clockLagRate(velocity)+4*clockLagRate(vm)+clockLagRate(nextVelocity))/6;
 advanceFlightClocks(flight,dt,stepLag);
 if(options.clockStep){options.clockStep.localSeconds=dt;options.clockStep.kinematicLag=stepLag;}
 flight.velocity=nextVelocity;flight.speed=Math.hypot(...nextVelocity);flight.torsion=0;flight.curvature=flight.speed>0?w/flight.speed:0;
 flight.basis=[rotate(N,B,x),B,rotate(T,B,x)];flight.travelCompression=1;return flight;
}
