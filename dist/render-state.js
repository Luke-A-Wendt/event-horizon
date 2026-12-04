import {migrateFixedJanusTour} from './fixed-janus-gate.js';
// Plain-data snapshots keep the UI controller independent of render-thread work.
const FIELDS=['janusRoutes','dockingCoastId','dockingMission','meridianIrises','gapOrbitTime','routeChartY','routeVisualTime','navigationModes','flightSequences','bridgeParking','parkedCamera','autopilot','transfer','travelPreview','lastTransfer','sceneRevision','driveId','freeReferenceId','freeReferencePosition','state','camera','target','cameraGuide','focusReferenceFrame','objects','time','orbitOverrides','sceneId','sceneFocusId','bridgeObjectId','bridgeTime','bridgeTravelTime','freePosition','freeTarget','freeBasis','nextObjectId','selectedId','focusId','focusMode','warpObjectId','savedOverview','warpLocalGridPhase','warpTravelWorld','warpTravelPosition','warpTravelTime','travel'];
const copy=value=>typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value));
export function snapshotRenderer(renderer,{includeObjects=true,includeInteraction=false,objectIds=[]}={}){
 const value={};for(const field of FIELDS)if(renderer[field]!==undefined&&(field!=='objects'||includeObjects))value[field]=renderer[field];
 // These small control records travel with pose-only packets too. They never
 // require resending the hundreds of immutable natural-body catalog entries.
 for(const field of ['navigationModes','flightSequences','bridgeParking'])value[field]=renderer[field]||{};
 value.parkedCamera=renderer.parkedCamera||null;
 value.janusRoutes=renderer.janusRoutes||{};
 value.dockingMission=renderer.dockingMission||null;
 value.dockingCoastId=renderer.dockingCoastId||null;
 // Dynamic pose packets retain the worker's immutable catalog and orbital
 // metadata. At most the controlled craft / returning craft need replacement.
 // Workers draw the host's time; they don't independently integrate clocks.
 if(!includeObjects&&renderer.hasHabitat)value.habitatTimes=renderer.clockActors.filter(o=>o.type==='habitat').map(o=>[o.id,o.clock.properSeconds,o.wheelPlayback||null,o.transferSpindle||null]);
 if(!includeObjects&&objectIds.length){const ids=new Set(objectIds);value.objectUpdates=renderer.objects.filter(o=>ids.has(o.id));}
 value.quality=renderer.quality;if(includeInteraction)value.cameraInteracting=renderer.now()<(renderer.cameraInteractionUntil||0);return copy(value);
}
export function restoreRenderer(renderer,snapshot){
 const equalScalars=(a,b)=>a===b||!!a&&!!b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(key=>a[key]===b[key]);
 const newScene=Object.hasOwn(snapshot,'sceneRevision')&&snapshot.sceneRevision!==renderer.sceneRevision||Object.hasOwn(snapshot,'sceneId')&&snapshot.sceneId!==renderer.sceneId;
 const newTarget=Object.hasOwn(snapshot,'focusId')&&snapshot.focusId!==renderer.focusId;
 const newDrive=Object.hasOwn(snapshot,'driveId')&&snapshot.driveId!==renderer.driveId;
 // Camera-only transport retains the logical object array and its geometry
 // cache. Full files/retries still rebuild and validate configuration as usual.
 const geometryChanged=Object.hasOwn(snapshot,'objects')||snapshot.state&&!equalScalars(renderer.state,snapshot.state)||snapshot.orbitOverrides&&!equalScalars(renderer.orbitOverrides?.planet,snapshot.orbitOverrides.planet)||snapshot.orbitOverrides&&!equalScalars(renderer.orbitOverrides?.secondary,snapshot.orbitOverrides.secondary);
 if(Object.hasOwn(snapshot,'routeChartY')&&snapshot.routeChartY!==renderer.routeChartY)renderer.lastGeometryTime=null;
 const saved=copy(snapshot);
 if(newScene||Object.hasOwn(saved,'objects')){renderer.janusCabinChartPod=null;renderer.janusCabinChart=null;}
 if((newScene||Object.hasOwn(saved,'objects'))&&!Object.hasOwn(saved,'janusRoutes'))renderer.janusRoutes={};
 // The telescope and rim jets can move while the background ephemeris is held.
 if(renderer.dockingMission||saved.dockingMission)renderer.lastGeometryTime=null;
 if((newScene||Object.hasOwn(saved,'objects'))&&!Object.hasOwn(saved,'dockingMission'))renderer.dockingMission=null;
 if(newScene)for(const field of ['navigationModes','flightSequences','bridgeParking'])if(!Object.hasOwn(saved,field))renderer[field]={};
 if((newScene||Object.hasOwn(saved,'objects'))&&!Object.hasOwn(saved,'meridianIrises'))renderer.meridianIrises={};
 if((newScene||Object.hasOwn(saved,'objects'))&&!Object.hasOwn(saved,'dockingCoastId'))renderer.dockingCoastId=null;
 if(newScene&&!Object.hasOwn(saved,'warpLocalGridPhase'))renderer.warpLocalGridPhase=0;
 if(!Object.hasOwn(saved,'gapOrbitTime')&&(newScene||Object.hasOwn(saved,'objects')))renderer.gapOrbitTime=0;
 if(newScene&&!Object.hasOwn(saved,'parkedCamera'))renderer.parkedCamera=null;
 if(!Object.hasOwn(saved,'objects')&&Array.isArray(saved.objectUpdates)){
  const byId=renderer.objectById||new Map(renderer.objects.map(o=>[o.id,o]));
  for(const update of saved.objectUpdates){
   const object=byId.get(update.id);if(!object)continue;
   // A stationary turn changes the hull and its camera while ephemeris time
   // is held. Invalidate just the sampled frames, including the last pose.
   const turning=saved.flightSequences?.[update.id]?.pointTurn||renderer.flightSequences?.[update.id]?.pointTurn;
   if(turning||object.phase!==update.phase||object.epoch!==update.epoch)renderer.lastGeometryTime=NaN;
   for(const key of Object.keys(object))if(!Object.hasOwn(update,key))delete object[key];Object.assign(object,update);
  }
 }
 for(const field of FIELDS)if(Object.hasOwn(saved,field))renderer[field]=saved[field];
 if(saved.habitatTimes)for(const [id,time,playback,spindle] of saved.habitatTimes){
  const ship=renderer.objectById?.get(id);
  if(!ship?.clock)continue;
  if(ship.clock.properSeconds!==time||!equalScalars(playback||null,ship.wheelPlayback||null)||!equalScalars(spindle||null,ship.transferSpindle||null))renderer.habitatClockRevision=(renderer.habitatClockRevision||0)+1;
  ship.clock.properSeconds=time;
  if(playback)ship.wheelPlayback=playback;else delete ship.wheelPlayback;
  if(spindle)ship.transferSpindle=spindle;else delete ship.transferSpindle;
 }
 if(geometryChanged)renderer.refreshConfiguration();
 if(saved.objects&&saved.transfer===null&&saved.autopilot===null&&renderer.state.bridge)migrateFixedJanusTour(renderer);
 renderer.fillHoles();renderer.fillObjects();renderer.updateMeridianIrises?.();renderer.updateCameraFrame();
 if(snapshot.quality&&renderer.quality!==snapshot.quality)renderer.setQuality(snapshot.quality);
 // The worker receives snapshots rather than loadScene calls. Retain its
 // measured fidelity while resetting timing for a new scene/view; camera/time
 // messages must not reset the ongoing adaptation.
 // Taking the controls can move the camera much closer without changing its
 // target. Treat entry/exit as a fresh view, not every in-flight state update.
 if(newScene||newTarget||newDrive)renderer.beginSceneRendering?.();
 if(snapshot.cameraInteracting)renderer.noteCameraInteraction?.();
 renderer.didRestoreSnapshot?.();
}
export function renderSignature(renderer){
 // Slot capacity is backend-local (the UI host has no real GL limits).
 // Readiness tracks requested scene features, not hardware-specific packing.
 const {objectSlots,derivatives,derivativeExtension,ultra,...features}=renderer.shaderFeatures();return JSON.stringify([renderer.sceneRevision||0,renderer.sceneId,renderer.focusId||null,renderer.driveId||null,renderer.quality,features,renderer.state.spectrum,renderer.state.whiteHole]);
}
// Only one state message is in flight; fast gestures replace the pending state.
export class LatestStateMailbox {
 constructor(send){this.send=send;this.inflight=false;this.pending=null;this.serial=0;this.closed=false;}
 push(value){if(this.closed)return;this.pending=value;this.flush();}
 flush(){if(this.closed||this.inflight||!this.pending)return;const value=this.pending;this.pending=null;this.inflight=true;this.send({type:'state',serial:++this.serial,...value});}
 acknowledge(serial){if(serial!==this.serial)return;this.inflight=false;this.flush();}
 close(){this.closed=true;this.pending=null;this.inflight=false;}
}

// Readiness belongs to a completed frame of a specific scene revision. Browser
// suspension is excluded from the deadline; a paused simulation still renders.
export const GPU_SCENE_LOAD_TIMEOUT_MS=60000;
export const GPU_FRAME_TIMEOUT_MS=30000;
export const CPU_SCENE_TIMEOUT_MS=60000;
export const CPU_FRAME_TIMEOUT_MS=15000;
export class SceneLoadLifecycle {
 constructor({cpu=false,now=()=>performance.now()}={}){this.now=now;this.loadTimeout=cpu?CPU_SCENE_TIMEOUT_MS:GPU_SCENE_LOAD_TIMEOUT_MS;this.frameTimeout=cpu?CPU_FRAME_TIMEOUT_MS:GPU_FRAME_TIMEOUT_MS;this.revision=0;this.begin();}
 begin(){this.revision++;this.recoveryAttempt=0;this.probe=null;this.lastProbeAt=0;this.lastProgressAt=0;this.probeAnswered=false;this.state='loading';this.timeout=this.loadTimeout;this.error='';this.elapsed=0;this.suspended=false;this.lastCheck=this.now();return this.revision;}
 // In-scene changes such as powering the Explorer can require a cold shader
 // without changing the scene revision. Keep all time since the last good
 // frame, even if the requested features change repeatedly during a stall.
 awaitChangedView(){if(this.state==='ready'){this.state='loading';this.timeout=this.loadTimeout;}}
 check(suspended=false){const now=this.now(),gap=Math.max(0,now-this.lastCheck);this.lastCheck=now;const wasSuspended=this.suspended;this.suspended=suspended;if(this.state==='failed')return false;if(!suspended&&!wasSuspended)this.elapsed+=gap;if(this.elapsed<this.timeout)return false;this.fail(this.state==='loading'?'This scene did not finish loading. Retry, or choose another scene.':'The renderer stopped producing complete frames. Retry, or choose another scene.');return true;}
 retry(){this.recoveryAttempt=1;this.probe=null;this.lastProbeAt=this.elapsed;this.lastProgressAt=this.elapsed;this.probeAnswered=false;this.state='loading';this.error='';this.timeout=this.elapsed+this.loadTimeout;}
 complete(revision){if(revision!==this.revision||this.state==='failed')return false;this.recoveryAttempt=0;this.probe=null;this.lastProbeAt=0;this.lastProgressAt=0;this.probeAnswered=false;this.state='ready';this.timeout=this.frameTimeout;this.error='';this.elapsed=0;this.lastCheck=this.now();return true;}
 fail(message){this.state='failed';this.error=String(message||'This scene could not load. Retry, or choose another scene.');}
 get stats(){return {sceneLoadState:this.state,sceneLoadRevision:this.revision,sceneLoadError:this.error};}
}
