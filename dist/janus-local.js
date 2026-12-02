// The visible lap is paced in display seconds; angular motion and cabin time
// both advance through the same physical parking orbit. A bridge has no cruise
// speed: it only consumes the seconds spent opening and closing in each chart.
import {REFERENCE_RG_METERS} from './objects.js';
import {FLIGHT_LIGHT_SPEED} from './flight-dynamics.js';
const TAU=2*Math.PI;
const SECONDS_PER_SCENE=18*REFERENCE_RG_METERS/FLIGHT_LIGHT_SPEED;
export function janusLapSample(r,pod){
 if(pod?.hullModel!=='janusPod'||pod.placement!=='orbit'||!(pod.orbitMeters>0)||pod.waypointHoldId)return null;
 const omega=Math.abs(r.orbitalOmega(pod));
 if(!(omega>0))return null;
 const simulatorPeriod=TAU/omega,periodSeconds=simulatorPeriod*SECONDS_PER_SCENE,localSpeed=TAU*pod.orbitMeters/periodSeconds;
 return {periodSeconds,simulatorPeriod,localSpeed,phase:r.currentPhase(pod)};
}
export function janusChartOwner(r){
 // A local graphics change is never allowed to move or re-time another
 // ship's active flight. One navigation route owns the shared ephemeris.
 if(r.transfer?.active||r.dockingMission)return null;
 const routes=Object.values(r.janusRoutes||{});
 if(r.driveId&&r.janusRoutes?.[r.driveId]?.berth)return r.driveId;
 return (routes.find(p=>p.auto&&(!r.driveId||r.driveId===p.craftId))||routes.find(p=>(p.stage!=='orbit'||p.berth&&p.localSpeed>0)&&(!r.driveId||r.driveId===p.craftId)))?.craftId||null;
}
export function janusScheduledRate(r,craft,p){
 const id=craft?.id||r.janusStepOwner||janusChartOwner(r),pod=craft||r.objectById?.get(id),route=p||r.janusRoutes?.[id];
 if(!route||!pod)return r.simulationTimeScale();
 if(route.stage!=='orbit')return 1/SECONDS_PER_SCENE;
 const orbit=janusLapSample(r,pod);
 return orbit?orbit.simulatorPeriod/(r.sceneId==='earth-andromeda-bridge'?7.5:12):1/SECONDS_PER_SCENE;
}
export function advanceJanusChart(r,pod,p,displayDt){
 if(!pod||!(displayDt>0)||(r.janusStepOwner||janusChartOwner(r))!==pod.id)return false;
 r.time+=displayDt*janusScheduledRate(r,pod,p);
 return true;
}
// The pod has a conventional impulse drive. Clear an obsolete warp field
// when loading a pre-gate itinerary without touching another ship's field.
export function syncJanusLocal(r,pod){
 if(!pod)return false;
 pod.podPropulsion='impulse';pod.warpEnabled=false;
 if(r.warpObjectId!==pod.id)return false;
 r.state.warp=false;r.state.warpFactor=0;r.warpObjectId=null;r.lastGeometryTime=NaN;
 return true;
}
