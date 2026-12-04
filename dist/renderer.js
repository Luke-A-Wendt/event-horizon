import {gatePassCameraWeight,JANUS_GATE_STANDOFF} from './janus-gate-lane.js';
import {activeGate,gateOpening,isGateStage,gateAnchorId,gateBerthBasis} from './gate-transit.js';
import {gateView,gateWorld} from './gate-optics.js';
import {bridgeWorldLayout,gateOrbitPhase,PROXIMA_GATE_MOON,PROXIMA_GATE_SCENE_ID} from './proxima-gate-layout.js';
import {JANUS_EYE} from './janus-hull.js';
import {TOROID_ID,TOROID_SUN_DISPLAY_RADIUS} from './toroid-swarm.js';
import {warpStudyId} from './warp-studies.js';
import {janusChartOwner,syncJanusLocal} from './janus-local.js';
import {JANUS_APERTURE_UNIFORMS,sendJanusAperture} from './janus-aperture.js';
import {startGateTransit,parkJanusAtGate,isJanusAtBerth,startJanusGo,janusTargets,janusSequence,setJanusSequence,ensureJanusParking,setupJanusRoutes,janusBridgeState,janusExchangeOptics,startJanusExchange,setJanusLoop,setJanusAuto,setJanusItinerary,advanceJanusExchanges,handJanusToPilot,reconcileJanusRoutes} from './janus-exchange.js';
import {janusViewChart,rebaseJanusFrames} from './janus-charts.js';
import {networkPhase} from './kardashev-earth.js';
import {SWARM_LANES,ASTER_LANE,ASTER_BERTH,formationPose} from './dyson-swarm.js';
import {applySolarAtlas,K2_GRID,LEGACY_SOLAR_CAMERA} from './kardashev-solar.js';
import {brainTier,brainStarRadius} from './matrioshka.js';
import {updateDockingCamera} from './docking-camera.js';
import {handoffAttitude,TURN_SECONDS} from './flight-attitude.js';
import {HABITAT_FLOOR_METERS,HABITAT_FLOOR_UNITS,habitatSpin,habitatWheelSeconds,paceHabitatWheel} from './habitat-spin.js';
import {applyGeometryTracer,geometryBeadRadius} from './geometry-tracer.js';
import {keplerOffset,startDock,startFerry,advanceDock,dockStatus,releaseDock,cancelDock,dockClock} from './station-docking.js';
import {meridianRadiationSources,meridianIrisDemand} from './meridian-radiation.js';
import {edgeKerrMetric,kerrCircularState,crewParkingCircle} from './kerr-transfer.js';
import {SCENE_ORIGIN} from './scene-origin.js';
import {clockHullMeters,compactCircleMinimum,stopMinimumMeters,orbitClearance,oneGravityRadius,limitedCrew} from './orbit-clearance.js';
import {combinedWarpEnvelope,shieldDemand} from './warp-physics.js';
import { configureAutopilot, advanceAutopilot, advanceBridgeAutopilot, autopilotState, manualDriveEligibility,bridgeTravelTargets,previewBridgeRoute,beginBridgeRoute,bridgeParkingOrbit } from './autopilot.js';
import {ensureParkingPlaylist,flightSequenceState,setFlightSequence,startFlightSequence,stopFlightSequence,suspendForDrive,reconcileFlightSequences} from './flight-sequence.js';
import { isPlanetarySurface, naturalParentReason } from './object-taxonomy.js';
/* All geometry is in fixed GM_ref/c² units, M_ref=4.3 million solar masses.
 * Holding observer position fixed while changing M therefore changes apparent
 * scale. Curved rays, plasma, binary lens fields, and debris are approximations. */
import { DEFAULTS, sceneCruiseWarp, GRID_DENSITY_RANGE, SCENE_PRESETS, REFERENCE_MASS, horizonRg, iscoRg, makePreset, holeDisplayName } from './config.js';
import { VERTEX, createFragment } from './shaders.js';
import { geometryRainChart, geometryRainLabel, geometryRainConstants } from './geometry-rain.js';
import { weakGridFlowWindow } from './grid-glsl.js';
import {CYLINDER_OMEGA,CYLINDER_EYE,CYLINDER_AIM,CYLINDER_BOUND,CYLINDER_DECK_FOCUS} from './oneill-cylinder.js';
import {dysonHabitableRadius,dysonIllumination,dysonSpin} from './dyson.js';
import { OBJECT_KIND, OBJECT_CLASS, OBJECT_TYPES, OBJECT_DIMENSIONS, REFERENCE_RG_METERS, MAX_WORLD_METERS, vehicleHullProperties, acceptsHull, isDriveCraft, isJanusPod, usesWarpHelm, JANUS_THRUST_MAX_G, hullType, objectRadiusMeters, isCompactType, compactSatellite } from './objects.js';
import { effectiveWarpRadius, anomalyCruise } from './warp-physics.js';
import {explorerYawJet,warpArcSteering} from './warp-thrusters.js';
import { illustrativeCancellationPair } from './compact-merger.js';
import {cameraRelative,warpSideFraming,apparentCaptureAngle} from './camera-framing.js';
import {pelagiaTide} from './pelagia-tide.js';
import { tidalShape } from './tidal-shape.js';
import { RenderBudget, QUALITY_PROFILES, STARTUP_PROFILE } from './performance-controller.js';
import { XRViewController } from './xr-view.js';
import { MAPPED_PLANET_IDS } from './planet-profiles.js';
import { PlanetTextureCache } from './planet-textures.js';
import { NEARBY_MOUTH_SEPARATION,nearbyBridgeJourney,nearbyBridgeTime,nearbyBridgeScale,nearbyBridgeOffset,bridgePath,bridgeJourney, bridgeResearchGateStage, bridgeConformal, bridgeProperRadius, BRIDGE_VEHICLE_CAMERA, BRIDGE_HULL_CAMERAS } from './bridge-math.js';
import { stellarInfo, stellarPatch, STELLAR_STYLE_IDS, LIGHT_SPEED, SOLAR_RG_METERS } from './stellar-physics.js';
import { warpVelocity, warpCruiseSplit, integrateFrenet, integratePlanar, setPlanarHeading, orthonormalFrame, speedForWarp, warpForSpeed, flightControlRates, shuttleThrustSetting, warpStarRate, warpStarVisuals, shuttleRelativity, resetFlightClocks, FLIGHT_STANDARD_GRAVITY, SHUTTLE_THRUST_MAX_G, ENTERPRISE_THRUST_MAX_G, impulseThrustSetting } from './flight-dynamics.js';
import {updateParkedCamera} from './orbit-path.js';
import {edgeParkingYaw,minimumReturnG,travelTargets,previewRoute,beginRoute,cancelRoute,releaseRouteCamera,routeState,advanceRoute} from './travel-routes.js';
import {sampleEquatorialFreefall} from './freefall.js';
import {chartFixedLocalSpeed,compactTrackLoadG,accumulateCrewExposure,meridionalClockMotion} from './crew-load.js';
import {crewAccelerationG,circularClockRate,compactCircularClockRate,tickAtClockRate,tickFreefallInterval,tickDriveClock,supportsObjectClock,hasOnboardClock,PROTECTED_CLOCK_RATE,createObjectClock,clockRate,advanceObjectClock,objectClockReading,compactExteriorRadius} from './object-clocks.js';

export const MAX_SCENE_OBJECTS=1024;
export const MAX_RENDER_OBJECTS=12;
// Cache only validated, authored object templates. Live positions, textures,
// cameras and GPU programs never enter this small, process-local cache.
const PRESET_OBJECT_TEMPLATES=new WeakMap();
const OBJECT_PROPERTY_RANGES=[['anomalyStrength',0,3],['anomalyScale',.3,3],['anomalyMotion',0,2],['dysonCutaway',0,.8],['tidalDeformation',0,1],['angularVelocity',-1e5,1e5],['collapsePeriod',4,300],['collapseRadiusMin',.01,1e15],['collapseRadiusMax',.01,1e15],['surfaceId',0,100],['axialTilt',-360,360],['surfaceRotationPhase',-1e6,1e6],['rotationPeriodSeconds',-1e12,1e12],['orbitInclination',-180,180],['orbitNode',-360,360],['argumentPeriapsis',-360,360],['orbitalPeriodSeconds',-1e20,1e20],['opacity',0,1],['eccentricity',0,.99],['heightMeters',-1e17,1e17],['radiusMeters',.01,1e15],['massSolar',0,1e12],['radiusProxyMeters',0,1e15],['orbitMeters',1,1e17],['spots',0,1],['corona',0,2],['rotation',0,10],['innerRadiusRatio',.05,.9999],['thicknessRatio',.00001,.2]];
const UNIFORM_NAMES=[...JANUS_APERTURE_UNIFORMS,'uGateFrame[0]','uSolarPorts[0]','uDockTorque','uDockJets','uPelagia[0]','uClusterCount','uClusterBodies[0]','uClusterParams[0]','uClusterColors[0]','uClusterAxes[0]','uNebulaVolume','uNebulaVolumeStyle','uNebulaVolumeWorld','uNebulaMulticolor','uNebulaSecondaryColor','uCraftFocusType','uAnomalyCount','uAnomalies[0]','uAnomalyParams[0]','uResolution','uTime','uStellarTime','uExposure','uDistance','uYaw','uPitch','uLookYaw','uLookPitch','uMass','uBounds','uStars','uPrimaryAxis','uPrimaryDiscAxis','uSecondaryAxis','uSpin','uHorizon','uIsco','uDiskOuter','uHoles[0]','uFlags','uFlags2','uDiskParams','uDiskColor','uNebulaParams','uNebulaColor','uJets','uJetColor','uSpectrum','uBinary','uSteps','uObjectCount','uGravityCount','uObjects[0]','uColors[0]','uTidal','uStarColor','uObserver','uForward','uRight','uUp','uInspectIndex','uHideObjectIndex','uInspectCamera','uInspectForward','uInspectRight','uInspectUp','uHeadings[0]','uWarpCenter','uWarpAxis','uWarpRadius','uWarpStrength','uWarpThickness','uWarpFlags','uWarpObserver','uWarpObjectIndex','uWarpGridOffset','uWarpGridRotation','uWarpGridLocalPatch','uLabNebulaVisibility','uWarpMotion','uWarpStarStyle','uDetail','uRayViewport','uInverseProjection','uProjectionMode','uBridge','uBridgeWorldLayout','uBridgeMoon','uBridgeOrbitPhase','uBridgeGridAxis','uBridgeStage','uBridgeBubble','uBridgeBubbleAxis','uWhiteHole','uBridgeSkyColor','uBridgeSkyParams','uBridgeOtherNebula','uLuminosities[0]','uCockpitMode','uBodyParams[0]','uBodyMasses[0]','uBodyOpacity[0]','uTransparentBodies','uBridgeStars','uSkyParams','uDriveIndex','uDriveRight','uDriveUp','uDriveForward','uDiskSecondaryParams','uDiskSecondaryColor','uJetSecondaryParams','uJetSecondaryColor','uBodyShape[0]','uGridDensity','uGridAnchor','uGridHigh','uGridFlowWindow','uRainOrigin','uRainFlow','uRainKerr','uWorldOrigin','uPlanetAtlas','uPlanetFocus','uPlanetAtlasReady','uPlanetFocusId','uMetricOptions','uSceneOptions','uJetStructure','uFlightMetrics'];
const LIMITS={sceneGridDensity:GRID_DENSITY_RANGE,warpGridDensity:GRID_DENSITY_RANGE,nebulaVolumeDensity:[0,2],nebulaVolumeDepth:[.25,3],nebulaVolumeScale:[.25,4],nebulaVolumeSpeed:[0,3],nebulaColorMix:[0,1],mergerDuration:[5,300],waveAmplitude:[0,2],waveFrequency:[.1,5],secondaryDiskOuter:[6.1,60],secondaryDiskThickness:[.15,6],secondaryDiskDensity:[0,4],secondaryJetSpread:[.15,5],secondaryJetLength:[.2,3],secondaryJetIntensity:[0,4],starBrightness:[0,5],starVariety:[0,2],bridgeOtherStarDensity:[0,3],bridgeOtherStarBrightness:[0,5],bridgeOtherStarVariety:[0,2],mass:[.000001,100000],spin:[0,.998],secondarySpin:[0,.998],speed:[0,10],exposure:[.1,5],starDensity:[0,3],diskOuter:[6.1,60],diskThickness:[.15,6],diskDensity:[0,4],nebulaScale:[.2,4],nebulaIntensity:[0,4],nebulaRotation:[-360,360],planetMass:[.01,10000],planetRadius:[.1,15],planetDistance:[4,100],starRadius:[.1,5],disruptionStrength:[.1,3],starDistance:[5,40],binaryRatio:[.1,4],binarySeparation:[12,100],primaryTilt:[0,180],primaryAzimuth:[-360,360],secondaryTilt:[0,180],secondaryAzimuth:[-360,360],jetSpread:[.15,5],jetLength:[.2,3],jetIntensity:[0,4],warpFactor:[0,10],warpRadius:[1.3,8],warpThickness:[1,20],bridgeRadius:[.61,30],bridgeOtherScale:[.2,4],bridgeOtherIntensity:[0,4],bridgeOtherRotation:[-360,360]};
const ENUMS={nebulaVolumePreset:['wisps','clouds','storm'],mergerOutcome:['coalescence','illustrative-cancellation','close-approach'],binaryMotion:['orbit','merger'],bridgeMode:['single','crossed'],bridgeGridOrientation:['perpendicular','parallel'],bridgeLifecycle:['steady','open-transit-close'],bridgeWorlds:['caladan','earth-proxima','earth-proxima-star'],diskPalette:['physical','artistic','rainbow'],secondaryDiskPalette:['physical','artistic','rainbow'],jetStructure:['steady','knots','helix'],secondaryJetStructure:['steady','knots','helix'],secondaryDiskStyle:['thermal','hydrogen','helium','dust','nebula','radiant','ribbons','aurora'],bridgeTravelerType:['enterprise','shuttle','astronaut','heighliner','blackhole','whitehole'],bridgeOtherShape:['cloud','shell','filaments','spiral'],objectScaleMode:['physical'],warpScenario:['isolated','orbit','excursion'],spectrum:['visible','infrared','xray','radio','gamma','geometry'],viewMode:['orbit','look','free'],diskStyle:['thermal','hydrogen','helium','dust','nebula','radiant','ribbons','aurora'],nebulaShape:['cloud','shell','filaments','spiral']};
const NUMERIC_STATE_KEYS=Object.keys(DEFAULTS).filter(key=>typeof DEFAULTS[key]==='number');
const CAMERA_KEYS=['yaw','pitch','distance','lookYaw','lookPitch','focusDistance'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const radians=d=>d*Math.PI/180;
function color(hex,fallback='#ffffff'){
 const h=/^#[0-9a-f]{6}$/i.test(hex)?hex:fallback;
 return [parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
}
function axis(tilt,azimuth){const t=radians(tilt),a=radians(azimuth);return [Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
// Preserve the serialized ten-unit approach coordinate. At a preset scale
// of 0.2 it takes 50 real seconds; the stopped camera keeps its own clock.
const BLUE_FIRE_ARRIVAL=10;
// Keep an independent clock anchored to the same distant-time interval as
// the active journey, even when that journey freezes the background ephemeris.
function clockAnchor(subject){
 const clock=subject?.clock;
 return clock?{subject,clock,start:clock.coordinateSeconds,correction:clock.coordinateCompensation||0}:null;
}
function elapsedAtInfinity(anchor){
 const {clock,subject}=anchor;
 let elapsed=(clock.coordinateSeconds-anchor.start)+(anchor.correction-(clock.coordinateCompensation||0));
 // A benchmark replay creates a new clock. The cut consumes zero time;
 // count the tail of the previous run and any beginning of the new one.
 if(clock!==subject.clock)elapsed+=subject.clock.coordinateSeconds-(subject.clock.coordinateCompensation||0);
 return Math.max(0,elapsed);
}
const DESCENT_SECONDS_PER_SCENE_SECOND=18*REFERENCE_RG_METERS/LIGHT_SPEED;
const isParkingCraft=o=>o.placement==='orbit'&&(!o.motion||o.motion==='orbit')&&['shuttle','enterprise','iss','habitat','classicEnterprise','heritageShuttle','astronaut'].includes(o.type);
const SOLAR_MU=1.32712440018e20;
function basis(up){const ref=Math.abs(up[2])>.9?[1,0,0]:[0,0,1];const x=cross(up,ref),length=Math.hypot(...x);for(let i=0;i<3;i++)x[i]/=length;return [x,up,cross(x,up)];}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const mul=(a,s)=>a.map(x=>x*s);
const transform=(frame,v)=>[0,1,2].map(i=>frame[0][i]*v[0]+frame[1][i]*v[1]+frame[2][i]*v[2]);
const inverse=(frame,v)=>frame.map(axis=>dot(axis,v));
function directionBlend(a,b,t){const d=clamp(dot(a,b),-1,1);if(d>.999)return unit(a.map((v,i)=>v*(1-t)+b[i]*t));let tangent=b.map((v,i)=>v-a[i]*d);if(Math.hypot(...tangent)<1e-6)tangent=cross(a,Math.abs(a[1])<.9?[0,1,0]:[1,0,0]);tangent=unit(tangent);const angle=Math.acos(d)*t;return add(mul(a,Math.cos(angle)),mul(tangent,Math.sin(angle)));}
const TAU=2*Math.PI;
const objectScale=obj=>Number.isFinite(obj.scale)?obj.scale:1;
const wrap=a=>((a%TAU)+TAU)%TAU;
function finiteVector(vector,length=vector?.length){if(!vector||vector.length!==length)return false;for(let i=0;i<length;i++)if(!Number.isFinite(vector[i]))return false;return true;}
function validBasis(right,up,forward){if(!finiteVector(right,3)||!finiteVector(up,3)||!finiteVector(forward,3))return false;return Math.abs(dot(right,right)-1)<.002&&Math.abs(dot(up,up)-1)<.002&&Math.abs(dot(forward,forward)-1)<.002&&Math.abs(dot(right,up))<.002&&Math.abs(dot(right,forward))<.002&&Math.abs(dot(up,forward))<.002;}
function renderedSpinPhase(body,sceneTime){
 const period=body.rotationPeriodSeconds;
 const spin=body.tidallyLocked?body.headingAngle+Math.PI:Math.abs(period)>1?-sceneTime*(18*REFERENCE_RG_METERS/299792458)*TAU/period:-sceneTime*(body.rotation??1)*.05;
 return wrap((body.surfaceRotationPhase||0)+spin);
}
export function metricOctDirection(vector){const norm=Math.abs(vector[0])+Math.abs(vector[1])+Math.abs(vector[2]);if(norm<1e-30)return [2,2];let x=vector[0]/norm,y=vector[1]/norm,z=vector[2]/norm;if(z<0){const old=x;x=(1-Math.abs(y))*(old>=0?1:-1);y=(1-Math.abs(old))*(y>=0?1:-1);}return [x,y];}
export function packMetricDirection(vector){const [x,y]=metricOctDirection(vector);return x>1?0:1+Math.round((x*.5+.5)*1023)+1024*Math.round((y*.5+.5)*1023);}
function rocheFraction(q){const x=Math.cbrt(q);return .49*x*x/(.6*x*x+Math.log1p(x));}
// A conservative exterior limb-deflection bound in radians: 4GM/(Rc²).
// Subpixel weak fields keep their true masses and analytic surface intersections,
// but need neither per-step force evaluations nor tiny curvature-limited steps.
export function bodyLensingSignificant(body,pixelAngle){
 if(!['star','planet','moon','planetoid','asteroid','blackhole','whitehole'].includes(body.type))return false;
 const axes=body.shapeAxes||[1,1,1],surfaceRadius=body.radius*Math.min(...axes)/Math.max(...axes);
 const deflection=4*Math.max(0,body.massSolar||0)/(4300000*Math.max(surfaceRadius,1e-30));
 return deflection>=Math.max(1e-12,pixelAngle)*.05;
}

export class BlackHoleRenderer {
 constructor(canvas,{onStats=()=>{},onError=()=>{},bindControls=true,autoStart=true,deferProgram=false}={}){
  this.canvas=canvas;this.onStats=onStats;this.onError=onError;this.deferProgram=deferProgram;
  this.state={...DEFAULTS,objectScaleMode:'physical'};this.camera={yaw:.25,pitch:.19,distance:32,lookYaw:0,lookPitch:0,focusDistance:6};this.target={...this.camera};
  this.cameraGuide=null;this.sceneId='disk';this.sceneFocusId=null;this.bridgeObjectId=null;this.bridgeTime=0;this.bridgeTravelTime=0;this.freePosition=null;this.freeTarget=null;this.freeBasis=null;this.photoActive=false;this.xr=null;this.nextObjectId=1;this.selectedId=null;this.focusId=null;this.focusMode=null;this.warpObjectId=null;this.savedOverview=null;this.warpLocalGridPhase=0;this.warpTravelWorld=0;this.warpTravelPosition=[0,0,0];this.warpTravelTime=0;this.objectFrames=[];this.cameraFrame=null;
  this.quality='adaptive';this.budget=new RenderBudget();this.adaptiveScale=this.budget.profile.scale;this.steps=this.budget.profile.steps;this.objects=[];this.time=0;this.gapOrbitTime=0;this.routeChartY=null;this.routeVisualTime=0;this.orbitOverrides={};this.flightInput={speed:0,curvature:0,torsion:0};
  this.lastTime=0;this.statsStart=0;this.frames=0;this.fps=0;this.lastSubmit=0;this.nextSubmit=0;this.gpuFence=null;this.resizePending=false;this.resizeMeasurePending=false;this.presentationPaused=false;this.captureRequest=null;this.warmupFrames=0;this.frame=this.frame.bind(this);
  this.listeners=[];this.pointers=new Map();this.disposed=false;this.travel=false;this.navigationUntil=0;this.pinchOwned=false;
  this.oceanData=new Float32Array(48);this.bodySurfaceData=new Float32Array(48);this.bodyShapeData=new Float32Array(48);this.bodyShapeData.fill(1);this.bodyMassData=new Float32Array(12);this.bodyOpacityData=new Float32Array(12);this.bodyOpacityData.fill(1);this.transparentBodyCount=0;this.bodyParamData=new Float32Array(48);this.luminosityData=new Float32Array(12);this.luminosityData.fill(1);this.headingData=new Float32Array(24);this.objectData=new Float32Array(48);this.colorData=new Float32Array(48);this.holeData=new Float32Array(8);this.tidalData=new Float32Array(4);
  this.configCache={};this.refreshConfiguration();this.initGL();if(bindControls)this.bindControls();this.resize();
  this.raf=autoStart?requestAnimationFrame(this.frame):0;
 }
 initGL(){
  this.scenePreview=true;this.sceneGeneration=(this.sceneGeneration||0)+1;this.requestedSceneKey=null;
  this.planetTextures?.dispose();this.planetTextures=null;this.textureError='';
  this.ready=false;this.contextLost=false;this.gl=null;this.program=null;this.activeProgram=null;this.pendingProgram=null;this.programs=new Map();this.failedPrograms=new Set();this.shaderSlotLimits=new Map();this.shaderCompileFailures=[];this.gpuFence=null;this.budget.setContext(true,this.now());
  const options={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false};
  let gl=this.canvas.getContext('webgl2',options);this.webgl2=!!gl;if(!gl)gl=this.canvas.getContext('webgl',options);
  if(!gl){this.onError('WebGL is unavailable. Enable hardware acceleration or try a current browser.');return;}
  this.gl=gl;this.supportsDerivatives=this.webgl2||!!gl.getExtension('OES_standard_derivatives');const uniformVectors=Number(gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS))||128;this.uniformVectorLimit=uniformVectors;this.gpuObjectLimit=uniformVectors<160?6:uniformVectors<192?8:12;this.budget.setContext(this.webgl2,this.now());
  const extension=gl.getExtension('KHR_parallel_shader_compile');this.parallelCompile=extension&&typeof extension.COMPLETION_STATUS_KHR==='number'?extension:null;
  this.nativeFence=this.webgl2&&typeof gl.fenceSync==='function'&&typeof gl.clientWaitSync==='function'&&typeof gl.SYNC_GPU_COMMANDS_COMPLETE==='number'&&typeof gl.TIMEOUT_EXPIRED==='number';
  const timer=!this.nativeFence?gl.getExtension('EXT_disjoint_timer_query'):null;
  // WebGL1 timer-query availability is also an asynchronous completion signal.
  // No result or synchronizing readback is requested until the draw has retired.
  this.completionQuery=timer&&typeof timer.createQueryEXT==='function'&&typeof timer.getQueryObjectEXT==='function'?timer:null;
  this.canFence=!!(this.nativeFence||this.completionQuery);
  this.maxSize=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE),8192);
  this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  // A cold start never compiles the craft, warp or Ultra branches unnecessarily.
  if(!this.deferProgram)this.requestProgram(this.shaderFeatures());
 }
 usesWeakField(){return this.sceneId!=='kardashev-2'&&!!this.configCache.weakFieldBodies&&!this.state.blackHole&&!this.state.bridge&&!this.state.tidalStar&&(!(this.state.warp&&this.warpObjectId)||this.configCache.flatFleet&&this.state.warpFactor===0)&&!this.state.interiorView;}
 shaderCatalog(){
  // Topology and materials change with a model edit. Focus, navigation and
  // adaptive quality change much more often and are evaluated separately.
  const objects=this.objects;
  const cached=this.shaderCatalogCache;
  if(cached&&cached.revision===this.geometryRevision&&cached.objects===objects&&cached.length===objects.length)return cached;
  let craftMask=0;
  for(const object of objects){
   const kind=OBJECT_KIND[hullType(object)];
   if(kind>=3&&kind<=6)craftMask|=1<<(kind-3);
   else if(kind===12)craftMask|=16;
   else if(kind===14)craftMask|=32;
   else if(kind===15)craftMask|=64;
   else if(kind===16)craftMask|=128;
   else if(kind===18)craftMask|=256;
  }
  const features={
   craftMask,craft:craftMask!==0,
   gateObjects:objects.some(o=>o.type==='gate'),
   kardashev:(objects.some(o=>o.catalogId==='earth-elevator-network')?1:0)|(objects.some(o=>o.catalogId===K2_GRID)?2:0),
   cylinder:objects.some(o=>o.type==='cylinder'),
   brain:objects.some(o=>brainTier(o.catalogId)),
   toroid:objects.some(o=>o.catalogId===TOROID_ID),
   swarm:objects.some(o=>o.catalogId==='dyson-collectors'||o.catalogId==='swarm-aster'),
   pelagia:objects.some(o=>o.catalogId==='pelagia-ocean'&&o.planetStyle==='ocean'),
   anomaly:objects.some(o=>o.type==='anomaly'),
   dyson:objects.some(o=>o.type==='dyson'),
   attachments:objects.some(o=>o.type==='disk'||o.type==='jets'),
   rings:objects.some(o=>['ring','belt','disk','jets'].includes(o.type)),
   probe:objects.some(o=>o.type==='probe')
  };
  this.shaderCatalogCache={
   objects,length:objects.length,revision:this.geometryRevision,features,
   slots:objects.reduce((n,o)=>n+(o.type==='anomaly'||o.type==='waypoint'?0:1),0),
   chartAnchor:objects.some(o=>o.janusChartAnchor),
   planetary:objects.some(o=>isPlanetarySurface(o.type)&&o.surfaceId>0),
   mappedPlanets:objects.some(o=>isPlanetarySurface(o.type)&&MAPPED_PLANET_IDS.includes(o.surfaceId)),
   gravity:objects.some(o=>['star','planet','moon','planetoid','asteroid','blackhole','whitehole'].includes(o.type)),
   stellar:objects.some(o=>['star','blackhole','whitehole'].includes(o.type)),
   gridSubjects:objects.every(o=>(o.opacity??1)>=1&&!o.collapseEnabled&&o.catalogId!=='geometry-rain-tracer'&&
    ['planet','moon','planetoid','asteroid','star','probe','waypoint','astronaut','shuttle','enterprise','habitat'].includes(o.type))
  };
  return this.shaderCatalogCache;
 }
 shaderObjectSlots(){
  if(this.sceneId==='horizon-hierarchy')return 2;
  const count=this.shaderCatalog().slots+(this.state.planet?1:0)+(this.state.tidalStar?1:0);
  return Math.min(this.usesWeakField()?6:MAX_RENDER_OBJECTS,this.shaderSlotLimits?.get(this.sceneId)||this.gpuObjectLimit||MAX_RENDER_OBJECTS,count<=2?2:count<=4?4:count<=6?6:count<=8?8:12);
 }
 needsMappedPlanets(){return this.shaderCatalog().mappedPlanets||this.state.bridge&&this.state.bridgeWorlds==='earth-proxima-star';}
 hasBridgeHardware(){return !!this.state.bridge&&(this.sceneId==='bridge'||this.state.bridgeWorlds==='earth-proxima-star');}
 shaderFeatures(){
  const cluster=this.sceneId==='horizon-hierarchy',nebulaVolume=!!this.state.nebulaVolume&&this.state.spectrum!=='geometry'&&(!!this.state.nebula||!!this.state.bridge&&this.state.bridgeOtherNebula!==false);
  const catalog=this.shaderCatalog();
  const warp=!!this.state.warp&&!!this.warpObjectId&&!this.state.bridge&&!(this.configCache.flatFleet&&this.state.warpFactor===0);
  // A model-based analytic path avoids compiling the strong-field marcher
  // for ordinary systems. Camera changes never churn this shader feature.
  // Record crossings in the empty diagnostic view and with opaque subjects.
  // Material/volumetric scenes keep their existing ordered compositing path.
  const s=this.state,horizonGrid=s.spectrum==='geometry'&&s.blackHole&&!s.binary&&!s.bridge&&!warp&&!s.disk&&!s.jets&&!s.interiorView&&!s.whiteHole&&!s.tidalStar&&
    catalog.gridSubjects;
  const weakField=this.usesWeakField();
  const warpLocal=warp&&(!this.state.blackHole||this.focusId===this.warpObjectId&&['track','onboard','chase'].includes(this.focusMode));
  const warpLocalOnlyCraft=warpLocal&&this.objects.every(o=>{const kind=OBJECT_KIND[hullType(o)];return o.id===this.warpObjectId||!(kind>=3&&kind<=6||kind===12||kind===14||kind===15||kind===16||kind===18);});
  const warpOnly=warpLocal&&!this.state.blackHole&&!this.state.bridge&&!this.state.planet&&!this.state.tidalStar&&this.objects.every(o=>o.id===this.warpObjectId||o.type==='waypoint');
  const fleetWarpHull=warpLocal&&!warpOnly&&this.configCache.flatFleet&&!nebulaVolume?OBJECT_KIND[hullType(this.objects.find(o=>o.id===this.warpObjectId))]:0;
  const fleetView=this.configCache.flatFleet&&!Object.keys(this.janusRoutes||{}).length&&!catalog.chartAnchor;
  const emptyObjects=!s.planet&&!s.tidalStar&&!this.objects.length;
  // The common one-hole view can compile the same ray and disc equations
  // without a companion, jets, white-hole emission or cloud material.
  const isolatedBlackHole=emptyObjects&&s.blackHole&&!s.binary&&!s.whiteHole&&!s.jets&&!s.bridge&&!warp&&!s.nebula&&!cluster;
  return {...catalog.features,
   pairedMouths:s.bridge&&this.sceneId==='nearby-wormhole-loop',isolatedBlackHole,emptyObjects,
   clearGateSky:catalog.features.gateObjects&&!s.nebula&&!s.bridge,
   fleetView,fleetWarpHull,horizonGrid,bridgeHardware:this.hasBridgeHardware(),cluster,
   nebulaVolume,weakField,warpLocal,warpOnly,warpLocalOnlyCraft,
   derivatives:!!this.supportsDerivatives,derivativeExtension:!!this.supportsDerivatives&&!this.webgl2,
   diagnostics:!!s.metrics||s.spectrum==='geometry'||!!s.interiorView,objectSlots:this.shaderObjectSlots(),
   planetary:(s.bridge&&s.bridgeWorlds==='earth-proxima-star')||catalog.planetary,
   bodyGravity:!!s.planet||!!s.tidalStar||catalog.gravity,stellar:!!s.tidalStar||catalog.stellar,
   ultra:this.budget.effectiveQuality==='ultra',warp,grid:!!(s.grid||s.warpGridOnly),bridge:!!s.bridge
  };
 }
 programKey(features){return `${features.pairedMouths?'P':''}${features.isolatedBlackHole?1:0}${features.clearGateSky?1:0}${features.emptyObjects?1:0}${features.gateObjects?1:0}${features.horizonGrid?1:0}${features.kardashev||0}${features.cylinder?1:0}${features.brain?1:0}${features.swarm?1:0}${features.toroid?1:0}${features.bridgeHardware?1:0}${features.pelagia?1:0}${features.cluster?1:0}${features.nebulaVolume?1:0}${features.weakField?1:0}${features.warpLocal?1:0}${features.warpOnly?1:0}${features.warpLocalOnlyCraft?1:0}${features.anomaly?1:0}${features.dyson?1:0}${features.derivatives?1:0}${features.derivativeExtension?1:0}${features.diagnostics?1:0}${features.attachments?1:0}${features.ultra?1:0}${features.warp?1:0}${features.grid?1:0}${features.bridge?1:0}${features.probe?1:0}${features.stellar?1:0}${features.rings?1:0}${features.bodyGravity?1:0}${features.planetary?1:0}:${features.craftMask??(features.craft?15:0)}:${features.objectSlots||MAX_RENDER_OBJECTS}:${features.fleetWarpHull||0}:${features.fleetView?1:0}`;}
 programSupports(features,active=this.activeProgram){const mask=features.craftMask??(features.craft?15:0);return !!active&&!!active.features.pairedMouths===!!features.pairedMouths&&(!active.features.isolatedBlackHole||features.isolatedBlackHole)&&(!active.features.clearGateSky||features.clearGateSky)&&(!active.features.emptyObjects||features.emptyObjects)&&!!features.gateObjects===!!active.features.gateObjects&&!!features.fleetView===!!active.features.fleetView&&(features.fleetWarpHull||0)===(active.features.fleetWarpHull||0)&&!!features.horizonGrid===!!active.features.horizonGrid&&(features.kardashev||0)===(active.features.kardashev||0)&&!!features.cylinder===!!active.features.cylinder&&(!features.brain||active.features.brain)&&(!features.swarm||active.features.swarm)&&(!features.toroid||active.features.toroid)&&!!features.bridgeHardware===!!active.features.bridgeHardware&&(!features.pelagia||active.features.pelagia)&&!!features.cluster===!!active.features.cluster&&!!features.nebulaVolume===!!active.features.nebulaVolume&&!!features.weakField===!!active.features.weakField&&!!features.warpLocal===!!active.features.warpLocal&&!!features.warpOnly===!!active.features.warpOnly&&!!features.warpLocalOnlyCraft===!!active.features.warpLocalOnlyCraft&&(!features.anomaly||active.features.anomaly)&&(!features.dyson||active.features.dyson)&&(active.features.objectSlots||MAX_RENDER_OBJECTS)===(features.objectSlots||MAX_RENDER_OBJECTS)&&((active.features.craftMask??(active.features.craft?15:0))&mask)===mask&&(!features.warp||active.features.warp)&&(!features.grid||active.features.grid)&&(!!features.bridge===!!active.features.bridge)&&(!features.diagnostics||active.features.diagnostics)&&(!features.attachments||active.features.attachments)&&(!features.probe||active.features.probe)&&(!features.stellar||active.features.stellar)&&(!features.rings||active.features.rings)&&(!features.bodyGravity||active.features.bodyGravity)&&(!features.planetary||active.features.planetary); }
 frameProgramFeatures(features=this.shaderFeatures()){
  // Request and failure handling must agree while the cold preview is active.
  return this.scenePreview&&features.ultra?{...features,ultra:false}:features;
 }
 requestProgram(features=this.shaderFeatures()){
  if(!this.gl||this.contextLost||this.disposed)return;
  const sceneKey=this.programKey({...features,ultra:false});
  if(this.requestedSceneKey&&this.requestedSceneKey!==sceneKey)this.beginSceneRendering();
  this.requestedSceneKey=sceneKey;
  // Only a cold renderer gets a cheap complete frame before Ultra compiles.
  // Later scene and Drive changes retain the measured/selected fidelity.
  features=this.frameProgramFeatures(features);
  const key=this.programKey(features),cached=this.programs.get(key);
  // Switching scenes must not wait for an abandoned asynchronous compile.
  if(this.pendingProgram&&this.pendingProgram.key!==key){const old=this.pendingProgram;this.pendingProgram=null;old.shaders.forEach(shader=>this.gl.deleteShader(shader));this.gl.deleteProgram(old.program);}
  if(cached){this.activateProgram(cached);return;}
  if(this.pendingProgram||this.failedPrograms.has(key))return;
  const gl=this.gl,shaders=[];let program;
  try{
   let vs=VERTEX,fs=createFragment(features);
   if(this.webgl2){vs='#version 300 es\n'+vs.replace('attribute','in');fs='#version 300 es\n'+fs.replace('precision highp float;','precision highp float;\nout vec4 outColor;').replaceAll('gl_FragColor','outColor');}
   for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const shader=gl.createShader(type);shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);}
   program=gl.createProgram();for(const shader of shaders)gl.attachShader(program,shader);gl.linkProgram(program);
   this.pendingProgram={key,sceneGeneration:this.sceneGeneration,features:{...features},program,shaders};
   // LINK_STATUS / shader logs can synchronize. With KHR, only ask after its
   // completion bit becomes true in a later animation frame.
   // On a new offscreen canvas there is no earlier draw to submit this
   // batch. Send the link now, even when the tab has yet to present a frame.
   if(this.parallelCompile)gl.flush();else this.pollProgram();
  }catch(error){for(const shader of shaders)gl.deleteShader(shader);if(program)gl.deleteProgram(program);this.pendingProgram=null;this.failedPrograms.add(key);if(this.quality==='adaptive'&&features.ultra){this.budget.limitUltra(this.now());this.resizePending=true;this.requestProgram();}else if(!this.retrySmallerProgram(features,error.message)){this.cancelCapture('The selected graphics could not compile.');this.onError('This graphics mode could not start. '+error.message);}}
 }
 shaderCompileMessage(pending,linkMessage=''){
  const logs=[linkMessage,...(pending.shaders||[]).map((shader,i)=>{const log=this.gl.getShaderInfoLog(shader);return log?(i?'Fragment: ':'Vertex: ')+log:'';})].filter(Boolean);
  return [...new Set(logs)].join('\n').slice(0,2200)||'The graphics driver rejected this shader.';
 }
 retrySmallerProgram(features,message){
  if(this.contextLost||this.disposed)return false;
  const current=features.objectSlots||this.shaderObjectSlots(),next=[12,8,6,4,2].find(value=>value<current);
  this.shaderCompileFailures??=[];this.shaderCompileFailures.push({scene:this.sceneId,slots:current,message:String(message||'')});if(this.shaderCompileFailures.length>8)this.shaderCompileFailures.shift();
  if(!next)return false;
  // Compatibility limits belong to this scene/context. A dense solar catalog
  // must not permanently reduce a different black-hole or warp scene.
  this.shaderSlotLimits??=new Map();this.shaderSlotLimits.set(this.sceneId,next);
  this.packedView=null;this.packRenderObjects();this.resizePending=true;this.requestProgram();return true;
 }
 pollProgram(){
  const pending=this.pendingProgram;if(!pending||this.contextLost)return;
  const gl=this.gl;if(this.parallelCompile&&!gl.getProgramParameter(pending.program,this.parallelCompile.COMPLETION_STATUS_KHR))return;
  this.pendingProgram=null;
  if(!gl.getProgramParameter(pending.program,gl.LINK_STATUS)){
   const message=this.shaderCompileMessage(pending,gl.getProgramInfoLog(pending.program));
   pending.shaders.forEach(shader=>gl.deleteShader(shader));gl.deleteProgram(pending.program);
   // An abandoned scene may finish compiling after another scene was selected.
   // Its failure must not abort the new scene or its loading lifecycle.
   if(pending.sceneGeneration===this.sceneGeneration&&pending.key===this.programKey(this.frameProgramFeatures())){this.failedPrograms.add(pending.key);if(this.quality==='adaptive'&&pending.features.ultra){this.budget.limitUltra(this.now());this.resizePending=true;this.requestProgram();}else if(!this.retrySmallerProgram(pending.features,message)){this.cancelCapture('The selected graphics could not compile.');this.onError('This graphics mode could not start. '+message);}}return;
  }
  pending.shaders.forEach(shader=>gl.deleteShader(shader));delete pending.shaders;
  pending.uniforms={};for(const name of UNIFORM_NAMES)pending.uniforms[name]=gl.getUniformLocation(pending.program,name);
  pending.attribute=gl.getAttribLocation(pending.program,'aPosition');this.programs.set(pending.key,pending);
  const desired=this.shaderFeatures();
  if(pending.key===this.programKey(desired)||!this.activeProgram||(!this.programSupports(desired)&&this.programSupports(desired,pending)))this.activateProgram(pending);
  while(this.programs.size>4){const obsolete=[...this.programs.values()].find(p=>p!==this.activeProgram);if(!obsolete)break;gl.deleteProgram(obsolete.program);this.programs.delete(obsolete.key);}
 }
 activateProgram(entry){
  // Keep recently revisited scenes warm. The bounded cache used to retain
  // insertion order, evicting the bridge even immediately after revisiting it.
  if(this.programs.has(entry.key)){this.programs.delete(entry.key);this.programs.set(entry.key,entry);}
  if(this.activeProgram===entry)return;
  const gl=this.gl;this.activeProgram=entry;this.program=entry.program;this.uniforms=entry.uniforms;this.ready=true;
  this.programs.delete(entry.key);this.programs.set(entry.key,entry);gl.useProgram(entry.program);gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);gl.enableVertexAttribArray(entry.attribute);gl.vertexAttribPointer(entry.attribute,2,gl.FLOAT,false,0,0);
  this.resizePending=true;this.warmupFrames=1;this.budget.resetTiming(this.now(),'Preparing the selected graphics');this.onError('');
 }
 releaseFence(){if(this.gpuFence&&this.gl&&!this.contextLost){if(this.gpuFence.query)this.completionQuery?.deleteQueryEXT(this.gpuFence.query);else this.gl.deleteSync(this.gpuFence.sync);}this.gpuFence=null;}
 gpuAvailable(now){
  if(!this.gpuFence)return true;
  const gl=this.gl,fence=this.gpuFence,status=fence.query?null:gl.clientWaitSync(fence.sync,0,0),elapsed=Math.max(0,now-fence.started);
  const complete=fence.query?!!this.completionQuery.getQueryObjectEXT(fence.query,this.completionQuery.QUERY_RESULT_AVAILABLE_EXT):status===gl.ALREADY_SIGNALED||status===gl.CONDITION_SATISFIED;
  fence.polls=(fence.polls||0)+1;
  const eligible=!fence.ignoreLatency&&!fence.warmup&&!fence.refiningProgram&&fence.generation===this.budget.generation;
  // A slow first frame may reduce the next draw's pixel budget. It still
  // cannot earn a promotion or contaminate steady-state FPS measurements.
  const canReduce=!fence.ignoreLatency&&fence.sceneGeneration===this.sceneGeneration;
  if(this.budget.noteGpu(now,elapsed,complete,{eligible:canReduce,polls:fence.polls}))this.resizePending=true;
  if(status===gl.WAIT_FAILED){this.releaseFence();this.canFence=false;this.budget.resetTiming(now);return false;}
  if(!complete)return false;
  if(fence.workloadProbe)this.completeWarpWorkload(fence,now,elapsed);
  if(fence.scenePreview&&fence.sceneGeneration===this.sceneGeneration)this.completeScenePreview();
  this.frames++;
  if(this.budget.noteCompletion(now,{eligible,workMs:elapsed}))this.resizePending=true;
  this.releaseFence();return true;
 }
 setPresentationPaused(paused){
  const next=Boolean(paused);if(next===this.presentationPaused)return;
  this.presentationPaused=next;this.lastTime=0;this.lastSubmit=0;this.nextSubmit=0;this.statsStart=0;this.frames=0;this.budget.resetTiming(this.now());
  if(this.gpuFence)this.gpuFence.ignoreLatency=true;
  if(next){cancelAnimationFrame(this.raf);this.raf=0;this.cancelCapture('Image capture was cancelled while the view is covered.');}
  else if(!this.disposed&&!document.hidden&&!this.photoActive&&!this.xr?.active&&!this.raf)this.raf=requestAnimationFrame(this.frame);
 }
 cancelCapture(message){
  const request=this.captureRequest;if(!request)return;
  request.finish(message instanceof Error?message:new Error(message));
 }
 captureImage({signal,timeoutMs=8000,onProgress=()=>{},allowPreview=false}={}){
  if(signal?.aborted)return Promise.reject(Object.assign(new Error('Picture cancelled.'),{name:'AbortError'}));
  if(this.disposed||this.contextLost||document.hidden||this.photoActive||this.xr?.active)return Promise.reject(new Error('The page must be visible and the GPU available to save an image.'));
  if(!this.gl||(!this.ready&&!this.pendingProgram))return Promise.reject(new Error('Start the GPU renderer before saving an image.'));
  if(this.failedPrograms.has(this.programKey(this.frameProgramFeatures())))return Promise.reject(new Error('The selected graphics could not compile. Choose another quality or retry the renderer.'));
  if(typeof this.canvas.toBlob!=='function'&&typeof this.canvas.convertToBlob!=='function')return Promise.reject(new Error('This browser cannot save a canvas image.'));
  if(this.captureRequest)return this.captureRequest.promise;
  let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  const started=this.now(),limit=Math.max(1,Math.min(10000,Number(timeoutMs)||8000)),request={promise,quality:this.quality,allowPreview,timeout:null,pump:null,encoding:false};this.captureRequest=request;
  // A modal covers the live viewport, and worker RAF may be throttled. Capture
  // owns a bounded timer-driven draw; it never advances the simulation clock.
  cancelAnimationFrame(this.raf);this.raf=0;
  const aborted=()=>request.finish(Object.assign(new Error('Picture cancelled.'),{name:'AbortError'}));
  request.finish=(error,blob)=>{
   if(this.captureRequest!==request)return;
   this.captureRequest=null;clearTimeout(request.timeout);clearTimeout(request.pump);signal?.removeEventListener('abort',aborted);
   this.lastTime=0;
   if(!this.disposed&&!this.contextLost&&!document.hidden&&!this.presentationPaused&&!this.photoActive&&!this.xr?.active&&!this.raf)this.raf=requestAnimationFrame(this.frame);
   if(error)reject(error);else resolve(blob);
  };
  request.progress=phase=>onProgress({phase,progress:0,indeterminate:true,elapsedMs:this.now()-started,remainingMs:Math.max(0,limit-(this.now()-started))});
  request.timeout=setTimeout(()=>request.finish(new Error(request.encoding?'PNG encoding timed out. Try Quick again or restart graphics.':'Image capture timed out waiting for the GPU. Retry graphics or choose a lower live quality.')),limit);
  signal?.addEventListener('abort',aborted,{once:true});
  const pump=()=>{
   if(this.captureRequest!==request)return;
   if(this.disposed||this.contextLost||document.hidden){request.finish(new Error('Image capture stopped because the page or GPU became unavailable.'));return;}
   try{if(!request.encoding){this.captureDrawing=true;try{this.render(this.now(),false);}finally{this.captureDrawing=false;}}request.progress(request.encoding?'Encoding current frame…':this.pendingProgram?'Preparing current graphics…':'Capturing current frame…');}
   catch(error){request.finish(error);return;}
   if(this.captureRequest===request)request.pump=setTimeout(pump,32);
  };
  request.progress('Capturing current frame…');request.pump=setTimeout(pump,0);
  return promise;
 }
 captureFreshFrame(){
  const request=this.captureRequest;if(!request||request.encoding)return;
  // Ultra may temporarily show the compatible High program while compiling.
  // Explicit Ultra captures wait; Picture's Quick/baseline captures may save
  // the compatible program actually visible while Ultra is still preparing.
  if(this.quality!==request.quality){this.cancelCapture('Render quality changed before the image was ready. Please save again.');return;}
  if(!request.allowPreview&&this.shaderFeatures().ultra!==!!this.activeProgram?.features.ultra)return;
  request.encoding=true;request.progress('Encoding current frame…');
  // preserveDrawingBuffer is false: snapshot in the SAME task as the new draw,
  // before the browser composites and is allowed to discard its drawing buffer.
  const complete=blob=>blob?.size?request.finish(null,blob):request.finish(new Error('The browser returned an empty PNG.'));
  // Retain the request and deadline until encoding settles. In particular,
  // convertToBlob errors must not be hidden by a callback compatibility shim.
  try{if(typeof this.canvas.convertToBlob==='function')this.canvas.convertToBlob({type:'image/png'}).then(complete,error=>request.finish(new Error('PNG encoding failed: '+(error?.message||error))));else this.canvas.toBlob(complete,'image/png');}
  catch(error){request.finish(error);}
 }
 listen(target,name,fn,options){target.addEventListener(name,fn,options);this.listeners.push(()=>target.removeEventListener(name,fn,options));}
 now(){return typeof performance!=='undefined'?performance.now():Date.now();}
 bindControls(){
  const canvas=this.canvas;canvas.style.touchAction='none';canvas.style.cursor='grab';
  this.listen(canvas,'pointerdown',e=>{
   const mouse=e.pointerType==='mouse';if(mouse&&e.button!==0&&e.button!==1)return;
   const mode=(e.button===1||this.state.viewMode==='look'||this.state.viewMode==='free'||['onboard','chase'].includes(this.focusMode))?'look':'orbit';
   if(mouse&&this.pointers.size)return;
   if(mode==='look'&&this.now()<this.navigationUntil)return;
   e.preventDefault?.();this.travel=false;this.target.distance=this.camera.distance;
   this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,mode});canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
   if(this.pointers.size>1){this.pinchOwned=true;if(this.state.viewMode!=='free'&&!(this.focusMode==='onboard'&&this.getFocusFrame()?.type==='cylinder'))this.resetView();}else if(mode==='orbit')this.resetView();
  });
  this.listen(canvas,'pointermove',e=>{
   if(!this.pointers.has(e.pointerId))return;
   const previous=this.pointers.get(e.pointerId),dx=e.clientX-previous.x,dy=e.clientY-previous.y;
   if(dx||dy)this.noteCameraInteraction();
   if(this.pointers.size>1){
    const other=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];
    if(other){const before=Math.hypot(previous.x-other.x,previous.y-other.y),after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(after>1)this.zoom(before/after);}
   }else if(!this.pinchOwned){
    if(previous.mode==='look'){if((dx||dy)&&(this.cameraGuide!=='warp-side'||this.focusMode!=='track'))this.cameraGuide=null;this.target.lookYaw-=dx*.006;this.target.lookPitch=clamp(this.target.lookPitch+dy*.005,-1.5533,1.5533);}
    else this.rotate(-dx*.006,dy*.005);
   }
   this.pointers.set(e.pointerId,{...previous,x:e.clientX,y:e.clientY});
  });
  const end=e=>{this.pointers.delete(e.pointerId);if(!this.pointers.size){this.pinchOwned=false;canvas.style.cursor='grab';}};
  this.listen(canvas,'pointerup',end);this.listen(canvas,'pointercancel',end);this.listen(canvas,'lostpointercapture',end);
  this.listen(canvas,'auxclick',e=>{if(e.button===1)e.preventDefault();});
  this.listen(canvas,'wheel',e=>{e.preventDefault();if([...this.pointers.values()].some(p=>p.mode==='look'))return;this.zoom(Math.exp(clamp(e.deltaY,-180,180)*.0022));},{passive:false});
  this.listen(canvas,'keydown',e=>{
   if(this.driveId&&['w','s','a','d','q','e'].includes(e.key.toLowerCase()))return;
   const directional=(yaw,pitch)=>{this.noteCameraInteraction();if(this.cameraGuide!=='warp-side'||this.focusMode!=='track')this.cameraGuide=null;if(this.state.viewMode==='look'||this.state.viewMode==='free'||['onboard','chase'].includes(this.focusMode)||e.shiftKey){this.travel=false;this.target.lookYaw+=yaw;this.target.lookPitch=clamp(this.target.lookPitch+pitch,-1.5533,1.5533);}else this.rotate(yaw,pitch);};
   const zoomOut=()=>this.zoom(this.focusMode==='onboard'&&this.getFocusFrame()?.type==='cylinder'?1/.85:1.18);
   const actions={ArrowLeft:()=>directional(-.10,0),ArrowRight:()=>directional(.10,0),ArrowUp:()=>directional(0,.08),ArrowDown:()=>directional(0,-.08),'+':()=>this.zoom(.85),'=':()=>this.zoom(.85),'-':zoomOut,Home:()=>this.resetCamera(),w:()=>this.zoom(.85),s:zoomOut,W:()=>this.zoom(.85),S:zoomOut};
   if(actions[e.key]){e.preventDefault();actions[e.key]();}
  });
  this.listen(window,'resize',()=>this.resize(true));
  this.listen(document,'visibilitychange',()=>{this.lastTime=0;this.lastSubmit=0;this.nextSubmit=0;this.statsStart=0;this.frames=0;this.budget.resetTiming(this.now());if(this.gpuFence)this.gpuFence.ignoreLatency=true;this.pointers.clear();this.pinchOwned=false;if(document.hidden){cancelAnimationFrame(this.raf);this.raf=0;this.cancelCapture('Image capture was cancelled while the page was hidden.');}else if(!this.disposed&&!this.presentationPaused&&!this.photoActive&&!this.xr?.active&&!this.raf)this.raf=requestAnimationFrame(this.frame);});
  this.listen(canvas,'webglcontextlost',e=>{e.preventDefault();this.ready=false;this.contextLost=true;this.gpuFence=null;this.lastTime=0;this.cancelCapture('The graphics context was lost before the image was ready.');this.onError('Graphics paused while the GPU recovers.');});
  this.listen(canvas,'webglcontextrestored',()=>{this.initGL();this.resize();});
  if(typeof ResizeObserver!=='undefined'){this.observer=new ResizeObserver(()=>this.resize(true));this.observer.observe(canvas);}
 }
 get massScale(){return this.state.mass/REFERENCE_MASS;}
 get minDistance(){return this.state.interiorView&&this.state.spectrum==='geometry'?.02*this.massScale:this.massScale*horizonRg(this.state.spin)*1.012;}
 get maxDistance(){return Math.max(5000*this.massScale,(this.configCache.bounds||0)*4);}
 maxFocusDistance(){const focus=this.getFocusFrame();if(!focus)return 160;let extent=Math.max(160*focus.radius,(this.camera?.focusDistance||0)*focus.radius*2);for(const object of this.objects){if(object.parentId===this.focusId){const orbital=(object.orbitMeters||object.radius*this.massScale*REFERENCE_RG_METERS)*(1+(object.eccentricity||0))/REFERENCE_RG_METERS;extent=Math.max(extent,(orbital+this.objectRadius(object)*3)*2.4);}}return Math.min(1e12,Math.max(512,extent/Math.max(1e-20,focus.radius)));}

 nebulaWorldScale(){
  const s=this.state,k=this.configCache;
  if(s.bridge)return Math.max(1e-12,(k.bridgeRadius||1)*8);
  if(s.blackHole)return Math.max(1e-12,this.massScale*24);
  const ship=this.objects.find(o=>o.id===this.warpObjectId)||this.objects.find(o=>o.type==='enterprise');
  if(ship&&s.warp)return Math.max(1e-12,this.objectRadius(ship)*16);
  return Math.max(.01,(k.bounds||30)/3);
 }
 refreshConfiguration(){
  this.state.metrics=false;
  this.geometryRevision=(this.geometryRevision||0)+1;
  this.hasWarpGridNeighbor=!!(this.state.blackHole||this.state.planet||this.state.tidalStar||this.state.bridge||this.objects.some(o=>['star','blackhole','whitehole','planet','moon','planetoid','asteroid','anomaly','dyson'].includes(o.type)));
  this.hasWaypoints=this.objects.some(o=>o.type==='waypoint');
  this.anomalyObjects=this.objects.filter(o=>o.type==='anomaly').slice(0,4);
  this.meridianCraft=this.objects.filter(o=>hullType(o)==='shuttle');
  this.meridianIrises??={};
  for(const id of Object.keys(this.meridianIrises))if(!this.meridianCraft.some(o=>o.id===id))delete this.meridianIrises[id];
  this.hasHabitat=this.objects.some(o=>o.type==='habitat');
  this.clockActors=this.objects.filter(o=>hasOnboardClock(o.type));
  for(const object of this.clockActors)if(!object.clock){
   object.clock=createObjectClock();
   // Old warp saves may have only a Drive-session coordinate clock.
   if(object.type==='enterprise'&&object.flight?.coordinateTimeSeconds>0)object.clock.properSeconds=object.clock.coordinateSeconds=object.flight.coordinateTimeSeconds;
  }
  const s=this.state,c=this.configCache,m=this.massScale;
  // Compute only when the model changes, not once per ray or animation tick.
  // A stationary warp helm in an empty flight line has no gravitational shield
  // or active warp field. Its first chase frame can reuse the overview program.
  c.flatFleet=this.sceneId==='shuttle-space'&&!s.blackHole&&!s.binary&&!s.bridge&&!s.planet&&!s.tidalStar&&!s.interiorView&&this.objects.every(o=>isDriveCraft(o)||o.type==='waypoint');
  c.weakFieldBodies=this.objects.length>0&&this.objects.every(o=>{
   if(['cylinder','blackhole','whitehole','anomaly','dyson','disk','jets'].includes(o.type))return false;
   if(o.type==='star'){const star=stellarInfo(o,this.time);return !o.collapseEnabled&&!star.collapsed&&star.compactness<.001;}
   if(isPlanetarySurface(o.type))return 2*SOLAR_RG_METERS*(o.massSolar||0)/(this.objectRadius(o)*REFERENCE_RG_METERS)<.001;
   return true;
  });
  s.warpRadius=effectiveWarpRadius(s.warpFactor);
  const bridgeShip=this.objects.find(o=>o.id===this.bridgeObjectId)||this.objects.find(o=>['enterprise','shuttle','astronaut','heighliner','blackhole','whitehole'].includes(o.type));c.bridgeRadius=(bridgeShip?this.objectRadius(bridgeShip):this.bodyRadius(s.bridgeTravelerType||'enterprise'))*(s.bridgeRadius||8);
  c.primaryAxis=axis(s.primaryTilt,s.primaryAzimuth);c.secondaryAxis=axis(s.secondaryTilt,s.secondaryAzimuth);c.primaryBasis=basis(c.primaryAxis);
  // Only the emitting gas plane tilts in this study. Spin, metric,
  // orbital dynamics and jets all keep the physical Kerr axis.
  const discTilt=SCENE_PRESETS.find(p=>p.id===this.sceneId)?.primaryDiscTilt;
  c.primaryDiscAxis=discTilt?transform(c.primaryBasis,axis(...discTilt)):c.primaryAxis;
  c.bridgeOtherColor=color(s.bridgeOtherColor,DEFAULTS.bridgeOtherColor);c.diskColor=color(s.diskColor,DEFAULTS.diskColor);c.nebulaColor=color(s.nebulaColor,DEFAULTS.nebulaColor);c.nebulaSecondaryColor=color(s.nebulaSecondaryColor,DEFAULTS.nebulaSecondaryColor);c.jetColor=color(s.jetColor,DEFAULTS.jetColor);c.starColor=color(s.starColor,DEFAULTS.starColor);c.planetColor=color(s.planetColor,DEFAULTS.planetColor);
  c.horizon=[m*horizonRg(s.spin),m*s.binaryRatio*horizonRg(s.secondarySpin)];c.isco=[iscoRg(s.spin),iscoRg(s.secondarySpin)];
  const separation=s.binarySeparation*m;
  c.diskOuter=s.binary?[Math.min(s.diskOuter*m,.65*separation*rocheFraction(1/s.binaryRatio)),Math.min((s.secondaryDiskOuter??s.diskOuter)*m*s.binaryRatio,.65*separation*rocheFraction(s.binaryRatio))]:[s.diskOuter*m,0];
  const holeOffset=s.binary?separation*Math.max(1,s.binaryRatio)/(1+s.binaryRatio):0;
  c.bounds=holeOffset+Math.max(26*m,s.disk||s.binary&&s.secondaryDisk?Math.max(...c.diskOuter)*1.25:0,s.jets||s.binary&&s.secondaryJets?42*m*Math.max(s.jetLength,s.secondaryJetLength||s.jetLength)*Math.max(1,s.binary?s.binaryRatio:1):0,s.planet?s.planetDistance*m+this.bodyRadius('planet',s.planetRadius)+2*m:0,s.tidalStar?s.starDistance*m+this.bodyRadius('star',s.starRadius)+2*m:0,...this.objects.map(o=>(Math.hypot(o.radius,o.height||0)*m+this.objectRadius(o)*(s.warp&&o.id===this.warpObjectId?effectiveWarpRadius(s.warpFactor)*3:1)+2*m)));

 }
 update(partial={}){
  const manualEnterprise=this.objects.some(o=>o.id===this.driveId&&usesWarpHelm(o)),wasSpectrum=this.state.spectrum,wasBinary=this.state.binary,wasWarpScenario=this.state.warpScenario,wasViewMode=this.state.viewMode,wasBridge=this.state.bridge,wasBlackHole=this.state.blackHole,wasWarp=this.state.warp;
  this.fillHoles();this.fillObjects();const previousFrames=new Map(this.objectFrames.map(o=>[o.id,{position:[...o.position],heading:o.headingAngle}]));
  if(partial.warp===false&&this.warpObjectId)this.setObjectWarp(this.warpObjectId,false);
  if(Object.hasOwn(partial,'bridgeTravel')&&partial.bridgeTravel!==this.state.bridgeTravel)this.fillObjects();
  if(!this.buildingScene&&!partial.scene&&this.state.blackHole&&(Object.hasOwn(partial,'mass')||Object.hasOwn(partial,'binaryRatio'))&&this.objects.some(o=>isCompactType(o.type))){
   const savedMass=this.state.mass,savedRatio=this.state.binaryRatio;
   if(Number.isFinite(Number(partial.mass)))this.state.mass=clamp(Number(partial.mass),...LIMITS.mass);
   if(Number.isFinite(Number(partial.binaryRatio)))this.state.binaryRatio=clamp(Number(partial.binaryRatio),...LIMITS.binaryRatio);
   const invalid=this.objects.filter(o=>isCompactType(o.type)).map(o=>this.canParentObject(o.type,o.parentId,o.id)).find(result=>!result.ok);
   this.state.mass=savedMass;this.state.binaryRatio=savedRatio;if(invalid){this.lastTreeError=invalid.reason;return this.getState();}
  }
  if(partial.scene)Object.assign(this.state,makePreset(partial.scene));
  for(const [key,value] of Object.entries(partial))if(key in DEFAULTS)this.state[key]=value;
  if(Object.hasOwn(partial,'warpFactor'))this.state.warpFactor=Math.min(this.state.warpFactor,sceneCruiseWarp(partial.scene||this.sceneId)??10);
  if(Object.hasOwn(partial,'grid')||Object.hasOwn(partial,'warpGrid')){const enabled=Object.hasOwn(partial,'grid')?Boolean(partial.grid):Boolean(partial.warpGrid);this.state.grid=enabled;this.state.warpGrid=enabled;}
  else if(partial.scene){this.state.grid=this.state.warpGrid=!!(this.state.grid||this.state.warpGrid);}
  if(partial.warpGridOnly===true){this.state.grid=this.state.warpGrid=false;}else if(partial.grid===true||partial.warpGrid===true)this.state.warpGridOnly=false;
  for(const [key,[lo,hi]] of Object.entries(LIMITS)){const value=Number(this.state[key]);this.state[key]=Number.isFinite(value)?clamp(value,lo,hi):DEFAULTS[key];}
  for(const [key,values] of Object.entries(ENUMS))if(!values.includes(this.state[key]))this.state[key]=DEFAULTS[key];
  this.state.metrics=false;this.state.objectScaleMode='physical';if(this.state.spectrum==='geometry'){this.state.warpGridOnly=false;this.state.grid=this.state.warpGrid=true;if(wasSpectrum!=='geometry'&&!Object.hasOwn(partial,'annotations'))this.state.annotations=true;}
  for(const [key,value] of Object.entries(DEFAULTS))if(typeof value==='boolean')this.state[key]=Boolean(this.state[key]);
  // The Ellis bridge is a different spacetime, not a superposed black-hole or
  // Alcubierre metric. Switch these fields atomically and retain placed bodies.
  if(wasBridge&&partial.bridge!==true&&(partial.blackHole===true||partial.warp===true&&!manualEnterprise||partial.binary===true||partial.whiteHole===true))this.state.bridge=false;
  if(partial.whiteHole===true)this.state.blackHole=true;
  if(this.state.bridge){this.state.blackHole=false;this.state.whiteHole=false;this.state.warp=manualEnterprise;this.state.binary=false;}
  if(wasBridge&&!this.state.bridge&&partial.binary===true)this.state.blackHole=true;
  if(!this.state.blackHole){this.state.whiteHole=false;this.state.disk=false;this.state.jets=false;this.state.binary=false;this.state.planet=false;this.state.tidalStar=false;}
  const enteringBridge=!wasBridge&&this.state.bridge,leavingBridge=wasBridge&&!this.state.bridge;
  if(wasBlackHole!==this.state.blackHole){
   for(const object of this.objects){if(object.parentId&&!['primary','secondary'].includes(object.parentId))continue;const previous=previousFrames.get(object.id);object.phase=this.currentPhase(object);object.epoch=this.time;
    if(this.state.blackHole){object.placement='orbit';object.referenceId=null;object.radius=clamp(previous?Math.hypot(...previous.position)/this.massScale:12,6,100);object.height=OBJECT_KIND[object.type]>=3?1.1:.1;}
    else{object.placement='local';object.referenceId=null;[object.x,object.y,object.z]=(previous?.position||[0,0,0]).map(v=>v*REFERENCE_RG_METERS);}
   }
   if(this.state.warp){this.state.warpScenario=this.state.blackHole?'orbit':'isolated';this.warpObjectId=null;}
  }
  if(enteringBridge){this.bridgeTime=0;this.bridgeTravelTime=this.time;const traveler=this.objects.find(o=>o.type===this.state.bridgeTravelerType)||this.objects.find(o=>['enterprise','shuttle','astronaut','heighliner','blackhole','whitehole'].includes(o.type))||this.addObject(this.state.bridgeTravelerType,14,0,1);this.bridgeObjectId=traveler?.id||null;if(traveler)this.state.bridgeTravelerType=hullType(traveler)==='heighliner'?'heighliner':traveler.type;}
  if(!this.state.bridge)this.bridgeObjectId=null;
  if(this.state.bridge&&!manualEnterprise){this.warpObjectId=null;for(const object of this.objects)object.warpEnabled=false;}
  this.refreshConfiguration();
  // State stores the drive type; reapplying it must preserve the selected hull.
  if(this.state.bridge&&Object.hasOwn(partial,'bridgeTravelerType')&&this.objects.find(o=>o.id===this.bridgeObjectId)?.type!==this.state.bridgeTravelerType)this.setBridgeTraveler(this.state.bridgeTravelerType);
  if(Number.isFinite(partial.distance))this.setDistanceRg(partial.distance);
  if(this.state.blackHole&&!this.state.binary&&!this.focusId&&this.state.viewMode!=='free'){this.target.distance=Math.max(this.minDistance,this.target.distance);this.camera.distance=Math.max(this.minDistance,this.camera.distance);}
  if(wasBinary!==this.state.binary){this.time=0;if(this.state.binary)for(const [secondary,primary] of Object.entries({secondaryDisk:'disk',secondaryJets:'jets',secondaryDiskOuter:'diskOuter',secondaryDiskStyle:'diskStyle',secondaryDiskColor:'diskColor',secondaryDiskThickness:'diskThickness',secondaryDiskDensity:'diskDensity',secondaryJetColor:'jetColor',secondaryJetSpread:'jetSpread',secondaryJetLength:'jetLength',secondaryJetIntensity:'jetIntensity'}))if(!Object.hasOwn(partial,secondary))this.state[secondary]=this.state[primary];this.refreshConfiguration();}
  if(wasWarpScenario!==this.state.warpScenario)this.resetWarpTravel();
  if(this.state.warp&&(!wasWarp||!this.objects.some(o=>o.id===this.warpObjectId))){const ship=this.objects.find(o=>o.id===this.selectedId&&usesWarpHelm(o))||this.objects.find(usesWarpHelm)||this.addObject('enterprise',14,1.3,1);if(ship)this.setObjectWarp(ship.id,true);else this.state.warp=false;}
  if(!this.state.warp){this.warpObjectId=null;for(const object of this.objects)object.warpEnabled=false;}
  if(Object.hasOwn(partial,'warpFactor')&&this.driveId===this.warpObjectId){const pilot=this.objects.find(o=>o.id===this.driveId);if(pilot?.flight)pilot.flight.speed=speedForWarp(this.state.warpFactor);}
  if(Object.hasOwn(partial,'warpFactor')&&this.focusId===this.warpObjectId)this.resumeWarpCameraFit();
  if(this.state.viewMode!==wasViewMode){const mode=this.state.viewMode;this.state.viewMode=wasViewMode;this.setViewMode(mode);}
  if(enteringBridge)this.resetCamera();
  else if(leavingBridge){
   this.releaseFocus(false,false);this.target={yaw:.25,pitch:.19,distance:this.state.blackHole?(this.state.binary?48:32)*this.massScale:1000/REFERENCE_RG_METERS,lookYaw:0,lookPitch:0,focusDistance:6};this.camera={...this.target};this.fillHoles();this.fillObjects();this.updateCameraFrame();
   if(this.state.warp&&this.state.warpScenario==='isolated'&&this.warpObjectId){this.focusTarget(this.warpObjectId,'track');this.camera.focusDistance=this.target.focusDistance=10;this.updateCameraFrame();}this.xr?.recenter();
  }
  if((this.focusId==='primary'&&!this.state.blackHole)||(this.focusId==='secondary'&&(!this.state.blackHole||!this.state.binary))||(this.focusId==='planet'&&!this.state.planet)||(this.focusId==='tidalStar'&&!this.state.tidalStar))this.releaseFocus();
 }
 setQuality(quality){if(!this.budget.setQuality(quality,this.now()))return;if(this.captureRequest&&quality!==this.quality)this.cancelCapture('Render quality changed before the image was ready. Please save again.');this.quality=quality;this.requestProgram();this.resize();}
 profile(){let p=this.scenePreview?STARTUP_PROFILE:this.budget.profile;if(!this.scenePreview&&this.budget.effectiveQuality==='ultra'&&!this.activeProgram?.features.ultra)p=QUALITY_PROFILES.high;if(this.warpWorkloadProbe)p={...p,pixels:Math.min(p.pixels,32768)};this.adaptiveScale=p.scale;return p;}
 resize(external=false){
  if(external)this.resizeMeasurePending=true;
  if(!this.gl||this.contextLost||this.photoActive||this.xr?.active)return;if(this.gpuFence){this.resizePending=true;return;}const p=this.profile(),r=this.canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,p.dpr)*p.scale;
  let width=Math.max(2,Math.round(r.width*ratio)),height=Math.max(2,Math.round(r.height*ratio));
  const limit=Math.min(1,Math.sqrt(p.pixels/(width*height)),(this.maxSize||4096)/width,(this.maxSize||4096)/height);
  width=Math.max(2,Math.floor(width*limit));height=Math.max(2,Math.floor(height*limit));
  if(this.canvas.width!==width||this.canvas.height!==height){this.canvas.width=width;this.canvas.height=height;if(this.resizeMeasurePending)this.budget.resetTiming(this.now(),'Measuring the resized view');}
  this.resizeMeasurePending=false;this.gl.viewport(0,0,width,height);this.steps=Math.min(p.steps,this.activeProgram?.features.ultra?768:288);this.detail=p.detail;this.renderScale=width/Math.max(1,r.width);this.resizePending=false;
 }
 resetCamera(){
  const selectedPreset=SCENE_PRESETS.find(p=>p.id===this.sceneId),preset=(this.state.bridge&&!selectedPreset?.patch?.bridge?SCENE_PRESETS.find(p=>p.id==='bridge'):selectedPreset)||SCENE_PRESETS[0],bridgeVehicle=this.state.bridge&&this.objects.some(o=>o.id===this.bridgeObjectId&&['enterprise','shuttle','heighliner'].includes(o.type)),view=bridgeVehicle?{...(preset.camera||{}),...(BRIDGE_HULL_CAMERAS[preset.id]||BRIDGE_VEHICLE_CAMERA),focusTarget:null}:preset.camera||{},pitchLimit=preset.category==='Geometry'?Math.PI/2-.001:1.48;
  this.releaseFocus(false,false);this.travel=false;this.freePosition=this.freeTarget=this.freeBasis=null;this.state.viewMode='orbit';
  this.target={yaw:Number.isFinite(view.yaw)?view.yaw:.25,pitch:Number.isFinite(view.pitch)?clamp(view.pitch,-pitchLimit,pitchLimit):.19,distance:Number.isFinite(view.distanceMeters)?view.distanceMeters/REFERENCE_RG_METERS:this.state.blackHole?(Number.isFinite(view.distanceRg)?view.distanceRg:(this.state.binary?48:32))*this.massScale:1000/REFERENCE_RG_METERS,lookYaw:0,lookPitch:0,focusDistance:6};
  if(this.state.bridge)this.target.distance=this.configCache.bridgeRadius*8;
  if(this.state.blackHole&&!this.state.binary)this.target.distance=Math.max(this.minDistance,this.target.distance);
  this.camera={...this.target};this.fillHoles();this.fillObjects();this.updateCameraFrame();
  if(view.fleetOverview)this.selectedId=null;
  const target=view.fleetOverview?null:this.state.bridge&&view.focusTarget==='bridge'?{id:'bridge'}:this.state.bridge?this.objects.find(o=>o.id===this.bridgeObjectId)||{id:'bridge'}:Number.isInteger(view.focusIndex)?this.objects.find(o=>o.id===this.sceneFocusId):this.state.warp&&this.state.warpScenario==='isolated'?this.objects.find(o=>o.id===this.warpObjectId):null;
  if(target){this.focusTarget(target.id,target.id==='bridge'?'track':view.mode||'track',true);if(Number.isFinite(view.yaw))this.camera.yaw=this.target.yaw=view.yaw;if(Number.isFinite(view.pitch))this.camera.pitch=this.target.pitch=clamp(view.pitch,-pitchLimit,pitchLimit);if((view.mode||'track')==='track'&&(Number.isFinite(view.yaw)||Number.isFinite(view.pitch)))this.resetView();this.camera.focusDistance=this.target.focusDistance=clamp(view.focusDistance||(this.state.warp?10:6),1.15,160);this.updateCameraFrame();}
  if(!target&&view.mode==='free')this.setViewMode('free');
  if(Number.isFinite(view.lookYaw))this.camera.lookYaw=this.target.lookYaw=view.lookYaw;
  if(Number.isFinite(view.lookPitch))this.camera.lookPitch=this.target.lookPitch=clamp(view.lookPitch,-1.48,1.48);
  if(view.fitGeometry)this.fitGeometryOverview();
  this.cameraGuide=['dyson-garden','matrioshka-brain'].includes(this.sceneId)?'dyson-approach':view.fitWarpSide?'warp-side':view.guideBlueFire?'blue-fire-edge':this.dockingMission?.craftId===this.focusId&&this.focusId?'dock-ferry':null;
  if(view.fitWarpSide)this.fitWarpCamera(true);
  // Initialize orbital composition only after the authored camera is installed.
  this.parkedCamera=null;this.updateCameraFrame();this.xr?.recenter();return this.getState();
 }
 // Return to the flight line without loading the scene again. A departing
 // ship keeps its true position and clock, even if it has flown out of view.
 showVehicleLineup(){
  if(this.sceneId!=='shuttle-space')return false;
  if(this.driveId&&this.navigationModes[this.driveId]==='manual')this.setNavigationMode(this.driveId,'auto');
  this.setFlightInput({});this.resetCamera();return true;
 }
 // Fit the whole initial geometric system, including a complete traveler
 // circuit, inside the HUD-free center. CSS pixels, not render resolution,
 // determine the crop, so adaptive quality cannot make the camera jump.
 fitGeometryOverview(){
  const rect=this.canvas.getBoundingClientRect(),width=Math.max(1,rect.width),height=Math.max(1,rect.height),aspect=width/height,fov=.83*Math.max(1,1.35/aspect);
  const compact=height<420,top=compact?90:Math.min(170,height*.28),bottom=compact?88:Math.min(150,height*.25),side=width<500?32:48;
  const pixels=Math.max(18,Math.min(width*.5-side,height*.5-top,height*.5-bottom))*.92;
  const focused=this.getFocusFrame(),center=focused?.position||[0,0,0];let extent=0;
  if(this.state.blackHole){const q=this.state.binary?this.state.binaryRatio:0,m=this.massScale;extent=this.state.binary?(this.state.binarySeparation*Math.max(1,q)/(1+q)+7*Math.max(1,q))*m:8*m;}
  for(const object of this.objects){const frame=this.getFocusFrame(object.id);if(!frame)continue;const orbital=object.placement==='orbit'?(object.orbitMeters?object.orbitMeters/REFERENCE_RG_METERS:object.radius*this.massScale):0;extent=Math.max(extent,Math.hypot(...frame.position.map((v,i)=>v-center[i]))+frame.radius*2,orbital+frame.radius*2);}
  if(!(extent>0))return;
  // A slight perspective margin includes the near side of each solid sphere.
  const distance=extent*height/(fov*pixels)+extent*.08;
  if(focused)this.camera.focusDistance=this.target.focusDistance=distance/focused.radius;
  else this.camera.distance=this.target.distance=distance;
 }
 resetView(){this.target.lookYaw=0;this.target.lookPitch=0;this.camera.lookYaw=0;this.camera.lookPitch=0;}
 setViewMode(mode){
  if(!ENUMS.viewMode.includes(mode))return;this.cameraGuide=null;
  if(mode==='free'&&this.state.viewMode!=='free'){
   this.fillHoles();this.fillObjects();this.updateCameraFrame();const f=this.cameraFrame;
   this.freePosition=[...f.observer];this.freeTarget=[...f.observer];this.freeBasis={forward:[...f.forward],right:[...f.right],up:[...f.up]};
   this.focusId=null;this.focusMode=null;this.focusReferenceFrame=null;this.savedOverview=null;this.travel=false;this.resetView();
  }else if(mode!=='free'&&this.state.viewMode==='free'){
   const p=this.freePosition||this.cameraFrame.observer,distance=Math.max(1e-12,Math.hypot(...p));
   this.camera.distance=this.target.distance=distance;this.camera.yaw=this.target.yaw=Math.atan2(p[0],p[2]);this.camera.pitch=this.target.pitch=clamp(Math.asin(p[1]/distance),-1.48,1.48);this.resetView();
   this.freePosition=this.freeTarget=this.freeBasis=null;
  }
  this.state.viewMode=mode;this.pointers.clear();this.pinchOwned=false;this.updateCameraFrame();
 }
 moveForward(distance){
  this.noteCameraInteraction();
  if(!Number.isFinite(distance)||this.state.viewMode!=='free'||!this.freeTarget)return false;
  this.updateCameraFrame();const direction=this.cameraFrame.forward;
  if(this.driveId)return false;
  this.freeTarget=this.freeTarget.map((v,i)=>v+direction[i]*distance);this.freeTarget=this.safeObserver(this.freeTarget);
  const extent=Math.hypot(...this.freeTarget),limit=this.maxDistance;if(extent>limit)this.freeTarget=mul(this.freeTarget,limit/extent);
  this.travel=false;return true;
 }
 navigationStep(){
  let distance=Math.hypot(...(this.freePosition||this.cameraFrame?.observer||[0,0,this.camera.distance]));
  for(const object of this.objectFrames){const d=Math.hypot(...object.position.map((x,i)=>x-(this.freePosition||this.cameraFrame.observer)[i]));distance=Math.min(distance,Math.max(object.radius*2,d));}
  if(this.state.blackHole)for(let k=0;k<(this.state.binary?2:1);k++){const center=Array.from(this.holeData.slice(k*4,k*4+3)),d=Math.hypot(...center.map((x,i)=>x-(this.freePosition||this.cameraFrame.observer)[i]));distance=Math.min(distance,Math.max(this.massScale*.015,d-this.configCache.horizon[k]));}
  return Math.max(1e-11,distance*.65);
 }
 safeObserver(position){
  if(this.state.interiorView&&this.state.spectrum==='geometry')return [...position];
  if(!this.state.blackHole)return [...position];let p=[...position];
  for(let k=0;k<(this.state.binary?2:1);k++){const center=Array.from(this.holeData.slice(k*4,k*4+3)),delta=p.map((x,i)=>x-center[i]),distance=Math.hypot(...delta),minimum=this.configCache.horizon[k]*1.013;if(distance<minimum)p=add(center,mul(distance>1e-15?unit(delta):[0,0,1],minimum));}
  return p;
 }
 look(direction){this.noteCameraInteraction();if(this.cameraGuide!=='warp-side'||this.focusMode!=='track')this.cameraGuide=null;this.travel=false;this.target.lookYaw=direction==='outward'?Math.PI:direction==='tangent'?Math.PI/2:0;this.target.lookPitch=direction==='above'?Math.PI/2-.001:0;this.camera.lookYaw=this.target.lookYaw;this.camera.lookPitch=this.target.lookPitch;}
 setCameraPreset(preset){if(!['in-plane','above-plane'].includes(preset))return false;if(this.cameraGuide!=='warp-side'||this.focusMode!=='track')this.cameraGuide=null;this.travel=false;if(['onboard','chase'].includes(this.focusMode)||this.state.viewMode==='free'||this.state.viewMode==='look'){this.look(preset==='above-plane'?'above':'tangent');}else{this.resetView();this.camera.pitch=this.target.pitch=preset==='above-plane'?Math.PI/2-.001:0;}this.updateCameraFrame();return true;}
 rotate(yawDelta,pitchDelta){this.noteCameraInteraction();if(this.cameraGuide!=='warp-side'||this.focusMode!=='track')this.cameraGuide=null;if(this.state.viewMode==='free'){this.target.lookYaw+=yawDelta;this.target.lookPitch=clamp(this.target.lookPitch+pitchDelta,-1.5533,1.5533);return;}this.travel=false;this.target.distance=this.camera.distance;if(!['onboard','chase'].includes(this.focusMode))this.resetView();if(['onboard','chase'].includes(this.focusMode)){this.target.lookYaw+=yawDelta;this.target.lookPitch=clamp(this.target.lookPitch+pitchDelta,-1.5533,1.5533);}else{this.target.yaw+=yawDelta;this.target.pitch=clamp(this.target.pitch+pitchDelta,-Math.PI/2+.001,Math.PI/2-.001);}this.navigationUntil=this.now()+100;}
 detachRide(){this.cameraGuide=null;
  this.updateCameraFrame();const f=this.getFocusFrame();if(!f)return false;
  const forward=inverse(f.frame,this.cameraFrame.forward),distance=this.focusMode==='chase'?Math.hypot(...this.cameraFrame.inspectCamera):1.15;
  this.focusMode='track';this.state.viewMode='orbit';this.resetView();this.camera.yaw=this.target.yaw=Math.atan2(-forward[0],-forward[2]);this.camera.pitch=this.target.pitch=clamp(Math.asin(-forward[1]),-1.5533,1.5533);this.camera.focusDistance=this.target.focusDistance=Math.max(1.15,distance);this.updateCameraFrame();return true;
 }
 zoom(factor){
  this.noteCameraInteraction();this.cameraGuide=null;
  if(this.state.viewMode==='free'){this.moveForward(-Math.log(clamp(factor,.01,100))*this.navigationStep());return;}
  this.travel=false;
  if(this.focusId){
   const focus=this.getFocusFrame();
   if(focus?.type==='cylinder'&&this.focusMode==='onboard'){
    this.target.focusDistance=clamp(this.target.focusDistance*factor,CYLINDER_DECK_FOCUS,this.maxFocusDistance());
   }else if(focus?.type==='cylinder'&&this.focusMode==='track'&&factor<1&&this.target.focusDistance*factor<=1.15+1e-12){
    // Also allow exterior Track views, including older saved scenes, back onto the deck.
    this.focusTarget(this.focusId,'onboard',true,true);
   }else{
    if(['onboard','chase'].includes(this.focusMode)){if(factor<=1)return;this.detachRide();}
    const lower=['dyson','anomaly'].includes(focus?.type)?1e-7:this.state.interiorView&&this.state.spectrum==='geometry'&&focus?.collapsed?.02:1.15;
    this.target.focusDistance=clamp(this.target.focusDistance*factor,lower,this.maxFocusDistance());
   }
  }else{
   const lower=this.state.blackHole?(this.state.binary?.05*this.massScale:this.minDistance):.1/REFERENCE_RG_METERS;
   this.target.distance=clamp(this.target.distance*factor,lower,this.maxDistance);
  }
  this.navigationUntil=this.now()+180;
 }

 setDistanceRg(value){if(!Number.isFinite(Number(value)))return;this.releaseFocus(false,false);this.travel=false;this.resetView();const lower=this.state.blackHole?(this.state.binary?.05*this.massScale:this.minDistance):.1/REFERENCE_RG_METERS;this.target.distance=clamp(Number(value)*this.massScale,lower,this.maxDistance);}
 setDistanceMeters(value){if(!Number.isFinite(Number(value)))return;this.releaseFocus(false,false);this.travel=false;this.resetView();this.target.distance=clamp(Number(value)/REFERENCE_RG_METERS,this.state.blackHole?this.minDistance:.1/REFERENCE_RG_METERS,this.maxDistance);}
 approach(){if(this.travel){this.travel=false;this.target.distance=this.camera.distance;return false;}this.releaseFocus(false,false);this.resetView();this.travel=true;this.target.distance=(this.state.binary?Math.max(20,this.state.binarySeparation*1.6):12)*this.massScale;return true;}
 bodyRadius(type,scale=1){return objectRadiusMeters(type,scale)/REFERENCE_RG_METERS;}
 // Accelerating this fictional binary must not make its illustrative surface
 // convection and wind noise jump thousands of frames per displayed second.
 simulationTimeScale(){return Math.max(1e-12,SCENE_PRESETS.find(p=>p.id===this.sceneId)?.simulationTimeScale||1);}
 playbackSpeedLimit(){
  if(this.sceneId!=='geometry-orbit')return 10;
  const omega=this.objects.reduce((fastest,object)=>Math.max(fastest,Math.abs(this.orbitalOmega(object))),0);
  return omega>0?Math.min(10,TAU/(10*omega*this.simulationTimeScale())):10;
 }
 effectivePlaybackSpeed(){return Math.min(this.state.speed,this.playbackSpeedLimit());}
 orbitDisplayPeriodSeconds(){
  if(this.sceneId!=='geometry-orbit')return null;
  const omega=this.objects.reduce((fastest,object)=>Math.max(fastest,Math.abs(this.orbitalOmega(object))),0),rate=this.effectivePlaybackSpeed()*this.simulationTimeScale();
  return omega>0&&rate>0?TAU/(omega*rate):null;
 }
 // Accelerating the fictional stellar system leaves convection visually legible.
 stellarVisualTime(){return this.sceneId==='thorne-zytkow'?this.time/(SCENE_PRESETS.find(p=>p.id===this.sceneId)?.simulationTimeScale||1):this.time;}
 objectRadius(obj){if(obj.type==='star'){const info=stellarInfo(obj,this.time);return (info.collapsed?info.horizonMeters:info.radiusMeters)/REFERENCE_RG_METERS;}if(['blackhole','whitehole'].includes(obj.type))return 2*1476.62504*(obj.massSolar||10)/REFERENCE_RG_METERS;const shape=Array.isArray(obj.shapeAxes)?Math.max(1e-6,...obj.shapeAxes):1;return shape*(Number.isFinite(obj.radiusMeters)&&obj.radiusMeters>0?obj.radiusMeters*objectScale(obj):objectRadiusMeters(hullType(obj),obj.scale))/REFERENCE_RG_METERS;}
 crewCircle(obj){
  if(!isParkingCraft(obj)||!supportsObjectClock(obj.type)||!this.state.blackHole||this.state.binary||this.state.bridge||obj.parentId!=='primary')return null;
  const rg=this.massScale*REFERENCE_RG_METERS,rho=obj.orbitMeters||obj.radius*rg;
  const height=Math.max(orbitClearance(this,obj,'primary')*REFERENCE_RG_METERS,obj.routeParkingHeightMeters||0);
  return crewParkingCircle(rg,this.state.spin,rho,height,iscoRg(this.state.spin));
 }
 orbitalOmega(obj){
  // This guided circle is supported by the shield: its radius does not
  // impose a Keplerian speed. Convert cruise m/s to the scene clock.
  if(warpStudyId(this.sceneId)==='warp-orbit'&&obj.type==='enterprise'&&this.state.warp&&obj.placement==='orbit'){
   const meters=obj.orbitMeters||obj.radius*this.massScale*REFERENCE_RG_METERS;
   return 18*REFERENCE_RG_METERS/LIGHT_SPEED*speedForWarp(this.state.warpFactor)/Math.max(1,meters);
  }
  const circle=this.crewCircle(obj);if(circle)return 18*REFERENCE_RG_METERS/LIGHT_SPEED*circle.omega;
  if(obj.placement==='local'||['ring','belt','disk','jets','dyson'].includes(obj.type))return 0;if(isParkingCraft(obj)){const r=Math.max(1,obj.orbitMeters||obj.radius*this.massScale*REFERENCE_RG_METERS);return 18*REFERENCE_RG_METERS/LIGHT_SPEED*Math.sqrt(SOLAR_MU*Math.max(0,this.parentMassSolar(obj))/(r*r*r));}if(obj.orbitMeters){const r=Math.max(1,obj.orbitMeters)/REFERENCE_RG_METERS,m=(this.parentMassSolar(obj)+(OBJECT_CLASS[(this.objectById?.get(obj.parentId)||this.objects.find(p=>p.id===obj.parentId))?.type||(obj.parentId==='planet'?'planet':obj.parentId==='tidalStar'?'star':null)]===OBJECT_CLASS[obj.type]||obj.barycentric?this.objectMassSolar(obj):0))/(REFERENCE_MASS*1e6);return 18*Math.sqrt(Math.max(1e-30,m)/(r*r*r));}const r=Math.max(.1,obj.radius)*this.massScale;return 18*Math.sqrt(this.massScale/(r*r*r));}
 currentPhase(obj){if(obj.placement==='local'||this.effectiveBodyMotion(obj)!=='orbit'||this.state.bridge&&obj.id===this.bridgeObjectId)return obj.phase;if(this.state.warp&&obj.id===this.warpObjectId&&this.state.warpScenario!=='orbit')return obj.phase;return obj.phase-(this.time-(obj.epoch||0))*this.orbitalOmega(obj);}
 componentOrbitPhase(id,omega,initial=0){const saved=this.orbitOverrides?.[id];return (saved?.phase??initial)-(this.time-(saved?.epoch||0))*omega;}
 orbitMassSolar(obj){const parent=this.objectById?.get(obj.parentId)||this.objects.find(p=>p.id===obj.parentId),parentClass=OBJECT_CLASS[parent?.type||(obj.parentId==='planet'?'planet':obj.parentId==='tidalStar'?'star':null)];return this.parentMassSolar(obj)+(parentClass===OBJECT_CLASS[obj.type]||obj.barycentric?this.objectMassSolar(obj):0);}
 // A recommendation at creation, never a live limiter on a user-selected orbit.
 applyCrewOrbitDefault(o){
  if(this.state.bridge||!limitedCrew(o.type)||o.placement!=='orbit'||o.motion!=='orbit')return;
  const mass=this.parentMassSolar(o),unit=this.massScale*REFERENCE_RG_METERS;
  const floor=oneGravityRadius(o.type,mass)/(1-(isParkingCraft(o)?0:o.eccentricity||0));
  if((o.orbitMeters||o.radius*unit)>=floor||!(floor>0))return;
  if(!o.orbitMeters&&o.heightMeters==null)o.heightMeters=(o.height||0)*unit;
  o.orbitMeters=floor;o.radius=floor/unit;o.orbitalPeriodSeconds=TAU*Math.sqrt(floor**3/(SOLAR_MU*mass));
 }
 minimumObjectRadiusRg(object,height){
  if(isParkingCraft(object))height=Math.max(orbitClearance(this,object,object.parentId), (object.routeParkingHeightMeters||0)/REFERENCE_RG_METERS)/this.massScale;
  if(height===undefined)height=object.orbitMeters&&Number.isFinite(object.heightMeters)?object.heightMeters/(this.massScale*REFERENCE_RG_METERS):object.height||0;
  const parentId=object.parentId||'primary',index=parentId==='primary'?0:parentId==='secondary'?1:-1;
  if(index<0||!this.state.blackHole)return 2.2;
  return Math.max(.000001,compactCircleMinimum(this.configCache.horizon[index]/this.massScale,clockHullMeters(this,object,this.objectRadius(object)*REFERENCE_RG_METERS)/(REFERENCE_RG_METERS*this.massScale),height));
 }
 getOrbitEditInfo(id){
  const object=this.objects.find(o=>o.id===id),parentId=object?.parentId||(id==='planet'||id==='tidalStar'||id==='secondary'?'primary':id==='primary'?'space':null),result={editable:false,parentId,radiusMeters:0,minimumMeters:1,maximumMeters:1e17,periodDays:null,speedMetersPerSecond:null};
  if(this.state.bridge)return {...result,reason:'This traveler follows the wormhole route, not an orbit.'};
  if(id==='tidalStar')return {...result,reason:'This star follows a disruption path. Adjust its distance in Properties.'};
  if(id==='primary'||id==='space')return {...result,reason:'The root of this system has no parent orbit.'};
  if(['disk','jets','secondary-disk','secondary-jets'].includes(id)||['ring','belt','disk','jets','dyson'].includes(object?.type))return {...result,reason:'Change this attachment’s extent in Properties.'};
  let radius,mass,e=0,bodyRadius=0,parentRadius=0;
  if(id==='secondary'&&this.state.binary){radius=this.state.binarySeparation*this.massScale*REFERENCE_RG_METERS;mass=this.state.mass*1e6*(1+this.state.binaryRatio);result.minimumMeters=12*this.massScale*REFERENCE_RG_METERS;result.maximumMeters=100*this.massScale*REFERENCE_RG_METERS;result.radiusLabel='Binary separation';}
  else if(id==='planet'&&this.state.planet){radius=this.state.planetDistance*this.massScale*REFERENCE_RG_METERS;mass=this.state.mass*1e6+this.state.planetMass*3.00349e-6;result.minimumMeters=4*this.massScale*REFERENCE_RG_METERS;result.maximumMeters=100*this.massScale*REFERENCE_RG_METERS;}
  else if(object){
   if(object.placement==='local'||parentId==='space')return {...result,reason:'This object has a local position. Choose an orbital parent in Properties.'};
   if(object.motion&&object.motion!=='orbit'||this.driveId===id||object.driveReturn||this.state.warp&&id===this.warpObjectId&&this.state.warpScenario!=='orbit')return {...result,reason:'Resume its orbit before changing the orbital radius.'};
   radius=object.orbitMeters||object.radius*this.massScale*REFERENCE_RG_METERS;mass=this.orbitMassSolar(object);e=isParkingCraft(object)?0:object.eccentricity||0;bodyRadius=this.objectRadius(object)*REFERENCE_RG_METERS;
   const parent=this.objects.find(o=>o.id===parentId);parentRadius=parent?this.objectRadius(parent)*REFERENCE_RG_METERS:parentId==='primary'?this.configCache.horizon[0]*REFERENCE_RG_METERS:parentId==='secondary'?this.configCache.horizon[1]*REFERENCE_RG_METERS:parentId==='planet'?this.bodyRadius('planet',this.state.planetRadius)*REFERENCE_RG_METERS:parentId==='tidalStar'?this.bodyRadius('star',this.state.starRadius)*REFERENCE_RG_METERS:0;
   const compact=['primary','secondary'].includes(parentId)||parent&&(['blackhole','whitehole'].includes(parent.type)||parent.type==='star'&&stellarInfo(parent,this.time).collapsed);
   const height=isParkingCraft(object)?Math.max(orbitClearance(this,object,object.parentId)*REFERENCE_RG_METERS,object.routeParkingHeightMeters||0):object.orbitMeters?(object.heightMeters||0):(object.height||0)*this.massScale*REFERENCE_RG_METERS;
   const minimumPericenter=compact?stopMinimumMeters(this,object,parentId,height):(parentRadius+bodyRadius)*1.02;
   result.minimumMeters=Math.max(1,minimumPericenter/(1-e));result.radiusLabel=e>0?'Semi-major axis':'Orbital radius';
   if(compact)result.orbitNote='Near-horizon paths are prescribed demonstrations; circular orbits below the innermost stable orbit are not stable physical orbits.';
  }else return {...result,reason:'Choose an orbiting body.'};
  const mu=SOLAR_MU*Math.max(0,mass),metric=edgeKerrMetric(this,object,parentId),circle=metric?kerrCircularState(metric,radius):null,period=circle?TAU/circle.omega:mu>0?TAU*Math.sqrt(radius**3/mu):null;
  if(circle)result.orbitNote='Prograde equatorial circular geodesic; minimum radius is 1% outside the innermost stable orbit.';
  return {...result,editable:true,radiusMeters:radius,minimumMeters:Math.min(result.minimumMeters,radius),maximumMeters:Math.max(result.maximumMeters,radius),periodDays:period===null?null:period/86400,speedMetersPerSecond:circle?circle.speed:mu>0?Math.sqrt(mu/radius):null,velocityLabel:e>0?'Circular-equivalent speed':'Orbital speed',reason:''};
 }
 setShuttleOrbitSpeed(id,value){
  const craft=this.objects.find(o=>o.id===id),info=this.getOrbitEditInfo(id),speed=Number(value);
  if(craft?.type!=='shuttle'||!info.editable||!(speed>0)||!Number.isFinite(speed))return false;
  const metric=edgeKerrMetric(this,craft,craft.parentId);if(metric){
   // Invert the circular ZAMO speed on the stable branch. An extreme spin can
   // have an inner velocity minimum; choose the root nearest the current orbit.
   let near=null,last=info.minimumMeters,err=kerrCircularState(metric,last).speed-speed;
   for(let j=1;j<=128;j++){const next=info.minimumMeters*Math.exp(Math.log(info.maximumMeters/info.minimumMeters)*j/128),e=kerrCircularState(metric,next).speed-speed;
    if(err*e<=0){let lo=last,hi=next;for(let k=0;k<52;k++){const mid=(lo+hi)/2;if(err*(kerrCircularState(metric,mid).speed-speed)>0)lo=mid;else hi=mid;}const root=(lo+hi)/2;if(near===null||Math.abs(Math.log(root/info.radiusMeters))<Math.abs(Math.log(near/info.radiusMeters)))near=root;}
    last=next;err=e;
   }
   return near!==null&&this.setOrbitRadiusMeters(id,near);
  }
  return this.setOrbitRadiusMeters(id,SOLAR_MU*this.parentMassSolar(craft)/(speed*speed));
 }
 setOrbitRadiusMeters(id,meters){
  const info=this.getOrbitEditInfo(id);if(!info.editable||!Number.isFinite(Number(meters)))return false;
  const radius=clamp(Number(meters),info.minimumMeters,info.maximumMeters),s=this.state,m=this.massScale;
  if(id==='secondary'||id==='planet'){
   const oldRadius=id==='secondary'?s.binarySeparation*m:s.planetDistance*m,omega=id==='secondary'?15*Math.sqrt(m*(1+s.binaryRatio)/(oldRadius**3)):18*Math.sqrt((m+s.planetMass*3.00349e-6/(REFERENCE_MASS*1e6))/(oldRadius**3));
   this.orbitOverrides??={};this.orbitOverrides[id]={phase:this.componentOrbitPhase(id,omega,id==='planet'?1.15:0),epoch:this.time};
   this.update({[id==='secondary'?'binarySeparation':'planetDistance']:radius/(m*REFERENCE_RG_METERS)});this.fillHoles();this.fillObjects();this.updateCameraFrame();
  }else{
   const object=this.objects.find(o=>o.id===id),patch={orbitMeters:radius};
   if(!object.orbitMeters&&object.heightMeters===undefined)patch.heightMeters=(object.height||0)*m*REFERENCE_RG_METERS;
   this.updateObject(id,patch);if(isJanusPod(object))ensureJanusParking(this,object);
  }
  return {ok:true,...this.getOrbitEditInfo(id)};
 }
 getObjectTree(){
  const nodes=[{id:'space',parentId:null,type:'space',label:'Space',component:'space',enabled:true,canAdd:!this.state.bridge,canTrack:false,canBoard:false}],preset=SCENE_PRESETS.find(p=>p.id===this.sceneId);
  const add=(id,parentId,type,label,component)=>nodes.push({id,parentId,type,label,component,enabled:true,canAdd:!['disk','jets','ring','belt','dyson','anomaly','waypoint','gate'].includes(type),canTrack:type!=='waypoint',canBoard:this.objectById?.get(id)?.catalogId!=='shkadov-mirror'&&!['disk','jets','ring','belt','waypoint','gate'].includes(type)});
  if(this.state.blackHole){add('primary','space',this.state.whiteHole?'whitehole':'blackhole',holeDisplayName(this.state,0,preset),'blackHole');if(this.state.disk)add('disk','primary','disk','Accretion disc','disk');if(this.state.jets)add('jets','primary','jets','Polar jets','jets');if(this.state.binary){add('secondary','primary',this.state.secondaryWhiteHole?'whitehole':'blackhole',holeDisplayName(this.state,1,preset),'binary');if(this.state.secondaryDisk)add('secondary-disk','secondary','disk','Accretion disc','secondary-disk');if(this.state.secondaryJets)add('secondary-jets','secondary','jets','Polar jets','secondary-jets');}}
  if(this.state.planet)add('planet',this.state.blackHole?'primary':'space','planet','Planet A','planet');if(this.state.tidalStar)add('tidalStar',this.state.blackHole?'primary':'space','star','Disrupting star','tidalStar');
  for(const object of this.objects)add(object.id,object.parentId||(object.referenceId||(this.state.blackHole?'primary':'space')),object.type,object.name||`${OBJECT_TYPES.find(t=>t.id===hullType(object))?.label||object.type} ${object.id.replace('body-','')}`);
  const byId=new Map(nodes.map(node=>{node.children=[];return [node.id,node];}));for(const node of nodes)if(byId.has(node.parentId))byId.get(node.parentId).children.push(node.id);
  const output=[],visited=new Set();const visit=node=>{if(visited.has(node.id))return;visited.add(node.id);output.push(node);for(const id of node.children)visit(byId.get(id));};visit(nodes[0]);for(const node of nodes)if(!visited.has(node.id)){node.parentId='space';visit(node);}return output;
 }
 compactNodeMass(id){if(id==='primary')return this.state.mass*1e6;if(id==='secondary')return this.state.mass*1e6*this.state.binaryRatio;return this.objectMassSolar(this.objects.find(o=>o.id===id)||{});}
 canParentObject(type,parentId='space',excludeId=null,properties={},nodes=this.getObjectTree()){
  const parent=nodes.find(n=>n.id===parentId),parentMass=this.compactNodeMass(parentId),candidateMass=Number(properties.massSolar??(excludeId?this.compactNodeMass(excludeId):parentId==='primary'&&!this.state.binary?this.state.mass*1e6*this.state.binaryRatio:Math.max(.000001,parentMass*.02))),satellite=compactSatellite(type,candidateMass,parent?.type,parentMass);let reason='';
  if(this.state.bridge)reason='The bridge has one route traveler; change it in the bridge properties.';
  else if(!parent)reason='Choose an existing parent.';
  else if(!parent.canAdd)reason='Attachments cannot contain orbiting objects.';
  else if(type==='waypoint'&&parentId!=='space')reason='Stationary waypoints belong to the scene origin.';
  else if(type==='anomaly'&&parentId!=='space')reason='A gravity anomaly is a region in Space, not an orbiting body.';
  else if(type==='anomaly'&&this.objects.filter(o=>o.type==='anomaly'&&o.id!==excludeId).length>=4)reason='Up to four gravity anomaly regions can be combined.';
  else if(excludeId===parentId)reason='An object cannot orbit itself.';
  else if(['disk','jets'].includes(type)&&!['blackhole','whitehole','star'].includes(parent.type))reason='Accretion discs and jets attach to stars or black holes.';
  else if(['disk','jets'].includes(type)&&((['primary','secondary'].includes(parentId)&&this.state[parentId==='secondary'?(type==='disk'?'secondaryDisk':'secondaryJets'):type])||nodes.some(n=>n.parentId===parentId&&n.type===type&&n.id!==excludeId)))reason='This object already has this component.';
  else if(type==='dyson'&&!['star','blackhole','whitehole'].includes(parent.type))reason='A Dyson sphere is concentric with a star or compact central body.';
  else if(type==='dyson'&&nodes.some(n=>n.parentId===parentId&&n.type===type&&n.id!==excludeId))reason='This central body already has a Dyson sphere.';
  else if(['ring','belt'].includes(type)&&!['star','planet','planetoid','asteroid'].includes(parent.type))reason='Rings and belts belong to stars or planets.';
  else if(!['disk','jets','ring','belt'].includes(type)&&OBJECT_CLASS[type]===undefined)reason='Unknown object type.';
  else if(naturalParentReason(type,parent.type))reason=naturalParentReason(type,parent.type);
  else if(OBJECT_CLASS[type]>OBJECT_CLASS[parent.type])reason='A heavier object class cannot orbit a lighter parent.';
  if(!reason&&excludeId){let ancestor=parent;const visited=new Set();while(ancestor&&!visited.has(ancestor.id)){if(ancestor.id===excludeId){reason='This would create a cycle.';break;}visited.add(ancestor.id);ancestor=nodes.find(n=>n.id===ancestor.parentId);}}
  if(!reason&&OBJECT_CLASS[type]===OBJECT_CLASS[parent.type]&&!satellite){const grand=nodes.find(n=>n.id===parent.parentId),comparable=(child,host)=>OBJECT_CLASS[child?.type]===OBJECT_CLASS[host?.type]&&!compactSatellite(child?.type,this.compactNodeMass(child?.id),host?.type,this.compactNodeMass(host?.id));if((grand&&comparable(parent,grand))||nodes.some(n=>n.id!==excludeId&&n.parentId===parentId&&comparable(n,parent))||(excludeId&&nodes.some(n=>n.parentId===excludeId&&comparable(n,{id:excludeId,type}))))reason='Comparable-mass compact bodies and equal-class objects are restricted to a pair; smaller compact satellites must be at most one tenth of their host mass.';}
  return {ok:!reason,reason};
 }
 allowedChildTypes(parentId='space',nodes=this.getObjectTree()){return OBJECT_TYPES.filter(t=>this.canParentObject(t.id,parentId,null,{},nodes).ok).map(t=>t.id);}
 addJanusAtGate(id){
  const station=this.objects.find(o=>o.id===id&&o.type==='gate');
  if(!station||this.state.bridge){this.lastTreeError='Select a gate in Objects.';return false;}
  const parked=Object.values(this.janusRoutes||{}).find(p=>p.locationId===id&&isJanusAtBerth(p));
  if(parked)return this.objectById.get(parked.craftId);
  const added=this.addChildObject('space','janusPod');if(!added)return false;
  const pod=this.objectById.get(added.id);
  if(!parkJanusAtGate(this,pod,station)){
   this.removeTreeObject(added.id);this.lastTreeError='Unable to position Janus at this gate.';return false;
  }
  return pod;
 }
 addChildObject(parentId,type,options={}){
  const permission=this.canParentObject(type,parentId,null,options);this.lastTreeError=permission.reason;if(!permission.ok)return false;
  if(isCompactType(type)&&((parentId==='space'&&!this.state.blackHole)||(parentId==='primary'&&!this.state.binary&&!Object.hasOwn(options,'massSolar')))){this.update(parentId==='space'?{blackHole:true,whiteHole:type==='whitehole'}:{binary:true,secondaryWhiteHole:type==='whitehole'});return {id:parentId==='space'?'primary':'secondary',type};}
  if(isCompactType(type)&&parentId!=='space'&&!Object.hasOwn(options,'massSolar'))options={...options,massSolar:Math.max(.000001,this.compactNodeMass(parentId)*.02)};
  if((type==='disk'||type==='jets')&&['primary','secondary'].includes(parentId)){const key=parentId==='secondary'?(type==='disk'?'secondaryDisk':'secondaryJets'):type;this.update({[key]:true});return {id:parentId==='secondary'?'secondary-'+type:type,type};}
  if(this.objects.length>=MAX_SCENE_OBJECTS){this.lastTreeError='This scene supports up to 1,024 catalog objects; only visible bodies use detailed GPU slots.';return false;}
  const added=this.addObject(type,options.radius??12,options.phase??0,options.scale??1);if(!added)return false;
  const obj=this.objects.find(o=>o.id===added.id);obj.parentId=parentId;obj.referenceId=null;
  if(parentId==='space'){obj.placement='local';for(const k of ['x','y','z'])obj[k]=options[k]??(type==='waypoint'||type==='gate'?obj[k]:0);}
  else{obj.placement='orbit';const parent=this.objects.find(o=>o.id===parentId);if(parent)obj.orbitMeters=options.orbitMeters??Math.max(10,(this.objectRadius(parent)+this.objectRadius(obj))*REFERENCE_RG_METERS*3);else if(['planet','tidalStar'].includes(parentId)){this.fillObjects();const frame=this.getFocusFrame(parentId);obj.orbitMeters=options.orbitMeters??Math.max(10,((frame?.radius||0)+this.objectRadius(obj))*REFERENCE_RG_METERS*3);}else if(parentId==='secondary')obj.radius=options.radius??6;}
  if(['disk','jets'].includes(type)){const parent=this.objects.find(o=>o.id===parentId);obj.radiusMeters=this.objectRadius(parent)*REFERENCE_RG_METERS*(type==='disk'?5:12);obj.innerRadiusRatio=type==='disk'?.23:.01;obj.thicknessRatio=.025;obj.color=type==='disk'?'#83bfff':'#65b8ff';}
  if(type==='dyson'){const parent=this.objects.find(o=>o.id===parentId);obj.radiusMeters=dysonHabitableRadius(parent);obj.dysonCutaway=0;obj.opacity=1;obj.massSolar=0;obj.color='#a5bdce';obj.height=0;obj.orbitMeters=1;obj.radius=0;obj.rotation=0;obj.dataNote='Fictional rigid collector shell. Rotation provides 1g at the sealed equatorial garden floor, accounting for the central body’s gravity. The shell requires active structural support.';}
  if(options.orbitMeters==null&&options.radius==null)this.applyCrewOrbitDefault(obj);
  if(type==='shuttle')delete this.meridianIrises[obj.id]; // Its final parent/placement is now known.
  this.updateObject(obj.id,options);
  if(isJanusPod(obj))ensureJanusParking(this,obj);
  else if(isDriveCraft(obj)&&obj.placement==='orbit')ensureParkingPlaylist(this,obj);
  return {...obj};
 }
 reparentObject(id,parentId){
  const obj=this.objects.find(o=>o.id===id);if(!obj)return false;
  const result=this.canParentObject(obj.type,parentId,id);this.lastTreeError=result.reason;if(!result.ok)return false;
  this.fillObjects();const current=this.objectFrames.find(o=>o.id===id),phase=this.currentPhase(obj);
  obj.parentId=parentId;obj.referenceId=null;obj.phase=phase;obj.epoch=this.time;
  if(parentId==='space'){obj.placement='local';[obj.x,obj.y,obj.z]=(current?.position||[0,0,0]).map(v=>v*REFERENCE_RG_METERS);}
  else{obj.placement='orbit';const parent=this.objects.find(o=>o.id===parentId);obj.orbitMeters=parent?Math.max(10,(this.objectRadius(parent)+this.objectRadius(obj))*REFERENCE_RG_METERS*3):['planet','tidalStar'].includes(parentId)?Math.max(10,((this.getFocusFrame(parentId)?.radius||0)+this.objectRadius(obj))*REFERENCE_RG_METERS*3):undefined;}
  this.applyCrewOrbitDefault(obj);
  // An intrinsic field follows its owner's placement. Reparenting must not
  // leave the isolated travel path overriding a newly assigned physical orbit.
  if(this.state.warp&&this.warpObjectId===id){this.state.warpScenario=parentId==='space'?'isolated':'orbit';this.warpTravelWorld=0;this.warpTravelTime=this.time;this.warpTravelPosition=[...(current?.position||[0,0,0])];}
  if(obj.type==='dyson'){obj.radius=0;obj.orbitMeters=1;obj.height=0;}
  if(isJanusPod(obj)){if(parentId==='space')syncJanusLocal(this,obj,this.janusRoutes?.[id]);else ensureJanusParking(this,obj);}
  this.refreshConfiguration();return true;
 }

 removeTreeObject(id){
  if(id==='space')return false;const nodes=this.getObjectTree(),remove=new Set([id]);let changed=true;while(changed){changed=false;for(const node of nodes)if(remove.has(node.parentId)&&!remove.has(node.id)){remove.add(node.id);changed=true;}}
  this.removeObjectSet(remove);
  if(remove.has('primary'))this.update({blackHole:false,binary:false,disk:false,jets:false,planet:false,tidalStar:false});else if(remove.has('secondary'))this.update({binary:false});
  for(const key of ['disk','jets','planet','tidalStar'])if(remove.has(key))this.update({[key]:false});if(remove.has('secondary-disk'))this.update({secondaryDisk:false});if(remove.has('secondary-jets'))this.update({secondaryJets:false});return true;
 }
 updateTreeObject(id,patch){if(id==='secondary-disk'||id==='secondary-jets'){const translated={};for(const [key,value]of Object.entries(patch))translated[key.startsWith('disk')?'secondaryD'+key.slice(1):key.startsWith('jet')?'secondaryJ'+key.slice(1):key]=value;return this.update(translated);}if((id==='primary'||id==='secondary')&&typeof patch.name==='string'){patch={...patch,[id==='primary'?'primaryName':'secondaryName']:patch.name.trim().slice(0,64)};}if(this.objects.some(o=>o.id===id))return this.updateObject(id,patch);if(id==='secondary'){const translated={...patch};if('spin'in patch){translated.secondarySpin=patch.spin;delete translated.spin;}return this.update(translated);}return this.update(patch);}
 parentMassSolar(obj){if(obj.parentId==='planet')return this.state.planetMass*3.00349e-6;if(obj.parentId==='tidalStar')return 1;if(obj.parentId==='secondary')return this.state.mass*1e6*this.state.binaryRatio;if(obj.parentId==='primary'||!obj.parentId&&this.state.blackHole)return this.state.mass*1e6;const p=this.objectById?.get(obj.parentId)||this.objects.find(o=>o.id===obj.parentId);if(!p)return 0;const companion=obj.orbitBarycenter?(this.barycentricByParent?.get(p.id)||this.objects.find(o=>o.parentId===p.id&&o.barycentric)):null;return this.objectMassSolar(p)+(companion?this.objectMassSolar(companion):0);}
 objectMassSolar(obj){if(Number.isFinite(obj.massSolar)&&obj.massSolar>=0)return obj.massSolar;return Math.max(1e-30,Number(obj.massSolar)||(obj.type==='star'?1:obj.type==='planet'?3.00349e-6:obj.type==='moon'?3.694e-8:obj.type==='planetoid'?4.72e-10:obj.type==='asteroid'?4.2e-15:obj.type==='astronaut'?5e-29:5e-26));}
 getObjectMetrics(id=this.focusId||this.selectedId||'primary'){
  const frame=this.getFocusFrame(id),object=this.objects.find(o=>o.id===id);if(!frame)return null;const orbit=this.getOrbitEditInfo(id),star=object?.type==='star'?stellarInfo(object,this.time):null,flight=id===this.driveId?this.getFlightState():null,parentId=object?.parentId||(id==='secondary'?'primary':'space'),parent=this.getFocusFrame(parentId),distance=parent?Math.hypot(...(frame.physicalPosition||frame.position).map((v,i)=>v-(parent.physicalPosition||parent.position)[i]))*REFERENCE_RG_METERS:null,rg=(frame.massSolar||0)*1476.62504,spin=frame.spinParameter??0;
  const fall=object&&this.usesFreefall(object)?this.infallState(object,this.objectRadius(object)).freefall:null,lookout=object?this.lookoutState(object,this.objectRadius(object)):null;
  const angularVelocity=star?.angularVelocity??(frame.type==='hole'&&rg>0?spin*LIGHT_SPEED/(2*rg*(1+Math.sqrt(Math.max(0,1-spin*spin)))):object?.rotationPeriodSeconds?TAU/object.rotationPeriodSeconds:null),velocity=flight?.type==='shuttle'?flight.velocity:frame.velocity||[0,0,0],speed=frame.rainChart?(frame.rainChart.unmagnifiedSpeed??Math.hypot(...velocity))*LIGHT_SPEED/18:lookout?0:fall?.speedMetersPerSecond??flight?.speedMetersPerSecond??(orbit?.editable?Math.sqrt(Math.max(0,1.32712440018e20*(object?this.orbitMassSolar(object):id==='secondary'?this.state.mass*1e6*(1+this.state.binaryRatio):this.state.mass*1e6)*(2/Math.max(1,distance||orbit.radiusMeters)-1/orbit.radiusMeters))):Math.hypot(...velocity)*LIGHT_SPEED/18);
  return {id,name:object?.name||frame.label||object?.type||id,parentId,massSolar:frame.massSolar||0,radiusMeters:(frame.physicalRadius||frame.radius)*REFERENCE_RG_METERS,distanceMeters:distance,speedMetersPerSecond:speed,velocityDirection:lookout?[0,0,0]:fall?(speed>0&&parent?unit(parent.position.map((x,i)=>x-frame.position[i])):[0,0,0]):Math.hypot(...velocity)>0?unit(velocity):[0,0,0],angularVelocity,spinParameter:star?.spinParameter??spin,orbitalAngularVelocity:frame.rainChart?.angularSpeed!=null?-frame.rainChart.angularSpeed*LIGHT_SPEED/(18*REFERENCE_RG_METERS):lookout?lookout.omega:fall?fall.angularVelocity:orbit?.periodDays?TAU/(orbit.periodDays*86400):null,horizonMeters:frame.horizonRadius?frame.horizonRadius*REFERENCE_RG_METERS:null,innerHorizonMeters:frame.innerHorizonRadius?frame.innerHorizonRadius*REFERENCE_RG_METERS:null,collapsed:!!frame.collapsed,illustrativePath:!!this.state.bridge||this.state.binaryMotion==='merger'||!!flight||!fall&&object?.motion==='infall'};
 }
 protectClockBodies(){
  if(!this.clockActors?.length){this.clockSweepStarts?.clear();return;}
  const compact=[];
  if(this.lastJanusView!=='deep'&&this.state.blackHole)for(let k=0;k<(this.state.binary?2:1);k++)if(this.holeData[k*4+3]>0)compact.push({position:Array.from(this.holeData.slice(k*4,k*4+3)),radius:this.configCache.horizon[k]});
  for(const frame of this.objectFrames)if(frame.collapsed)compact.push({id:frame.id,position:frame.position,radius:frame.horizonRadius||frame.radius});
  if(!compact.length){this.clockSweepStarts?.clear();return;}
  for(const object of this.clockActors){
   if(!supportsObjectClock(object.type))continue;
   const frame=this.frameById.get(object.id);if(!frame)continue;let moved=false;
   const bodyRadius=clockHullMeters(this,object,(frame.physicalRadius||frame.radius)*REFERENCE_RG_METERS)/REFERENCE_RG_METERS,start=this.clockSweepStarts?.get(object.id);this.clockSweepStarts?.delete(object.id);
   // A relativistic Shuttle can cross a small horizon between two frames.
   // Test its swept center segment once; do not let a coarse time step tunnel.
   if(start){const delta=frame.position.map((v,i)=>v-start[i]),a=dot(delta,delta);let first=1;
    if(a>0)for(const source of compact){const offset=start.map((v,i)=>v-source.position[i]),radius=compactExteriorRadius(source.radius,bodyRadius),b=dot(offset,delta),c=dot(offset,offset)-radius*radius,disc=b*b-a*c;if(c>0&&b<0&&disc>=0){const hit=(-b-Math.sqrt(disc))/a;if(hit>=0&&hit<first)first=hit;}}
    if(first<1){frame.position=start.map((v,i)=>v+delta[i]*Math.max(0,first-1e-10));moved=true;}
   }
   for(let pass=0;pass<4;pass++){let changed=false;for(const source of compact){if(source.id===object.id)continue;const offset=frame.position.map((v,i)=>v-source.position[i]),distance=Math.hypot(...offset),minimum=compactExteriorRadius(source.radius,bodyRadius);if(distance>=minimum)continue;
    const direction=distance>1e-30?offset.map(v=>v/distance):[1,0,0];frame.position=source.position.map((v,i)=>v+direction[i]*minimum);changed=moved=true;
   }if(!changed)break;}
   // Overlapping capture surfaces can make sequential projections conflict.
   // A bounded exterior fallback is preferable to placing a person inside one.
   if(compact.some(source=>Math.hypot(...frame.position.map((v,i)=>v-source.position[i]))<compactExteriorRadius(source.radius,bodyRadius)*(1-1e-12))){
    const extent=Math.max(...compact.map(source=>Math.hypot(...source.position)+compactExteriorRadius(source.radius,bodyRadius)))*(1+1e-9),length=Math.hypot(...frame.position);frame.position=length>0?frame.position.map(v=>v/length*extent):[extent,0,0];moved=true;
   }
   if(moved&&object.drivePosition){object.drivePosition=[...frame.position];if(object.flight)object.flight.position=frame.position.map(v=>v*REFERENCE_RG_METERS);}
  }
 }
 clockSources(allCharts=false){
  // Keep the logical mass list, rather than rebuilding it for every clock or
  // depending on which bodies fit into the GPU's visible-object budget.
  if(this.clockSourceCache?.revision!==this.geometryRevision||this.clockSourceCache?.objects!==this.objects){
   const ids=[...(this.state.blackHole?['primary',...(this.state.binary?['secondary']:[])]:[]),...this.objects.filter(o=>['star','planet','moon','planetoid','asteroid','blackhole','whitehole'].includes(o.type)).map(o=>o.id),...(this.state.planet?['planet']:[]),...(this.state.tidalStar?['tidalStar']:[])];
   this.clockSourceCache={revision:this.geometryRevision,objects:this.objects,sources:ids.map(id=>({id,positionMeters:[0,0,0],velocityMetersPerSecond:[0,0,0]}))};
  }
  const sources=this.clockSourceCache.sources;
  for(const source of sources){
   const index=source.id==='primary'?0:source.id==='secondary'?1:-1,frame=index<0?this.frameById?.get(source.id):null;
   if(index>=0){const offset=index*4;source.massSolar=this.state.blackHole?this.holeData[offset+3]*REFERENCE_MASS*1e6:0;source.radiusMeters=this.configCache.horizon[index]*REFERENCE_RG_METERS;source.horizonMeters=source.radiusMeters;source.spinParameter=index?this.state.secondarySpin:this.state.spin;source.spinAxis=index?this.configCache.secondaryAxis:this.configCache.primaryAxis;for(let j=0;j<3;j++){source.positionMeters[j]=this.holeData[offset+j]*REFERENCE_RG_METERS;source.velocityMetersPerSecond[j]=(this.holeVelocities?.[index]?.[j]||0)*LIGHT_SPEED/18;}}
   else if(frame){source.massSolar=frame.massSolar||0;source.radiusMeters=(frame.physicalRadius||frame.radius)*REFERENCE_RG_METERS;source.horizonMeters=frame.collapsed?(frame.horizonRadius||frame.radius)*REFERENCE_RG_METERS:0;source.spinParameter=frame.spinParameter||0;source.spinAxis=frame.spinAxis||this.configCache.primaryAxis;for(let j=0;j<3;j++){source.positionMeters[j]=(this.lastJanusView&&frame.janusLocalPosition||frame.position)[j]*REFERENCE_RG_METERS;source.velocityMetersPerSecond[j]=(frame.velocity?.[j]||0)*LIGHT_SPEED/18;}}
   else source.massSolar=0;
  }
  return !allCharts&&this.lastJanusView?sources.filter(source=>(this.frameById.get(source.id)?.janusChart||'sol')===this.lastJanusView):sources;
 }
 // The radial/height animation specifies a meridian in the locally dragged
 // frame. Use the same curve for position, speed, clock and support alerts.
 radialClockSample(object,source,state){
  const length=REFERENCE_RG_METERS,T=DESCENT_SECONDS_PER_SCENE_SECOND;
  const motion=meridionalClockMotion(source,state.radius*length,state.height*length,state.radialSpeed*length/T,state.heightSpeed*length/T,state.radialAcceleration*length/T**2,state.heightAcceleration*length/T**2);
  return motion;
 }
 clockRateForObject(object,sources=null,sampleOverride=null){
  if(usesWarpHelm(object))return PROTECTED_CLOCK_RATE;
  sources??=this.clockSources(true);
  const frame=this.frameById?.get(object.id);
  if(this.lastJanusView)sources=sources.filter(source=>(this.frameById.get(source.id)?.janusChart||'sol')===(frame?.janusChart||'sol'));
  if(!frame)return {...clockRate(),crewLoadG:null,accelerationMode:'unavailable'};
  const position=this.transfer?.craftId===object.id&&object.flight?.position?object.flight.position:(this.lastJanusView&&frame.janusLocalPosition||frame.position).map(v=>v*REFERENCE_RG_METERS);
  let dominant=null,weight=0;
  for(const source of sources){if(source.id===object.id||!(source.massSolar>0))continue;const r=Math.max(source.radiusMeters||0,Math.hypot(...position.map((v,i)=>v-source.positionMeters[i])),1),value=source.massSolar/r;if(value>weight){weight=value;dominant=source;}}
  const bridgeClock=this.state.bridge&&object.id===this.bridgeObjectId;
  const prescribedRadialClock=this.effectiveBodyMotion(object)!=='orbit';
  // The radial chart is explicitly centered on the primary. A neighboring
  // catalog mass cannot silently substitute a different center for its clock.
  if(prescribedRadialClock)dominant=sources.find(source=>source.id==='primary')||dominant;
  let rate=clockRate({id:object.id,positionMeters:position,bodyRadiusMeters:(frame.physicalRadius||frame.radius)*REFERENCE_RG_METERS,rapidityVector:object.clock?.rapidityVector,sources});
  const docking=dockClock(this,object,rate);if(docking)return docking;
  const passage=this.janusRoutes?.[object.id];
  if(gateAnchorId(passage)){
   // A station in free orbit carries its waiting pod. The onboard accelerometer
   // measures the tender's own thrust; the distant clock also sees the orbit.
   const manual=this.driveId===object.id&&this.navigationModes?.[object.id]==='manual'&&object.flight;
   const relativeSpeed=manual?manual.speed:passage.localSpeed||0;
   const load=manual?Math.abs(manual.thrust||0):passage.localThrustG||0;
   const distantSpeed=Math.hypot(...frame.velocity)*LIGHT_SPEED/18,clock=circularClockRate(rate,distantSpeed);
   return {...clock,orbitalClock:false,model:'Gate-relative flight',distantSpeedMetersPerSecond:distantSpeed,speedMetersPerSecond:clock.localSpeedMetersPerSecond,
    gateRelativeSpeedMetersPerSecond:relativeSpeed,accelerationMode:load?'thrust':'coast',crewLoadG:load,thrustG:load,accelerationG:load,requiredSupportG:load};
  }
  const t=this.transfer?.craftId===object.id?this.transfer:null,f=object.flight,sample=sampleOverride||t?.sample;
  const bridgeOrbit=bridgeClock?this.getBridgeParkingOrbit(object.id):null,orbiting=hasOnboardClock(object.type)&&!t&&(bridgeOrbit||object.placement==='orbit'&&!prescribedRadialClock&&!object.waypointHoldId&&(this.driveId!==object.id||!f||f.orbitHold));
  // Reconstruct q from the same local velocity used by the flight and HUD.
  // Guided transfers can represent a higher gamma than beta alone resolves.
  if((object.type==='shuttle'||isJanusPod(object))&&!orbiting&&(t||this.driveId===object.id)&&f){
   const v=sample?.speedMetersPerSecond??f.speed??0;
   const eta=Number.isFinite(sample?.rapidity)?Math.abs(sample.rapidity):Math.atanh(Math.min(1-Number.EPSILON,Math.abs(v)/LIGHT_SPEED));
   const excess=2*Math.sinh(eta/2)**2,gamma=1+excess,q=rate.gravityFactor*gamma;
   rate={...rate,kinematicExcess:excess,kinematicFactor:gamma,kinematicLossRate:excess/gamma,rateFactor:q,properRate:1/q,lossRate:1-1/q};
  }
  const thrustG=!orbiting&&f&&this.driveId===object.id?Math.min(isJanusPod(object)?JANUS_THRUST_MAX_G:1,Math.abs(f.thrust||0)):0,thrustDirection=f?.basis?.[2]||[0,0,0];
  // A missing force model is not a weightless accelerometer. Set the mode
  // only when the worldline has a modeled proper acceleration.
  let speedMetersPerSecond=sample?.speedMetersPerSecond??f?.speed??0,crewLoadG=null,accelerationMode='unavailable';
  const idleDrive=this.driveId===object.id&&f&&!f.orbitHold&&f.speed===0&&!thrustG&&!t;
  let accelerationG=bridgeClock?thrustG:crewAccelerationG(position,sources,thrustDirection.map(x=>x*thrustG),object.id);
  let distantSpeed;
  let orbitalAlpha=null,feltParallel=null,feltPerp=null,pathParallel=null,pathPerp=null;
  let radialAccelerationG=null,tangentialAccelerationG=null,requiredSupportG=null;
  if(prescribedRadialClock&&!bridgeClock&&dominant?.id==='primary'){
   const T=DESCENT_SECONDS_PER_SCENE_SECOND,still=object.motion==='horizon',owner=this.objectById.get(object.id)||object,size=frame.physicalRadius||frame.radius;
   const path=still?{radius:compactExteriorRadius(this.configCache.horizon[0],size),height:0,radialSpeed:0,heightSpeed:0,radialAcceleration:0,heightAcceleration:0}:this.infallState(owner,size);
   if(path.freefall){
    const g=path.freefall;
    speedMetersPerSecond=g.speedMetersPerSecond;
    // Covariant four-acceleration vanishes, even as chart acceleration and the local measured speed grow.
    crewLoadG=requiredSupportG=feltParallel=feltPerp=0;accelerationMode='free-fall';
    radialAccelerationG=g.radialAcceleration/FLIGHT_STANDARD_GRAVITY;tangentialAccelerationG=g.tangentialAcceleration/FLIGHT_STANDARD_GRAVITY;
    accelerationG=Math.hypot(radialAccelerationG,tangentialAccelerationG);
    const vr=g.radialSpeedMetersPerSecond,vt=g.angularVelocity*g.radiusMeters,v=Math.hypot(vr,vt);
    distantSpeed=v;
    if(v>0){pathParallel=(vr*radialAccelerationG+vt*tangentialAccelerationG)/v;pathPerp=Math.abs(vr*tangentialAccelerationG-vt*radialAccelerationG)/v;}
    rate={...rate,freeFalling:true,radialMotionClock:true,approachHeld:path.atGap,gravityFactor:g.gravityFactor,gravityExcess:g.gravityExcess,kinematicFactor:g.kinematicFactor,kinematicExcess:g.kinematicExcess,
     rateFactor:g.rateFactor,properRate:g.properRate,lossRate:1-g.properRate,gravityLossRate:g.gravityExcess/g.gravityFactor,kinematicLossRate:g.kinematicExcess/g.kinematicFactor,
     properSecondsPerWallSecond:path.atGap?0:g.properSecondsPerFraction/path.duration*this.effectivePlaybackSpeed()*this.simulationTimeScale()};
   }else{
    const m=this.radialClockSample(object,dominant,path);accelerationMode='support';
    ({speedMetersPerSecond,accelerationG,radialAccelerationG,tangentialAccelerationG,requiredSupportG,crewLoadG,feltParallel,feltPerp,pathParallel,pathPerp}=m);
    const lookout=still?this.lookoutState(object,size):null;
    if(lookout){
     const grav=1/lookout.lapse;
     rate={...rate,supportedLookout:true,gravityFactor:grav,gravityExcess:grav-1,gravityLossRate:1-lookout.lapse,coordinateAngularSpeed:lookout.omega};
     radialAccelerationG=-lookout.radius*REFERENCE_RG_METERS*lookout.omega**2/FLIGHT_STANDARD_GRAVITY;tangentialAccelerationG=0;
     accelerationG=Math.abs(radialAccelerationG);pathParallel=lookout.omega?0:null;pathPerp=lookout.omega?accelerationG:null;
    }
    const factor=rate.gravityFactor*m.kinematicFactor;
    distantSpeed=lookout?Math.abs(lookout.radius*REFERENCE_RG_METERS*lookout.omega):Math.hypot(path.radialSpeed,path.heightSpeed)*REFERENCE_RG_METERS/(T*factor);
    rate={...rate,kinematicFactor:m.kinematicFactor,kinematicExcess:m.kinematicExcess,kinematicLossRate:1-1/m.kinematicFactor,rateFactor:factor,properRate:1/factor,lossRate:1-1/factor,radialMotionClock:true,
     approachHeld:!!path.atGap,properSecondsPerWallSecond:path.atGap?0:lookout?T*lookout.lapse*this.effectivePlaybackSpeed()*this.simulationTimeScale():still?1:T*this.effectivePlaybackSpeed()*this.simulationTimeScale()};
   }
  }else if(bridgeClock&&hasOnboardClock(object.type)&&!bridgeOrbit&&!object.drivePosition){
   // Ellis radial distance l is already a physical distance. A passive
   // traveler can follow the scripted crossing without a flight controller.
   const path=this.bridgeTravelerPath(),active=this.state.bridgeTravel!==false;
   const u=active?path.properSpeed*REFERENCE_RG_METERS:0,gamma=Math.hypot(1,u/LIGHT_SPEED);
   speedMetersPerSecond=Math.abs(u)/gamma;
   const load=active?path.properAcceleration*REFERENCE_RG_METERS/(gamma*FLIGHT_STANDARD_GRAVITY):0;
   requiredSupportG=crewLoadG=Math.abs(load);accelerationMode=load===0?'free-fall':'support';radialAccelerationG=load/gamma**3;tangentialAccelerationG=0;accelerationG=Math.abs(radialAccelerationG);
   if(u!==0){feltParallel=load*Math.sign(u);feltPerp=0;pathParallel=radialAccelerationG*Math.sign(u);pathPerp=0;}
   rate={...circularClockRate(rate,speedMetersPerSecond,true),bridgeObserverClock:true};
  }else if(orbiting){
   const a=object.orbitMeters||object.radius*this.massScale*REFERENCE_RG_METERS,parent=sources.find(v=>v.id===object.parentId)||dominant;
   const circle=this.crewCircle(object);
   let speed=circle?.speed??bridgeOrbit?.circularSpeedMetersPerSecond??Math.sqrt(SOLAR_MU*this.parentMassSolar(object)/Math.max(1,a));
   const eccentric=!isParkingCraft(object)&&object.eccentricity>0;
   if(eccentric&&parent){const dist=Math.max(1,Math.hypot(...position.map((p,i)=>p-parent.positionMeters[i])));speed=Math.sqrt(Math.max(0,SOLAR_MU*this.parentMassSolar(object)*(2/dist-1/a)));}
   rate=circle?{...circularClockRate(rate,circle.speed,true),coordinateAngularSpeed:circle.omega}:!bridgeClock&&parent?.horizonMeters?compactCircularClockRate(rate,speed,parent,position):circularClockRate(rate,speed);
   speedMetersPerSecond=rate.localSpeedMetersPerSecond;
   const rho=bridgeOrbit?.physicalRadiusMeters||a;
   distantSpeed=circle?Math.abs(rho*circle.omega):bridgeOrbit?speed:frame.velocity?Math.hypot(...frame.velocity)*LIGHT_SPEED/18:speed;
   // Compare the ferry and its stations in one heliocentric frame. Their
   // speeds include the parent planet's orbit as well as the station's.
   if(this.dockingMission&&!this.state.blackHole&&object.type==='habitat'&&Number.isFinite(distantSpeed)){
    rate=circularClockRate(rate,distantSpeed,true);
   }
   // v²/r is radial trajectory acceleration in the orbital chart. A crew
   // accelerometer instead measures the *nongravitational* support needed.
   radialAccelerationG=Number.isFinite(rate.coordinateAngularSpeed)?-rho*rate.coordinateAngularSpeed**2/FLIGHT_STANDARD_GRAVITY:-speed*speed/(rho*FLIGHT_STANDARD_GRAVITY);tangentialAccelerationG=0;
   if(!eccentric)accelerationG=Math.abs(radialAccelerationG);
   if(bridgeOrbit)requiredSupportG=bridgeOrbit.requiredSupportG??null;
   else if(circle?.freeOrbit){requiredSupportG=0;accelerationMode='free-fall';}
   else if(circle&&parent?.horizonMeters)requiredSupportG=compactTrackLoadG(parent,position,circle.speed);
   // No single Kerr connection describes a prescribed circle in a binary
   // chart; don't silently substitute a zero or a single-hole support force.
   else if(!bridgeClock&&!eccentric&&parent&&!parent.horizonMeters&&object.parentId===parent.id){
    // Work in the orbit's local chart; subtracting two galactic-scale
    // positions to measure an Earth parking orbit loses kilometres.
    const h=isParkingCraft(object)?Math.max(orbitClearance(this,object,object.parentId)*REFERENCE_RG_METERS,object.routeParkingHeightMeters||0):object.orbitMeters?(object.heightMeters||0):(object.height||0)*this.massScale*REFERENCE_RG_METERS;
    const r=Math.hypot(rho,h),mu=SOLAR_MU*parent.massSolar;
    // A Kepler circle about its own center is ballistic exactly, rather
    // than a subtraction of two nearly equal floating-point accelerations.
    if(h===0&&rho>0&&mu>0){requiredSupportG=0;accelerationMode='free-fall';}
    else if(r>0&&rho>0)requiredSupportG=Math.hypot(mu*rho/r**3-speed*speed/rho,mu*h/r**3)/FLIGHT_STANDARD_GRAVITY;
   }
   crewLoadG=requiredSupportG;
   if(accelerationMode!=='free-fall'&&Number.isFinite(crewLoadG))accelerationMode='support';
   if(!eccentric){orbitalAlpha=0;feltParallel=Number.isFinite(crewLoadG)?0:null;feltPerp=crewLoadG;pathParallel=0;pathPerp=Math.abs(radialAccelerationG);}
  }else if(t?.radiusTransfer&&sample&&Number.isFinite(sample.radialAcceleration)){
   radialAccelerationG=sample.radialAcceleration/FLIGHT_STANDARD_GRAVITY;tangentialAccelerationG=sample.tangentialAcceleration/FLIGHT_STANDARD_GRAVITY;
   accelerationG=Math.hypot(radialAccelerationG,tangentialAccelerationG);
   const parent=sources.find(src=>src.id===t.targetId);
   if(t.plan?.kerr)rate={...circularClockRate(rate,sample.speedMetersPerSecond,true),rateFactor:sample.coordinateClockRate,properRate:1/sample.coordinateClockRate};
   requiredSupportG=t.plan?.kerr?sample.requiredSupportG:parent?.horizonMeters?compactTrackLoadG(parent,position,sample.tangentialVelocity,sample):sample.requiredSupportG;
   crewLoadG=requiredSupportG;
   if(Number.isFinite(crewLoadG))accelerationMode=crewLoadG>0?'thrust':'coast';
   // Chart azimuth, per physical coordinate second. a_phi = r*alpha + 2*r_dot*omega.
   const vr=sample.chartVr??sample.radialVelocity,vt=sample.chartVphi??sample.tangentialVelocity;
   if(sample.radius>0)orbitalAlpha=(sample.tangentialAcceleration-2*vr*vt/sample.radius)/sample.radius;
   const vm=sample.speedMetersPerSecond,chartSpeed=Math.hypot(vr,vt);
   distantSpeed=chartSpeed;
   if(chartSpeed>0){pathParallel=(vr*radialAccelerationG+vt*tangentialAccelerationG)/chartSpeed;pathPerp=Math.abs(vr*tangentialAccelerationG-vt*radialAccelerationG)/chartSpeed;}
   // Kerr samples carry rest-frame force components; the weak-field sampler
   // carries the modeled Newtonian engine force including vertical support.
   if(vm>0&&(t.plan?.kerr||!parent?.horizonMeters)){
    const {radialVelocity:r,tangentialVelocity:v,radialThrust:R,tangentialThrust:V,normalThrust:N=0}=sample;
    feltParallel=(r*R+v*V)/(vm*FLIGHT_STANDARD_GRAVITY);
    feltPerp=Math.hypot((r*V-v*R)/vm,N)/FLIGHT_STANDARD_GRAVITY;
   }
  }else if(!bridgeClock&&!t&&!prescribedRadialClock&&(idleDrive||object.placement==='local'&&!object.referenceId&&(object.waypointHoldId||this.driveId!==object.id))&&(!dominant?.horizonMeters||!this.state.binary&&dominant.id==='primary')){
   // Prescribed stationary position, not an inertial coast with the engines
   // cut. An attached point in a moving body's frame is a different problem.
   const local=dominant?.horizonMeters?chartFixedLocalSpeed(dominant,position):0;
   distantSpeed=local===null?NaN:0;
   if(local===null){
    rate={...rate,rateFactor:NaN,properRate:NaN,lossRate:NaN,kinematicFactor:NaN,gravityFactor:NaN,unavailableStationaryClock:true};
    crewLoadG=requiredSupportG=speedMetersPerSecond=NaN;
   }else{
    rate={...circularClockRate(rate,local,true),stationaryChartClock:true};
    speedMetersPerSecond=Math.abs(local);accelerationG=0;
    crewLoadG=requiredSupportG=dominant?.horizonMeters?compactTrackLoadG(dominant,position,local):crewAccelerationG(position,sources,[0,0,0],object.id);
    if(Number.isFinite(crewLoadG))accelerationMode=crewLoadG>0?'support':'coast';
    if(local!==0&&Number.isFinite(crewLoadG)){feltParallel=0;feltPerp=crewLoadG;}
   }
  }else if(bridgeClock&&t){
   if(Number.isFinite(sample?.bridgeProperG)){
    crewLoadG=sample.bridgeProperG;accelerationMode=crewLoadG>0?'thrust':'coast';
   }
  }else if(bridgeClock&&!t&&this.bridgeParking?.[object.id]&&!bridgeOrbit){
   // An observer at rest in a static ultrastatic Ellis chart is geodesic.
   crewLoadG=0;accelerationMode='free-fall';
  }else if(!bridgeClock&&!orbiting&&f&&(t||this.driveId===object.id)&&!idleDrive){
   // The long flip-and-burn legs are prescribed SR worldlines in an
   // inertial chart. Their speed changes by alpha_parallel/gamma³ (and
   // direction by alpha_perp/gamma²), even though the engine still reads
   // one proper g. Gravity is accounted separately in the route clock.
   const v=f.velocity||[0,0,0],m=Math.hypot(...v),n=m?v.map(x=>x/m):thrustDirection;
   const gamma=Math.max(1,sample?.lorentzFactor||1/Math.sqrt(Math.max(Number.EPSILON,1-(speedMetersPerSecond/LIGHT_SPEED)**2)));
   // On a sampled straight leg the trajectory determines the impulse
   // direction; a cinematic flip of the hull does not turn the worldline.
   const thrustAxis=t?.straight&&m>0&&Number.isFinite(sample?.accelerationSign)?n.map(x=>x*sample.accelerationSign):thrustDirection;
   const parallel=clamp(dot(n,thrustAxis),-1,1),ac=thrustAxis.map((x,i)=>thrustG*((x-parallel*n[i])/gamma**2+parallel*n[i]/gamma**3));
   if(m>0){feltParallel=thrustG*parallel;feltPerp=thrustG*Math.sqrt(Math.max(0,1-parallel**2));pathParallel=feltParallel/gamma**3;pathPerp=feltPerp/gamma**2;}
   // Both the manual integrator and the straight playlist legs propagate an SR impulse.
   // Gravity affects the clock model, not the plotted velocity in this mode.
   accelerationG=Math.hypot(...ac);crewLoadG=thrustG;accelerationMode=thrustG>0?'thrust':'coast';
  }
  if(object.driveReturn&&!object.driveReturn.attitudeOnly&&object.driveReturn.elapsed<3){
   // Return interpolation is a display transition, not a force solution.
   crewLoadG=requiredSupportG=feltParallel=feltPerp=null;accelerationMode='unavailable';
  }
  const referenceDistanceMeters=dominant?Math.hypot(...position.map((v,i)=>v-dominant.positionMeters[i])):null,horizonRadiusMeters=dominant?.horizonMeters||0;
  const referenceName=dominant?(this.objectById.get(dominant.id)?.name||this.getFocusFrame(dominant.id)?.label||dominant.id):null;
  let returnG=0;
  if(!rate.freeFalling&&supportsObjectClock(object.type)&&dominant?.horizonMeters>0){
   const outer=this.flightSequences?.[object.id]?.nodes.reduce((max,n)=>n.targetId===dominant.id?Math.max(max,n.radiusMeters||0):max,0)||Math.sqrt(SOLAR_MU*dominant.massSolar/FLIGHT_STANDARD_GRAVITY);
   if(outer){const delta=position.map((v,i)=>v-dominant.positionMeters[i]),plane=this.configCache.primaryBasis;
    returnG=minimumReturnG(SOLAR_MU*dominant.massSolar,Math.hypot(dot(delta,plane[0]),dot(delta,plane[2])),outer);}
  }
  return {...rate,accelerationMode:Number.isFinite(crewLoadG)?accelerationMode:'unavailable',distantSpeedMetersPerSecond:distantSpeed??(t||bridgeClock?speedMetersPerSecond:speedMetersPerSecond/(rate.gravityFactor||1)),slewAlpha:t?t.slewAlpha:(orbiting&&this.sceneId==='nasa-shuttle'&&object.type==='shuttle'?edgeParkingYaw(this,object,true):null),orbitalAlpha,feltParallel,feltPerp,pathParallel,pathPerp,speedLorentzFactor:rate.radialMotionClock?rate.kinematicFactor:sample?.speedMetersPerSecond===speedMetersPerSecond?sample?.lorentzFactor:null,minimumReturnG:returnG,speedMetersPerSecond,accelerationG,radialAccelerationG,tangentialAccelerationG,crewLoadG,requiredSupportG,thrustG,ultrastaticBridge:bridgeClock,prescribedRadialClock:prescribedRadialClock&&!rate.freeFalling,model:rate.supportedLookout?'Constant-radius Kerr lookout carried by frame dragging':rate.freeFalling?'Equatorial Kerr free fall from local rest':bridgeClock?'Ellis ultrastatic throat · proper-thrust clock comparison':dominant?.horizonMeters?'Kerr local-frame lapse × local Lorentz factor · prescribed path':'Exterior gravitational comparison × proper-thrust rapidity · approximate',referenceId:dominant?.id||null,referenceName,referenceDistanceMeters,horizonRadiusMeters,horizonGapMeters:horizonRadiusMeters>0?referenceDistanceMeters-horizonRadiusMeters:null};
 }
 advanceCrewExposure(object,seconds,sample){
  if(!(seconds>0)||!object.clock)return;
  const t=this.transfer,load=this.clockRateForObject(object,this.clockSources(),sample).crewLoadG;
  accumulateCrewExposure(object.clock,seconds,t?.previousExposureG??load,load);
  if(t)t.previousExposureG=load;
  return load;
 }
 // Use the subject's center and the nearest outer horizon, independently of
 // camera zoom, engine state, clock eligibility and the dominant clock source.
 getHorizonProximity(id){
  const subject=this.frameById?.get(id);
  if(this.lastJanusView&&subject?.janusChart==='deep')return null;
  if(!subject||!['astronaut','iss','habitat','shuttle','enterprise'].includes(subject.type))return null;
  let nearest=null,gap=Infinity,range,offset;
  const consider=hole=>{
   if(!hole?.collapsed||hole.whiteHole||!(hole.horizonRadius>0)||!(hole.massSolar>0))return;
   const delta=subject.position.map((x,i)=>x-hole.position[i]),r=Math.hypot(...delta),d=Math.max(0,r-hole.horizonRadius);
   if(d<gap){nearest=hole;gap=d;range=r*REFERENCE_RG_METERS;offset=delta;}
  };
  if(this.state.blackHole){consider(this.getFocusFrame('primary'));if(this.state.binary)consider(this.getFocusFrame('secondary'));}
  for(const body of this.objectFrames)if(body.collapsed)consider(body);
  if(!nearest)return null;
  // These are display thresholds for the external field, not crew loads.
  const fieldG=SOLAR_MU*nearest.massSolar/(Math.max(1,range)**2*FLIGHT_STANDARD_GRAVITY);
  let noticeable=true;
  if(gap>0&&fieldG<.1){
   const source={id:nearest.id,positionMeters:[0,0,0],massSolar:nearest.massSolar,horizonMeters:nearest.horizonRadius*REFERENCE_RG_METERS,
    spinParameter:nearest.spinParameter,spinAxis:nearest.id==='secondary'?this.configCache.secondaryAxis:nearest.spinAxis||this.configCache.primaryAxis};
   noticeable=clockRate({positionMeters:offset.map(x=>x*REFERENCE_RG_METERS),sources:[source]}).gravityExcess>=.01;
  }
  const atWarpHelm=usesWarpHelm(this.objectById.get(id))&&this.driveId===id&&this.navigationModes?.[id]==='manual';
  if(!noticeable&&!atWarpHelm)return null;
  return {id:nearest.id,name:nearest.name||nearest.label||'Black hole',gapMeters:gap*REFERENCE_RG_METERS,noticeable};
 }
 getHabitatSpin(id){
  const object=this.objectById?.get(id);
  return object?.type==='habitat'?habitatSpin(this.objectRadius(object)*REFERENCE_RG_METERS*HABITAT_FLOOR_UNITS/HABITAT_FLOOR_METERS):null;
 }
 getObjectClock(id){
  const object=this.objectById?.get(id)||this.objects.find(o=>o.id===id);if(!object||!hasOnboardClock(object.type)||!this.objects.includes(object))return null;
  return objectClockReading(object.clock,this.clockRateForObject(object),{id:object.id,type:object.type,name:object.name||OBJECT_TYPES.find(t=>t.id===hullType(object))?.label||object.type,properSecondsPerWallSecond:1});
 }
 getTravelTargets(options){if(!this.state.bridge&&isJanusPod(this.objectById?.get(options?.craftId)))return janusTargets(this,options.craftId);return this.state.bridge?bridgeTravelTargets(this,options):travelTargets(this,options);}
 getNavigationWaypoints(craftId){return this.state.bridge?bridgeTravelTargets(this,{craftId:craftId||this.bridgeObjectId,includeHosts:true}):[];}
 getBridgeParkingOrbit(craftId){return bridgeParkingOrbit(this,craftId||this.focusId||this.bridgeObjectId);}
 previewTravel(targetId,options){return this.state.bridge?previewBridgeRoute(this,targetId,options):previewRoute(this,targetId,options);}
 startTravel(targetId,options={}){const podId=options.craftId||this.driveId||this.selectedId;if(!this.state.bridge&&isJanusPod(this.objectById?.get(podId)))return startJanusGo(this,podId,targetId);const janus=this.janusRoutes?.[options.craftId||this.driveId||this.selectedId];if(janus?.stage&&janus.stage!=='orbit')return {error:'Wait for the local exchange to settle.'};if(janus)janus.auto=false;if(this.dockingMission)return {error:'Finish docking or leave guidance first.'};this.travelPreview=null;
  // Public Go must acquire the tangent before the line launcher takes over.
  const id=options.craftId||this.selectedId||this.focusId,craft=this.objects.find(o=>o.id===id);
  const bridgeDeparture=this.state.bridge&&this.state.bridgeSurfaces&&(craft?.type==='shuttle'||isJanusPod(craft))&&this.getBridgeParkingOrbit(craft.id)?.targetId;
  const rest=craft?.waypointHoldId&&(!this.driveId||craft.flight?.speed===0)?craft.waypointHoldId:null,departure=bridgeDeparture||rest||(isParkingCraft(craft||{})&&(!this.driveId||craft.flight?.orbitHold)?craft.parentId:null);
  if((!this.state.bridge||bridgeDeparture)&&!options.sequenceManaged&&!options.fromSequence&&((departure&&departure!==targetId)||(!departure&&Number.isFinite(options.heading)&&this.getFocusFrame(targetId)?.type==='waypoint'))){
   const checked=this.previewTravel(targetId,options);if(checked.error)return checked;
   this.navigationModes??={};this.navigationModes[id]='auto';
   const q=this.setFlightSequence(id,[...(departure?[{targetId:departure,kind:rest?'waypoint':'orbit',...(bridgeDeparture?{extraLaps:0}:{})}]:[]),{targetId,kind:checked.waypoint?'waypoint':'orbit',warpFactor:options.warpFactor??1,...(checked.waypoint&&Number.isFinite(options.heading)?{heading:options.heading}:{})}],{loop:false,active:false});
   if(!q||!this.startFlightSequence(id))return false;this.state.paused=false;return true;
  }
  const result=this.state.bridge?beginBridgeRoute(this,targetId,options):beginRoute(this,targetId,options);if(result&&!result.error&&!options.fromSequence&&!options.sequenceManaged)stopFlightSequence(this,options.craftId||this.transfer?.craftId);return result;}
 getFlightSequence(craftId){return (!this.state.bridge&&janusSequence(this,craftId))||flightSequenceState(this,craftId);}
 setFlightSequence(craftId,nodes,options){
  if(!this.state.bridge&&isJanusPod(this.objectById?.get(craftId)))return setJanusSequence(this,craftId,nodes,options);
  if(this.dockingMission?.craftId===craftId&&options?.flyNow){
   if(nodes?.length!==1)return false;const q=setFlightSequence(this,craftId,nodes,{loop:false,index:0,active:true});if(q&&!q.error)this.state.paused=false;return q;
  }
  if(!options?.flyNow)return setFlightSequence(this,craftId,nodes,options);
  if(nodes?.length!==1)return false;
  const moving=this.transfer?.active&&this.transfer.craftId===craftId;
  const q=setFlightSequence(this,craftId,nodes,{loop:false,index:0,active:false});
  if(!q||q.error)return q;
  if(moving)this.cancelTravel(); // Preserve the current position and velocity for the recovery approach.
  const started=startFlightSequence(this,craftId,{rejoin:!!moving||this.driveId===craftId});
  if(!started)return {error:this.flightSequences[craftId]?.error||'Unable to reach this destination.'};
  this.state.paused=false;return this.getFlightSequence(craftId);
 }
 startFlightSequence(craftId,options){if(!this.state.bridge&&isJanusPod(this.objectById?.get(craftId)))return setJanusAuto(this,craftId,true);return startFlightSequence(this,craftId,options);}
 stopFlightSequence(craftId){if(!this.state.bridge&&isJanusPod(this.objectById?.get(craftId)))return setJanusAuto(this,craftId,false);return stopFlightSequence(this,craftId);}
 setTravelPreview(preview){this.travelPreview=preview&&!preview.error?preview:null;return true;}
 cancelTravel(){return cancelRoute(this);}
 getTravelState(){return routeState(this);}
 getDockingState(id){return dockStatus(this,id);}
 startDocking(id,stationId,port='south',options){return startDock(this,id,stationId,port,options);}
 undock(id){return releaseDock(this,id);}
 cancelDocking(id){return cancelDock(this,id);}
 advanceTravel(dt){return this.transfer?.bridgeRoute?advanceBridgeAutopilot(this,dt):advanceRoute(this,dt);}
 advanceClocks(properSeconds,sceneSeconds=null,driveStep=null,anchor=null){
  if(!this.clockActors?.length||!(properSeconds>0))return;
  this.fillHoles();this.fillObjects();const sources=this.clockSources(true);
  if(this.hasHabitat)this.habitatClockRevision=(this.habitatClockRevision||0)+1;
  // Integrate the pilot/infaller first; other clocks sample their own rate
  // against that same distant reference interval. A frozen chart is not a
  // stopped clock. Secondary rates use the scene's displayed positions.
  const observers=anchor?[anchor.subject,...this.clockActors.filter(o=>o!==anchor.subject)]:this.clockActors;
  for(const object of observers){
   if(this.transfer?.craftId===object.id||this.transferClockObjectId===object.id)continue;
   const flight=this.driveId===object.id?object.flight:null,thrust=flight&&!usesWarpHelm(object)?(flight.brakeSpeed?clamp(flight.thrust||0,0,isJanusPod(object)?JANUS_THRUST_MAX_G:SHUTTLE_THRUST_MAX_G):impulseThrustSetting(flight.thrust,isJanusPod(object)?JANUS_THRUST_MAX_G:SHUTTLE_THRUST_MAX_G))*FLIGHT_STANDARD_GRAVITY:0;
   const acceleration=thrust>0?flight.basis[2].map(v=>v*thrust):[0,0,0];
   const rate=this.clockRateForObject(object,sources);
   if(anchor&&object!==anchor.subject){
    const before=object.clock.properSeconds;
    if(!rate.unavailableStationaryClock&&!rate.approachHeld)
     tickAtClockRate(object.clock,elapsedAtInfinity(anchor)*rate.properRate,rate);
    if(object.type==='habitat')paceHabitatWheel(object,before,Math.min(.1,properSeconds)*this.effectivePlaybackSpeed(),this.getHabitatSpin(object.id));
    continue;
   }
   if(rate.protectedClock){
    // The fictional protected cabin ages with the transfer/Drive SI clock.
    // An unattended parking orbit uses the physical orbital chart; isolated
    // demonstrations and the ultrastatic bridge use the scene clock.
    const parking=object.placement==='orbit'&&!this.state.bridge&&
     !(object.id===this.warpObjectId&&this.state.warp&&this.state.warpScenario!=='orbit');
    const seconds=object.id===driveStep?.id?driveStep.localSeconds:
     sceneSeconds==null?properSeconds:sceneSeconds*(parking?18*REFERENCE_RG_METERS/LIGHT_SPEED:1);
    tickAtClockRate(object.clock,seconds,rate);
    continue;
   }
   if(rate.unavailableStationaryClock)continue;
   if(flight&&!flight.orbitHold&&object.id===driveStep?.id){
    if(!(driveStep.localSeconds>0))continue;
    if(rate.stationaryChartClock)tickAtClockRate(object.clock,driveStep.localSeconds/rate.kinematicFactor,rate);
    else tickDriveClock(object.clock,driveStep,rate);
    const v=flight.velocity||[0,0,0],m=Math.hypot(...v),eta=Math.atanh(Math.min(1-Number.EPSILON,m/LIGHT_SPEED));
    object.clock.rapidityVector=m?v.map(x=>eta*x/m):[0,0,0];continue;
   }
   if(rate.freeFalling){
    // Integrate the geodesic, not elapsed playback time. Taking differences of
    // its matching endpoints makes cutoff, restore, and frame cadence agree.
    const size=this.objectRadius(object),now=this.infallState(object,size).freefall;
    const sceneStep=sceneSeconds??properSeconds*this.effectivePlaybackSpeed()*this.simulationTimeScale();
    if(sceneStep>0){const previous=this.infallState(object,size,this.time-sceneStep).freefall;tickFreefallInterval(object.clock,previous,now);}
   }else if(rate.supportedLookout&&sceneSeconds!=null){
    tickAtClockRate(object.clock,sceneSeconds*DESCENT_SECONDS_PER_SCENE_SECOND*rate.properRate,rate);
   }else if(rate.radialMotionClock&&object.motion==='infall'&&sceneSeconds!=null){
    const T=DESCENT_SECONDS_PER_SCENE_SECOND,primary=sources.find(s=>s.id==='primary'),begin=this.time-sceneSeconds,size=this.objectRadius(object);
    const stop=this.sceneId==='radiant-descent'&&object.type==='astronaut'?(object.motionEpoch||0)+BLUE_FIRE_ARRIVAL:Infinity;
    const span=Math.max(0,Math.min(this.time,stop)-begin);
    if(span>0){
     // Refine the last few milliseconds, where the Kerr lapse changes rapidly.
     const finish=begin+span,knee=stop-.04;
     const cuts=begin<knee&&knee<finish?[begin,knee,finish]:[begin,finish];
     for(let k=1;k<cuts.length;k++){
      const from=cuts[k-1],length=cuts[k]-from,n=Math.max(1,Math.ceil(length/(from>=knee?.00005:.005))),h=length/n;
      for(let i=0;i<n;i++){
       const path=this.infallState(object,size,from+(i+.5)*h),m=this.radialClockSample(object,primary,path);
       const pos=add(primary.positionMeters,transform(this.configCache.primaryBasis,[Math.cos(object.phase)*path.radius,path.height,Math.sin(object.phase)*path.radius].map(v=>v*REFERENCE_RG_METERS)));
       const gravity=clockRate({id:object.id,positionMeters:pos,sources});
       tickAtClockRate(object.clock,h*T,{...gravity,...m,rateFactor:gravity.gravityFactor*m.kinematicFactor});
      }
     }
    }
   }else if(rate.bridgeObserverClock&&sceneSeconds!=null)tickAtClockRate(object.clock,sceneSeconds,rate);
   else if(rate.approachHeld)continue;
   else if(sceneSeconds!=null){
    // Compare passive subjects over one chart-time interval, including a
    // supported stationary observer beside an orbiting clock. No world time
    // elapses during a frozen frame, even if the presentation clock runs.
    const seconds=sceneSeconds*(this.state.bridge?1:DESCENT_SECONDS_PER_SCENE_SECOND);
    tickAtClockRate(object.clock,seconds*rate.properRate,rate);
   }else if(rate.orbitalClock||rate.radialMotionClock)tickAtClockRate(object.clock,properSeconds,rate);else{advanceObjectClock(object.clock,properSeconds,rate,acceleration);accumulateCrewExposure(object.clock,properSeconds,rate.crewLoadG);}
  }
 }
 getStellarInfo(id){const obj=this.objects.find(o=>o.id===id&&o.type==='star');return obj?stellarInfo(obj,this.time):null;}
 updateStellar(id,patch={}){const obj=this.objects.find(o=>o.id===id&&o.type==='star');if(!obj)return false;const phases=this.objects.filter(o=>o.parentId===id).map(o=>[o,this.currentPhase(o)]),result=this.updateObject(id,stellarPatch(obj,patch));for(const [child,phase]of phases){child.phase=phase;child.epoch=this.time;if(child.orbitMeters){const mu=1.32712440018e20*this.orbitMassSolar(child);if(mu>0)child.orbitalPeriodSeconds=TAU*Math.sqrt(child.orbitMeters**3/mu);}}this.refreshConfiguration();this.fillObjects();this.updateCameraFrame();return result;}
 // Accept impulse queries from older controls; a pod has no selectable drive.
 setPodPropulsion(id,mode){
  const pod=this.objectById.get(id);
  if(mode!=='impulse'||!isJanusPod(pod)||this.driveId!==id||!pod.flight||this.navigationModes?.[id]!=='manual'||this.transfer?.active||this.dockingMission)return false;
  return this.getFlightState();
 }
 setFlightMode(mode,{fitCamera=true}={}){
  const obj=this.objects.find(o=>o.id===this.driveId),f=obj?.flight;if(obj?.type!=='enterprise'||!f||!['warp','impulse'].includes(mode)||mode==='impulse'&&!isJanusPod(obj))return false;
  if(isJanusPod(obj))return mode==='impulse'?this.getFlightState():false;
  if(f.mode!=='warp'){f.speed=speedForWarp(f.warpSetting??0);f.thrust=0;f.mode='warp';f.brakeSpeed=false;this.setFlightInput({});}
  this.state.warp=true;this.warpObjectId=obj.id;this.state.warpFactor=warpForSpeed(f.speed);
  for(const body of this.objects)body.warpEnabled=body.id===obj.id;
  this.state.warpScenario=obj.placement==='orbit'&&obj.parentId!=='space'?'orbit':'isolated';
  this.refreshConfiguration();this.fillObjects();
  // A guided handoff selects its route sample immediately after this call.
  // The initialization's temporary zero throttle is never a camera target.
  if(fitCamera){if(this.focusId===obj.id)this.resumeWarpCameraFit();this.updateCameraFrame();}return this.getFlightState();
 }
 helmInDockingManeuver(){return !!this.dockingMission&&this.dockingMission.craftId===this.driveId;}
 setFlightPower(value){if(this.helmInDockingManeuver()||this.transfer?.active)return false;this.cancelTravel();const obj=this.objects.find(o=>o.id===this.driveId);if(!obj?.flight)return false;this.noteCameraInteraction();if(Number(value)>0)this.releaseOrbitHold(obj);const f=obj.flight,warp=usesWarpHelm(obj);if(warp){f.speed=speedForWarp(clamp(Number(value)||0,0,sceneCruiseWarp(this.sceneId)??9.9999));f.warpSetting=warpForSpeed(f.speed);if(obj.id===this.warpObjectId)this.state.warpFactor=f.warpSetting;if(this.focusId===obj.id)this.resumeWarpCameraFit();}else f.thrust=impulseThrustSetting(value,isJanusPod(obj)?JANUS_THRUST_MAX_G:obj.type==='enterprise'?ENTERPRISE_THRUST_MAX_G:SHUTTLE_THRUST_MAX_G);f.brakeSpeed=false;return this.getFlightState();}
 setFlightHeading(degrees){if(this.helmInDockingManeuver()||this.transfer?.active)return false;this.cancelTravel();const f=this.objects.find(o=>o.id===this.driveId)?.flight;if(!f||!Number.isFinite(Number(degrees)))return false;setPlanarHeading(f,-Number(degrees)*Math.PI/180);return this.getFlightState();}
 nudgeFlightTurn(direction){if(this.helmInDockingManeuver())return false;this.cancelTravel();const f=this.objects.find(o=>o.id===this.driveId)?.flight;if(!f)return false;return setPlanarHeading(f,(f.headingTarget??f.headingAngle??0)-Math.sign(Number(direction)||0)*Math.PI/36);}
 setFlightInput(input={}){if((this.transfer?.active||this.dockingMission)&&(input.speed||input.curvature||input.torsion))return false;if(input.speed||input.curvature||input.torsion){this.cancelTravel();this.noteCameraInteraction();}this.flightInput={speed:clamp(Number(input.speed)||0,-1,1),curvature:-clamp(Number(input.curvature)||0,-1,1),torsion:clamp(Number(input.torsion)||0,-1,1)};return this.getFlightState();}
 getFlightState(){
  const obj=this.objects.find(o=>o.id===this.driveId),f=obj?.flight;if(!obj||!f)return {active:false,id:null};
  const warp=usesWarpHelm(obj),enterprise=warp,maxThrustG=isJanusPod(obj)?JANUS_THRUST_MAX_G:enterprise?ENTERPRISE_THRUST_MAX_G:SHUTTLE_THRUST_MAX_G,relativity=warp?null:shuttleRelativity(f,{maxThrustG}),velocity=warp?((f.orbitHold||this.transfer?.craftId===obj.id)&&f.velocity?[...f.velocity]:warpVelocity(f)):relativity.velocity,speed=warp?f.speed:relativity.speed,warpFactor=warp&&!f.orbitHold?warpForSpeed(speed):0,maxSpeed=warp?speedForWarp(sceneCruiseWarp(this.sceneId)??9.9999):LIGHT_SPEED,rates=flightControlRates(f,{warp,lengthMeters:OBJECT_DIMENSIONS[hullType(obj)].lengthMeters}),thrustSetting=warp?0:f.brakeSpeed?clamp(f.thrust||0,0,maxThrustG):impulseThrustSetting(f.thrust,maxThrustG),requested=this.flightInput?.speed||(f.brakeSpeed?-1:0),stopped=this.state.paused||this.state.speed===0;
  const throttle=warp?(stopped||speed<=0&&requested<0||speed>=maxSpeed&&requested>0?0:requested):(stopped?0:thrustSetting/maxThrustG),accelerationMetersPerSecondSquared=warp?throttle*rates.speedRate:stopped?0:relativity.coordinateAcceleration;
  const clock=objectClockReading(obj.clock),coordinateTimeSeconds=clock.coordinateSeconds,timeLagSeconds=clock.lagSeconds,properTimeSeconds=clock.properSeconds,properAcceleration=warp?null:stopped?0:relativity.properAcceleration;
  const docking=this.dockingMission?.craftId===obj.id?this.dockingMission.sample:null;
  return {active:true,id:obj.id,type:obj.type,navigationMode:this.navigationModes?.[obj.id]||'auto',guided:!!(this.transfer?.active&&this.transfer.craftId===obj.id),flightMode:warp?'warp':'impulse',canWarp:enterprise,maxThrustG,coordinateTimeSeconds,properTimeSeconds,timeLagSeconds,properAcceleration,coordinateAcceleration:accelerationMetersPerSecondSquared,lorentzFactor:warp?null:relativity.lorentzFactor,beta:warp?null:relativity.beta,clockModel:warp?'Protected warp model: onboard and distant elapsed time agree':'Since creation · approximate gravity + local SR',speed:speed,curvature:f.curvature,torsion:f.torsion,speedMetersPerSecond:speed,velocity,velocityMetersPerSecond:[...velocity],curvaturePerMeter:f.curvature,torsionPerMeter:f.torsion,warpFactor,...(warp?{localCruiseMetersPerSecond:warpFactor>0?warpCruiseSplit(speed).local:0,warpTransportMetersPerSecond:warpFactor>0?warpCruiseSplit(speed).shift:0}:{}),thrustSetting,thrustSettingG:thrustSetting,standardGravityMetersPerSecondSquared:FLIGHT_STANDARD_GRAVITY,steeringInput:stopped?0:f.visualJet||0,holdingOrbit:!!f.orbitHold,headingDegrees:-Math.atan2(Math.sin(f.headingAngle||0),Math.cos(f.headingAngle||0))*180/Math.PI,headingTargetDegrees:-Math.atan2(Math.sin(f.headingTarget||0),Math.cos(f.headingTarget||0))*180/Math.PI,travelDirection:warp?(f.travelDirection||1):1,bridgeNavigation:!!this.state.bridge,warpRatePerSecond:throttle*rates.warpRate,curvatureRatePerMeterSecond:stopped?0:(this.flightInput?.curvature||0)*rates.curvatureRate,torsionRatePerMeterSecond:stopped?0:(this.flightInput?.torsion||0)*rates.torsionRate,turnRateRadiansPerSecond:f.angularVelocity||0,twistRateRadiansPerSecond:speed*f.torsion,throttle,accelerationMetersPerSecondSquared,accelerationVectorMetersPerSecondSquared:warp?f.basis[2].map(v=>v*accelerationMetersPerSecondSquared):stopped?[0,0,0]:[...relativity.coordinateAccelerationVector],speedFraction:Math.min(1,speed/maxSpeed),basis:f.basis.map(v=>[...v]),position:[...f.position],travelCompression:f.travelCompression||1,...(docking?{guided:true,throttle:docking.mainThrustG,thrustSettingG:docking.mainThrustG,thrustSetting:docking.mainThrustG,steeringInput:0,properAcceleration:Math.hypot(...docking.properAcceleration),accelerationMetersPerSecondSquared:Math.hypot(...docking.acceleration),accelerationVectorMetersPerSecondSquared:[...docking.acceleration]}:{})};
 }
 brakeFlight(axis='speed'){if(this.helmInDockingManeuver()||this.transfer?.active)return false;this.cancelTravel();const obj=this.objects.find(o=>o.id===this.driveId),f=obj?.flight;if(!f)return false;if(axis==='turn')f.brakeTurn=true;else{f.brakeSpeed=true;f.brakeInitialSpeed=usesWarpHelm(obj)?f.speed:Math.max(0,f.thrust||0);}return true;}
 reverseFlight(){if(this.transfer?.active)return false;const o=this.objects.find(o=>o.id===this.driveId);if(!o?.flight||!usesWarpHelm(o)||!this.state.bridge)return false;o.flight.travelDirection=-(o.flight.travelDirection||1);return true;}
 resetFlight(){if(this.helmInDockingManeuver()||this.transfer?.active)return false;const obj=this.objects.find(o=>o.id===this.driveId);if(!obj?.flight)return false;if(usesWarpHelm(obj))obj.flight.speed=0;else{obj.flight.thrust=0;obj.flight.brakeSpeed=false;}obj.flight.curvature=0;obj.flight.torsion=0;obj.flight.visualJet=0;obj.flight.angularVelocity=0;obj.flight.headingTarget=obj.flight.headingAngle||0;if(obj.id===this.warpObjectId||obj.id===this.bridgeObjectId)this.state.warpFactor=0;if(obj.type==='enterprise'&&this.focusId===obj.id)this.resumeWarpCameraFit();this.setFlightInput({});return this.getFlightState();}
 releaseOrbitHold(obj){
  if(!obj?.flight?.orbitHold)return false;this.fillObjects();const frame=this.frameById.get(obj.id),f=obj.flight;f.orbitHold=false;if(this.state.bridge){delete this.bridgeParking?.[obj.id];return true;}if(frame){f.position=frame.position.map(v=>v*REFERENCE_RG_METERS);obj.drivePosition=[...frame.position];if(!usesWarpHelm(obj)){f.velocity=(frame.velocity||[0,0,0]).map(v=>v*LIGHT_SPEED/18);const speed=Math.hypot(...f.velocity);if(speed>=LIGHT_SPEED)f.velocity=f.velocity.map(v=>v/speed*LIGHT_SPEED*(1-8*Number.EPSILON));f.speed=Math.hypot(...f.velocity);}}return true;
 }
 // Navigation mode is independent of camera mode. Changing authority never
 // respawns the craft or restarts either lifetime clock.
 startGateTransit(craftId,entryGateId,exitGateId){return startGateTransit(this,craftId,entryGateId,exitGateId);}
 gateOpenFor(id){return gateOpening(this,id);}
 gatePeerFor(id){const pair=activeGate(this,id)?.passage;return !pair?null:pair.entryGateId===id?pair.exitGateId:pair.entryGateId;}
 getJanusBridge(craftId){return this.state.bridge?null:janusBridgeState(this,craftId);}
 getJanusExchangeVisual(craftId){return janusExchangeOptics(this,craftId);}
 startJanusExchange(craftId,target){return startJanusExchange(this,craftId,target);}
 setJanusAuto(craftId,enabled){return setJanusAuto(this,craftId,enabled);}
 setJanusLoop(craftId,enabled){return setJanusLoop(this,craftId,enabled);}
 setJanusItinerary(craftId,stops,loop=true){return setJanusItinerary(this,craftId,stops,loop);}
 getNavigationState(craftId){
  const eligible=id=>this.objects.find(o=>o.id===id&&isDriveCraft(o)),obj=craftId!==undefined?eligible(craftId):eligible(this.selectedId)||eligible(this.focusId)||eligible(this.driveId);
  if(!obj)return {active:false,craftId:null,mode:'auto',guided:false,holdingOrbit:false};
  const flight=this.driveId===obj.id?obj.flight:null,guided=!!(this.transfer?.active&&this.transfer.craftId===obj.id||this.dockingMission?.craftId===obj.id),mode=this.navigationModes?.[obj.id]==='manual'&&this.driveId===obj.id?'manual':'auto';
  return {active:true,craftId:obj.id,id:obj.id,type:obj.type,mode,guided,coasting:!!flight&&!guided&&mode==='auto',holdingOrbit:!flight&&obj.placement==='orbit'||!!flight?.orbitHold,waypoint:!!obj.waypointHoldId||!!this.bridgeParking?.[obj.id],sequenceActive:!!this.flightSequences?.[obj.id]?.active};
 }
 // Take the snapshot before releasing guidance. Displayed arc playback is
 // time-compressed, and the hull can point backwards during a retroburn.
 manualHandoff(obj,frame){
  const local=this.janusRoutes?.[obj.id];
  if(local?.berth){
   const velocity=local.localVelocity?.slice()||[0,0,0];
   return {position:mul(frame.janusLocalPosition||frame.position,REFERENCE_RG_METERS),basis:orthonormalFrame(frame.frame),velocity,speed:Math.hypot(...velocity)};
  }
  const f=this.driveId===obj.id&&obj.flight,trip=this.transfer?.active&&this.transfer.craftId===obj.id;
  const bridge=this.getBridgeParkingOrbit(obj.id),arc=this.flightSequences?.[obj.id]?.orbitWait;
  const guided=f&&(trip||!f.orbitHold);
  if(guided)return {position:[...f.position],basis:f.basis.map(v=>[...v]),speed:f.speed,
   velocity:usesWarpHelm(obj)&&!trip?warpVelocity(f):[...f.velocity]};
  const basis=orthonormalFrame(frame.frame);
  if(this.state.bridge&&this.sceneId==='nearby-wormhole-loop'&&obj.id===this.bridgeObjectId){
   const speed=this.state.bridgeTravel?this.bridgeTravelerPath().properSpeed*REFERENCE_RG_METERS:0;
   return {position:mul(frame.position,REFERENCE_RG_METERS),basis,velocity:mul(basis[2],speed),speed};
  }
  const park=bridge||isParkingCraft(obj)&&!obj.waypointHoldId;
  const atRest=obj.waypointHoldId||this.bridgeParking?.[obj.id]&&!bridge;
  const velocity=(frame.velocity||[0,0,0]).map(v=>v*LIGHT_SPEED/18);
  const enterprise=usesWarpHelm(obj),warp=!atRest&&enterprise&&this.state.warp&&this.warpObjectId===obj.id?this.state.warpFactor:0;
  const orbitSpeed=park?(bridge?.circularSpeedMetersPerSecond??arc?.speedMetersPerSecond??this.getOrbitEditInfo(obj.id)?.speedMetersPerSecond):undefined;
  const speed=atRest?0:Math.min(enterprise?Infinity:LIGHT_SPEED*(1-8*Number.EPSILON),enterprise&&this.state.warp&&this.warpObjectId===obj.id&&(warp>0||warpStudyId(this.sceneId)==='warp-orbit')?speedForWarp(warp):orbitSpeed??Math.hypot(...velocity));
  const parent=park&&!bridge?this.getFocusFrame(obj.parentId):null;
  const radius=park&&(bridge||parent)?frame.position.map((v,i)=>v-(bridge?.center||parent.position)[i]):null;
  const tangent=radius?cross(bridge?.basis[1]||this.configCache.primaryBasis[1],radius):null;
  const forward=park&&tangent&&Math.hypot(...tangent)>0?unit(tangent):Math.hypot(...velocity)>0?unit(velocity):basis[2];
  return {position:frame.position.map(v=>v*REFERENCE_RG_METERS),basis,velocity:mul(forward,speed),speed};
 }
 setNavigationMode(craftId,mode){
  if(this.dockingMission?.craftId===craftId)return false;
  if(this.dockingCoastId===craftId&&mode==='auto')this.dockingCoastId=null;
  if(!['manual','auto'].includes(mode))return false;
  const obj=this.objects.find(o=>o.id===craftId&&isDriveCraft(o));if(!obj)return false;
  this.navigationModes??={};const previous=this.navigationModes[craftId]||'auto';
  if(previous===mode&&!(mode==='manual'&&this.driveId!==craftId)){
   if(mode==='manual'&&this.sceneId==='shuttle-space'&&(this.focusId!==craftId||this.focusMode!=='chase'))this.focusTarget(craftId,'chase',false,true);
   return this.getNavigationState(craftId);
  }
  this.fillHoles();this.fillObjects();const frame=this.getFocusFrame(craftId);if(!frame)return false;
  const handoff=mode==='manual'?this.manualHandoff(obj,frame):null;
  if(this.parkedCamera?.craftId===craftId)releaseRouteCamera(this);
  if(mode==='manual'){
   // Only one hull can own the chart's transfer controls. Taking another
   // helm keeps the previous route editable at its current item.
   for(const q of Object.values(this.flightSequences||{})){
    if(q.craftId!==craftId&&q.active&&!q.holding&&q.craftId!==this.dockingMission?.craftId)stopFlightSequence(this,q.craftId);
   }
   if(this.transfer?.active&&this.transfer.craftId!==craftId)this.cancelTravel();
   if(this.driveId&&this.driveId!==craftId&&this.driveId!==this.dockingMission?.craftId){
    this.navigationModes[this.driveId]='auto';this.setFreeDrive(this.driveId,false);
   }
  }
  if(mode==='manual'){handJanusToPilot(this,craftId);suspendForDrive(this,obj);}
  if(this.transfer?.active&&this.transfer.craftId===craftId)this.cancelTravel();
  if(this.transferClockObjectId===craftId)this.transferClockObjectId=null;
  if(this.autopilot?.craftId===craftId||this.autopilot?.vehicleId===craftId||this.bridgeObjectId===craftId){if(this.autopilot)this.autopilot.enabled=false;}
  let f=this.driveId===craftId&&obj.flight?obj.flight:null;
  if(!f&&mode==='manual'){
   const {basis,speed,velocity,position}=handoff;
   f=obj.flight={position,basis,speed,velocity,curvature:0,torsion:0,angularVelocity:0,headingAngle:0,headingTarget:0,thrust:0,mode:usesWarpHelm(obj)?'warp':'impulse',warpSetting:0,orbitHold:false,travelCompression:1,escapeBlend:0};
   const parent=this.getFocusFrame(obj.parentId),anchor=parent?.position||frame.position;f.escapeAnchor=anchor.map(v=>v*REFERENCE_RG_METERS);f.escapeRadiusMeters=Math.max(Math.hypot(...frame.position.map((v,i)=>v-anchor[i]))*REFERENCE_RG_METERS,(parent?.physicalRadius||parent?.radius||0)*REFERENCE_RG_METERS*8,this.objectRadius(obj)*REFERENCE_RG_METERS*200);
   resetFlightClocks(f);if(obj.clock){f.coordinateTimeSeconds=obj.clock.coordinateSeconds;f.timeLagSeconds=obj.clock.lagSeconds;if(!usesWarpHelm(obj)&&speed>0){const eta=Math.atanh(Math.min(1-8*Number.EPSILON,speed/LIGHT_SPEED));obj.clock.rapidityVector=velocity.map(v=>v/Math.max(1e-30,speed)*eta);}}
  }
  if(handoff){
   Object.assign(f,handoff,{orbitHold:false,thrust:0,travelDirection:1});
   if(usesWarpHelm(obj)){
    const T=handoff.speed>0?unit(handoff.velocity):handoff.basis[2];
    // Preserve velocity even if the hull was mid-turn; steering then rotates
    // the direction of travel and the attitude by the same amount.
    f.coastDirection=handoff.basis.map(axis=>dot(axis,T));
   }
   if(this.state.bridge)delete this.bridgeParking?.[craftId];
  }
  if(this.driveId&&this.driveId!==craftId)this.navigationModes[this.driveId]='auto';
  this.navigationModes[craftId]=mode;this.flightInput={speed:0,curvature:0,torsion:0};
  if(f){
   // Auto waits inertially for a destination; it does not continue an old
   // acceleration or unfinished steering command in the background.
   f.visualJet=0;f.jetStart=f.headingAngle||0;f.headingTarget=f.headingAngle||0;f.angularVelocity=0;f.curvature=0;f.torsion=0;f.brakeTurn=false;f.brakeSpeed=false;f.travelCompression=1;
   if(mode==='auto'&&!usesWarpHelm(obj))f.thrust=0;
   this.driveId=craftId;obj.drivePosition=f.position.map(v=>v/REFERENCE_RG_METERS);obj.driveBasis=f.basis.map(v=>[...v]);delete obj.driveReturn;
   if(isJanusPod(obj)){f.mode='impulse';if(this.warpObjectId===craftId){this.warpObjectId=null;this.state.warp=false;this.state.warpFactor=0;obj.warpEnabled=false;this.refreshConfiguration();}}
   if(usesWarpHelm(obj)){
    f.mode='warp';f.warpSetting=f.orbitHold?0:warpForSpeed(f.speed);this.state.warp=true;this.state.warpFactor=f.warpSetting;this.warpObjectId=craftId;this.state.warpScenario=obj.placement==='orbit'&&obj.parentId!=='space'?'orbit':'isolated';for(const body of this.objects)body.warpEnabled=body.id===craftId;this.refreshConfiguration();
   }
  }
  // A hand-steered heading at a stationary marker is still the same stop.
  // Returning authority at rest must not start coasting or revive isolated warp.
  if(mode==='auto'&&obj.waypointHoldId&&f&&f.speed===0){
   obj.waypointHoldBasis=f.basis.map(v=>[...v]);[obj.x,obj.y,obj.z]=f.position;
   delete obj.drivePosition;delete obj.driveReturn;delete obj.driveRestore;this.driveId=null;
   if(usesWarpHelm(obj)){const shield=this.state.blackHole||this.objectFrames.some(body=>body.collapsed);obj.warpEnabled=this.state.warp=shield;this.state.warpFactor=0;this.warpObjectId=shield?obj.id:null;this.state.warpScenario=shield&&warpStudyId(this.sceneId)==='warp-excursion'?'excursion':'orbit';this.refreshConfiguration();}
   this.lastGeometryTime=null;
  }
  this.lastFlightError='';this.fillObjects();
  if(mode==='auto'&&this.state.bridge&&this.sceneId==='nearby-wormhole-loop'&&this.bridgeObjectId===craftId){
   this.setFreeDrive(craftId,false);this.state.warp=false;this.warpObjectId=null;this.state.warpFactor=0;obj.warpEnabled=false;this.refreshConfiguration();this.lastGeometryTime=null;this.fillObjects();
  }else if(mode==='auto'&&this.dockingMission&&this.dockingMission.craftId!==craftId){
   this.setFreeDrive(craftId,false);this.driveId=this.dockingMission.craftId;
  }else if(mode==='auto'&&this.state.bridge&&obj.hullModel==='heighliner'&&!this.flightSequences?.[craftId]?.nodes.length){
   this.setFreeDrive(craftId,false);
  }else if(mode==='auto'&&isJanusPod(obj)&&this.janusRoutes?.[craftId]?.stops.length)setJanusAuto(this,craftId,true);
  else if(mode==='auto'&&this.flightSequences?.[craftId]?.nodes.length)startFlightSequence(this,craftId,{rejoin:true});
  if(mode==='manual'&&this.sceneId==='shuttle-space')this.focusTarget(craftId,'chase',true,true);
  this.updateCameraFrame();return this.getNavigationState(craftId);
 }
 getManualDriveEligibility(id=this.driveId||this.selectedId||this.focusId){return manualDriveEligibility(this,id);}
 setFreeDrive(id,enabled,{guidance=false}={}){
  if(this.dockingMission&&(enabled?!guidance||id!==this.dockingMission.craftId:id===this.dockingMission.craftId))return false;
  if(enabled&&!guidance){const permission=this.getManualDriveEligibility(id);if(!permission.allowed){this.lastFlightError=permission.reason;return false;}this.lastFlightError='';handJanusToPilot(this,id);if(this.autopilot)this.autopilot.enabled=false;this.navigationModes??={};this.navigationModes[id]='manual';}

  if(this.transfer?.active&&(!enabled||this.transfer.craftId!==id))this.cancelTravel();
  const obj=this.objects.find(o=>o.id===id&&['enterprise','shuttle'].includes(o.type));if(!obj)return false;this.fillObjects();const frame=this.objectFrames.find(o=>o.id===id);if(!frame)return false;
  // Drive refits the camera. Keep its current fidelity, but measure the new
  // view independently so real frame pressure can adjust it immediately.
  if(enabled?this.driveId!==id:this.driveId===id)this.beginSceneRendering();
  if(enabled){
   if(this.driveId===id)return true;if(this.driveId)this.setFreeDrive(this.driveId,false);
   if(this.dockingCoastId!==id)this.dockingCoastId=null;
   if(usesWarpHelm(obj))obj.driveRestore={warp:this.state.warp,warpObjectId:this.warpObjectId||null,warpFactor:this.state.warpFactor,warpScenario:this.state.warpScenario,warpTravelWorld:this.warpTravelWorld||0,warpTravelPosition:this.warpTravelPosition?[...this.warpTravelPosition]:null,warpTravelTime:this.warpTravelTime||0};
   obj.drivePosition=[...frame.position];obj.driveBasis=orthonormalFrame(frame.frame);obj.driveReturn=null;
   obj.flight={position:frame.position.map(v=>v*REFERENCE_RG_METERS),basis:obj.driveBasis.map(v=>[...v]),speed:0,curvature:0,torsion:0,angularVelocity:0,headingAngle:0,headingTarget:0,thrust:0,velocity:[0,0,0],orbitHold:!this.state.bridge&&obj.placement==='orbit'&&(!obj.motion||obj.motion==='orbit')&&!(this.state.warp&&id===this.warpObjectId&&this.state.warpScenario!=='orbit'),escapeBlend:0,...(usesWarpHelm(obj)?{warpSetting:0}:{mode:'impulse'})};
   if(this.janusRoutes?.[id]?.berth)Object.assign(obj.flight,this.manualHandoff(obj,frame),{orbitHold:false});
   const parent=this.getFocusFrame(obj.parentId),anchor=parent?.position||frame.position;obj.flight.escapeAnchor=anchor.map(v=>v*REFERENCE_RG_METERS);obj.flight.escapeRadiusMeters=Math.max(Math.hypot(...frame.position.map((v,i)=>v-anchor[i]))*REFERENCE_RG_METERS,(parent?.physicalRadius||parent?.radius||0)*REFERENCE_RG_METERS*8,this.objectRadius(obj)*REFERENCE_RG_METERS*200);
   resetFlightClocks(obj.flight);if(obj.clock){obj.flight.coordinateTimeSeconds=obj.clock.coordinateSeconds;obj.flight.timeLagSeconds=obj.clock.lagSeconds;obj.flight.coordinateTimeCompensation=obj.clock.coordinateCompensation;obj.flight.timeLagCompensation=obj.clock.lagCompensation;}
   this.driveId=id;this.setFlightInput({});if(usesWarpHelm(obj))this.setFlightMode('warp',{fitCamera:!guidance});this.fillObjects();
  }
  else if(this.driveId===id){if(this.dockingCoastId===id)this.dockingCoastId=null;if(this.state.bridge&&id===this.bridgeObjectId&&this.sceneId==='nearby-wormhole-loop'){
    this.bridgeTime=nearbyBridgeTime(dot(obj.drivePosition,this.configCache.primaryBasis[2]),this.configCache.bridgeRadius);
   }else if(this.state.bridge&&id===this.bridgeObjectId&&this.state.bridgeLifecycle!=='open-transit-close'){const b=this.configCache.bridgeRadius,l=bridgeProperRadius(Math.hypot(...obj.drivePosition),b),phase=Math.acos(clamp(l/(6*b),-1,1)),velocity=obj.type==='enterprise'?obj.driveBasis[2].map(v=>v*(obj.flight?.travelDirection||1)):obj.flight?.velocity||obj.driveBasis[2],inward=dot(velocity,obj.drivePosition)<0;this.bridgeTime=(inward?phase:TAU-phase)/.12;}obj.driveReturn={position:[...obj.drivePosition],basis:(obj.driveBasis||frame.frame).map(v=>[...v]),elapsed:0};delete obj.drivePosition;if(this.janusRoutes?.[id]?.berth)delete obj.driveReturn;this.driveId=null;this.setFlightInput({});
   const saved=obj.driveRestore;if(saved){const owner=this.objects.find(o=>o.id===saved.warpObjectId&&usesWarpHelm(o));this.state.warp=saved.warp&&!!owner;this.warpObjectId=owner?saved.warpObjectId:null;this.state.warpFactor=saved.warpFactor;this.state.warpScenario=saved.warpScenario;this.warpTravelWorld=saved.warpTravelWorld;this.warpTravelPosition=saved.warpTravelPosition;this.warpTravelTime=saved.warpTravelTime;for(const body of this.objects)body.warpEnabled=this.state.warp&&body.id===this.warpObjectId;delete obj.driveRestore;this.refreshConfiguration();}
  }
  return true;
 }
 freeRoamRelative(id){if(this.driveId&&this.driveId!==id)this.setFreeDrive(this.driveId,false);this.fillObjects();const frame=this.getFocusFrame(id);if(!frame&&id!=='space')return false;if(frame)this.focusTarget(id,'track');this.setViewMode('free');this.freeReferenceId=id==='space'?null:id;this.freeReferencePosition=frame?[...frame.position]:null;return true;}
 getObjectContext(){
  if(this.state.bridge)return {kind:'bridge',referenceId:this.bridgeObjectId,referenceLabel:'Bridge route',unit:'m',addMode:'traveler',allowedTypes:['janusPod','enterprise','classicEnterprise','shuttle','heritageShuttle','astronaut','heighliner','blackhole','whitehole']};
  if(this.state.blackHole)return {kind:'orbit',referenceId:'primary',referenceLabel:'Black hole',unit:'r_g',addMode:'object',allowedTypes:OBJECT_TYPES.filter(o=>Object.hasOwn(OBJECT_KIND,o.id)).map(o=>o.id)};
  const lookup=id=>this.sceneBuildObjects?this.sceneBuildObjects.get(id):this.objects.find(o=>o.id===id),reference=lookup(this.warpObjectId)||lookup(this.focusId)||lookup(this.selectedId)||this.objects.find(o=>OBJECT_KIND[o.type]>=3)||this.objects[0];
  return {kind:'local',referenceId:reference?.id||null,referenceLabel:reference?OBJECT_TYPES.find(t=>t.id===reference.type)?.label||reference.type:'World origin',unit:'m',addMode:'object',allowedTypes:OBJECT_TYPES.filter(o=>Object.hasOwn(OBJECT_KIND,o.id)).map(o=>o.id)};
 }
 addObject(type='planet',radius,phase=0,scale=1){
  const hull=vehicleHullProperties(Object.hasOwn(OBJECT_KIND,type)?type:'planet'),kind=hull.type,context=this.getObjectContext();
  if(context.kind==='bridge'){if(!context.allowedTypes.includes(type))return false;if(this.objects.some(o=>o.id===this.bridgeObjectId))return this.setBridgeTraveler(type);}
  if(kind==='anomaly'&&this.objects.filter(o=>o.type==='anomaly').length>=4){this.lastTreeError='Up to four gravity anomaly regions can be combined.';return false;}
  if(this.objects.length>=MAX_SCENE_OBJECTS)return false;
  const obj={...hull,radius:clamp(Number(radius)||12,2.2,1e7),phase:Number.isFinite(Number(phase))?Number(phase):0,parentId:context.kind==='orbit'?'primary':'space',height:OBJECT_KIND[kind]>=3?1.1:.1,scale:clamp(Number(scale)||1,.25,4),epoch:this.time,id:`body-${this.nextObjectId++}`,placement:context.kind==='orbit'?'orbit':'local',referenceId:null,x:0,y:0,z:0,warpEnabled:false,motion:'orbit',motionEpoch:this.time,logLuminosity:0};
  if(hasOnboardClock(kind))obj.clock=createObjectClock();
  if(kind==='planetoid'){obj.massSolar=4.72e-10;obj.radiusMeters=469700;obj.planetStyle='rocky';}
  if(kind==='asteroid'){obj.massSolar=4.2e-15;obj.radiusMeters=10000;obj.planetStyle='rocky';obj.shapeAxes=[1,.72,.84];}
  if(context.kind==='local'&&context.referenceId){const reference=this.sceneBuildObjects?this.sceneBuildObjects.get(context.referenceId):this.objects.find(o=>o.id===context.referenceId);obj.referenceId=reference.id;obj.x=Math.max(50,(objectRadiusMeters(hullType(reference),reference.scale)+objectRadiusMeters(hullType(obj),obj.scale))*2.5);}
  if(kind==='gate'){
   const gates=this.objects.filter(o=>o.type==='gate'),used=new Set(gates.map(o=>o.name));
   let number=gates.length+1;while(used.has('Gate '+number))number++;
   obj.name='Gate '+number;obj.massSolar=0;obj.radiusMeters=100;obj.x=1000*number;
  }
  if(kind==='waypoint'){
   const ship=[this.selectedId,this.focusId].map(id=>this.objects.find(o=>o.id===id&&['shuttle','enterprise'].includes(o.type))).find(Boolean)||this.objects.find(o=>['shuttle','enterprise'].includes(o.type));
   const shipFrame=ship&&this.getFocusFrame(ship.id),parent=ship&&this.getFocusFrame(ship.parentId),axis=this.configCache.primaryBasis[0],origin=shipFrame?.position||this.getFocusFrame('primary')?.position||[0,0,0];
   const span=Math.max(1000,(shipFrame&&parent?Math.hypot(...shipFrame.position.map((x,i)=>x-parent.position[i]))*REFERENCE_RG_METERS:0),(parent?.radius||this.getFocusFrame('primary')?.radius||0)*REFERENCE_RG_METERS*4);
   // Different default points, all in the current vehicle's plane. Positions never follow the ship.
   const markers=this.objects.filter(o=>o.type==='waypoint'),names=new Set(markers.map(o=>o.name)),occupied=new Set(markers.map(o=>[o.x,o.y,o.z].join(',')));
   let serial=markers.length+1,coordinates;
   do{obj.name='Waypoint '+serial;coordinates=origin.map((v,i)=>v*REFERENCE_RG_METERS+axis[i]*span*serial);serial++;}while(names.has(obj.name)||occupied.has(coordinates.join(',')));
   [obj.x,obj.y,obj.z]=coordinates;
   obj.parentId='space';obj.referenceId=null;obj.placement='local';obj.massSolar=0;
  }
  if(kind==='anomaly'){obj.parentId='space';obj.referenceId=null;obj.placement='local';obj.x=0;obj.y=0;obj.z=0;obj.massSolar=0;obj.radiusMeters=6000;obj.anomalyStrength=1.8;obj.anomalyScale=1;obj.anomalyMotion=1;obj.color='#89cfff';}
  if(['blackhole','whitehole'].includes(kind))obj.massSolar=10*obj.scale;if(!this.buildingScene&&radius==null)this.applyCrewOrbitDefault(obj);this.objects.push(obj);this.sceneBuildObjects?.set(obj.id,obj);if(this.state.bridge&&!this.bridgeObjectId&&['enterprise','shuttle','astronaut','heighliner','blackhole','whitehole'].includes(obj.type))this.bridgeObjectId=obj.id;this.selectedId=obj.id;if(!this.buildingScene)this.refreshConfiguration();return {...obj};
 }
 invalidateWaypointPath(id,removed=false){
  const message=removed?'Waypoint removed. Review the playlist to continue.':'Waypoint moved. Review the playlist and resume from the current position.';
  const inbound=this.transfer?.active&&this.transfer.targetId===id?this.transfer.craftId:null;
  if(inbound){
   const ship=this.objects.find(o=>o.id===inbound);this.cancelTravel();this.transferClockObjectId=null;
   if(ship?.flight){ship.flight.thrust=0;ship.flight.angularVelocity=0;ship.flight.headingTarget=ship.flight.headingAngle||0;ship.flight.travelCompression=1;this.setFlightInput({});}
  }
  for(const ship of this.objects){
   const held=ship.waypointHoldId===id;
   if(held){const facing=ship.waypointHoldBasis?.[2],basis=this.configCache.primaryBasis;if(facing){ship.orbitInclination=0;ship.orbitNode=0;ship.argumentPeriapsis=0;ship.orbitReferenceFrame='ecliptic';ship.phase=Math.atan2(dot(facing,basis[0]),-dot(facing,basis[2]));}delete ship.waypointHoldId;delete ship.waypointHoldBasis;}
   const q=this.flightSequences?.[ship.id];
   if(q&&(ship.id===inbound||held||!this.transfer?.active&&q.active&&q.nodes.some(n=>n.targetId===id))){this.stopFlightSequence(ship.id);q.error=message;}
  }
  if(this.travelPreview?.targetId===id)this.travelPreview=null;
 }
 updateObject(id,patch={}){
  const obj=this.sceneBuildObjects?this.sceneBuildObjects.get(id):this.objects.find(o=>o.id===id);if(!obj)return false;const phase=this.buildingScene&&this.time===obj.epoch?obj.phase:this.currentPhase(obj);
  if(obj.type==='waypoint'&&!this.buildingScene&&['x','y','z'].some(k=>Object.hasOwn(patch,k)&&Number.isFinite(Number(patch[k]))&&clamp(Number(patch[k]),-MAX_WORLD_METERS,MAX_WORLD_METERS)!==obj[k]))this.invalidateWaypointPath(id);
  if(!this.buildingScene&&isCompactType(obj.type)&&Number.isFinite(Number(patch.massSolar))){
   const oldMass=obj.massSolar;obj.massSolar=clamp(Number(patch.massSolar),.000001,1e12);
   const affected=[obj,...this.objects.filter(child=>child.parentId===obj.id&&isCompactType(child.type))];
   const invalid=affected.map(child=>this.canParentObject(child.type,child.parentId,child.id)).find(result=>!result.ok);
   obj.massSolar=oldMass;if(invalid){this.lastTreeError=invalid.reason;return false;}
  }
  if(obj.placement!=='local'){
   if(Number.isFinite(Number(patch.radius)))obj.radius=clamp(Number(patch.radius),this.minimumObjectRadiusRg(obj,Number.isFinite(Number(patch.height))?Number(patch.height):undefined),1e7);
   if(Number.isFinite(Number(patch.height)))obj.height=clamp(Number(patch.height),-30,30);
   if(obj.orbitMeters&&Number.isFinite(Number(patch.height))&&!Object.hasOwn(patch,'heightMeters'))obj.heightMeters=obj.height*this.massScale*REFERENCE_RG_METERS;
   if(Object.hasOwn(patch,'height')&&!obj.orbitMeters)obj.radius=Math.max(obj.radius,this.minimumObjectRadiusRg(obj));
  }else{
   for(const key of ['x','y','z'])if(Number.isFinite(Number(patch[key])))obj[key]=clamp(Number(patch[key]),-MAX_WORLD_METERS,MAX_WORLD_METERS);
   if(Object.hasOwn(patch,'referenceId')){let target=this.objects.find(o=>o.id===patch.referenceId),ancestor=target,valid=true;for(let i=0;ancestor&&i<=this.objects.length;i++){if(ancestor.id===id){valid=false;break;}ancestor=this.objects.find(o=>o.id===ancestor.referenceId);}if(valid){obj.referenceId=target?.id||null;obj.parentId=target?.id||'space';}}
  }
  if(Number.isFinite(Number(patch.scale)))obj.scale=clamp(Number(patch.scale),.001,1000);
  if(acceptsHull(obj.type,patch.hullModel))obj.hullModel=patch.hullModel;
  if(isJanusPod(obj))obj.podPropulsion='impulse';
  if(typeof patch.name==='string')obj.name=patch.name.trim().slice(0,64);
  if(/^#[0-9a-f]{6}$/i.test(patch.color))obj.color=patch.color;if(/^#[0-9a-f]{6}$/i.test(patch.surfaceTint))obj.surfaceTint=patch.surfaceTint;
  for(const key of ['catalogId','dataNote','sourceKey','reference','bodyClass','sourceFrame','orbitReferenceFrame'])if(typeof patch[key]==='string')obj[key]=patch[key].slice(0,1000);
  if(Array.isArray(patch.shapeAxes)&&patch.shapeAxes.length===3&&patch.shapeAxes.every(v=>Number.isFinite(v)&&v>0))obj.shapeAxes=patch.shapeAxes.map(v=>clamp(v,.05,5));
  for(const key of ['tidallyLocked','radiusEstimated','massEstimated','physicalRadiusKnown','barycentric','orbitBarycenter','collapseEnabled'])if(typeof patch[key]==='boolean')obj[key]=patch[key];
  for(const [key,lo,hi] of OBJECT_PROPERTY_RANGES)if(Number.isFinite(Number(patch[key])))obj[key]=clamp(Number(patch[key]),lo,hi);
  if(obj.placement==='orbit'&&['primary','secondary'].includes(obj.parentId)){
   const unit=this.massScale*REFERENCE_RG_METERS;
   if(Object.hasOwn(patch,'orbitMeters')&&obj.orbitMeters)obj.radius=clamp(obj.orbitMeters/unit,0,1e7);
   if(Object.hasOwn(patch,'heightMeters'))obj.height=clamp(obj.heightMeters/unit,-30,30);
  }
  for(const [key,values] of Object.entries({starStyle:STELLAR_STYLE_IDS,planetStyle:['rocky','gas','ice','ocean'],material:['rocky','icy','metallic']}))if(values.includes(patch[key]))obj[key]=patch[key];
  for(const key of ['diskStyle','diskPalette','jetStructure'])if(ENUMS[key].includes(patch[key]))obj[key]=patch[key];
  for(const [key,lo,hi]of [['diskThickness',.15,6],['diskDensity',0,4],['jetSpread',.15,5],['jetIntensity',0,4]])if(Number.isFinite(Number(patch[key])))obj[key]=clamp(Number(patch[key]),lo,hi);
  if(['contact','rubble','ellipsoid'].includes(patch.shapeStyle))obj.shapeStyle=patch.shapeStyle;
  if(patch.parentId&&patch.parentId!==obj.parentId)this.reparentObject(id,patch.parentId);
  if(obj.type==='probe'&&Number.isFinite(Number(patch.logLuminosity)))obj.logLuminosity=clamp(Number(patch.logLuminosity),0,8);
  if(patch.motion==='orbit'||['infall','horizon'].includes(patch.motion)&&this.radialMotionAvailable(obj)){if(obj.motion!==patch.motion)obj.motionEpoch=this.time;obj.motion=patch.motion;}
  if(obj.motion==='infall'&&['radius','height','phase'].some(key=>Object.hasOwn(patch,key)))obj.motionEpoch=this.time;
  if(!this.buildingScene&&obj.placement==='orbit'&&['radius','orbitMeters'].some(key=>Object.hasOwn(patch,key))){
   if(Object.hasOwn(patch,'radius')&&!Object.hasOwn(patch,'orbitMeters')&&obj.orbitMeters)obj.orbitMeters=obj.radius*this.massScale*REFERENCE_RG_METERS;
   const a=obj.orbitMeters||obj.radius*this.massScale*REFERENCE_RG_METERS,mu=1.32712440018e20*this.orbitMassSolar(obj);if(mu>0)obj.orbitalPeriodSeconds=TAU*Math.sqrt(a**3/mu);
  }
  if(obj.type==='waypoint'){obj.motion='orbit';delete obj.radiusMeters;obj.parentId='space';obj.referenceId=null;obj.placement='local';obj.massSolar=0;}
  if(obj.type==='anomaly'){obj.parentId='space';obj.referenceId=null;obj.placement='local';obj.massSolar=0;}
  if(obj.type==='dyson'){obj.radius=0;obj.orbitMeters=1;obj.height=0;obj.massSolar=0;}
  obj.phase=Number.isFinite(Number(patch.phase))?Number(patch.phase):phase;obj.epoch=this.time;this.selectedId=obj.id;
  if(obj.id===this.warpObjectId&&this.state.warpScenario==='isolated'&&['x','y','z'].some(key=>Object.hasOwn(patch,key)))this.warpTravelPosition=[obj.x||0,obj.y||0,obj.z||0].map(v=>v/REFERENCE_RG_METERS);
  if(!this.buildingScene){this.refreshConfiguration();this.fillObjects();this.updateCameraFrame();}
  if(Object.hasOwn(patch,'warpEnabled'))this.setObjectWarp(id,!!patch.warpEnabled);
  return this.buildingScene?{...obj}:this.getObjects().find(o=>o.id===id);
 }
 setObjectWarp(id,enabled){
  const ship=this.objects.find(o=>o.id===id&&usesWarpHelm(o));if(!ship)return false;
  if(this.driveId===id&&ship.flight)return enabled?this.setFlightMode('warp'):this.setFlightPower(0);
  if(this.state.bridge)return false;
  this.fillHoles();this.fillObjects();const current=this.objectFrames.find(o=>o.id===id),position=current?[...current.position]:[0,0,0];
  if(enabled){
   if(this.state.warp&&this.warpObjectId===id){this.selectedId=id;return this.getObjects().find(o=>o.id===id);}
   const previous=this.objects.find(o=>o.id===this.warpObjectId),previousFrame=this.objectFrames.find(o=>o.id===this.warpObjectId);
   if(previous&&previousFrame&&previous.placement==='local'){previous.referenceId=null;[previous.x,previous.y,previous.z]=previousFrame.position.map(v=>v*REFERENCE_RG_METERS);}
   if(ship.placement!=='orbit'||ship.parentId==='space'){ship.placement='local';ship.referenceId=null;[ship.x,ship.y,ship.z]=position.map(v=>v*REFERENCE_RG_METERS);}
   for(const object of this.objects)object.warpEnabled=object.id===id;
   this.warpObjectId=id;this.state.warp=true;this.state.warpScenario=ship.placement==='orbit'&&ship.parentId!=='space'?(this.state.blackHole&&this.state.warpScenario==='excursion'?'excursion':'orbit'):'isolated';
   if(this.driveId===id&&ship.flight)ship.flight.speed=speedForWarp(this.state.warpFactor);
   this.warpTravelWorld=0;this.warpTravelPosition=position;this.warpTravelTime=this.time;
  }else{
   ship.warpEnabled=false;
   if(this.warpObjectId===id){
    if(ship.placement!=='orbit'||ship.parentId==='space'){ship.placement='local';ship.referenceId=null;[ship.x,ship.y,ship.z]=position.map(v=>v*REFERENCE_RG_METERS);}
    this.state.warp=false;this.warpObjectId=null;
   }
  }
  this.selectedId=id;this.refreshConfiguration();this.fillObjects();if(this.focusId===id)this.resumeWarpCameraFit();this.updateCameraFrame();return this.getObjects().find(o=>o.id===id);
 }
 exploreWarp(){
  if(this.state.bridge)this.update({bridge:false});
  const ship=this.objects.find(o=>o.id===this.selectedId&&usesWarpHelm(o))||this.objects.find(usesWarpHelm)||this.addObject('enterprise',14,1.3,1);
  if(!ship)return false;this.setObjectWarp(ship.id,true);this.focusTarget(ship.id,'track');this.camera.focusDistance=this.target.focusDistance=10;this.updateCameraFrame();return this.getObjects().find(o=>o.id===ship.id);
 }
 setBridgeTraveler(type){
  const model=type,hull=vehicleHullProperties(model),janus=model==='janusPod';type=hull.type;
  if(!this.state.bridge||!['enterprise','shuttle','astronaut','heighliner','blackhole','whitehole'].includes(type))return false;
  let traveler=this.objects.find(o=>o.id===this.bridgeObjectId);
  if(!traveler){traveler=this.addObject(type,12,0,1);if(!traveler)return false;traveler=this.objects.find(o=>o.id===traveler.id);this.bridgeObjectId=traveler.id;}
  const typeChanged=traveler.type!==type;
  if(hullType(traveler)!==model){delete traveler.name;delete traveler.hullModel;delete traveler.podPropulsion;Object.assign(traveler,hull);}
  if(typeChanged){for(const key of ['radiusMeters','massSolar','shapeAxes','surfaceId','surfaceTint','starStyle','angularVelocity','flight','drivePosition','driveBasis','driveReturn','clock'])delete traveler[key];traveler.scale=1;if(['blackhole','whitehole'].includes(type))traveler.massSolar=10;}traveler.type=type;traveler.warpEnabled=false;if(janus||this.warpObjectId===traveler.id){this.warpObjectId=null;this.state.warp=false;if(janus)this.state.warpFactor=0;}traveler.placement='local';traveler.referenceId=null;this.state.bridgeTravelerType=model==='heighliner'?model:type;
  this.refreshConfiguration();this.fillObjects();if(typeChanged&&['enterprise','shuttle','heighliner'].includes(type))this.resetCamera();else if(!this.focusId||this.focusId==='bridge')this.focusTarget(traveler.id,'track');else this.updateCameraFrame();
  return this.getObjects().find(o=>o.id===traveler.id);
 }
 removeObjectSet(remove){
  if(!this.objects.some(o=>remove.has(o.id)))return false;
  for(const obj of this.objects)if(obj.type==='waypoint'&&remove.has(obj.id))this.invalidateWaypointPath(obj.id,true);
  const bridgeShip=this.state.bridge&&remove.has(this.bridgeObjectId),wasFocused=remove.has(this.focusId);
  if(wasFocused)this.releaseFocus(!bridgeShip,false);
  this.objects=this.objects.filter(o=>!remove.has(o.id));this.objectFrames=this.objectFrames.filter(o=>!remove.has(o.id));this.frameById=new Map(this.objectFrames.map(o=>[o.id,o]));this.objectById=new Map(this.objects.map(o=>[o.id,o]));
  const m=this.dockingMission;if(m&&(remove.has(m.craftId)||remove.has(m.stationId))){this.dockingMission=null;this.navigationModes[m.craftId]='manual';}
  if(remove.has(this.dockingCoastId))this.dockingCoastId=null;
  if(remove.has(this.driveId))this.driveId=null;if(remove.has(this.freeReferenceId)){this.freeReferenceId=null;this.freeReferencePosition=null;}
  if(remove.has(this.selectedId))this.selectedId=this.objects[0]?.id||null;
  if(remove.has(this.warpObjectId)){this.warpObjectId=null;this.state.warp=false;}
  if(bridgeShip)this.bridgeObjectId=this.objects.find(o=>['enterprise','shuttle','astronaut','heighliner','blackhole','whitehole'].includes(o.type))?.id||null;
  reconcileJanusRoutes(this);reconcileFlightSequences(this);if(this.transfer&&(remove.has(this.transfer.craftId)||remove.has(this.transfer.targetId)))cancelRoute(this);this.refreshConfiguration();if(bridgeShip&&(wasFocused||!this.focusId))this.resetCamera();return true;
 }
 removeObject(id){
  if(!this.objects.some(o=>o.id===id))return false;const remove=new Set([id]);let changed=true;
  while(changed){changed=false;for(const object of this.objects)if((remove.has(object.parentId)||remove.has(object.referenceId))&&!remove.has(object.id)){remove.add(object.id);changed=true;}}
  return this.removeObjectSet(remove);
 }
 selectObject(id){if(!this.getObjectTree().some(o=>o.id===id))return false;this.selectedId=id;return true;}
 clearObjects(){this.janusRoutes={};this.janusCabinChartPod=null;this.janusCabinChart=null;this.dockingCoastId=null;this.dockingMission=null;this.releaseFocus(false,false);this.objects=[];reconcileFlightSequences(this);this.transfer=null;this.selectedId=null;this.warpObjectId=null;this.bridgeObjectId=null;this.state.warp=false;this.refreshConfiguration();if(this.state.bridge)this.resetCamera();}
 getFocusFrame(id=this.focusId){
  if(id===SCENE_ORIGIN.id)return {...SCENE_ORIGIN,index:-1,frame:this.configCache.primaryBasis};
  if(['disk','jets','secondary-disk','secondary-jets'].includes(id)){const k=id.startsWith('secondary-')?1:0,owner=this.getFocusFrame(k?'secondary':'primary');if(!owner)return null;const disk=id.endsWith('disk');return {...owner,id,type:disk?'disk':'jets',radius:disk?this.configCache.diskOuter[k]:this.massScale*(k?this.state.binaryRatio:1)*12,frame:k?basis(this.configCache.secondaryAxis):this.configCache.primaryBasis,label:disk?'Accretion disc':'Polar jets'};}
  if(this.state.bridge&&this.sceneId==='nearby-wormhole-loop'&&(id==='bridge-entry'||id==='bridge-pair')){
   const b=this.configCache.bridgeRadius,frame=this.configCache.primaryBasis;
   const pair=id==='bridge-pair',separation=NEARBY_MOUTH_SEPARATION*b;
   return {id,type:'bridge',index:-1,position:mul(frame[2],pair?separation/2:separation),radius:pair?.25*separation:b*.5,physicalRadius:b,frame,label:pair?'Both mouths':'Entry mouth'};
  }
  if(id==='bridge'&&this.state.bridge)return {id,type:'bridge',index:-1,position:[0,0,0],radius:this.configCache.bridgeRadius/2,physicalRadius:this.configCache.bridgeRadius,frame:[[1,0,0],[0,1,0],[0,0,1]],label:'Bridge throat'};
  if(id==='primary'||id==='secondary'){
   const k=id==='primary'?0:1;if(!this.state.blackHole||(k===1&&!this.state.binary)||!(this.holeData[k*4+3]>0))return null;
   const spin=k?this.state.secondarySpin:this.state.spin,mass=this.holeData[k*4+3];return {id,type:'hole',index:-1,whiteHole:k?!!this.state.secondaryWhiteHole:!!this.state.whiteHole,velocity:this.holeVelocities?.[k]||[0,0,0],spinParameter:spin,massSolar:mass*REFERENCE_MASS*1e6,collapsed:true,horizonRadius:this.configCache.horizon[k],innerHorizonRadius:mass*(1-Math.sqrt(1-spin*spin)),singularityRadius:mass*Math.abs(spin),position:Array.from(this.holeData.slice(k*4,k*4+3)),radius:this.configCache.horizon[k],frame:[[1,0,0],[0,1,0],[0,0,1]],label:holeDisplayName(this.state,k,SCENE_PRESETS.find(scene=>scene.id===this.sceneId))};
  }
  return this.frameById?.get(id)||this.objectFrames.find(o=>o.id===id)||null;
 }
 getSceneTargets(objects=this.getObjects(),tree=this.getObjectTree()){
  const targets=[];
  if(this.state.bridge){
   const nearby=this.sceneId==='nearby-wormhole-loop';
   targets.push({id:'bridge',label:nearby?'Exit mouth':'Bridge throat',kind:'bridge',canTrack:true,canBoard:false,enabled:true});
   if(nearby)targets.push({id:'bridge-entry',label:'Entry mouth',kind:'bridge',canTrack:true,canBoard:false,enabled:true},{id:'bridge-pair',label:'Both mouths',kind:'bridge',canTrack:true,canBoard:false,enabled:true});
  }
  if(this.state.blackHole){targets.push({id:'primary',label:tree.find(o=>o.id==='primary')?.label||'Primary black hole',kind:'hole',canTrack:true,canBoard:true,enabled:true});if(this.state.binary)targets.push({id:'secondary',label:tree.find(o=>o.id==='secondary')?.label||'Binary companion',kind:'hole',canTrack:true,canBoard:true,enabled:true});}
  if(this.state.planet)targets.push({id:'planet',label:'Environment planet',kind:'planet',canTrack:true,canBoard:true,enabled:true});
  if(this.state.tidalStar)targets.push({id:'tidalStar',label:'Disrupting star',kind:'star',canTrack:true,canBoard:true,enabled:true});
  for(const node of tree.filter(n=>['disk','jets'].includes(n.type)&&n.component))targets.push({...node,kind:node.type,canTrack:true,canBoard:false});
  for(const item of objects){const target={...item};target.kind=item.type;target.canTrack=item.type!=='waypoint';target.canBoard=item.catalogId!=='shkadov-mirror'&&!['ring','belt','disk','jets','waypoint'].includes(item.type);target.enabled=true;targets.push(target);}
  return targets;
 }
 focusObject(id,mode='track'){return this.objects.some(o=>o.id===id)?this.focusTarget(id,mode):false;}
 focusTarget(id,mode='track',prepared=false,reset=false){
  this.focusReferenceFrame=null;this.cameraGuide=null;
  if(!reset&&id===this.focusId&&mode==='track'&&['onboard','chase'].includes(this.focusMode)){this.detachRide();return true;}
  if(!prepared){this.fillHoles();this.fillObjects();}const obj=this.getFocusFrame(id);if(!obj||obj.type==='waypoint'||(obj.catalogId==='shkadov-mirror'&&mode!=='track')||(['bridge','ring','belt','disk','jets','gate'].includes(obj.type)&&mode==='onboard'))return false;
  if(id!==this.focusId)this.beginSceneRendering();
  if(!this.focusId)this.savedOverview={camera:{...this.camera},target:{...this.target},viewMode:this.state.viewMode,travel:this.travel,freePosition:this.freePosition?[...this.freePosition]:null,freeTarget:this.freeTarget?[...this.freeTarget]:null,freeBasis:this.freeBasis?{forward:[...this.freeBasis.forward],right:[...this.freeBasis.right],up:[...this.freeBasis.up]}:null};
  // Set the navigation mode directly: changing from free flight must not replace
  // this target camera with a radius measured about the scene origin.
  this.state.viewMode=['onboard','chase'].includes(mode)?'look':'orbit';this.freePosition=this.freeTarget=this.freeBasis=null;this.pointers.clear();this.pinchOwned=false;
  if(this.objects.some(o=>o.id===id))this.selectedId=id;this.focusId=id;this.focusMode=['onboard','chase'].includes(mode)?mode:'track';this.travel=false;this.resetView();
  const earthInfra=obj.catalogId==='earth-elevator-network',earthPorts=obj.catalogId==='type-i-earth';this.target.yaw=id==='bridge-pair'?Math.PI/2:earthInfra?.54:earthPorts?-.95:.7;this.target.pitch=earthInfra?.47:earthPorts?.45:.28;this.target.focusDistance=earthInfra?2.65:earthPorts?3.85:obj.type==='hole'?8:6;this.camera.yaw=this.target.yaw;this.camera.pitch=this.target.pitch;this.camera.focusDistance=this.target.focusDistance;if(mode==='track'&&['enterprise','shuttle'].includes(obj.type)){const view=this.bridgeHullCamera(id)||BRIDGE_VEHICLE_CAMERA;this.camera.yaw=this.target.yaw=view.yaw;this.camera.pitch=this.target.pitch=view.pitch;this.camera.focusDistance=this.target.focusDistance=view.focusDistance;this.camera.lookPitch=this.target.lookPitch=view.lookPitch||0;if(Number.isFinite(view.lookYaw))this.camera.lookYaw=this.target.lookYaw=view.lookYaw;}if(reset&&mode==='track'&&obj.type==='enterprise'&&!this.bridgeHullCamera(id)){this.cameraGuide='warp-side';this.camera.yaw=this.target.yaw=-Math.PI/2;this.camera.pitch=this.target.pitch=0;this.fitWarpCamera(true);}this.parkedCamera=null;
  if(mode==='track'&&((obj.type==='cylinder'&&obj.bodyParams[1]>0)||(obj.type==='dyson'&&obj.bodyParams[0]>0))){
   const cylinder=obj.type==='cylinder';
   this.camera.yaw=this.target.yaw=cylinder?-.98:-2.55;this.camera.pitch=this.target.pitch=cylinder?.32:.12;
   this.camera.focusDistance=this.target.focusDistance=cylinder?2.4:3;
  }
  if(this.sceneId==='earth-andromeda-bridge')this.fillObjects(); // A paused camera can cross between the two local charts.
  if(this.sceneId==='kardashev-2'&&mode==='track'){
   const atlas=obj.catalogId===K2_GRID,cam=LEGACY_SOLAR_CAMERA;
   this.target.focusDistance=this.camera.focusDistance=atlas?cam.focusDistance:obj.type==='star'?23.8:10.6;
   this.target.yaw=this.camera.yaw=atlas?cam.yaw:obj.catalogId==='earth'?2.2:obj.catalogId==='saturn'?1.4:.39;this.target.pitch=this.camera.pitch=atlas?cam.pitch:['earth','saturn'].includes(obj.catalogId)?.77:.66;
   this.fillObjects(); // Repack physically sized ports before the first local frame.
  }
  this.updateCameraFrame();this.xr?.recenter();return true;
 }
 releaseFocus(restore=true,includeState=true){
  if(this.focusId)this.beginSceneRendering();
  this.focusReferenceFrame=null;this.cameraGuide=null;  this.freeReferenceId=null;this.freeReferencePosition=null;const saved=restore?this.savedOverview:null;this.focusId=null;this.focusMode=null;this.savedOverview=null;
  if(saved){this.camera={...saved.camera};this.target={...saved.target};this.travel=saved.travel;this.state.viewMode=saved.viewMode;this.freePosition=saved.freePosition;this.freeTarget=saved.freeTarget;this.freeBasis=saved.freeBasis;}
  else{this.state.viewMode='orbit';this.freePosition=this.freeTarget=this.freeBasis=null;this.resetView();}
  this.pointers.clear();this.pinchOwned=false;this.fillHoles();this.fillObjects();this.updateCameraFrame();this.xr?.recenter();return includeState?this.getState():undefined;
 }
 resetWarpTravel(){this.warpLocalGridPhase=0;this.warpTravelWorld=0;this.warpTravelPosition=[0,0,0];this.warpTravelTime=this.time;}
 beginSceneRendering(){
  this.planetTextures?.clearArrival();
  this.sceneGeneration=(this.sceneGeneration||0)+1;
  // Successful programs are reusable. A failed first frame belongs to the
  // abandoned view; another scene with the same features gets its own retry.
  this.failedPrograms?.clear();
  this.warpWorkloadProbe=null;this.warpProbeDraw=null;
  this.budget.beginScene(this.now());this.resizePending=true;
  this.lastSubmit=0;this.nextSubmit=0;this.statsStart=0;this.frames=0;
  this.annotationSolvedPose=null;this.annotationProjectionSeeds?.clear();
 }
 completeScenePreview(){if(this.scenePreview){this.scenePreview=false;this.resizePending=true;}}
 completeWarpWorkload(frame,now,elapsed){
  if(!this.warpWorkloadProbe||frame.workloadProbe!==this.warpWorkloadProbe||frame.sceneGeneration!==this.sceneGeneration)return;
  this.warpWorkloadProbe=null;this.warpProbeDraw=null;
  this.budget.noteWorkloadProbe(now,{ms:elapsed,pixels:frame.pixels,steps:frame.steps});this.resizePending=true;
 }
 noteCameraInteraction(){
  const now=this.now();this.cameraInteractionUntil=now+200;
  if((this.cpu?this.cpuBudget:this.budget)?.noteInteraction(now))this.resizePending=true;
 }
 warpSpeedWorld(){const ship=this.objects.find(o=>o.id===this.warpObjectId);return this.state.warp&&this.state.warpScenario==='isolated'&&ship?this.objectRadius(ship)*effectiveWarpRadius(this.state.warpFactor)*.07*this.state.warpFactor:0;}
 loadScene(id='disk'){
  const preset=SCENE_PRESETS.find(p=>p.id===id)||SCENE_PRESETS[0],paused=true;
  this.beginSceneRendering();this.janusRoutes={};this.janusCabinChartPod=null;this.janusCabinChart=null;this.dockingMission=null;this.dockingCoastId=null;this.lastDockingError='';
  this.clearObjects();this.focusReferenceFrame=null;this.travelPreview=null;this.transfer=null;this.lastTransfer=null;this.navigationModes={};this.flightSequences={};this.bridgeParking={};this.parkedCamera=null;this.travelTargetCache=null;this.driveId=null;this.freeReferenceId=null;this.freeReferencePosition=null;this.sceneId=preset.id;this.gapOrbitTime=0;this.routeChartY=null;this.routeVisualTime=0;this.state={...makePreset(preset.id),paused,objectScaleMode:'physical'};this.refreshConfiguration();this.time=0;this.orbitOverrides={};this.bridgeTime=0;this.bridgeTravelTime=0;this.resetWarpTravel();
  this.state.grid=this.state.warpGrid=!!(this.state.grid||this.state.warpGrid||this.state.spectrum==='geometry');this.flightInput={speed:0,curvature:0,torsion:0};
  // Presets are validated at build time. Instantiate their graph in one batch;
  // normal user additions still pass canParentObject and its full safety rules.
  const cacheable=(preset.objects?.length||0)>=32,signature=cacheable?JSON.stringify([preset.objects,this.state]):null,cached=cacheable?PRESET_OBJECT_TEMPLATES.get(preset):null;
  if(cached&&cached.signature===signature){
   // Fresh records/arrays keep edits and flight state isolated from the template.
   const objects=JSON.parse(cached.objects),ids=new Map(objects.map(object=>[object.id,`body-${this.nextObjectId++}`]));
   for(const [index,key]of cached.negativeZeros)objects[index][key]=-0;
   for(const object of objects){object.id=ids.get(object.id);object.parentId=ids.get(object.parentId)||object.parentId;if(object.referenceId)object.referenceId=ids.get(object.referenceId)||object.referenceId;}
   this.objects=objects;this.selectedId=objects.at(-1)?.id||null;
  }else{
   this.buildingScene=true;this.sceneBuildObjects=new Map();const keys=new Map();
   try{
    for(const entry of preset.objects||[]){
     const parentId=entry.parentKey?keys.get(entry.parentKey):entry.parentId;
     const added=this.addObject(entry.type,entry.radius,entry.phase,entry.scale);if(!added)continue;
     const object=this.objects[this.objects.length-1];
     if(parentId!==undefined){object.parentId=parentId;object.referenceId=null;object.placement=parentId==='space'?'local':'orbit';if(parentId==='space'){object.x=entry.x??0;object.y=entry.y??0;object.z=entry.z??0;}else if(entry.orbitMeters)object.orbitMeters=entry.orbitMeters;}
     if(Number.isFinite(entry.parkingHeightRg))object.routeParkingHeightMeters=entry.parkingHeightRg*this.massScale*REFERENCE_RG_METERS;
     this.updateObject(object.id,entry);if(entry.key)keys.set(entry.key,object.id);
    }
    if(cacheable){
     // JSON cloning is fast on old browsers too. Preserve signed scalar zeros
     // explicitly (catalog orbital phases can contain -0).
     const negativeZeros=[];for(let index=0;index<this.objects.length;index++)for(const key in this.objects[index])if(Object.is(this.objects[index][key],-0))negativeZeros.push([index,key]);
     PRESET_OBJECT_TEMPLATES.set(preset,{signature,objects:JSON.stringify(this.objects),negativeZeros});
    }
   }finally{this.buildingScene=false;this.sceneBuildObjects=null;}
  }
  for(const o of this.objects)if(limitedCrew(o.type))this.applyCrewOrbitDefault(o);
  if(this.state.warp){const ship=this.objects.find(usesWarpHelm)||this.addObject('enterprise',14,1.3,1);if(ship){this.warpObjectId=ship.id;this.selectedId=ship.id;const raw=this.objects.find(o=>o.id===ship.id);raw.warpEnabled=true;}}
  this.bridgeObjectId=this.state.bridge?this.objects.find(o=>['enterprise','shuttle','astronaut','heighliner','blackhole','whitehole'].includes(o.type))?.id||null:null;this.sceneFocusId=Number.isInteger(preset.camera?.focusIndex)?this.objects[preset.camera.focusIndex]?.id||null:this.state.warp&&this.state.warpScenario==='isolated'?this.warpObjectId:null;this.refreshConfiguration();configureAutopilot(this,preset);
  setupJanusRoutes(this,preset);
  startFerry(this,preset);
  if(preset.startInDrive&&this.warpObjectId)this.setNavigationMode(this.warpObjectId,'manual');
  // Stage the first frame at the actual departure point, after route setup.
  if(this.meridianCraft.length){this.meridianIrises={};this.fillHoles();this.fillObjects();this.updateMeridianIrises();}
  return this.resetCamera();
 }
 loadWarpScenario(mode='isolated'){return this.loadScene(mode==='orbit'?'warp-orbit':mode==='excursion'?'warp-excursion':'warp-lab');}
 getObjects(){
  // Decorate one shallow copy; avoid repeatedly rebuilding wide catalog records.
  const f=this.cameraFrame,rect=this.canvas.getBoundingClientRect(),aspect=rect.width/Math.max(1,rect.height),fov=.83*Math.max(1,1.35/aspect);return this.objects.map(obj=>{
   const entry=this.frameById?.get(obj.id)||this.objectFrames.find(x=>x.id===obj.id),dimension=OBJECT_DIMENSIONS[hullType(obj)],phase=wrap(this.currentPhase(obj)),radiusMeters=this.objectRadius(obj)*REFERENCE_RG_METERS;let screenX=.5,screenY=.5,visible=false,screenRadius=0;if(f&&entry){const q=entry.position.map((x,i)=>x-f.observer[i]),depth=dot(q,f.forward);screenX=.5+dot(q,f.right)/(depth*fov*aspect);screenY=.5-dot(q,f.up)/(depth*fov);screenRadius=entry.radius/Math.max(depth,1e-20)/fov;visible=depth>0&&screenX>-.05&&screenX<1.05&&screenY>-.05&&screenY<1.05;}
   const item={...obj};
   if(obj.placement==='orbit'&&obj.orbitMeters&&['primary','secondary'].includes(obj.parentId)){const unit=this.massScale*REFERENCE_RG_METERS;item.radius=obj.orbitMeters/unit;item.height=(obj.heightMeters||0)/unit;}
   item.freeDrive=this.driveId===obj.id;
   item.radialMotionAvailable=this.radialMotionAvailable(obj);item.motion=this.effectiveBodyMotion(obj);
   item.motionDescription=this.usesFreefall(obj)?'Equatorial free fall from local rest; the incoming state is held outside the horizon.':item.motion==='infall'?'Prescribed inward path; this scene does not solve a free-fall orbit.':item.motion==='horizon'?(!this.state.binary&&!this.state.whiteHole?'Hypothetical support holds a constant radius. Frame dragging carries the lookout around the hole.':'Illustrative fixed exterior view; not a free-fall trajectory.'):'Prescribed circular orbit.';
   if(entry?.rainChart&&this.sceneId!=='geometry-orbit'){item.rainFall=true;item.motion='infall';item.motionDescription='Comoving tracer. Its center follows the grid to the surface or event horizon, then immediately resets.';}
   item.luminosity=Math.pow(10,clamp(Number(obj.logLuminosity)||0,0,8));
   item.placement=this.state.bridge&&obj.id===this.bridgeObjectId?'bridge':obj.placement||'orbit';
   item.referenceLabel=obj.referenceId?(OBJECT_TYPES.find(t=>t.id===this.objects.find(o=>o.id===obj.referenceId)?.type)?.label||'World origin'):'World origin';
   item.headingDegrees=(item.motion!=='orbit'&&entry?wrap(entry.headingAngle):phase)*180/Math.PI;
   item.warpEnabled=obj.type==='enterprise'&&this.state.warp&&obj.id===this.warpObjectId;
   item.bridgeTraveler=this.state.bridge&&obj.id===this.bridgeObjectId;
   item.phase=phase;
   item.label=obj.name||OBJECT_TYPES.find(t=>t.id===hullType(obj))?.label||obj.type;
   item.lengthMeters=isCompactType(obj.type)?2*radiusMeters:obj.radiusMeters?radiusMeters*dimension.normalizedExtent:dimension.lengthMeters*obj.scale;
   item.renderRadiusMeters=radiusMeters;
   item.physicalDescription=isCompactType(obj.type)?`${Number(this.objectMassSolar(obj).toPrecision(3)).toLocaleString()} solar-mass horizon diameter`:dimension.description;
   item.selected=obj.id===this.selectedId;
   item.focused=obj.id===this.focusId;
   item.screenX=screenX;
   item.screenY=screenY;
   item.visible=visible;
   item.screenRadius=screenRadius;
   item.currentRadius=entry?Math.hypot(...entry.position.map((x,i)=>x-this.holeData[i]))/this.massScale:obj.radius;
   item.position=entry?[...entry.position]:null;
   return item;
  });
 }
 bridgeTravelerPath(){
  const b=this.configCache.bridgeRadius;
  return this.sceneId==='nearby-wormhole-loop'?nearbyBridgeJourney(this.bridgeTime,b):bridgeJourney(this.bridgeTime,b,this.state.bridgeLifecycle);
 }
 getBridgeStage(){
  const b=this.configCache.bridgeRadius,s=this.state,hardware=this.hasBridgeHardware();
  const natural=s.bridge&&this.sceneId==='bridge-nebulae';
  if(hardware||natural||(s.bridge&&s.bridgeWorlds==='earth-proxima')){
   const craft=this.objectById?.get(this.bridgeObjectId)||this.objects.find(o=>o.id===this.bridgeObjectId),position=craft?.drivePosition||this.frameById?.get(this.bridgeObjectId)?.position;
   if(natural){const r=Math.max(1e-30,Math.hypot(...(position||[0,0,6*b]))),l=bridgeProperRadius(r,b);return {r,l,open:1,far:l<0,phase:'Open natural wormhole',hardware:false};}
   return {...bridgeResearchGateStage(position,b,craft?.flight?.velocity,hardware,hardware&&isJanusPod(craft)?JANUS_GATE_STANDOFF/REFERENCE_RG_METERS:undefined),hardware};
  }
  return {...this.bridgeTravelerPath(),hardware:false};
 }
 // A worker reports these fields on presentation. Keep that path independent
 // of object selection, tree construction and per-body UI decoration.
 getRenderStats(){
  return {
   fps:Math.round(this.fps||0),scale:this.renderScale||0,steps:this.steps,
   width:this.canvas.width||0,height:this.canvas.height||0,webgl:this.webgl2?2:1,
   quality:this.quality,effectiveQuality:this.budget.effectiveQuality,adaptiveLevel:this.budget.level,
   adaptiveStatus:this.budget.adaptiveStatus,adaptiveReason:this.budget.adaptiveReason,
   targetFps:this.budget.cadence.target,minimumFps:15,probePending:this.budget.probing,
   qualityReduced:this.budget.pixelScale<1,adaptivePixelScale:this.budget.pixelScale,
   surfaceRefining:!!this.planetTextures?.pending,surfaceWarning:this.textureError||'',
   shaderCompiling:!!this.pendingProgram||this.warmupFrames>0||!!this.gpuFence?.warmup,
   gpuWaiting:!!this.gpuFence,frameBudgetMs:this.budget.frameMs
  };
 }
 getState(){const objectTree=this.getObjectTree(),objects=this.getObjects(),sceneTargets=this.getSceneTargets(objects,objectTree),observerRadius=Math.hypot(...(this.cameraFrame?.observer||[0,0,this.camera.distance])),throat=(this.configCache.bridgeRadius||1)/2;return {...this.state,...this.getRenderStats(),playbackSpeedLimit:this.playbackSpeedLimit(),effectivePlaybackSpeed:this.effectivePlaybackSpeed(),orbitDisplayPeriodSeconds:this.orbitDisplayPeriodSeconds(),flight:this.getFlightState(),travelTransfer:this.getTravelState(),autopilot:autopilotState(this),manualDriveEligibility:this.getManualDriveEligibility(),mergerProgress:this.mergerProgress||0,mergerComplete:!!this.mergerComplete,objectTree,lastTreeError:this.lastTreeError||'',driveId:this.driveId||null,objectContext:this.getObjectContext(),bridgeRegion:observerRadius>throat*1.04?'near':observerRadius<throat*.96?'far':'throat',bridgePhase:this.getBridgeStage().phase,sceneId:this.sceneId,vrActive:!!this.xr?.active,vrError:this.xr?.lastError||'',photoActive:this.photoActive,camera:{...this.camera},distance:this.cameraFrame?Math.hypot(...this.cameraFrame.observer)/this.massScale:this.camera.distance/this.massScale,worldDistance:this.cameraFrame?Math.hypot(...this.cameraFrame.observer):this.camera.distance,horizonRg:horizonRg(this.state.spin),iscoRg:iscoRg(this.state.spin),presentationPaused:this.presentationPaused,objectCount:this.objects.length,travel:this.travel,maxObjects:MAX_SCENE_OBJECTS,renderedObjectCount:this.objectCount||0,gpuObjectLimit:this.gpuObjectLimit||12,uniformVectorLimit:this.uniformVectorLimit||null,viewYaw:this.camera.lookYaw*180/Math.PI,viewPitch:this.camera.lookPitch*180/Math.PI,selectedId:this.selectedId,focusId:this.focusId,focusMode:this.focusMode,focusLabel:sceneTargets.find(t=>t.id===this.focusId)?.label||null,warpObjectId:this.warpObjectId,bridgeObjectId:this.bridgeObjectId,cameraDistanceMeters:(this.focusId?(this.cameraFrame?.subjectRange??0):observerRadius)*REFERENCE_RG_METERS,objects,sceneTargets,warpTravelMeters:this.warpTravelWorld*REFERENCE_RG_METERS,warpSpeedMetersPerSecond:this.warpSpeedWorld()*REFERENCE_RG_METERS};}
 fillHoles(){
  const s=this.state,m=this.massScale,h=this.holeData,previous=Array.from(h);h.fill(0);h[3]=m;this.mergerProgress=0;this.mergerComplete=false;this.holeVelocities=[[0,0,0],[0,0,0]];
  this.cancellationFlat=false;this.cancellationFraction=1;
  if(s.binary){
   const total=m*(1+s.binaryRatio),initialSecondary=m*s.binaryRatio,duration=s.mergerDuration||45;
   const elapsed=s.binaryMotion==='merger'?clamp(this.time/duration,0,1):0;
   const closeApproach=s.mergerOutcome==='close-approach'&&s.whiteHole!==s.secondaryWhiteHole;
   // The mixed encounter levels off outside contact, with both fields still present.
   const progress=closeApproach?elapsed*(1-.5*elapsed):elapsed;
   const t=clamp(progress/.82,0,1),smooth=t*t*(3-2*t),fusion=clamp((progress-.82)/.18,0,1),blend=fusion*fusion*(3-2*fusion),secondary=initialSecondary*(1-blend),primary=total-secondary;
   const initialD=s.binarySeparation*m,d=initialD*(1-smooth)+.3*total*smooth,omega=15*Math.sqrt(total/Math.pow(initialD,3)),angle=this.componentOrbitPhase('secondary',omega)-30*progress**3,r1=d*secondary/total,r2=d*primary/total;
   const dp=elapsed>0&&elapsed<1?(closeApproach?1-elapsed:1)/duration:0,dsmooth=t>0&&t<1?6*t*(1-t)*dp/.82:0,dd=(.3*total-initialD)*dsmooth,df=fusion>0&&fusion<1?6*fusion*(1-fusion)*dp/.18:0,dm2=-initialSecondary*df,da=-omega-90*progress*progress*dp,dr1=(dd*secondary+d*dm2)/total,dr2=(dd*primary-d*dm2)/total;
   this.holeVelocities=[[Math.cos(angle)*dr1-Math.sin(angle)*r1*da,0,Math.sin(angle)*dr1+Math.cos(angle)*r1*da],[-Math.cos(angle)*dr2+Math.sin(angle)*r2*da,0,-Math.sin(angle)*dr2-Math.cos(angle)*r2*da]];
   h[0]=Math.cos(angle)*r1;h[2]=Math.sin(angle)*r1;h[3]=primary;h[4]=-Math.cos(angle)*r2;h[6]=-Math.sin(angle)*r2;h[7]=secondary;this.mergerProgress=progress;this.mergerComplete=progress>=1;
   if(this.mergerComplete){h[4]=h[5]=h[6]=0;h[7]=0;this.holeVelocities=[[0,0,0],[0,0,0]];}
  }
  if(s.binary&&s.binaryMotion==='merger'&&s.mergerOutcome==='illustrative-cancellation'&&s.whiteHole!==s.secondaryWhiteHole){
   const duration=s.mergerDuration||45,pair=illustrativeCancellationPair({primaryMass:m,secondaryMass:m*s.binaryRatio,primarySpin:s.spin,secondarySpin:s.secondarySpin,initialSeparation:s.binarySeparation*m,progress:this.time/duration});
   const omega=15*Math.sqrt(m*(1+s.binaryRatio)/Math.pow(s.binarySeparation*m,3)),angle=this.componentOrbitPhase('secondary',omega)-30*pair.progress**3,da=pair.complete?0:-omega-90*pair.progress**2/duration;
   const d=pair.separation,dd=pair.separationRate/duration,r1=d*pair.primaryOrbitFraction,r2=d*pair.secondaryOrbitFraction,dr1=dd*pair.primaryOrbitFraction,dr2=dd*pair.secondaryOrbitFraction,co=Math.cos(angle),si=Math.sin(angle);
   h[0]=co*r1;h[2]=si*r1;h[3]=pair.primary;h[4]=-co*r2;h[6]=-si*r2;h[7]=pair.secondary;
   this.holeVelocities=[[co*dr1-si*r1*da,0,si*dr1+co*r1*da],[-co*dr2+si*r2*da,0,-si*dr2-co*r2*da]];
   this.mergerProgress=pair.progress;this.mergerComplete=pair.complete;this.cancellationFlat=pair.flat;this.cancellationFraction=pair.remainingFraction;
  }
  this.configCache.horizon=[h[3]*horizonRg(s.spin),h[7]*horizonRg(s.secondarySpin)];
  if(s.binaryMotion==='merger'&&s.binary){const separation=Math.hypot(h[0]-h[4],h[2]-h[6]);this.configCache.diskOuter=[0,1].map(k=>{const mass=h[k*4+3],other=h[(1-k)*4+3],extent=(k?s.secondaryDiskOuter:s.diskOuter)*mass;return mass<=0?0:other<=0?extent:Math.min(extent,.65*separation*rocheFraction(mass/other));});}
  if(h.some((v,i)=>v!==previous[i]))this.holeRevision=(this.holeRevision||0)+1;
 }
 protectObserver(){
  if(this.state.interiorView&&this.state.spectrum==='geometry')return;
  if(this.state.viewMode==='free'){if(this.freePosition)this.freePosition=this.safeObserver(this.freePosition);if(this.freeTarget)this.freeTarget=this.safeObserver(this.freeTarget);return;}if(!this.state.blackHole||this.focusId)return;
  if(!this.state.binary){this.camera.distance=Math.max(this.minDistance,this.camera.distance);return;}
  const c=this.camera,dir=[Math.cos(c.pitch)*Math.sin(c.yaw),Math.sin(c.pitch),Math.cos(c.pitch)*Math.cos(c.yaw)];
  for(let k=0;k<2;k++){const o=k*4,h=this.holeData,rr=this.configCache.horizon[k]*1.012,x=dir[0]*c.distance-h[o],y=dir[1]*c.distance-h[o+1],z=dir[2]*c.distance-h[o+2];if(x*x+y*y+z*z<rr*rr){const along=dir[0]*h[o]+dir[1]*h[o+1]+dir[2]*h[o+2],perp=h[o]*h[o]+h[o+1]*h[o+1]+h[o+2]*h[o+2]-along*along;c.distance=Math.max(.05*this.massScale,along+Math.sqrt(Math.max(0,rr*rr-perp))+.02*this.massScale);this.target.distance=c.distance;}}
 }
 radialMotionAvailable(object){
  return !!this.state.blackHole&&!this.state.bridge&&object.placement!=='local'&&(!object.parentId||object.parentId==='primary')&&
   !['waypoint','ring','belt','disk','jets','dyson','anomaly'].includes(object.type)&&object.id!==this.driveId&&!object.drivePosition&&!(this.state.warp&&object.id===this.warpObjectId);
 }
 effectiveBodyMotion(object){
  return object.motion&&object.motion!=='orbit'&&this.radialMotionAvailable(object)?object.motion:'orbit';
 }
 // A supported lookout has zero local speed in the dragging ZAMO frame.
 // Its Boyer–Lindquist longitude still advances even though its radius is fixed.
 lookoutState(object,size,sceneTime=this.time){
  if(this.effectiveBodyMotion(object)!=='horizon'||this.state.binary||this.state.whiteHole)return null;
  const rg=this.massScale,h=this.configCache.horizon[0],radius=compactExteriorRadius(h,size),x=radius/rg,a=this.state.spin;
  const H=x*x+a*a+2*a*a/x,delta=(radius-h)/rg;
  const lapse=Math.sqrt(delta*(delta+2*Math.sqrt((1-a)*(1+a)))/H);
  const omega=2*a/(x*H)*LIGHT_SPEED/(rg*REFERENCE_RG_METERS);
  return {radius,lapse,omega,azimuth:omega*DESCENT_SECONDS_PER_SCENE_SECOND*Math.max(0,sceneTime-(object.motionEpoch||0))};
 }
 usesFreefall(object){
  return object.motion==='infall'&&this.radialMotionAvailable(object)&&!this.state.binary&&!this.state.whiteHole;
 }
 infallExteriorRadius(object,size){
  const horizon=this.configCache.horizon[0],minimum=compactExteriorRadius(horizon,size);
  // Leave enough *actual* room for the nine-suit-radius lens arm on the
  // inward side of a complete orbit. Positions and crew telemetry share it.
  return this.sceneId==='radiant-descent'&&object.type==='astronaut'?Math.max(minimum,horizon+Math.max(.018*this.massScale,12*size)):minimum;
 }
 infallState(object,size,sceneTime=this.time){
  const m=this.massScale,exterior=this.infallExteriorRadius(object,size),start=Math.max(exterior+.5*m,object.radius*m),elapsed=Math.max(0,sceneTime-(object.motionEpoch||0));
  if(this.usesFreefall(object)){
   const duration=this.sceneId==='radiant-descent'&&object.type==='astronaut'?BLUE_FIRE_ARRIVAL:75;
   const R=REFERENCE_RG_METERS,r0=Math.max(exterior+.5*m,Math.hypot(object.orbitMeters?object.orbitMeters/R:object.radius*m,object.orbitMeters?(object.heightMeters||0)/R:(object.height||0)*m));
   const freefall=sampleEquatorialFreefall(m*R,this.state.spin,r0*R,exterior*R,elapsed/duration,this.sceneId==='radiant-descent'&&object.type==='astronaut'?'visual':'default');
   if(freefall)return {freefall,duration,radius:freefall.radiusMeters/R,height:0,radialSpeed:freefall.radialMetersPerFraction/(R*duration),heightSpeed:0,atGap:elapsed>=duration};
  }
  if(this.sceneId==='radiant-descent'&&object.type==='astronaut'){
   // The cubic aims at the horizon; take its incoming state when it first
   // intersects the exterior clearance. Do not replace it with a hover.
   const H=this.configCache.horizon[0],q=Math.cbrt((exterior-H)/(start-H)),u=Math.max(0,1-elapsed/BLUE_FIRE_ARRIVAL),w=q+(1-q)*u,den=1+q+q*q;
   const progress=u*(w*w+w*q+q*q)/den,rate=-3*w*w/(BLUE_FIRE_ARRIVAL*den),acc=6*w*(1-q)/(BLUE_FIRE_ARRIVAL**2*den);
   return {radius:exterior+(start-exterior)*progress,height:object.height*m*progress,radialSpeed:(start-exterior)*rate,heightSpeed:object.height*m*rate,radialAcceleration:(start-exterior)*acc,heightAcceleration:object.height*m*acc,atGap:u===0};
  }
  if(this.sceneId==='radiant-descent'){
   const remaining=Math.max(0,1-elapsed/10),progress=remaining**3,rate=elapsed<10?-3*remaining*remaining/10:0;
   return {radius:exterior+(start-exterior)*progress,height:object.height*m*progress,radialSpeed:(start-exterior)*rate,heightSpeed:object.height*m*rate,radialAcceleration:(start-exterior)*6*remaining/100,heightAcceleration:object.height*m*6*remaining/100};
  }
  const progress=Math.exp(-elapsed/75),radius=exterior+(start-exterior)*progress,height=object.height*m*radius/start;
  return {radius,height,radialSpeed:-(radius-exterior)/75,heightSpeed:-(height-object.height*m*exterior/start)/75,radialAcceleration:(radius-exterior)/75**2,heightAcceleration:(height-object.height*m*exterior/start)/75**2};
 }
 driveGeometryPose(){
  const object=this.driveId?(this.objectById?.get(this.driveId)||this.objects.find(o=>o.id===this.driveId)):null,f=object?.flight;
  return object?[object.id,object.parentId,object.placement,!!f?.orbitHold,f?.speed||0,f?.travelDirection||1,f?.escapeBlend||0,f?.visualJet||0,f?.thrust||0,...(object.drivePosition||[]),...(object.driveBasis||[]).flat(),...(f?.velocity||[])]:[];
 }
 fillObjects(){
  const metadataChanged=this.lastGeometryRevision!==this.geometryRevision||this.lastGeometryCount!==this.objects.length||this.geometryObjects!==this.objects;
  // A paused Type II view can change scale without time or geometry edits.
  // Rebuild on this transition before mounting the local camera or publishing a frame.
  const janusView=janusViewChart(this);
  const toroidOverview=this.objectById?.get(this.focusId)?.catalogId===TOROID_ID;
  const atlasFocus=this.sceneId==='kardashev-2'&&(!this.focusId||this.objectById?.get(this.focusId)?.catalogId===K2_GRID);
  const pose=this.driveGeometryPose(),samePose=this.lastGeometryDrivePose?.length===pose.length&&pose.every((v,i)=>v===this.lastGeometryDrivePose[i]);
  // Controller, clock, annotation and render passes commonly request the same
  // frame. Reuse the logical catalog when the driven pose has not changed;
  // swept horizon checks and orbit-return blending must still run explicitly.
  if(!metadataChanged&&this.lastJanusView===janusView&&this.lastAtlasFocus===atlasFocus&&this.lastToroidOverview===toroidOverview&&this.lastHabitatClockRevision===this.habitatClockRevision&&this.lastGeometryTime===this.time&&this.lastGeometryWarp===this.state.warpFactor&&this.lastGeometryHoles===(this.holeRevision||0)&&samePose&&!this.clockSweepStarts?.size&&!this.objects.some(o=>o.driveReturn)){this.packRenderObjects(this.cameraFrame);return this.objectCount;}
  const previousFrames=this.frameById||new Map();
  this.lastJanusView=janusView;this.lastAtlasFocus=atlasFocus;this.lastToroidOverview=toroidOverview;this.lastHabitatClockRevision=this.habitatClockRevision;
  this.lastGeometryTime=this.time;this.lastGeometryWarp=this.state.warpFactor;this.lastGeometryRevision=this.geometryRevision;this.lastGeometryCount=this.objects.length;this.lastGeometryHoles=this.holeRevision||0;
  const s=this.state,m=this.massScale,b=this.configCache.primaryBasis,h=this.holeData;
  const holeVelocity=k=>this.holeVelocities?.[k]||[0,0,0];
  // Orbital planes, masses and body dimensions change only with a geometry
  // revision. Keep every catalog body in the logical model, but do not rebuild
  // its static transforms and hierarchy on every animation frame.
  if(metadataChanged){
   this.geometryObjects=this.objects;this.objectById=new Map(this.objects.map(o=>[o.id,o]));this.barycentricByParent=new Map(this.objects.filter(o=>o.barycentric).map(o=>[o.parentId,o]));
   this.orbitGeometryById=new Map();this.orbitPairs=new Map();
   // In the flat tour chart each ringed world sits below its own parking
   // plane. Saturn's rings must not lift the Earth and Moon orbits.
   this.tourClearances=new Map();
   if(this.sceneId==='solar-system'||this.sceneId==='enterprise-solar-tour'){
    const ship=this.objects.find(o=>o.type===(this.sceneId==='solar-system'?'shuttle':'enterprise'));
    for(const o of this.objects)if(o.type==='ring'||o.type==='disk')this.tourClearances.set(o.parentId,orbitClearance(this,ship,o.parentId));
   }
   for(const object of this.objects){
    // An ISS with explicit Earth-equatorial elements follows its inclined orbit;
    // flight-route parking circles retain their level docking planes.
    const parking=isParkingCraft(object)&&!(object.type==='iss'&&object.orbitReferenceFrame==='equatorial'),parent=this.objectById.get(object.parentId),equator=parking?0:radians(String(object.orbitReferenceFrame||'').toLowerCase()==='equatorial'?(parent?.axialTilt||0):0),inc=parking?0:radians(object.orbitInclination||0),node=parking?0:radians(object.orbitNode||0),peri=parking?0:radians(object.argumentPeriapsis||0);
    const ci=Math.cos(inc),si=Math.sin(inc),cn=Math.cos(node),sn=Math.sin(node),ce=Math.cos(equator),se=Math.sin(equator);
    const rotate=v=>{const y=v[1]*ci-v[2]*si,z=v[1]*si+v[2]*ci,xx=v[0]*cn+z*sn,zz=-v[0]*sn+z*cn;return transform(b,[xx,y*ce-zz*se,y*se+zz*ce]);};
    const e=parking?0:object.eccentricity||0,height=parking?Math.max(orbitClearance(this,object,object.parentId),(object.routeParkingHeightMeters||0)/REFERENCE_RG_METERS):(object.orbitMeters?(object.heightMeters||0)/REFERENCE_RG_METERS:(object.height||0)*m);
    const compact=object.type==='blackhole'||object.type==='whitehole',stellarSource=compact?{...object,massSolar:object.massSolar||10,radiusMeters:1,angularVelocity:0}:object,stellar=object.type==='star'||compact?stellarInfo(stellarSource,this.time):null;
    this.orbitGeometryById.set(object.id,{omega:this.orbitalOmega(object),radius:this.objectRadius(object),mass:this.objectMassSolar(object),stellar,stellarSource,compact,style:object.type==='star'?STELLAR_STYLE_IDS.indexOf(object.starStyle):['rocky','gas','ice','ocean'].indexOf(object.planetStyle),e,minorRatio:Math.sqrt(1-e*e),semiMajor:object.orbitMeters?object.orbitMeters/REFERENCE_RG_METERS:object.radius*m,periCos:Math.cos(peri),periSin:Math.sin(peri),basis:[rotate([1,0,0]),rotate([0,1,0]),rotate([0,0,1])],height:transform(b,[0,height*ce,height*se])});
    if(parent&&((OBJECT_CLASS[parent.type]===OBJECT_CLASS[object.type]&&!compactSatellite(object.type,this.objectMassSolar(object),parent.type,this.objectMassSolar(parent)))||object.barycentric))this.orbitPairs.set(parent.id,object);
   }
   for(const [parentId,object]of this.orbitPairs){const child=this.orbitGeometryById.get(object.id),parent=this.orbitGeometryById.get(parentId);child.pairRatio=child.mass/Math.max(1e-30,parent.mass+child.mass);}
  }
  const elapsed=this.time-this.warpTravelTime;
  if(elapsed<0){this.warpTravelWorld=0;this.warpTravelPosition=[0,0,0];}
  else if(elapsed>0&&this.driveId!==this.warpObjectId){const travel=elapsed*this.warpSpeedWorld(),ship=this.objectById.get(this.warpObjectId);this.warpTravelWorld+=travel;if(travel&&ship){const sine=Math.sin(ship.phase),cosine=Math.cos(ship.phase);for(let i=0;i<3;i++)this.warpTravelPosition[i]+=travel*(b[0][i]*sine-b[2][i]*cosine);}}
  this.warpTravelTime=this.time;this.objectFrames=[];if(metadataChanged)this.frameById=new Map();
  const put=(type,r,angle,size,baseColor,height=0,id=null,headingAngle=angle)=>{
   const x=Math.cos(angle)*r,z=Math.sin(angle)*r,ch=Math.cos(headingAngle),sh=Math.sin(headingAngle),bx=b[0],by=b[1],bz=b[2];
   const position=[h[0]+bx[0]*x+by[0]*height+bz[0]*z,h[1]+bx[1]*x+by[1]*height+bz[1]*z,h[2]+bx[2]*x+by[2]*height+bz[2]*z];
   const frame=[[bx[0]*-ch+bz[0]*-sh,bx[1]*-ch+bz[1]*-sh,bx[2]*-ch+bz[2]*-sh],by,[bx[0]*sh+bz[0]*-ch,bx[1]*sh+bz[1]*-ch,bx[2]*sh+bz[2]*-ch]];
   const entry=previousFrames.get(id)||{};Object.assign(entry,{id,type,index:-1,position,radius:type==='waypoint'?0:Math.max(1e-14,size),frame,angle,headingAngle,velocity:[0,0,0]});if(metadataChanged||!entry.tint)Object.assign(entry,{tint:baseColor,bodyParams:[0,.35,.35,1],massSolar:type==='star'?1:type==='planet'?3.00349e-6:1e-26,luminosity:1});
   this.objectFrames.push(entry);this.frameById.set(id,entry);return entry;
  };
  if(s.planet){const r=s.planetDistance*m,planetWorldMass=s.planetMass*3.00349e-6/(REFERENCE_MASS*1e6),omega=18*Math.sqrt((m+planetWorldMass)/(r*r*r));const entry=put('planet',r,this.componentOrbitPhase('planet',omega,1.15),this.bodyRadius('planet',s.planetRadius),this.configCache.planetColor,.10*m,'planet');entry.massSolar=s.planetMass*3.00349e-6;entry.velocity=add(holeVelocity(0),transform(b,[Math.sin(entry.angle)*r*omega,0,-Math.cos(entry.angle)*r*omega]));}
  const cycle=(this.time*.027*s.disruptionStrength)%1,stop=Math.max(2.1,horizonRg(s.spin)+.4),r=(s.starDistance-cycle*(s.starDistance-stop))*m,phase=.4-this.time*.32-cycle*3;
  this.tidalData.set([r,phase,cycle,s.disruptionStrength]);
  if(s.tidalStar){const size=this.bodyRadius('star',s.starRadius)*Math.pow(Math.max(.002,1-cycle),.6*s.disruptionStrength);put('star',r,phase,size,this.configCache.starColor,0,'tidalStar');}
  for(const obj of this.objects){
   const geometry=this.orbitGeometryById.get(obj.id),omega=geometry.omega,motion=this.effectiveBodyMotion(obj),fixedPhase=obj.placement==='local'||motion!=='orbit'||s.bridge&&obj.id===this.bridgeObjectId||s.warp&&obj.id===this.warpObjectId&&s.warpScenario!=='orbit';
   let radius=obj.placement==='local'?0:obj.radius*m,angle=fixedPhase?obj.phase:obj.phase-(this.time-(obj.epoch||0))*omega,headingAngle=angle,height=obj.placement==='local'?0:obj.height*m,infall=null;const size=obj.type==='star'&&obj.collapseEnabled?this.objectRadius(obj):geometry.radius;
   const lookout=motion==='horizon'?this.lookoutState(obj,size):null;
   if(motion!=='orbit'){
    if(lookout)angle-=lookout.azimuth;
    infall=obj.motion==='infall'?this.infallState(obj,size):null;if(infall?.freefall)angle-=infall.freefall.azimuth;radius=obj.motion==='horizon'?compactExteriorRadius(this.configCache.horizon[0],size):infall.radius;height=obj.motion==='horizon'?0:infall.height;headingAngle=angle+(obj.motion==='horizon'?Math.PI/2:-Math.PI/2);
   }
   if(s.warp&&obj.id===this.warpObjectId){if(s.warpScenario==='isolated'){radius=0;height=0;angle=obj.phase;}else if(s.warpScenario==='excursion'){const bubble=size*effectiveWarpRadius(s.warpFactor),near=this.configCache.horizon[0]+bubble+.18*m,far=Math.max(near+3*m,obj.radius*m);radius=near+(far-near)*(.5+.5*Math.cos(this.time*.16));angle=obj.phase;headingAngle=angle-Math.PI/2+Math.PI*(1-Math.tanh(Math.sin(this.time*.16)*8))/2;height=obj.height*m*.2;}}
   if(this.sceneId==='nasa-shuttle'&&obj.type==='shuttle'&&obj.placement==='orbit'&&this.driveId!==obj.id)headingAngle+=edgeParkingYaw(this,obj);
   const entry=put(obj.type,radius,angle,size,metadataChanged?color(obj.surfaceId>0?(obj.surfaceTint||'#ffffff'):obj.color,obj.type==='star'?'#ff9e40':obj.type==='probe'?'#d1deeb':'#0f4791'):previousFrames.get(obj.id)?.tint,height,obj.id,headingAngle);
   if(metadataChanged)Object.assign(entry,{...obj,name:obj.name,hullModel:obj.hullModel,index:-1,position:entry.position,radius:entry.radius,frame:entry.frame,headingAngle:entry.headingAngle,massSolar:geometry.mass});
   if(obj.hullModel==='heighliner')entry.type='heighliner';
   if(metadataChanged){
    entry.terrainSeed=null;
    if(obj.surfaceId>=22&&obj.surfaceId<=24){
     let hash=2166136261;
     for(const ch of String(obj.catalogId||obj.name||obj.id))hash=Math.imul(hash^ch.charCodeAt(0),16777619);
     hash=Math.imul(hash^(hash>>>16),0x85ebca6b);
     entry.terrainSeed=(hash>>>0)/4294967296;
    }
   }
   const style=geometry.style;
   if(metadataChanged)entry.bodyParams=['ring','belt','disk','jets'].includes(obj.type)?[['rocky','icy','metallic'].indexOf(obj.material||'rocky'),obj.innerRadiusRatio??.55,obj.thicknessRatio??.015,obj.opacity??.78]:[Math.max(0,style),obj.spots??.35,obj.corona??.35,obj.rotation??1];
   if(geometry.stellar){const compact=geometry.compact,info=obj.collapseEnabled?stellarInfo(geometry.stellarSource,this.time):geometry.stellar;entry.stellar=info;entry.collapsed=compact||info.collapsed;entry.spinParameter=info.spinParameter;entry.horizonRadius=info.horizonMeters/REFERENCE_RG_METERS;entry.innerHorizonRadius=info.innerHorizonMeters/REFERENCE_RG_METERS;entry.singularityRadius=info.singularityRadiusMeters/REFERENCE_RG_METERS;entry.whiteHole=obj.type==='whitehole';entry.radius=(entry.collapsed?info.horizonMeters:info.radiusMeters)/REFERENCE_RG_METERS;entry.massSolar=info.massSolar;entry.bodyParams=[compact?(obj.type==='whitehole'?9:8):Math.max(0,style),obj.spots??.35,entry.collapsed?-Math.max(1e-6,entry.horizonRadius/entry.radius):(obj.corona??.35),info.angularVelocity*18*REFERENCE_RG_METERS/LIGHT_SPEED];}
   if(['disk','jets'].includes(obj.type)){entry.diskPalette=obj.diskPalette||'physical';entry.bodyParams=obj.type==='disk'?[Math.max(0,ENUMS.diskStyle.indexOf(obj.diskStyle||'thermal')),obj.diskThickness??1,obj.diskDensity??1,0]:[obj.jetSpread??1,1,obj.jetIntensity??1,0];entry.massSolar=0;}
   entry.velocity=obj.placement==='local'?[0,0,0]:add(holeVelocity(0),transform(b,[Math.sin(angle)*radius*omega,0,-Math.cos(angle)*radius*omega]));
   if(motion==='horizon'){
    const v=lookout?lookout.radius*lookout.omega*DESCENT_SECONDS_PER_SCENE_SECOND:0;
    entry.velocity=add(holeVelocity(0),transform(b,[Math.sin(angle)*v,0,-Math.cos(angle)*v]));
   }
   if(infall?.freefall){
    // Positive Kerr azimuth is right-handed about the spin axis; the renderer's x,z angle increases the other way.
    const g=infall.freefall,radial=g.radialSpeedMetersPerSecond*18/LIGHT_SPEED,tangent=-g.angularVelocity*g.radiusMeters*18/LIGHT_SPEED;
    entry.velocity=add(holeVelocity(0),transform(b,[Math.cos(angle)*radial-Math.sin(angle)*tangent,0,Math.sin(angle)*radial+Math.cos(angle)*tangent]));
   }else if(infall){const radial=infall.radialSpeed;entry.velocity=add(holeVelocity(0),transform(b,[Math.cos(angle)*radial,infall.heightSpeed,Math.sin(angle)*radial]));}
   entry.luminosity=obj.type==='probe'?Math.pow(10,clamp(Number(obj.logLuminosity)||0,0,8)):1;
   if(obj.placement==='local')entry.position=[obj.x||0,obj.y||0,obj.z||0].map(v=>v/REFERENCE_RG_METERS);
   if(s.warp&&obj.id===this.warpObjectId&&s.warpScenario==='isolated'){entry.position=[...this.warpTravelPosition];entry.velocity=transform(b,[Math.sin(obj.phase)*this.warpSpeedWorld(),0,-Math.cos(obj.phase)*this.warpSpeedWorld()]);[obj.x,obj.y,obj.z]=entry.position.map(v=>v*REFERENCE_RG_METERS);}
   if(this.sceneId==='gravity-anomaly'&&obj.id===this.warpObjectId&&this.driveId!==obj.id){const field=this.objects.find(o=>o.type==='anomaly');if(field){const center=[field.x||0,field.y||0,field.z||0].map(v=>v/REFERENCE_RG_METERS),R=this.objectRadius(field),route=anomalyCruise(this.warpTravelWorld/Math.max(R*.25,1e-20),center,R);entry.position=route.position;entry.velocity=mul(route.forward,this.warpSpeedWorld());entry.frame=[unit(cross(b[1],route.forward)),b[1],route.forward];this.warpTravelPosition=[...entry.position];[obj.x,obj.y,obj.z]=entry.position.map(v=>v*REFERENCE_RG_METERS);}}
  }
  const bridgeElapsed=this.time-this.bridgeTravelTime;if(bridgeElapsed<0)this.bridgeTime=Math.max(0,this.time);else if(s.bridge&&s.bridgeTravel!==false&&this.driveId!==this.bridgeObjectId)this.bridgeTime+=bridgeElapsed;this.bridgeTravelTime=this.time;
  if(s.bridge){const ship=this.frameById.get(this.bridgeObjectId);if(ship){
   const physicalRadius=this.objectRadius(this.objectById.get(ship.id)),path=this.bridgeTravelerPath(),driving=this.objectById.get(ship.id)?.drivePosition;
   ship.position=driving?[...driving]:mul(b[2],path.r);
   const nearby=this.sceneId==='nearby-wormhole-loop';
   const conformal=nearby?nearbyBridgeScale(ship.position,b[2],this.configCache.bridgeRadius):bridgeConformal(driving?Math.hypot(...driving):path.r,this.configCache.bridgeRadius);
   if(nearby&&!driving)ship.velocity=mul(b[2],s.bridgeTravel?path.properSpeed/conformal:0);
   ship.physicalRadius=physicalRadius;ship.radius=physicalRadius/conformal;if(ship.collapsed){ship.horizonRadius=ship.radius;ship.innerHorizonRadius=0;ship.singularityRadius=0;}ship.headingAngle=path.headingAngle??(path.inward?0:Math.PI);if(Number.isFinite(path.headingAngle)){const c=Math.cos(path.headingAngle),sn=Math.sin(path.headingAngle);ship.frame=[b[0].map((v,i)=>-v*c+b[2][i]*sn),b[1],b[2].map((v,i)=>-v*c-b[0][i]*sn)];}else ship.frame=path.inward?[mul(b[0],-1),b[1],mul(b[2],-1)]:[b[0],b[1],b[2]];}}
  // Logical coordinates are resolved in doubles independently of the small
  // GPU list. A focused moon can therefore be reached even when it was culled.
  const resolved=new Set(),resolving=new Set(),pairs=this.orbitPairs,orbitVelocities=new Map(),orbitOffsets=new Map();
  const orbitOffset=object=>{
   if(orbitOffsets.has(object.id))return orbitOffsets.get(object.id);
   const sample=keplerOffset(this.orbitGeometryById.get(object.id),this.frameById.get(object.id)?.angle??this.currentPhase(object));
   orbitVelocities.set(object.id,sample.velocity);orbitOffsets.set(object.id,sample.position);return sample.position;
  };
  for(const id of ['planet','tidalStar']){const entry=this.frameById.get(id),paired=this.objects.find(o=>o.parentId===id&&o.type===(id==='planet'?'planet':'star'));if(entry&&paired){const primaryMass=id==='planet'?s.planetMass*3.00349e-6:1,ratio=this.objectMassSolar(paired)/Math.max(1e-30,primaryMass+this.objectMassSolar(paired));entry.position=add(entry.position,mul(orbitOffset(paired),-ratio));entry.velocity=add(entry.velocity||[0,0,0],mul(orbitVelocities.get(paired.id)||[0,0,0],-ratio));}}
  const resolve=object=>{
   if(resolved.has(object.id)||resolving.has(object.id))return;resolving.add(object.id);
   const entry=this.frameById.get(object.id),parent=this.objectById.get(object.parentId||object.referenceId),legacy=this.objectById.get(object.referenceId);
   if(entry&&(object.id!==this.bridgeObjectId||object.drivePosition||object.driveReturn)&&(object.id!==this.warpObjectId||s.warpScenario==='orbit'||object.waypointHoldId||object.drivePosition||object.driveReturn)){
    if(object.placement==='local'&&legacy){resolve(legacy);const reference=this.frameById.get(legacy.id),factor=reference.physicalRadius?reference.radius/reference.physicalRadius:1;entry.position=add(reference.position,transform(reference.frame,[object.x||0,object.y||0,object.z||0].map(v=>v/REFERENCE_RG_METERS*factor)));entry.headingAngle=reference.headingAngle+object.phase;entry.velocity=[...reference.velocity];}
    else if(object.placement==='orbit'&&parent){resolve(parent);const reference=this.frameById.get(parent.id);entry.position=['ring','belt','disk','jets','dyson'].includes(object.type)?[...reference.position]:add(reference.position,orbitOffset(object));entry.velocity=add(reference.velocity||[0,0,0],orbitVelocities.get(object.id)||[0,0,0]);
     const companion=object.orbitBarycenter?pairs.get(parent.id):null;if(companion){const ratio=this.orbitGeometryById.get(companion.id).pairRatio;entry.position=add(entry.position,mul(orbitOffset(companion),ratio));entry.velocity=add(entry.velocity,mul(orbitVelocities.get(companion.id)||[0,0,0],ratio));}
    }
    else if(object.placement==='orbit'&&['planet','tidalStar'].includes(object.parentId)){const reference=this.frameById.get(object.parentId);if(reference)entry.position=['ring','belt','disk','jets','dyson'].includes(object.type)?[...reference.position]:add(reference.position,orbitOffset(object));entry.velocity=add(reference.velocity||[0,0,0],orbitVelocities.get(object.id)||[0,0,0]);}
    else if(object.placement==='orbit'&&['primary','secondary'].includes(object.parentId)&&this.effectiveBodyMotion(object)==='orbit'){const k=object.parentId==='secondary'?1:0;entry.position=object.type==='dyson'?Array.from(h.slice(k*4,k*4+3)):add(Array.from(h.slice(k*4,k*4+3)),orbitOffset(object));entry.velocity=add(holeVelocity(k),orbitVelocities.get(object.id)||[0,0,0]);}
    const paired=pairs.get(object.id);if(paired){const ratio=this.orbitGeometryById.get(paired.id).pairRatio;entry.position=add(entry.position,mul(orbitOffset(paired),-ratio));entry.velocity=add(entry.velocity||[0,0,0],mul(orbitVelocities.get(paired.id)||[0,0,0],-ratio));}
    if(['disk','jets'].includes(object.type)&&parent){const reference=this.frameById.get(parent.id);entry.frame=reference.frame.map(v=>[...v]);entry.headingAngle=reference.headingAngle;entry.axialTilt=parent.axialTilt||0;entry.bodyParams[3]=reference.spinParameter||0;}
    if(this.driveId===object.id&&object.flight?.orbitHold&&(!this.janusRoutes?.[object.id]||this.janusRoutes[object.id].stage==='orbit')&&!(s.bridge&&object.id===this.bridgeObjectId&&this.autopilot?.kind==='bridge')){object.drivePosition=[...entry.position];object.flight.position=entry.position.map(v=>v*REFERENCE_RG_METERS);object.flight.velocity=(entry.velocity||[0,0,0]).map(v=>v*LIGHT_SPEED/18);object.flight.speed=Math.hypot(...object.flight.velocity);}
    if(object.drivePosition)entry.position=[...object.drivePosition];else if(object.driveReturn?.attitudeOnly){if(object.driveReturn.elapsed>=TURN_SECONDS)delete object.driveReturn;}else if(object.driveReturn){
     const t=Math.min(1,object.driveReturn.elapsed/3),smooth=t*t*(3-2*t),start=object.driveReturn.position;
     if(this.sceneId==='nearby-wormhole-loop'&&s.bridge&&object.id===this.bridgeObjectId){
      // Ease a pilot's lateral displacement back onto the moving coast line.
      // Blending two absolute positions would send the ship backwards across
      // the entire exterior if a throat crossing occurs during the handoff.
      const axis=b[2],throat=this.configCache.bridgeRadius,x=clamp(dot(start,axis),.5*throat,(NEARBY_MOUTH_SEPARATION-.5)*throat);
      const offset=start.map((v,i)=>(v-axis[i]*x)*(1-smooth));
      entry.position=nearbyBridgeOffset(entry.position,offset,axis,throat).position;
     }else entry.position=entry.position.map((v,i)=>start[i]*(1-smooth)+v*smooth);
     if(t>=1)delete object.driveReturn;
    }
    if(this.driveId===object.id&&object.driveBasis){entry.frame=object.driveBasis.map(v=>[...v]);if(!object.flight?.orbitHold)entry.velocity=object.flight?.velocity?mul(usesWarpHelm(object)&&this.transfer?.craftId!==object.id?warpVelocity(object.flight):object.flight.velocity,1/REFERENCE_RG_METERS):mul(entry.frame[2],(object.flight?.speed||0)/REFERENCE_RG_METERS);}
    else if(this.sceneId===PROXIMA_GATE_SCENE_ID&&object.id===this.bridgeObjectId&&object.driveBasis&&this.bridgeParking?.[object.id]){entry.frame=object.driveBasis;}
    else if(object.waypointHoldId&&object.waypointHoldBasis){entry.frame=object.waypointHoldBasis.map(v=>[...v]);entry.velocity=[0,0,0];}
    else if(!(this.sceneId==='gravity-anomaly'&&object.id===this.warpObjectId)){const a=entry.headingAngle,plane=this.orbitGeometryById.get(object.id).basis,ca=Math.cos(a),sa=Math.sin(a);entry.frame=[transform(plane,[-ca,0,-sa]),plane[1],transform(plane,[sa,0,-ca])];
     // Local-vertical / local-horizontal attitude: put the ISS truss across
     // the ground track, its local +Y toward the zenith, and +Z along-track.
     if(object.type==='iss'&&object.orbitReferenceFrame==='equatorial'){const [nadir,normal,along]=entry.frame;entry.frame=[normal,mul(nadir,-1),along];}
    }
    const local=this.janusRoutes?.[object.id],stationId=gateAnchorId(local);
    const station=stationId&&this.objectById.get(stationId);
    if(station?.type==='gate'){
     resolve(station);
     const host=this.frameById.get(stationId);
     entry.position=add(host.position,mul(local.berth,1/REFERENCE_RG_METERS));
     entry.velocity=add(host.velocity||[0,0,0],mul(local.localVelocity||[0,0,0],18/LIGHT_SPEED));
     entry.frame=object.driveBasis||(local.stage==='orbit'?gateBerthBasis(local.berth):entry.frame);
    }else if(local?.stage==='local'){
     if(object.driveBasis)entry.frame=object.driveBasis.map(v=>v.slice());entry.velocity=mul(local.localVelocity||mul(entry.frame[2],local.localSpeed||0),18/LIGHT_SPEED);
    }
    if(object.driveReturn?.basis)entry.frame=handoffAttitude(object.driveReturn,entry.frame);
    if(s.bridge&&object.type!=='waypoint'){entry.physicalRadius=this.objectRadius(object);entry.radius=entry.physicalRadius/(this.sceneId==='nearby-wormhole-loop'?nearbyBridgeScale(entry.position,b[2],this.configCache.bridgeRadius):bridgeConformal(Math.hypot(...entry.position),this.configCache.bridgeRadius));}
   }
   if(entry&&this.routeChartY!=null&&['planet','moon','planetoid','asteroid','star','blackhole','whitehole'].includes(entry.type)){
    const n=b[1];entry.position=add(entry.position,mul(n,this.routeChartY-(this.tourClearances?.get(entry.id)||0)-dot(entry.position,n)));
    if(entry.velocity)entry.velocity=add(entry.velocity,mul(n,-dot(entry.velocity,n)));
   }
   if(object.catalogId==='geometry-rain-tracer'){delete entry.rainChart;delete entry.gridRelativeVelocity;applyGeometryTracer(this,object,entry);}
   resolving.delete(object.id);resolved.add(object.id);
  };
  for(const object of this.objects)resolve(object);
  if(janusView)rebaseJanusFrames(this,janusView);
  if(s.warp&&this.warpObjectId)s.warpRadius=this.warpEnvelope(this.frameById.get(this.warpObjectId),s).radius;
  this.protectClockBodies();
  for(const entry of this.objectFrames){
   const object=this.objectById.get(entry.id);
   if(entry.type==='shuttle'){
    const m=this.dockingMission,sample=m?.craftId===entry.id&&m.sample;
    entry.dockActive=!!sample&&!!sample.docking;entry.dockExtension=sample?.extension||0;entry.dockRcs=sample?.rcs;entry.dockTorque=sample?.rcsTorque;
    entry.dockMainThrottle=sample?(sample.docking?0:sample.mainThrustG):undefined;
    if(sample)entry.velocity=mul(sample.velocity,18/LIGHT_SPEED);
    else if(this.transfer?.craftId===entry.id&&this.transfer.sample?.trimJets){
     entry.dockActive=true;entry.dockRcs=this.transfer.sample.trimJets;entry.dockMainThrottle=0;
    }
   }
   if(entry.type==='enterprise'){
    entry.warpImpulse=Number(s.warp&&entry.id===this.warpObjectId&&s.warpFactor>0);
    if(isJanusPod(object)){
     const helm=entry.id===this.driveId&&object.flight,route=this.janusRoutes?.[object.id];
     const thrust=isGateStage(route)?route.localThrustG:helm&&!helm.orbitHold?helm.thrust:0;
     entry.warpImpulse=clamp((thrust||0)/JANUS_THRUST_MAX_G,0,1);
    }
    const queue=this.flightSequences?.[entry.id],arc=queue?.active&&queue.orbitWait;
    if(arc){
     const {offset,jet}=warpArcSteering(arc),[right,up,nose]=entry.frame,c=Math.cos(offset),sn=Math.sin(offset);
     entry.frame=[add(mul(right,c),mul(nose,-sn)),up,add(mul(nose,c),mul(right,sn))];
     entry.headingAngle-=offset;entry.warpYawJet=jet;
    }else if(isJanusPod(object)&&this.navigationModes?.[entry.id]==='manual'&&this.driveId===entry.id){
     // A zero-throttle pod can still steer while riding a circular orbit.
     entry.warpYawJet=object.flight?.visualJet||0;
    }else entry.warpYawJet=explorerYawJet(this,object);
   }
   if(entry.type==='gate'){
    entry.frame=[[1,0,0],[0,1,0],[0,0,1]];
    entry.bodyParams=[this.gateOpenFor?.(entry.id)||0,0,0,1];
   }
   if(entry.type==='cylinder'){
    const scale=entry.radius*REFERENCE_RG_METERS/CYLINDER_BOUND,omega=CYLINDER_OMEGA/Math.sqrt(Math.max(1e-12,scale)),theta=(object.phase+this.time*DESCENT_SECONDS_PER_SCENE_SECOND*omega)%TAU;
    const axialFrame=a=>[[Math.cos(a),Math.sin(a),0],[-Math.sin(a),Math.cos(a),0],[0,0,1]];
    entry.bodyParams=[theta,object.dysonCutaway??0,0,0];entry.frame=axialFrame(theta);
    // The survey route above the agricultural coast keeps the service
    // spine and the far endcap visible as the landscape curls overhead.
    entry.cylinderRideFrame=axialFrame(theta+5.52);
   }
   if(entry.type==='habitat'){
    // The wheel follows station time outside compressed guided flight. The
    // hub and tracking camera remain inertial through every ring rotation.
    const model=this.getHabitatSpin(entry.id),tau=habitatWheelSeconds(object);
    const spin=2*Math.PI*(tau%model.periodSeconds)/model.periodSeconds;
    const basisAt=a=>{const cs=Math.cos(a),sn=Math.sin(a);return [transform(b,[-cs,0,-sn]),b[1],transform(b,[sn,0,-cs])];};
    entry.habitatHubFrame=basisAt(object.phase);
    // Both axial faces share the transfer spindle. Integrate its smooth speed
    // ramp on the wheel's display clock so it settles before capture and its
    // markings never jump when it spins up after release.
    const mission=this.dockingMission, stopped=mission?.stationId===entry.id&&(['orbit','acquire','approach','docked'].includes(mission.phase)||(mission.phase==='undock'&&(mission.sample?.rangeMeters??0)<2));
    const target=stopped?0:1, period=model.periodSeconds, omega=2*Math.PI/period;
    let d=object.transferSpindle;
    if(!d||tau<d.t)d=object.transferSpindle={t:tau,p:spin,a:1,b:1};
    const dt=Math.max(0,tau-d.t),duration=d.duration??period,x=Math.min(1,dt/duration),smooth=x*x*(3-2*x);
    const phase=(d.p+omega*(duration*(d.a*x+(d.b-d.a)*(x*x*x-.5*x*x*x*x))+d.b*Math.max(0,dt-duration)))%(2*Math.PI);
    if(d.b!==target)object.transferSpindle={t:tau,p:phase,a:d.a+(d.b-d.a)*smooth,b:target,duration:Math.min(6,period)};
    entry.drumFrame=basisAt(object.phase-phase);
    entry.bodyParams[0]=spin-phase;entry.bodyParams[1]=spin; // polar lock and stationary sphere, relative to wheel
    entry.headingAngle=object.phase-spin;entry.frame=basisAt(entry.headingAngle);
   }
   if(object?.catalogId==='swarm-aster'){
    const model=this.objects.find(o=>o.catalogId==='dyson-collectors'&&o.parentId===object.parentId),host=this.frameById.get(object.parentId);
    if(model&&host){
     const R=this.objectRadius(model)*REFERENCE_RG_METERS,omega=Math.sqrt(SOLAR_MU*this.parentMassSolar(model)/(R*R*R)),lane=SWARM_LANES[ASTER_LANE],pose=formationPose(lane,ASTER_BERTH,this.time*DESCENT_SECONDS_PER_SCENE_SECOND*omega);
     entry.position=add(host.position,mul(pose.radial,R/REFERENCE_RG_METERS*lane.radius));
     entry.velocity=add(host.velocity||[0,0,0],mul(pose.along,R/REFERENCE_RG_METERS*lane.radius*omega*DESCENT_SECONDS_PER_SCENE_SECOND*lane.rate));
     entry.frame=[pose.along,pose.n,pose.radial];entry.radius=R/REFERENCE_RG_METERS*pose.size;
    }
    entry.bodyParams=[4,0,0,0]; // Track the rendered formation without drawing a second copy.
   }
   if(object?.catalogId==='earth-elevator-network')entry.bodyParams=[6,networkPhase(this.time*DESCENT_SECONDS_PER_SCENE_SECOND),0,object.opacity??1];
   if(this.sceneId==='matrioshka-brain'&&entry.type==='star'&&this.objects.some(t=>t.parentId===entry.id&&brainTier(t.catalogId))){entry.brainStar=true;if(entry.bodyParams[0]===0&&entry.bodyParams[2]>=0)entry.bodyParams[0]=12;}
   const thermalTier=object&&brainTier(object.catalogId);if(thermalTier)entry.bodyParams=[5,(object.dysonCutaway>0?-1:1)*(1+thermalTier.index*.271),thermalTier.index,object.opacity??1];
   // The array overview enlarges the central disk as a marked scale cue.
   // Leave its catalog radius, mass and all physical orbital calculations intact.
   if(object?.catalogId==='toroid-sun'){
    if(entry.bodyParams[0]===0&&entry.bodyParams[2]>=0)entry.bodyParams[0]=12;
    entry.physicalRadius=this.objectRadius(object);entry.radius=toroidOverview?TOROID_SUN_DISPLAY_RADIUS/REFERENCE_RG_METERS:entry.physicalRadius;
   }
   if(object?.catalogId==='dyson-collectors'||object?.catalogId===TOROID_ID){
    const r=entry.radius*REFERENCE_RG_METERS,mu=SOLAR_MU*this.parentMassSolar(object);
    entry.bodyParams=[object.catalogId===TOROID_ID?8:3,this.time*DESCENT_SECONDS_PER_SCENE_SECOND*Math.sqrt(mu/(r*r*r)),0,object.opacity??1];
   }
   if(object?.catalogId==='shkadov-mirror'){
    const parent=this.frameById.get(object.parentId);
    entry.frame=[[1,0,0],[0,1,0],[0,0,1]];entry.bodyParams=[0,0,0,4];
    entry.massSolar=0;entry.velocity=parent?.velocity?[...parent.velocity]:[0,0,0];
   }else if(entry.type==='dyson'){
    const parent=this.frameById.get(object.parentId),radius=entry.radius*REFERENCE_RG_METERS;
    entry.dysonSpin=dysonSpin(radius,this.parentMassSolar(object));
    const omega=entry.dysonSpin?.angularVelocity||0,seconds=this.time*DESCENT_SECONDS_PER_SCENE_SECOND;
    // Keep longitude continuous on a live radius or stellar-mass edit. Store
    // its epoch-zero offset in the same saved field used by surface maps.
    this.dysonRates??=new WeakMap();
    const previous=this.dysonRates.get(object);
    if(previous!==undefined&&previous!==omega)object.surfaceRotationPhase=wrap((object.surfaceRotationPhase||0)+(previous-omega)*seconds);
    this.dysonRates.set(object,omega);
    const phase=wrap((object.surfaceRotationPhase||0)+seconds*omega);
    const cs=Math.cos(phase),sn=Math.sin(phase);
    entry.gardenFrame=[[cs,0,-sn],[0,1,0],[sn,0,cs]]; // A visitor on deck turns with their garden.
    entry.frame=[[1,0,0],[0,1,0],[0,0,1]]; // The cutaway and orbit camera stay fixed while the material turns.
    entry.bodyParams=[object.dysonCutaway??0,dysonIllumination(parent,radius),phase,object.catalogId==='ringworld'?1:0];
    entry.massSolar=0;entry.velocity=parent?.velocity?[...parent.velocity]:[0,0,0];
   }
   if(this.sceneId==='radiant-descent'&&object?.motion==='infall'&&!object.drivePosition){const forward=unit(Array.from(h.slice(0,3)).map((v,i)=>v-entry.position[i])),right=unit(cross(forward,b[1]));entry.frame=[right,cross(right,forward),forward];}
   if(object?.catalogId==='pelagia-ocean'&&object.planetStyle==='ocean'&&isPlanetarySurface(entry.type)){
    const k=object.parentId==='secondary'?1:0,center=Array.from(h.slice(k*4,k*4+3)),toward=center.map((v,i)=>v-entry.position[i]);
    const sep=Math.hypot(...toward)*REFERENCE_RG_METERS,phase=Math.atan2(dot(toward,b[2]),dot(toward,b[0])),cs=Math.cos(phase),sn=Math.sin(phase);
    const period=object.rotationPeriodSeconds||0,bodyPhase=(object.surfaceRotationPhase||0)+(object.tidallyLocked?phase:period?-this.time*18*REFERENCE_RG_METERS/LIGHT_SPEED*TAU/period:0);
    const regular=s.blackHole&&!s.binary&&object.parentId==='primary'&&object.placement==='orbit'&&this.effectiveBodyMotion(object)==='orbit'&&!(object.eccentricity||object.axialTilt||object.orbitInclination||object.heightMeters||object.height);
    const R=this.objectRadius(object)*REFERENCE_RG_METERS,spinPeriod=object.tidallyLocked?TAU/this.orbitGeometryById.get(object.id).omega*18*REFERENCE_RG_METERS/LIGHT_SPEED:period;
    const tide=pelagiaTide({radiusMeters:R,planetSolar:this.objectMassSolar(object),holeSolar:Math.max(0,h[k*4+3])*REFERENCE_MASS*1e6,separationMeters:sep,spinPeriod,rockPhase:wrap(bodyPhase-phase),orbitOK:regular,lastLevel:entry.oceanTide?.levelMeters});
    // Follow fixed ground in the tide study. A planet-to-hole tracking
    // frame holds both crests on screen and hides their travel over the coasts.
    const cg=Math.cos(bodyPhase),sg=Math.sin(bodyPhase);
    entry.crustCameraFrame=[transform(b,[cg,0,sg]),b[1],transform(b,[-sg,0,cg])];
    entry.oceanTide=tide;entry.coreRadius=R/REFERENCE_RG_METERS;entry.radius=tide.boundMeters/REFERENCE_RG_METERS;
    entry.shapeAxes=tide.seaAxesMeters.map((v,i)=>(v+(i===0?tide.crestMeters:0))/R);entry.shapeStyle='pelagia';entry.tidalBasis=[transform(b,[cs,0,sn]),b[1],transform(b,[-sn,0,cs])];
    delete entry.waterCap;
   }else if(s.blackHole&&object?.tidalDeformation>0&&object.planetStyle==='ocean'&&isPlanetarySurface(entry.type)){
    const shape=tidalShape(entry.position,Array.from(h.slice(0,3)),b,object.tidalDeformation);
    entry.shapeAxes=shape.axes;entry.coreRadius=this.objectRadius({...object,shapeAxes:[1,1,1]});entry.radius=entry.coreRadius*shape.boundRatio;entry.waterCap=shape.waterCap;
    entry.axialTilt=shape.tilt*180/Math.PI;entry.surfaceRotationPhase=shape.phase;
    entry.rotation=0;entry.rotationPeriodSeconds=0;entry.tidallyLocked=false;entry.shapeStyle='watercap';
    const ct=Math.cos(shape.tilt),st=Math.sin(shape.tilt),cp=Math.cos(shape.phase),sp=Math.sin(shape.phase);
    entry.tidalBasis=[transform(b,[cp,-st*sp,ct*sp]),transform(b,[0,ct,st]),transform(b,[-sp,-st*cp,ct*cp])];
   }else if(entry.tidalBasis){delete entry.oceanTide;delete entry.crustCameraFrame;delete entry.tidalBasis;delete entry.waterCap;delete entry.coreRadius;entry.shapeAxes=object?.shapeAxes;entry.shapeStyle=object?.shapeStyle;entry.axialTilt=object?.axialTilt;entry.surfaceRotationPhase=object?.surfaceRotationPhase;entry.rotation=object?.rotation;entry.rotationPeriodSeconds=object?.rotationPeriodSeconds;entry.tidallyLocked=object?.tidallyLocked;}
  }
  const solarGrid=this.objectFrames.find(v=>v.catalogId===K2_GRID);
  this.solarPorts=solarGrid?applySolarAtlas(this.objectFrames,solarGrid,this.focusId,this.time):null;
  // A conservative logical bound is retained for camera and validation. The
  // GPU optical domain is still capped by the selected visible geometry.
  for(const entry of this.objectFrames)this.configCache.bounds=Math.max(this.configCache.bounds,Math.hypot(...entry.position)+entry.radius*3);
  if(this.state.viewMode==='free'&&this.freeReferenceId){const reference=this.getFocusFrame(this.freeReferenceId);if(reference&&this.freeReferencePosition&&this.freePosition&&this.freeTarget){const delta=reference.position.map((v,i)=>v-this.freeReferencePosition[i]);this.freePosition=add(this.freePosition,delta);this.freeTarget=add(this.freeTarget,delta);}this.freeReferencePosition=reference?[...reference.position]:null;}
  this.anomalyFrames=this.anomalyObjects?.length?this.anomalyObjects.map(o=>this.frameById.get(o.id)).filter(f=>f&&(!this.lastJanusView||f.janusChart===this.lastJanusView)):null;
  this.lastGeometryDrivePose=this.driveGeometryPose();
  this.updateMeridianIrises();
  this.packRenderObjects(this.cameraFrame);return this.objectCount;
 }
 // Only the host advances the mechanism. Repacking, rendering a still and
 // replaying worker snapshots all reuse precisely the same aperture.
 updateMeridianIrises(seconds=0){
  if(!this.meridianCraft?.length)return;
  const dt=Math.min(.1,Math.max(0,seconds));let sources;
  for(const craft of this.meridianCraft){
   const f=this.frameById?.get(craft.id);if(!f)continue;
   let value=this.meridianIrises[craft.id];
   if(!Number.isFinite(value)||dt>0){
    const target=meridianIrisDemand(f.position,sources??=meridianRadiationSources(this));
    if(!Number.isFinite(value))value=target;
    else{
     // Run on visible seconds so a fast-forwarded flyby still moves blades
     // across several frames; withdrawal is deliberately a little slower.
     value+=(target-value)*(-Math.expm1(-dt/(target>value ? .55 : .8)));
     if(Math.abs(target-value)<.001)value=target;
    }
    if(value!==this.meridianIrises[craft.id])this.meridianIrisRevision=(this.meridianIrisRevision||0)+1;
    this.meridianIrises[craft.id]=value;
   }
   f.irisClosure=value;
   if(f.index>=0&&this.renderObjects?.[f.index]===f)this.bodyParamData[f.index*4]=value;
  }
 }
 // A reversible presentation boundary keeps astronomical manual warp travel
 // from feeding enormous local optical domains to a mobile renderer. Objects
 // and their original orbit remain intact for Exit Drive.
 updateDriveEnvironment(obj,dt){
  const f=obj?.flight;if(!f)return;let desired=0;
  if(usesWarpHelm(obj)&&!this.state.bridge&&!this.transfer?.active&&!f.orbitHold){const parent=this.getFocusFrame(obj.parentId),center=parent?parent.position.map(v=>v*REFERENCE_RG_METERS):f.escapeAnchor||[0,0,0],distance=Math.hypot(...f.position.map((v,i)=>v-center[i])),radius=Math.max(1,f.escapeRadiusMeters||1),x=clamp((distance/radius-2)/3,0,1);desired=x*x*(3-2*x);}
  f.escapeBlend=(f.escapeBlend||0)+(desired-(f.escapeBlend||0))*(1-Math.exp(-dt*2.8));if(Math.abs(f.escapeBlend-desired)<1e-4)f.escapeBlend=desired;
 }
 isDriveOpenSpace(){return (this.sceneId!=='shuttle-space'||this.focusId===this.driveId)&&!this.state.bridge&&!this.transfer?.active&&(this.objectById?.get(this.driveId)?.flight?.escapeBlend||0)>.999;}
 displayState(){
  // Procedural horizons, discs and nebulae belong to the departure chart too.
  // Keep the source scene intact so returning restores it at its current time.
  if(this.lastJanusView==='deep')return {...this.state,blackHole:false,binary:false,disk:false,jets:false,secondaryDisk:false,secondaryJets:false,planet:false,tidalStar:false,bridge:false,nebula:false,nebulaVolume:false,gravitationalWaves:false,horizonGuide:false};
  return this.isDriveOpenSpace()?{...this.state,blackHole:false,binary:false,disk:false,jets:false,secondaryDisk:false,secondaryJets:false,planet:false,tidalStar:false,nebula:this.sceneId==='warp-lab'&&this.state.nebula}:this.state;}
 warpGridLocalPatch(){return !!this.warpObjectId;}
 // The isolated lab's world sheet stays level and at a fixed height as the
 // ship accelerates, turns or changes bubble radius. A level side camera
 // would otherwise sit exactly in the sheet and see only its edge.
 gridWorldElevation(){
  if(this.sceneId!=='warp-lab'||this.hasWarpGridNeighbor)return 0;
  return -1.25*(this.frameById?.get(this.warpObjectId)?.radius||0);
 }
 warpGridState(warp,radius){
  // In a mixed scene the nearby sheet is a ship-frame chart, independent
  // of the ephemeris, galactic coordinates, and the current bubble radius.
  if(warp?.type==='enterprise'&&(this.sceneId==='warp-lab'||this.warpGridLocalPatch()))return {offset:[this.warpLocalGridPhase||0,0],rotation:[1,0]};
  const flight=warp&&warp.id===this.driveId?this.objectById.get(warp.id)?.flight:null;
  if(warp?.type==='enterprise'&&flight?.mode==='warp')return {offset:[flight.gridPhase||0,0],rotation:[1,0]};
  const wrap=v=>((v%4096)+4096)%4096,k=this.configCache;
  return {offset:warp?[wrap(dot(warp.position,k.primaryBasis[0])/radius),wrap(dot(warp.position,k.primaryBasis[2])/radius)]:[0,0],rotation:warp?[dot(warp.frame[2],k.primaryBasis[0]),dot(warp.frame[2],k.primaryBasis[2])]:[1,0]};
 }
 // The laboratory sky is an all-sky background, even after leaving the origin.
 // Only the highest Drive speeds wash it out. Use smoothed motion, not the slider.
 labNebulaVisibility(motion){
  if(!motion.active||this.navigationModes?.[this.driveId]!=='manual')return 1;
  const warp=warpForSpeed(motion.beta*LIGHT_SPEED),t=clamp((warp-5)/(9.9999-5),0,1);
  return 1-t*t*(3-2*t);
 }
 warpMotionState(){
  const pilot=this.sceneId==='shuttle-space'&&this.focusId!==this.driveId?null:this.objectById?.get(this.driveId),s=this.state;
  const isolated=pilot?.parentId==='space'&&!s.blackHole&&!s.binary&&!s.planet&&!s.tidalStar&&!s.bridge&&!this.objects.some(o=>['star','planet','moon','planetoid','asteroid','blackhole','whitehole','anomaly'].includes(o.type));
  const flight=pilot?.flight,guided=this.transfer?.active&&this.transfer.craftId===pilot?.id;
  const beta=pilot?.type==='enterprise'&&!s.bridge&&flight&&flight.mode!=='impulse'?Math.max(0,flight.starBeta||0):0;
  // At planetary speeds the sky joins the parked sky without changing its
  // orientation. Once at warp, use the very same exposure and scroll as Drive.
  const w=clamp((warpForSpeed(beta*LIGHT_SPEED)-.1)/.9,0,1);
  const blend=pilot?.type==='enterprise'&&!s.bridge&&flight?(guided?w*w*(3-2*w):isolated?1:flight.escapeBlend||0):0,active=blend>0&&flight.mode!=='impulse';
  return {active,blend,phase:active?(pilot.flight.starPhase||0):0,rate:warpStarRate(beta),beta};
 }
 // Compact cluster optics have their own fixed bank. Ordinary surface slots
 // are never allowed to evict a horizon or its disc from the built-in cluster.
 fillClusterSources(origin=[0,0,0]){
  const bank=this.clusterSourceBank||(this.clusterSourceBank={count:0,bodies:new Float32Array(96),params:new Float32Array(96),colors:new Float32Array(96),axes:new Float32Array(96),ids:[],depths:new Float64Array(24)});
  bank.count=0;bank.ids.length=0;for(const key of ['bodies','params','colors','axes'])bank[key].fill(0);
  const append=(id,position,horizon,mass,spin,inner,outer,tint,density,normal,thickness)=>{
   if(bank.count>=24||!(horizon>0&&mass>0))return;
   const offset=bank.count++*4;bank.ids.push(id);
   bank.bodies.set([...position.map((v,i)=>v-origin[i]),horizon],offset);
   bank.params.set([mass,spin,inner,outer],offset);bank.colors.set([...tint,density],offset);bank.axes.set([...normal,thickness],offset);
  };
  const s=this.displayState(),c=this.configCache;
  if(s.blackHole)for(let i=0;i<(s.binary?2:1);i++){
   const mass=this.holeData[i*4+3],disk=i?(s.secondaryDisk??s.disk):s.disk;
   append(i?'secondary':'primary',Array.from(this.holeData.slice(i*4,i*4+3)),c.horizon[i],mass,i?s.secondarySpin:s.spin,c.isco[i]*mass,disk?c.diskOuter[i]:0,
    i?color(s.secondaryDiskColor||s.diskColor):c.diskColor,disk?(i?s.secondaryDiskDensity??s.diskDensity:s.diskDensity):0,i?c.secondaryAxis:c.primaryAxis,i?s.secondaryDiskThickness??s.diskThickness:s.diskThickness);
  }
  const discs=new Map();for(const body of this.objectFrames)if(body.type==='disk'&&!discs.has(body.parentId))discs.set(body.parentId,body);
  for(const body of this.objectFrames){
   if(!body.collapsed&&!isCompactType(body.type))continue;
   const disc=discs.get(body.id),tilt=radians(body.axialTilt||0),normal=transform(c.primaryBasis,[0,Math.cos(tilt),Math.sin(tilt)]),outer=disc?.radius||0;
   append(body.id,body.position,body.horizonRadius||body.radius,(body.massSolar||0)/4300000,body.spinParameter||0,
    outer*(disc?.innerRadiusRatio??.46),outer,disc?.tint||[1,.8,.55],disc?.diskDensity??0,normal,disc?.diskThickness??.45);
  }
  // Nineteen cheap insertion-sort entries per frame permit one ordered lens
  // pass per pixel. No camera-dependent source eviction and no shader N² loop.
  const observer=this.cameraFrame?.observer||[0,0,0],forward=this.cameraFrame?.forward||[0,0,-1];
  for(let j=0;j<bank.count;j++)bank.depths[j]=(bank.bodies[j*4]+origin[0]-observer[0])*forward[0]+(bank.bodies[j*4+1]+origin[1]-observer[1])*forward[1]+(bank.bodies[j*4+2]+origin[2]-observer[2])*forward[2];
  for(let j=1;j<bank.count;j++)for(let k=j;k>0&&bank.depths[k]<bank.depths[k-1];k--){
   const depth=bank.depths[k];bank.depths[k]=bank.depths[k-1];bank.depths[k-1]=depth;
   const id=bank.ids[k];bank.ids[k]=bank.ids[k-1];bank.ids[k-1]=id;
   for(const key of ['bodies','params','colors','axes'])for(let n=0;n<4;n++){const a=k*4+n,b=(k-1)*4+n,v=bank[key][a];bank[key][a]=bank[key][b];bank[key][b]=v;}
  }
  return bank;
 }
 packRenderObjects(frame=this.cameraFrame,renderHeight=this.canvas.height){
  const values=frame?[...frame.observer,...(frame.eyeOffset||[]),...frame.forward,...frame.right,...frame.up,this.canvas.width,renderHeight,this.state.lensing,this.focusId,this.focusMode,this.driveId,this.warpObjectId,this.shaderObjectSlots()]:[];
  if(this.packedFrames===this.objectFrames&&this.packedView?.length===values.length&&values.every((v,i)=>v===this.packedView[i])){const focused=this.frameById?.get(this.focusId);if(frame){frame.inspectIndex=this.focusMode==='onboard'?-1:focused?.index??-1;frame.hideIndex=this.focusMode==='onboard'&&!['dyson','cylinder'].includes(focused?.type)?focused?.index??-1:-1;}return;}
  this.packedFrames=this.objectFrames;this.packedView=values;
  const all=this.isDriveOpenSpace()?this.objectFrames.filter(o=>o.id===this.driveId):this.hasWaypoints||this.anomalyObjects?.length?this.objectFrames.filter(o=>o.type!=='anomaly'&&o.type!=='waypoint'):this.objectFrames,limit=this.shaderObjectSlots(),selected=[],required=new Set();
  if(this.focusId)required.add(this.focusId);if(this.warpObjectId&&this.state.warp)required.add(this.warpObjectId);if(this.driveId)required.add(this.driveId);
  let ancestor=this.objectById?.get(this.focusId);while(ancestor?.parentId&&required.size<limit){required.add(ancestor.parentId);ancestor=this.objectById.get(ancestor.parentId);}
  for(const entry of all)if(['ring','belt','disk','jets','dyson'].includes(entry.type)&&(entry.parentId===this.focusId||required.has(entry.parentId)))required.add(entry.id);
  const rect=this.canvas.getBoundingClientRect(),aspect=Math.max(.1,rect.width/Math.max(1,rect.height)),fov=.83*Math.max(1,1.35/aspect),pixelHeight=Math.max(2,renderHeight||rect.height),selectionHeight=Math.max(2,rect.height);
  const lenses=this.state.lensing?all.filter(entry=>entry.collapsed||['star','blackhole','whitehole'].includes(entry.type)):[];
  if(this.state.lensing&&this.state.blackHole)for(let i=0;i<(this.state.binary?2:1);i++)if(this.holeData[i*4+3]>0)lenses.push({position:Array.from(this.holeData.slice(i*4,i*4+3)),massSolar:this.holeData[i*4+3]*4300000});
  const score=entry=>{
   if(!frame)return 1;
   const q=cameraRelative(entry.position,frame),depth=dot(q,frame.forward),distance=Math.hypot(...q);
   const radius=entry.rainChart&&this.state.spectrum==='geometry'?geometryBeadRadius(entry,Math.max(0,depth)*fov/selectionHeight):entry.brainStar?brainStarRadius(entry.radius,distance):entry.radius;
   entry.drawRadius=radius;
   const planetary=isPlanetarySurface(entry.type)&&!entry.collapsed,source=['star','blackhole','whitehole'].includes(entry.type)||entry.collapsed;
   let diameter=distance<=radius?Infinity:2*radius/Math.max(1e-30,depth>0?depth:distance)/fov*pixelHeight;
   // A distant planet can become visible near a compact lens alignment. Keep
   // that conservative Einstein-cone case for ray tracing rather than culling
   // it using its unwarped angular diameter alone.
   if(planetary&&diameter<=1&&depth>0)for(const lens of lenses){
    const l=cameraRelative(lens.position,frame),dl=Math.hypot(...l),mass=(lens.massSolar||0)/4300000;
    if(!(dl>0&&dl<distance&&mass>0))continue;
    const separation=Math.hypot(...q.map((v,i)=>v/distance-l[i]/dl)),einstein=Math.sqrt(4*mass*(distance-dl)/(distance*dl));
    if(separation<=einstein*2+radius/distance&&einstein*pixelHeight/fov>1){diameter=2;break;}
   }
   entry.surfacePixelDiameter=diameter;entry.surfaceCulled=planetary&&diameter<=1;
   if(entry.surfaceCulled){entry.projectedPixels=diameter*.5;entry.inFrustum=false;return 0;}
   if(entry.type==='dyson'&&distance<radius*1.05)return 1e12;
   if(required.has(entry.id))return 1e12+(entry.id===this.focusId?1e10:0);
   const mass=(entry.massSolar||0)/4300000,footprint=source&&this.state.lensing?Math.max(radius,Math.sqrt(4*Math.max(0,mass)*distance)):radius;
   const projected=planetary?diameter*.5*selectionHeight/pixelHeight:footprint/Math.max(1e-30,distance)/fov*selectionHeight;
   const x=Math.abs(dot(q,frame.right)),y=Math.abs(dot(q,frame.up)),margin=this.state.blackHole?1.5:1.12;
   const visible=depth+footprint>0&&x<(Math.max(depth,0)*fov*aspect+footprint)*margin&&y<(Math.max(depth,0)*fov+footprint)*margin;
   entry.projectedPixels=projected;entry.inFrustum=visible;
   return visible&&(source||projected>=.25)?Math.max(source ? .25 : 0,projected*projected):0;
  };
  const ranked=all.map((entry,order)=>({entry,order,score:score(entry)}));
  // Near an active throat, rays can curve toward a host behind the observer.
  // Keep that gate and world available to the lens independently of flat-view culling.
  let gateViews;
  if(this.shaderCatalog().features.gateObjects){
   for(const rankedGate of ranked){
    const gate=rankedGate.entry;
    if(gate.type!=='gate'||!(gate.bodyParams[0]>0))continue;
    const view=gateView(this,gate);
    if(!view)continue;
    (gateViews||=new Map()).set(gate.id,view);
    if(!frame||Math.hypot(...cameraRelative(gate.position,frame))>gate.radius*12)continue;
    rankedGate.score=Math.max(rankedGate.score,2e13);
    const host=view.near.host&&ranked.find(item=>item.entry===view.near.host);
    if(host)host.score=Math.max(host.score,9e11);
   }
  }
  // Keep one luminous source for reflected surfaces even when it lies behind
  // the camera. This does not force all distant moons into the ray loop.
  const luminous=ranked.filter(v=>v.entry.type==='star').sort((a,b)=>{const center=this.frameById?.get(this.focusId)?.position||frame?.observer||[0,0,0],da=Math.hypot(...a.entry.position.map((x,i)=>x-center[i])),db=Math.hypot(...b.entry.position.map((x,i)=>x-center[i]));return da-db;})[0];if(luminous)luminous.score=Math.max(luminous.score,1e11);
  let candidates;
  const compactAttachments=all.some(entry=>['disk','jets'].includes(entry.type)&&isCompactType(this.objectById.get(entry.parentId)?.type));
  if(compactAttachments&&all.length>limit){
   candidates=[];const included=new Set(),byId=new Map(ranked.map(value=>[value.entry.id,value]));
   for(const value of ranked.filter(v=>v.score>0).sort((a,b)=>b.score-a.score||a.order-b.order)){
    if(included.has(value.entry.id))continue;const parent=['disk','jets'].includes(value.entry.type)?byId.get(value.entry.parentId):null,group=parent&&isCompactType(parent.entry.type)&&!included.has(parent.entry.id)?[parent,value]:[value];
    if(candidates.length+group.length>limit)continue;for(const item of group){included.add(item.entry.id);candidates.push(item);}
   }
  }else candidates=ranked.filter(v=>v.score>0).sort((a,b)=>b.score-a.score||a.order-b.order).slice(0,limit);
  // Significant lenses occupy a compact prefix. This bounds each midpoint
  // force evaluation by active curvature sources, not by visible moons/rings.
  for(const value of candidates)value.entry.lensingActive=!!this.state.lensing&&bodyLensingSignificant(value.entry,fov/pixelHeight);
  candidates.sort((a,b)=>Number(b.entry.lensingActive)-Number(a.entry.lensingActive)||a.order-b.order);for(const value of candidates)selected.push(value.entry);
  this.gravityCount=selected.filter(entry=>entry.lensingActive).length;
  for(const entry of all)entry.index=-1;
  // A gate may precede its host in catalog order.
  selected.forEach((entry,index)=>{entry.index=index;});
  this.objectData.fill(0);this.colorData.fill(0);this.headingData.fill(0);this.bodyMassData.fill(0);this.bodyOpacityData.fill(1);this.transparentBodyCount=0;this.bodyParamData.fill(0);this.bodySurfaceData.fill(0);this.bodyShapeData.fill(1);this.luminosityData.fill(1);
  for(let index=0;index<selected.length;index++){
   const entry=selected[index],o=index*4;this.objectData.set([...entry.position,entry.drawRadius??entry.radius],o);this.colorData.set([...entry.tint,OBJECT_KIND[hullType(entry)]??0],o);this.headingData.set([Math.cos(entry.headingAngle),Math.sin(entry.headingAngle)],index*2);this.bodyMassData[index]=entry.massSolar;this.bodyOpacityData[index]=this.state.spectrum==='geometry'||entry.collapsed||['blackhole','whitehole'].includes(entry.type)?1:clamp(entry.opacity??1,0,1);if(this.bodyOpacityData[index]<.999&&!['ring','belt','disk','jets'].includes(entry.type))this.transparentBodyCount++;this.bodyParamData.set(entry.bodyParams,o);this.luminosityData[index]=entry.type==='probe'?entry.luminosity:packMetricDirection(Math.hypot(...(entry.velocity||[0,0,0]))>entry.radius*1e-7?entry.velocity:[0,0,0]);
   const parent=this.objectById?.get(entry.parentId),tilt=entry.axialTilt??(['ring','belt','disk','jets'].includes(entry.type)?parent?.axialTilt:0)??0,axes=entry.shapeAxes||[1,1,1],maximum=Math.max(...axes);
   if(entry.type==='dyson'&&this.focusId===entry.id&&this.focusMode==='onboard')this.bodyParamData[o]=0;
   if(entry.type==='enterprise'){this.bodyParamData[o]=entry.warpImpulse;this.bodyParamData[o+1]=entry.warpYawJet;}
   if(entry.type==='shuttle'){this.bodyParamData[o]=entry.irisClosure??0;this.bodyParamData[o+1]=entry.dockExtension??0;}
   if(entry.type==='probe')this.headingData.set(metricOctDirection(entry.velocity||[0,0,0]),index*2);else if(['star','planet','moon','planetoid','asteroid','blackhole','whitehole'].includes(entry.type)){const sign=entry.type==='star'?Math.sign(entry.stellar?.angularVelocity??1):Math.sign(entry.rotationPeriodSeconds||1),angle=radians(tilt);entry.spinAxis=mul(transform(this.configCache.primaryBasis,[0,Math.cos(angle),Math.sin(angle)]),sign||1);const spinning=entry.type==='star'?Math.abs(entry.stellar?.angularVelocity||0)>1e-12:['blackhole','whitehole'].includes(entry.type)?Math.abs(entry.spinParameter||0)>.001:Math.abs(entry.rotationPeriodSeconds||entry.rotation||0)>0;this.headingData.set(metricOctDirection(spinning?entry.spinAxis:[0,0,0]),index*2);}
   if(['disk','jets'].includes(entry.type)){const owner=this.frameById?.get(entry.parentId);this.bodyShapeData.set([entry.innerRadiusRatio??Math.max(.05,(owner?.radius||0)/entry.radius),owner?.spinParameter||0,entry.diskPalette==='rainbow'?2:entry.diskPalette==='artistic'?1:0,radians(tilt)],o);}
   this.bodySurfaceData.set([entry.surfaceId||0,radians(tilt),renderedSpinPhase(entry,this.time),entry.shapeStyle==='watercap'?3:entry.shapeStyle==='contact'?1:entry.shapeStyle==='rubble'?2:0],o);if(!['disk','jets'].includes(entry.type))this.bodyShapeData.set([...(entry.waterCap?[1,entry.waterCap.radiusRatio,entry.waterCap.offsetRatio].map(v=>v*entry.coreRadius/entry.radius):axes.map(v=>v/maximum)),radians(tilt)],o);
   if(isJanusPod(entry))this.bodyShapeData.set([...metricOctDirection(entry.frame[0]),...metricOctDirection(entry.frame[2])],o);
   if(isPlanetarySurface(entry.type)||entry.type==='probe')this.bodyParamData.set([entry.bodyParams[0]+4*(entry.surfaceId||0),this.bodySurfaceData[o+2],this.bodySurfaceData[o+3],entry.terrainSeed??entry.rotation??1],o);
   if(entry.type==='gate'&&entry.bodyParams[0]>0){
    const remote=gateViews?.get(entry.id);
    this.gateFrameData??=new Float32Array(MAX_RENDER_OBJECTS*3);
    this.gateFrameData.set([...metricOctDirection(remote?.axis||[0,0,1]),remote?.near.host?.index??-1],index*3);
    this.luminosityData[index]=remote?.skyRotation||0;
    if(remote?.host){
     const {host,center,light}=remote;
     this.bodyShapeData.set([...center,host.type==='star'?2:1],o);
     this.bodyParamData.set([entry.bodyParams[0],host.surfaceId||0,radians(host.axialTilt||0),renderedSpinPhase(host,this.time)],o);
     this.colorData.set(host.tint,o);
     this.headingData.set(metricOctDirection(light),index*2);
    }else this.bodyShapeData[o+3]=0;
   }
   if(entry.oceanTide){
    const tide=entry.oceanTide,angle=Math.atan2(dot(entry.tidalBasis[0],this.configCache.primaryBasis[2]),dot(entry.tidalBasis[0],this.configCache.primaryBasis[0]));
    this.bodyShapeData.set([...tide.seaAxesMeters.map(v=>v/tide.boundMeters),0],o);
    this.bodyParamData[o+1]=angle;this.bodyParamData[o+2]=4;
    this.oceanData.set([tide.relativeMeters,tide.levelMeters,tide.rockPhase,1/tide.boundMeters],o);
   }
  }
  this.renderObjects=selected;this.objectCount=selected.length;
  if(frame){const focused=this.frameById?.get(this.focusId);frame.inspectIndex=this.focusMode==='onboard'?-1:focused?.index??-1;frame.hideIndex=this.focusMode==='onboard'&&!['dyson','cylinder'].includes(focused?.type)?focused?.index??-1:-1;}
 }
 // The inward pass starts on the same side of the horizon as the scene cover.
 // Transport that mount with the rendered hull's eased turn, including at rest
 // when a velocity-derived tangent would be undefined or flip sign abruptly.
 excursionFrame(ship){
  if(warpStudyId(this.sceneId)!=='warp-excursion'||ship?.type!=='enterprise'||this.focusMode!=='track'||this.navigationModes?.[ship.id]==='manual')return null;
  return [mul(ship.frame[0],-1),ship.frame[1],mul(ship.frame[2],-1)];
 }
 warpEnvelope(ship,s=this.state){
  const shield=ship?.type==='enterprise'?shieldDemand(ship.position,this.holeData,s.blackHole?this.configCache.horizon:[],this.objectFrames,REFERENCE_MASS*1e6):0;
  return combinedWarpEnvelope(s.warpFactor,shield);
 }
 // Every field-size change resumes fitting, including braking and reset. Keep
 // the chosen orbit angles; only recenter a look-pan that puts the subject
 // behind the camera or underneath a control, where no zoom can possibly fit.
 resumeWarpCameraFit(){
  if(this.focusMode!=='track'||this.getFocusFrame()?.type!=='enterprise'||this.bridgeHullCamera(this.focusId)||(this.janusRoutes?.[this.focusId]&&this.navigationModes?.[this.focusId]!=='manual'))return false;
  this.cameraGuide='warp-side';
  if(this.fitWarpCamera())return true;
  this.camera.lookYaw=this.target.lookYaw=0;this.camera.lookPitch=this.target.lookPitch=0;
  return this.fitWarpCamera();
 }
 // Orbit rotations retain fitting. Manual zoom overrides it until the next
 // field-size change, and onboard/chase views keep their selected perspective.
 // Zoom outward immediately to keep a growing wall inside the safe bounds;
 // existing camera easing brings a shrinking field/hull inward smoothly.
 fitWarpCamera(snap=false){
  const body=this.getFocusFrame();if(body?.type!=='enterprise'||this.focusMode!=='track'||this.bridgeHullCamera(body.id))return false;
  const rect=this.canvas.getBoundingClientRect();
  const enabled=this.state.warp&&this.focusId===this.warpObjectId,field=enabled?this.warpEnvelope(body):null;
  let fieldRadius=field?.strength>0?field.radius:0;
  if(enabled&&warpStudyId(this.sceneId)==='warp-excursion'&&this.navigationModes?.[body.id]!=='manual'){
   // Leave room for the inner turnaround without zooming away the growth.
   const cruise=Math.max(this.state.warpFactor,...(this.flightSequences[body.id]?.nodes||[]).map(n=>n.warpFactor??0));
   fieldRadius=Math.max(fieldRadius,combinedWarpEnvelope(cruise,8).radius);
  }
  const key=[rect.width,rect.height,fieldRadius,enabled,this.target.yaw,this.target.pitch,this.target.lookYaw,this.target.lookPitch,!!this.driveId,window.innerWidth||rect.width,window.innerHeight||rect.height].join('/');
  if(key!==this.warpFitKey){this.warpFitKey=key;this.warpFit=warpSideFraming(rect.width,rect.height,this.state.warpFactor,{enabled,fieldRadius,yaw:this.target.yaw,pitch:this.target.pitch,lookYaw:this.target.lookYaw,lookPitch:this.target.lookPitch,driving:!!this.driveId,cssWidth:window.innerWidth||rect.width,cssHeight:window.innerHeight||rect.height});}
  const fit=this.warpFit;if(!Number.isFinite(fit.distance))return false;
  this.target.focusDistance=fit.distance;
  let minimum=fit.distance;
  // The hull's silhouette changes during an orbit. Fit both the destination
  // and the currently displayed heading so easing cannot briefly clip it.
  if(!snap&&['yaw','pitch','lookYaw','lookPitch'].some(k=>Math.abs(this.camera[k]-this.target[k])>1e-6)){
   const current=warpSideFraming(rect.width,rect.height,this.state.warpFactor,{enabled,fieldRadius,yaw:this.camera.yaw,pitch:this.camera.pitch,lookYaw:this.camera.lookYaw,lookPitch:this.camera.lookPitch,driving:!!this.driveId,cssWidth:window.innerWidth||rect.width,cssHeight:window.innerHeight||rect.height});
   if(Number.isFinite(current.distance))minimum=Math.max(minimum,current.distance);
  }
  if(snap||this.camera.focusDistance<minimum)this.camera.focusDistance=minimum;
  return true;
 }
 bridgeHullCamera(id){
  return this.state.bridge&&id===this.bridgeObjectId&&this.state.bridgeTravelerType!=='shuttle'&&BRIDGE_HULL_CAMERAS[this.sceneId]||null;
 }
 updateCameraFrame(){
  const c=this.camera,focused=this.focusId?this.getFocusFrame():null;let observer,forward,right,up,preciseEye=null,inspectCamera=[0,0,6],inspectForward=[0,0,-1],inspectRight=[1,0,0],inspectUp=[0,1,0],inspectIndex=-1,hideIndex=-1;
  if(focused){
   const hullMount=this.bridgeHullCamera(focused.id),parkedGuide=hullMount||(this.janusRoutes?.[focused.id]&&focused.hullModel==='janusPod'&&!this.transfer?.active)?null:updateParkedCamera(this,focused);
   if(this.cameraGuide==='dock-ferry'&&this.focusMode==='track'&&this.dockingMission?.craftId===focused.id)updateDockingCamera(this,focused);
   const garden=this.focusMode==='onboard'&&focused.type==='dyson'&&focused.catalogId!=='shkadov-mirror',excursion=this.excursionFrame(focused),reference=garden?focused.gardenFrame:this.focusMode==='onboard'&&focused.cylinderRideFrame?focused.cylinderRideFrame:this.focusMode==='track'&&focused.oceanTide?focused.crustCameraFrame:this.focusMode==='track'&&focused.habitatHubFrame?focused.habitatHubFrame:hullMount?focused.frame:excursion||(this.focusMode==='track'&&this.focusReferenceFrame?.id===focused.id?this.focusReferenceFrame.basis:focused.frame);
   if(this.cameraGuide==='warp-side'&&focused.type==='enterprise'&&this.focusMode==='track')this.fitWarpCamera();
   const onboard=this.focusMode==='onboard',chase=this.focusMode==='chase';
   if(this.cameraGuide==='dyson-approach'&&focused.type==='star'&&this.focusMode==='track'){
    const brain=this.sceneId==='matrioshka-brain';
    const shell=this.objectFrames.find(o=>o.parentId===focused.id&&(brain?o.catalogId==='brain-radiator':o.type==='dyson'));
    if(shell){
     // Radius-scaled motion keeps the envelopes readable at every distance.
     const u=clamp(this.time/(this.simulationTimeScale()*56),0,1),ease=u*u*(3-2*u);
     const start=(brain?2.69:5.38)*shell.radius/focused.radius,end=brain?3.2:5.38;
     let range=start*Math.pow(end/start,ease);
     if(!brain){
      // Linger over the narrow equatorial habitat between the solid walking
      // deck at 1 R and the transparent pressure canopy at about .93 R.
      const radius=shell.radius/focused.radius;
      const stops=[[0,start],[.32,1.07*radius],[.59,.87*radius],[1,end]];
      const leg=u<.32?0:u<.59?1:2;
      const [begin,outer]=stops[leg],[finish,inner]=stops[leg+1];
      const q=(u-begin)/(finish-begin);
      range=outer*Math.pow(inner/outer,q*q*(3-2*q));
     }
     c.focusDistance=this.target.focusDistance=range;
    }
   }
   if(this.cameraGuide==='dyson-orbit'&&focused.type==='star'&&this.focusMode==='track'){
    const shell=this.objectFrames.find(o=>o.type==='dyson'&&o.parentId===focused.id);
    if(shell){const radius=shell.radius*.5,angle=this.time*DESCENT_SECONDS_PER_SCENE_SECOND*Math.sqrt(SOLAR_MU*focused.massSolar/(radius*REFERENCE_RG_METERS)**3);
     c.focusDistance=this.target.focusDistance=radius/focused.radius;
     c.yaw=this.target.yaw=.71+Math.atan2(Math.sin(angle),Math.cos(angle)*Math.cos(.19));
     c.pitch=this.target.pitch=Math.asin(Math.cos(angle)*Math.sin(.19));}
   }
   const blueFire=focused.type==='astronaut'&&this.sceneId==='radiant-descent'&&this.objectById?.get(focused.id)?.motion==='infall'&&this.state.blackHole;
   if(blueFire&&this.cameraGuide==='blue-fire-edge'&&this.focusMode==='track'){
    // Put the camera *behind* the explorer on the ray to the apparent right
    // limb. The avatar stays in the shot as the capture cone opens around it.
    const delta=focused.position.map((v,i)=>v-this.holeData[i]),distance=Math.hypot(...delta),angle=this.state.lensing?apparentCaptureAngle(distance,this.holeData[3]):Math.asin(Math.min(1,this.configCache.horizon[0]/distance));
    const sinceStop=Math.max(0,this.time-(this.objectById.get(focused.id).motionEpoch||0)-BLUE_FIRE_ARRIVAL)+(this.gapOrbitTime||0);
    // Integrated raised-cosine speed: start at rest, then one turn every 32s.
    // Absolute simulation time makes pause, stills and restored scenes agree.
    const ramp=4,t=Math.min(sinceStop,ramp),phase=TAU/32*((t-ramp/Math.PI*Math.sin(Math.PI*t/ramp))/2+Math.max(0,sinceStop-ramp));
    // An inclined circuit lifts the outward view clear of the bright
    // equatorial ribbons before returning across the disc to the shadow.
    const bearing=angle+phase,tilt=.42*Math.sin(phase)+.07*(1-Math.cos(phase)),cos=Math.cos(tilt);
    const arm=inverse(reference,transform(focused.frame,[Math.sin(bearing)*cos,Math.sin(tilt),-Math.cos(bearing)*cos]));
    // Bake the guide into the ordinary track coordinates: releasing it with
    // a drag or zoom continues from exactly the visible pose.
    c.yaw=this.target.yaw=Math.atan2(arm[0],arm[2]);c.pitch=this.target.pitch=Math.asin(clamp(arm[1],-1,1));
   }
   const cylinderCabin=onboard&&focused.type==='cylinder';
   let eye=cylinderCabin?[...CYLINDER_EYE]:chase?[0,Math.max(1.1,c.focusDistance*.24),-Math.max(2.6,c.focusDistance*.72)]:onboard?(focused.type==='hole'?[0,0,1.04]:garden?[0,.025,-.966]:(isPlanetarySurface(focused.type)||focused.type==='star')?[0,.25,1.03]:focused.type==='astronaut'?[0,.55,.30]:hullType(focused)==='janusPod'?[...JANUS_EYE]:hullType(focused)==='classicEnterprise'?[0,.177,.54]:hullType(focused)==='enterprise'?[0,.105,.65]:hullType(focused)==='shuttle'?[.115,.025,.758]:hullType(focused)==='heritageShuttle'?[0,.28,.65]:[0,.3,.8]):[Math.cos(c.pitch)*Math.sin(c.yaw)*c.focusDistance,Math.sin(c.pitch)*c.focusDistance,Math.cos(c.pitch)*Math.cos(c.yaw)*c.focusDistance];
   // A slow inspection pass stays in the first sealed bay. The camera
   // co-rotates with the floor and reverses smoothly before its bulkhead.
   if(cylinderCabin)eye[2]+=.085*(1-Math.cos(this.time*DESCENT_SECONDS_PER_SCENE_SECOND/330));
   if(!onboard&&!chase&&this.focusMode==='track'&&this.transfer?.active&&this.transfer.craftId===focused.id&&this.transfer.cruiseZoom>1)eye=mul(eye,this.transfer.cruiseZoom);
   const fallPhase=blueFire?clamp((this.time-(this.objectById.get(focused.id).motionEpoch||0))/BLUE_FIRE_ARRIVAL,0,1):0;
   const rimTurn=clamp((fallPhase-.65)/.35,0,1);
   const helmetPhase=.83*rimTurn*rimTurn*(3-2*rimTurn);
   if(this.state.blackHole&&!(this.state.interiorView&&this.state.spectrum==='geometry')){let clampedObserver=false,actual=add(focused.position,transform(reference,mul(eye,focused.radius)));for(let k=0;k<(this.state.binary?2:1);k++){const center=Array.from(this.holeData.slice(k*4,k*4+3)),delta=actual.map((x,i)=>x-center[i]),distance=Math.hypot(...delta),minimum=limitedCrew(focused.type)?compactExteriorRadius(this.configCache.horizon[k],0):this.configCache.horizon[k]*1.013;if(distance<minimum){const outward=distance>1e-15?mul(delta,1/distance):unit(focused.position.map((x,i)=>x-center[i]));actual=add(center,mul(outward,minimum));clampedObserver=true;}}if(clampedObserver)eye=mul(inverse(reference,actual.map((x,i)=>x-focused.position[i])),1/focused.radius);}
   // Follow a local point ahead of the craft, rather than aiming across an
   // entire solar system. A slight downward composition puts the visible
   // route in the upper-middle and keeps the shuttle below it, in the frame.
   const trip=this.transfer?.active&&!this.transfer.radiusTransfer?this.transfer:parkedGuide,guide=!hullMount&&!excursion&&this.focusMode==='track'&&trip?.craftId===focused.id&&this.focusReferenceFrame?.id===focused.id&&trip.cameraAimOffset?trip:null;
   let aim=guide?unit(inverse(reference,guide.cameraAimOffset.map((v,i)=>v-transform(reference,mul(eye,focused.radius))[i]))):null;
   if(guide?.cameraTargetBody&&guide.cameraTargetOffset){const parentAim=unit(inverse(reference,guide.cameraTargetOffset.map((v,i)=>v-transform(reference,mul(eye,focused.radius))[i])));aim=directionBlend(aim||unit(mul(eye,-1)),parentAim,guide.cameraTargetBlend??1);}
   if(aim){const center=unit(mul(eye,-1)),cosine=clamp(dot(center,aim),-1,1),angle=Math.acos(cosine),limit=focused.type==='shuttle'?.22:.13+(guide?.cameraTargetBody ? .09*(guide.cameraTargetBlend??1) : 0);if(angle>limit){const lateral=unit(aim.map((v,i)=>v-center[i]*cosine));aim=add(mul(center,Math.cos(limit)),mul(lateral,Math.sin(limit)));}}
   if(focused.hullModel==='janusPod'&&this.focusMode==='track'&&!this.state.bridge&&c.focusDistance>8&&this.navigationModes?.[focused.id]!=='manual'){
    const gate=this.frameById.get(gateAnchorId(this.janusRoutes?.[focused.id]));
    if(gate?.type==='gate'){
     // A wide tracking shot follows both the pod and the station, even as
     // the pod turns to face the return passage. Zoom in to inspect the pod.
     const zoom=clamp((c.focusDistance-8)/20,0,1),weight=.5*zoom*zoom*(3-2*zoom);
     const podCenter=focused.janusLocalPosition||focused.position;
     const offset=(gate.janusLocalPosition||gate.position).map((x,i)=>x-podCenter[i]);
     // Compose the station against its real orbital host. In the tracking
     // view the backdrop follows the orbit, independent of the pod’s turn.
     const host=this.frameById.get(gate.parentId);
     if(host?.radius>0){
      const toHost=(host.janusLocalPosition||host.position).map((v,i)=>v-(gate.janusLocalPosition||gate.position)[i]);
      if(Math.hypot(...toHost)>host.radius){
       const viewBasis=gateBerthBasis(mul(toHost,-1));
       const orbitEye=inverse(reference,transform(viewBasis,eye));
       eye=mul(directionBlend(unit(eye),unit(orbitEye),2*weight),Math.hypot(...eye));
      }
     }
     aim=unit(mul(eye,-1));
     eye=add(eye,mul(inverse(reference,offset),weight/focused.radius));
    }
   }
   if(focused.hullModel==='janusPod'&&!this.state.bridge&&(chase||this.focusMode==='track')){
    const passage=gatePassCameraWeight(this.janusRoutes?.[focused.id]);
    if(passage>0){
     // The outside observer passes just above the sphere, abreast of Janus.
     // At the throat, both charts therefore describe the same eye position
     // along the lane. Orbiting around the hull keeps the boom outside it.
     const roof=inverse(reference,focused.frame[1]),bow=inverse(reference,focused.frame[2]);
     const alongHull=unit(add(bow,mul(roof,-.055)));
     const range=Math.hypot(...eye);
     aim=directionBlend(aim||(chase?[0,0,1]:unit(mul(eye,-1))),alongHull,passage);
     eye=mul(directionBlend(unit(eye),roof,passage),range**(1-passage)*.835**passage);
    }
   }
   const aimUp=garden?[0,0,1]:guide?.cameraPathUp?inverse(reference,guide.cameraPathUp):[0,1,0];
   let baseForward=aim||(cylinderCabin?unit(CYLINDER_AIM):garden?[1,0,0]:onboard&&hullType(focused)==='janusPod'?unit([0,-.14,1]):onboard||chase?[0,0,1]:unit(mul(eye,-1)));
   const baseRight=unit(cross(baseForward,Math.abs(dot(baseForward,aimUp))>.9999?(Math.abs(baseForward[2])<.9?[0,0,1]:[1,0,0]):aimUp));let baseUp=cross(baseRight,baseForward);
   if(guide){const rect=this.canvas.getBoundingClientRect(),fov=.83*Math.max(1,1.35*rect.height/rect.width),tilt=Number.isFinite(guide.cameraCompositionY)?Math.atan(guide.cameraCompositionY*fov):.045*(guide.cameraGuideBlend||0);baseForward=unit(add(mul(baseForward,Math.cos(tilt)),mul(baseUp,-Math.sin(tilt))));baseUp=cross(baseRight,baseForward);}
   if(this.cameraGuide==='blue-fire-edge'&&onboard&&this.state.blackHole){
    const position=add(focused.position,transform(reference,mul(eye,focused.radius))),center=Array.from(this.holeData.slice(0,3)),delta=center.map((v,i)=>v-position[i]),distance=Math.hypot(...delta),inward=unit(delta),rawRight=unit(cross(inward,this.configCache.primaryAxis)),edgeRight=mul(rawRight,dot(rawRight,transform(reference,baseRight))<0?-1:1),angle=this.state.lensing?apparentCaptureAngle(distance,this.holeData[3]):Math.asin(Math.min(1,this.configCache.horizon[0]/distance));
    const rimTangent=add(mul(edgeRight,Math.cos(helmetPhase)),mul(unit(cross(inward,edgeRight)),Math.sin(helmetPhase)));
    const direction=inverse(reference,add(mul(inward,Math.cos(angle+helmetPhase)),mul(rimTangent,Math.sin(angle+helmetPhase))));
    // Bake the guided direction into the regular camera angles. A drag or
    // change of view can release the guide without snapping the orientation.
    c.lookYaw=this.target.lookYaw=Math.atan2(dot(direction,baseRight),dot(direction,baseForward));
    c.lookPitch=this.target.lookPitch=Math.asin(clamp(dot(direction,baseUp),-1,1));
   }
   const horizontal=add(mul(baseForward,Math.cos(c.lookYaw)),mul(baseRight,Math.sin(c.lookYaw)));
   inspectForward=unit(add(mul(horizontal,Math.cos(c.lookPitch)),mul(baseUp,Math.sin(c.lookPitch))));inspectRight=unit(add(mul(baseRight,Math.cos(c.lookYaw)),mul(baseForward,-Math.sin(c.lookYaw))));inspectUp=cross(inspectRight,inspectForward);
   // Retreat along the current sightline from the co-rotating survey deck.
   // Its unzoomed eye and orientation remain the origin of every return trip.
   if(cylinderCabin&&c.focusDistance>CYLINDER_DECK_FOCUS){
    const pullback=c.focusDistance/CYLINDER_DECK_FOCUS-1;
    eye=add(eye,mul(inspectForward,-pullback));
    if(this.state.blackHole){
     const safe=this.safeObserver(add(focused.position,transform(reference,mul(eye,focused.radius))));
     eye=mul(inverse(reference,safe.map((v,i)=>v-focused.position[i])),1/focused.radius);
    }
   }
   inspectCamera=eye;
   const eyeOffset=transform(reference,mul(eye,focused.radius));
   observer=add(focused.position,eyeOffset);
   if(!this.state.bridge&&Math.hypot(...focused.position)>1e11*focused.radius)preciseEye={eyeOrigin:[...focused.position],eyeOffset};
   forward=transform(reference,inspectForward);right=transform(reference,inspectRight);up=transform(reference,inspectUp);
   // The ship and an offset eye traverse the opening at different times.
   // Carry the eye's orientation through its own seam, including during drag,
   // zoom and manual flight. The hull remains in its resident exterior.
   if(this.sceneId==='nearby-wormhole-loop'&&this.state.bridge&&focused.id===this.bridgeObjectId){
    const eyePose=nearbyBridgeOffset(focused.position,eyeOffset,this.configCache.primaryBasis[2],this.configCache.bridgeRadius,[forward,right,up]);
    observer=eyePose.position;[forward,right,up]=eyePose.basis;
   }
   // Lock screen roll after applying manual look too. The camera may pitch
   // above or below the orbit, but the disk always has the same skyward side.
   if(guide?.cameraPathUp){const across=cross(forward,guide.cameraPathUp);if(Math.hypot(...across)>1e-8){right=unit(across);up=unit(cross(right,forward));inspectRight=inverse(reference,right);inspectUp=inverse(reference,up);}}
   if(reference!==focused.frame){inspectCamera=inverse(focused.frame,transform(reference,eye));inspectForward=inverse(focused.frame,forward);inspectRight=inverse(focused.frame,right);inspectUp=inverse(focused.frame,up);}inspectIndex=onboard?-1:focused.index;hideIndex=onboard&&!['dyson','cylinder'].includes(focused.type)?focused.index:-1;
  }else if(this.state.viewMode==='free'&&this.freePosition&&this.freeBasis){
   observer=[...this.freePosition];const b=this.freeBasis,horizontal=add(mul(b.forward,Math.cos(c.lookYaw)),mul(b.right,Math.sin(c.lookYaw)));
   forward=unit(add(mul(horizontal,Math.cos(c.lookPitch)),mul(b.up,Math.sin(c.lookPitch))));right=unit(add(mul(b.right,Math.cos(c.lookYaw)),mul(b.forward,-Math.sin(c.lookYaw))));up=cross(right,forward);
  }else{
   observer=[Math.cos(c.pitch)*Math.sin(c.yaw)*c.distance,Math.sin(c.pitch)*c.distance,Math.cos(c.pitch)*Math.cos(c.yaw)*c.distance];
   const baseForward=unit(mul(observer,-1)),baseRight=unit(cross(baseForward,[0,1,0])),baseUp=cross(baseRight,baseForward),horizontal=add(mul(baseForward,Math.cos(c.lookYaw)),mul(baseRight,Math.sin(c.lookYaw)));
   forward=unit(add(mul(horizontal,Math.cos(c.lookPitch)),mul(baseUp,Math.sin(c.lookPitch))));right=unit(add(mul(baseRight,Math.cos(c.lookYaw)),mul(baseForward,-Math.sin(c.lookYaw))));up=cross(right,forward);
  }
  if(this.state.bridge){const minimum=this.configCache.bridgeRadius*.003,r=Math.hypot(...observer);if(r<minimum)observer=mul(r>1e-20?unit(observer):[0,0,1],minimum);}
  // Measure the optical camera's actual offset in its chart. Render radii
  // (e.g. the bridge throat) need not equal an object's physical radius.
  // Keep the local offset for astronomical coordinates instead of subtracting two large positions.
  const subjectRange=focused?(this.state.bridge&&this.sceneId!=='nearby-wormhole-loop'?Math.hypot(...observer.map((x,i)=>x-focused.position[i])):Math.hypot(...inspectCamera)*focused.radius):null;
  this.cameraFrame={...preciseEye,subjectRange,observer,forward,right,up,inspectIndex,hideIndex,inspectCamera,inspectForward,inspectRight,inspectUp};this.packRenderObjects(this.cameraFrame);this.focusSurfaceId=focused?.surfaceId||[...(this.renderObjects||[])].filter(o=>o.surfaceId>0).sort((a,b)=>(b.projectedPixels||0)-(a.projectedPixels||0))[0]?.surfaceId||0;
 }
 validateFrameGeometry(frame=this.cameraFrame){
  // Validate the actual frame before either backend publishes it. A dark sky is
  // a valid composition; geometry failure must be detected from state, not color.
  let reason='';const k=this.configCache;
  if(NUMERIC_STATE_KEYS.some(key=>!Number.isFinite(this.state[key]))||!Number.isFinite(this.time)||!(this.massScale>0)||!(k.bounds>0)||!Number.isFinite(k.bounds))reason='invalid scene dimensions';
  else if(!frame||CAMERA_KEYS.some(key=>!Number.isFinite(this.camera[key]))||!finiteVector(frame.observer,3)||!finiteVector(frame.inspectCamera,3)||!validBasis(frame.right,frame.up,frame.forward)||!validBasis(frame.inspectRight,frame.inspectUp,frame.inspectForward))reason='invalid camera orientation';
  else if(!finiteVector(this.holeData,8)||!finiteVector(k.horizon,2)||!finiteVector(k.isco,2)||!finiteVector(k.diskOuter,2)||k.horizon.some((v,i)=>v<0||(i===0&&this.state.blackHole&&v===0&&!(this.state.mergerOutcome==='illustrative-cancellation'&&this.mergerComplete)))||k.isco.some(v=>v<=0)||this.state.disk&&this.holeData[3]>0&&!(k.diskOuter[0]>0))reason='invalid gravitational geometry';
  else if(this.state.bridge&&(!(k.bridgeRadius>0)||!Number.isFinite(k.bridgeRadius)))reason='invalid bridge dimensions';
  else if(!finiteVector(this.bodySurfaceData,48)||!finiteVector(this.bodyShapeData,48)||!finiteVector(this.bodyMassData,12)||!finiteVector(this.bodyOpacityData,12)||!finiteVector(this.bodyParamData,48)||!finiteVector(this.objectData,48)||!finiteVector(this.colorData,48)||!finiteVector(this.headingData,24)||!finiteVector(this.luminosityData,12)||!finiteVector(this.tidalData,4))reason='invalid object coordinates';
  else for(const body of this.objectFrames){if(!finiteVector(body.position,3)||(body.type==='waypoint'?body.radius!==0:!(body.radius>0))||!Number.isFinite(body.radius)||!validBasis(body.frame?.[0],body.frame?.[1],body.frame?.[2])||(body.physicalRadius!==undefined&&(!(body.physicalRadius>0)||!Number.isFinite(body.physicalRadius)))){reason='invalid object dimensions';break;}}
  if(reason){const message=`Scene geometry could not be rendered: ${reason}. Reset the view or choose another scene.`;if(this.geometryError!==message){this.geometryError=message;this.onError(message);}return false;}
  this.geometryError='';return true;
 }
 setDrawUniforms(frame=this.cameraFrame,{gl:g=this.gl,uniforms:u=this.uniforms,width=this.canvas.width,height=this.canvas.height,viewport=[0,0,width,height],projectionMode=0,inverseProjection=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],steps=this.steps,detail=this.detail||0}={}){
  const s=this.displayState(),c=this.camera,k=this.configCache;
  if(g===this.gl)this.planetTextures?.bind(u);else{g.uniform1i(u.uPlanetAtlas,0);g.uniform1i(u.uPlanetFocus,1);g.uniform1f(u.uPlanetAtlasReady,this.planetTextures?.atlasReady?1:0);g.uniform1f(u.uPlanetFocusId,this.planetTextures?.focusId||0);}
  this.packRenderObjects(frame,height);
  // Rebase before Float32 conversion. Meter-scale moons and grids keep local
  // precision even when their whole system is millions of r_g from a hole.
  const focused=this.getFocusFrame(),origin=s.bridge?[0,0,0]:focused?[...focused.position]:Math.hypot(...frame.observer)>64?[...frame.observer]:[0,0,0];
  this.renderOrigin=origin;
  if(u.uJanusSkyAngle!=null)sendJanusAperture(this,frame,width,height,g,u);
  const observer=cameraRelative(origin,frame).map(v=>-v),objects=new Float32Array(48),holes=new Float32Array(8);
  for(const body of this.renderObjects||[])objects.set([...body.position.map((v,i)=>v-origin[i]),body.drawRadius??body.radius],body.index*4);
  for(let j=0;j<2;j++)holes.set([this.holeData[j*4]-origin[0],this.holeData[j*4+1]-origin[1],this.holeData[j*4+2]-origin[2],this.holeData[j*4+3]],j*4);
  if(this.isDriveOpenSpace()||this.lastJanusView==='deep'){holes[3]=0;holes[7]=0;}
  const normal=s.binary?[0,1,0]:k.primaryAxis,chart=s.binary?origin:inverse(k.primaryBasis,origin);
  const gridScale=s.blackHole?Math.max(this.massScale,1e-12):Math.max(1e-10,focused?Math.max(focused.radius*.5,Math.hypot(...cameraRelative(focused.position,frame))*.035):Math.hypot(...frame.observer)*.035);
  const sceneFrequency=s.sceneGridDensity??1,baseSpacing=.75/sceneFrequency;
  g.uniform2f(u.uGridDensity,sceneFrequency,s.warpGridDensity??1.5);
  // Rebase in cells of the selected spacing in double precision. Density
  // changes leave the material coordinates and their velocity untouched.
  const scaled=[chart[0]/gridScale,chart[2]/gridScale],high=scaled.map(v=>Math.round(v/(baseSpacing*1024))*1024),low=scaled.map((v,i)=>v-high[i]*baseSpacing);
  let gridBody=null;if(s.grid&&!s.blackHole)for(const body of this.objectFrames){if((body.type==='star'||isPlanetarySurface(body.type))&&body.massSolar>0&&(!gridBody||body.massSolar>gridBody.massSolar))gridBody=body;}
  // A collapsing surface changes radius every frame. Use a fixed reference
  // radius and signal the illustrative collapse clock with a negative window.
  const collapseGrid=gridBody?.collapseEnabled;
  const windowRadius=collapseGrid?Math.max(gridBody.collapseRadiusMax/REFERENCE_RG_METERS,gridBody.horizonRadius):gridBody?.radius;
  g.uniform1f(u.uGridFlowWindow,gridBody?(collapseGrid?-1:1)*weakGridFlowWindow(windowRadius,gridBody.massSolar/4300000):0);
  const rain=geometryRainChart(this);
  if(rain){
   g.uniform4f(u.uRainOrigin,rain.center[0]-origin[0],rain.center[1]-origin[1],rain.center[2]-origin[2],rain.startRadius);
   g.uniform4f(u.uRainFlow,geometryRainLabel(rain.endRadius,rain.startRadius,rain.mass,rain.spin),rain.endRadius/rain.startRadius,rain.phase,rain.azimuth);
   g.uniform4f(u.uRainKerr,...geometryRainConstants(rain.startRadius,rain.mass,rain.spin));
  }else g.uniform4f(u.uRainOrigin,0,0,0,0);
  g.uniform4f(u.uGridAnchor,low[0],low[1],this.gridWorldElevation()-dot(origin,normal),gridScale);g.uniform2fv(u.uGridHigh,high);g.uniform3fv(u.uWorldOrigin,origin);
  let opticalBounds=s.blackHole?Math.max(...[0,...(s.binary?[1]:[])].map(j=>Math.hypot(...[holes[j*4],holes[j*4+1],holes[j*4+2]])+Math.max(this.massScale*26,k.diskOuter[j]*1.25,(s.jets||s.secondaryJets)?this.massScale*60:0))):1e-8;
  for(const body of this.renderObjects||[])opticalBounds=Math.max(opticalBounds,Math.hypot(...body.position.map((v,i)=>v-origin[i]))+body.radius*4);
  const anomalies=this.isDriveOpenSpace()?[]:this.anomalyFrames||[];
  if(anomalies.length){const anomalyData=new Float32Array(16),anomalyParams=new Float32Array(16);
  for(let j=0;j<anomalies.length;j++){const a=anomalies[j];anomalyData.set([...a.position.map((v,i)=>v-origin[i]),a.radius],j*4);anomalyParams.set([a.anomalyStrength??1.8,a.anomalyScale??1,a.anomalyMotion??1,0],j*4);opticalBounds=Math.max(opticalBounds,Math.hypot(...a.position.map((v,i)=>v-origin[i]))+a.radius*3);}
  g.uniform4fv(u['uAnomalies[0]'],anomalyData);g.uniform4fv(u['uAnomalyParams[0]'],anomalyParams);}
  if(u.uAnomalyCount!=null)g.uniform1i(u.uAnomalyCount,anomalies.length);
  if(s.bridge)opticalBounds=k.bounds;
  const driven=this.objectFrames.find(f=>f.dockMainThrottle!=null||f.dockActive)||this.objectFrames.find(f=>f.id===this.driveId)||this.objectFrames.find(f=>this.objectById?.get(f.id)?.driveReturn)||this.objectFrames.find(f=>f.id===this.warpObjectId),df=driven?.frame||[[1,0,0],[0,1,0],[0,0,1]];g.uniform1i(u.uDriveIndex,driven?.index??-1);g.uniform3fv(u.uDriveRight,df[0]);g.uniform3fv(u.uDriveUp,df[1]);g.uniform3fv(u.uDriveForward,df[2]);
  g.uniform3fv(u.uObserver,observer);g.uniform3fv(u.uForward,frame.forward);g.uniform3fv(u.uRight,frame.right);g.uniform3fv(u.uUp,frame.up);g.uniform1i(u.uInspectIndex,this.activeProgram?.features.pairedMouths||s.metrics||s.spectrum==='geometry'||this.renderObjects?.[frame.inspectIndex]?.brainStar?-1:frame.inspectIndex);g.uniform1i(u.uHideObjectIndex,frame.hideIndex);g.uniform3fv(u.uInspectCamera,frame.inspectCamera);g.uniform3fv(u.uInspectForward,frame.inspectForward);g.uniform3fv(u.uInspectRight,frame.inspectRight);g.uniform3fv(u.uInspectUp,frame.inspectUp);g.uniform2fv(u['uHeadings[0]'],this.headingData.subarray(0,(this.activeProgram?.features.objectSlots||this.shaderObjectSlots())*2));g.uniform1i(u.uCockpitMode,this.focusMode==='onboard'?({shuttle:1,janusPod:2}[hullType(this.getFocusFrame())]||0):0);
  const warp=(this.warpObjectId?this.objectFrames.find(o=>o.id===this.warpObjectId):null)||driven||null,envelope=s.warp&&warp?this.warpEnvelope(warp,s):null,displayStrength=envelope?.strength||0,visibleWarp=!!s.warp&&!(this.configCache.flatFleet&&displayStrength===0),warpRadius=warp?warp.radius*(envelope?.radius??6):1,warpCenter=warp?.position||[0,0,0];g.uniform3fv(u.uWarpCenter,warpCenter.map((v,i)=>v-origin[i]));g.uniform3fv(u.uWarpAxis,warp?.frame[2]||[0,0,1]);g.uniform1f(u.uWarpRadius,warpRadius);g.uniform1f(u.uWarpStrength,displayStrength);g.uniform1f(u.uWarpThickness,Math.min(20,s.warpThickness*(1+s.warpFactor*.04)));g.uniform4f(u.uWarpFlags,visibleWarp&&warp?1:0,s.warpField?1:0,(s.warpGrid||s.warpGridOnly)?1:0,s.blackHole&&(this.holeData[3]>0||this.holeData[7]>0)?1:0);g.uniform3fv(u.uWarpObserver,cameraRelative(warpCenter,frame).map(v=>-v/warpRadius));g.uniform1i(u.uWarpObjectIndex,warp?.index??-1);const gridMotion=this.warpGridState(warp,warpRadius);g.uniform1f(u.uWarpGridLocalPatch,s.warp&&warp?.type==='enterprise'&&this.warpGridLocalPatch()?1:0);g.uniform2f(u.uWarpGridOffset,...gridMotion.offset);g.uniform2f(u.uWarpGridRotation,...gridMotion.rotation);const motion=this.warpMotionState(),labHaze=this.sceneId==='warp-lab'?this.labNebulaVisibility(motion):-1;g.uniform1f(u.uLabNebulaVisibility,labHaze);g.uniform4f(u.uWarpMotion,motion.phase,motion.rate,motion.beta,motion.active?motion.blend:0);const starStyle=warpStarVisuals(motion.beta);g.uniform4f(u.uWarpStarStyle,starStyle.elongation,starStyle.trailRadians,starStyle.whiteness,starStyle.warp);g.uniform1f(u.uDetail,detail);
  const priorityCraft=this.getFocusFrame(this.transfer?.craftId||this.driveId||this.focusId),priorityType=OBJECT_KIND[hullType(priorityCraft)];g.uniform1f(u.uCraftFocusType,(priorityType>=3&&priorityType<=6||priorityType===12||priorityType===14||priorityType===15||priorityType===16||priorityType===18)?priorityType:-1);
  const flight=this.getFlightState(),dock=!!driven?.dockActive,jets=dock&&driven.dockRcs||[0,0,0];
  g.uniform3fv(u.uDockTorque,driven?.dockTorque||[0,0,0]);
  g.uniform4f(u.uDockJets,jets[0],jets[1],jets[2],dock?1:0);
  g.uniform4f(u.uFlightMetrics,dock?0:driven?.dockMainThrottle??(flight.active?flight.throttle:0),dock?0:flight.active?flight.steeringInput:0,this.time+(this.routeVisualTime||0),driven?.type==='shuttle'&&(flight.active||driven.dockMainThrottle!=null||dock)?1:0);
  g.uniform4f(u.uMetricOptions,0,s.gravitationalWaves?(s.waveAmplitude??.3)*(this.cancellationFraction??1):0,s.waveFrequency??1,s.interiorView&&s.spectrum==='geometry'?1:0);g.uniform4f(u.uSceneOptions,s.secondaryWhiteHole?1:0,s.bridgeMode==='crossed'?1:0,s.diskPalette==='rainbow'?2:s.diskPalette==='artistic'?1:0,s.secondaryDiskPalette==='rainbow'?2:s.secondaryDiskPalette==='artistic'?1:0);g.uniform2f(u.uJetStructure,Math.max(0,ENUMS.jetStructure.indexOf(s.jetStructure))+packMetricDirection(this.holeVelocities?.[0]||[0,0,0])/4194304,Math.max(0,ENUMS.secondaryJetStructure.indexOf(s.secondaryJetStructure))+packMetricDirection(this.holeVelocities?.[1]||[0,0,0])/4194304);
  g.uniform2f(u.uResolution,width,height);
  g.uniform4f(u.uRayViewport,...viewport);g.uniform1i(u.uProjectionMode,projectionMode);g.uniformMatrix4fv(u.uInverseProjection,false,inverseProjection);g.uniform4f(u.uBridge,s.bridge?1:0,k.bridgeRadius||1,s.bridgeSurfaces?1:0,s.bridgeWorlds==='earth-proxima-star'?2:s.bridgeWorlds==='earth-proxima'?1:0);
  if(s.bridge&&s.bridgeWorlds==='earth-proxima-star'){
   const earth=bridgeWorldLayout(false,PROXIMA_GATE_SCENE_ID),star=bridgeWorldLayout(true,PROXIMA_GATE_SCENE_ID);
   const gateClock=this.objectById.get(this.bridgeObjectId)?.clock?.coordinateSeconds||0;
   g.uniform2f(u.uBridgeOrbitPhase,gateOrbitPhase(false,gateClock),gateOrbitPhase(true,gateClock));
   g.uniform4f(u.uBridgeWorldLayout,earth.distance,earth.radius,star.distance,star.radius);g.uniform2f(u.uBridgeMoon,PROXIMA_GATE_MOON.distance,PROXIMA_GATE_MOON.radius);
  }
  g.uniform3fv(u.uBridgeGridAxis,s.bridgeGridOrientation==='parallel'?k.primaryBasis[1]:k.primaryBasis[2]);const bridgeStage=this.getBridgeStage();g.uniform3f(u.uBridgeStage,bridgeStage.open,bridgeStage.far?1:0,(bridgeStage.hardware?2:0)+(s.bridgeLifecycle==='open-transit-close'?1:0));const bridgeCraft=s.bridge?this.frameById.get(this.bridgeObjectId):null,bridgeBubble=usesWarpHelm(bridgeCraft)&&this.driveId===bridgeCraft.id&&s.warp&&s.warpFactor>0;g.uniform4f(u.uBridgeBubble,...(bridgeCraft?.position||[0,0,0]),bridgeBubble?bridgeCraft.radius*effectiveWarpRadius(s.warpFactor):0);g.uniform3fv(u.uBridgeBubbleAxis,bridgeCraft?.frame?.[2]||k.primaryBasis[2]);g.uniform1f(u.uWhiteHole,s.whiteHole?1:0);g.uniform3fv(u.uBridgeSkyColor,k.bridgeOtherColor);g.uniform1f(u.uBridgeOtherNebula,s.bridgeOtherNebula?1:0);g.uniform4f(u.uBridgeSkyParams,ENUMS.bridgeOtherShape.indexOf(s.bridgeOtherShape),s.bridgeOtherScale,s.bridgeOtherIntensity,radians(s.bridgeOtherRotation));
  const scalar={uTime:this.time+(this.routeVisualTime||0),uStellarTime:this.stellarVisualTime()+(this.routeVisualTime||0),uExposure:s.exposure,uDistance:c.distance,uYaw:c.yaw,uPitch:c.pitch,uLookYaw:c.lookYaw,uLookPitch:c.lookPitch,uMass:this.massScale,uBounds:opticalBounds,uStars:s.starDensity};
  for(const name in scalar)g.uniform1f(u[name],scalar[name]);
  g.uniform3fv(u.uPrimaryAxis,k.primaryAxis);g.uniform3fv(u.uPrimaryDiscAxis,k.primaryDiscAxis);g.uniform3fv(u.uSecondaryAxis,k.secondaryAxis);
  g.uniform2f(u.uSpin,s.spin,s.secondarySpin);g.uniform2f(u.uHorizon,...k.horizon);g.uniform2f(u.uIsco,...k.isco);g.uniform2f(u.uDiskOuter,...k.diskOuter);
  g.uniform4fv(u['uHoles[0]'],holes);g.uniform4f(u.uFlags,s.grid?1:0,s.disk?1:0,s.lensing?1:0,s.jets?1:0);g.uniform4f(u.uFlags2,s.stars?1:0,s.nebula?1:0,s.tidalStar?1:0,s.horizonGuide?1:0);
  g.uniform4f(u.uDiskSecondaryParams,ENUMS.secondaryDiskStyle.indexOf(s.secondaryDiskStyle),s.secondaryDiskThickness??s.diskThickness,s.secondaryDiskDensity??s.diskDensity,s.binary&&this.holeData[7]>0&&s.secondaryDisk?1:0);g.uniform3fv(u.uDiskSecondaryColor,color(s.secondaryDiskColor||s.diskColor));g.uniform4f(u.uJetSecondaryParams,s.secondaryJetSpread??s.jetSpread,s.secondaryJetLength??s.jetLength,s.secondaryJetIntensity??s.jetIntensity,s.binary&&this.holeData[7]>0&&s.secondaryJets?1:0);g.uniform3fv(u.uJetSecondaryColor,color(s.secondaryJetColor||s.jetColor));
  g.uniform4f(u.uDiskParams,ENUMS.diskStyle.indexOf(s.diskStyle),s.diskThickness,s.diskDensity,0);g.uniform3fv(u.uDiskColor,k.diskColor);
  g.uniform4f(u.uNebulaParams,ENUMS.nebulaShape.indexOf(s.nebulaShape),s.nebulaScale,s.nebulaIntensity,radians(s.nebulaRotation));g.uniform3fv(u.uNebulaColor,k.nebulaColor);
  const volumeScale=this.nebulaWorldScale(),volumeSamples=this.photoActive?12:(({low:3,medium:4,high:8,ultra:12})[this.budget.effectiveQuality]||3);
  g.uniform4f(u.uNebulaVolume,s.nebulaVolume&&s.spectrum!=='geometry'?1:0,ENUMS.nebulaVolumePreset.indexOf(s.nebulaVolumePreset),(s.nebulaVolumeDensity??.45)*(labHaze<0?1:labHaze),s.nebulaVolumeDepth??1);
  g.uniform4f(u.uNebulaVolumeStyle,s.nebulaVolumeScale??1,s.nebulaVolumeSpeed??1,0,volumeSamples);
  g.uniform4f(u.uNebulaVolumeWorld,origin[0]/volumeScale,origin[1]/volumeScale,origin[2]/volumeScale,volumeScale);
  g.uniform2f(u.uNebulaMulticolor,s.nebulaMulticolor?1:0,s.nebulaColorMix??.45);g.uniform3fv(u.uNebulaSecondaryColor,k.nebulaSecondaryColor);
  if(this.sceneId==='horizon-hierarchy'){
   const cluster=this.fillClusterSources(origin);g.uniform1i(u.uClusterCount,cluster.count);
   g.uniform4fv(u['uClusterBodies[0]'],cluster.bodies);g.uniform4fv(u['uClusterParams[0]'],cluster.params);g.uniform4fv(u['uClusterColors[0]'],cluster.colors);g.uniform4fv(u['uClusterAxes[0]'],cluster.axes);
  }else if(u.uClusterCount!=null)g.uniform1i(u.uClusterCount,0);

  g.uniform4f(u.uJets,s.jetSpread,s.jetLength,s.jetIntensity,0);g.uniform3fv(u.uJetColor,k.jetColor);g.uniform3fv(u.uStarColor,k.starColor);
  g.uniform1i(u.uSpectrum,ENUMS.spectrum.indexOf(s.spectrum));g.uniform1i(u.uBinary,s.binary&&this.holeData[7]>0?1:0);g.uniform1i(u.uSteps,steps);
  if(this.solarPorts)g.uniform4fv(u['uSolarPorts[0]'],this.solarPorts);
  if(this.gateFrameData&&u['uGateFrame[0]']!=null)g.uniform3fv(u['uGateFrame[0]'],this.gateFrameData.subarray(0,3*(this.activeProgram?.features.objectSlots||this.shaderObjectSlots())));
  g.uniform1i(u.uObjectCount,this.objectCount||0);g.uniform1i(u.uGravityCount,this.gravityCount||0);g.uniform4fv(u['uObjects[0]'],objects.subarray(0,(this.activeProgram?.features.objectSlots||this.shaderObjectSlots())*4));g.uniform4fv(u['uColors[0]'],this.colorData.subarray(0,(this.activeProgram?.features.objectSlots||this.shaderObjectSlots())*4));g.uniform1fv(u['uLuminosities[0]'],this.luminosityData.subarray(0,this.activeProgram?.features.objectSlots||this.shaderObjectSlots()));g.uniform4fv(u['uBodyParams[0]'],this.bodyParamData.subarray(0,(this.activeProgram?.features.objectSlots||this.shaderObjectSlots())*4));g.uniform1fv(u['uBodyMasses[0]'],this.bodyMassData.subarray(0,this.activeProgram?.features.objectSlots||this.shaderObjectSlots()));g.uniform4fv(u['uBodyOpacity[0]'],this.bodyOpacityData);g.uniform1i(u.uTransparentBodies,this.transparentBodyCount);if(this.activeProgram?.features.pelagia)g.uniform4fv(u['uPelagia[0]'],this.oceanData.subarray(0,this.activeProgram.features.objectSlots*4));g.uniform4fv(u['uBodyShape[0]'],this.bodyShapeData.subarray(0,(this.activeProgram?.features.objectSlots||this.shaderObjectSlots())*4));g.uniform2f(u.uBridgeStars,s.stars?s.starDensity:0,s.bridgeOtherStars===false?0:(s.bridgeOtherStarDensity??1));g.uniform4f(u.uSkyParams,s.starBrightness??1,s.starVariety??1,s.bridgeOtherStarBrightness??1,s.bridgeOtherStarVariety??1);g.uniform4fv(u.uTidal,this.tidalData);
  // The locator solver consumes the exact submitted optical chart, including
  // floating-origin rebasing and quality step budget, never a later camera.
  this.annotationOptics={
   anomalyTime:this.time,anomalies:anomalies.map(a=>({position:a.position.map((v,i)=>v-origin[i]),radius:a.radius,anomalyStrength:a.anomalyStrength,anomalyScale:a.anomalyScale,anomalyMotion:a.anomalyMotion})),
   origin:[...origin],bounds:opticalBounds,steps,detail,width,height,projectionMode,gravityCount:this.gravityCount||0,
   observer:[...observer],forward:[...frame.forward],right:[...frame.right],up:[...frame.up],
   holes:Array.from(holes),objects:Array.from(objects.subarray(0,(this.objectCount||0)*4)),
   bodyOpacity:Array.from(this.bodyOpacityData.subarray(0,this.objectCount||0)),transparentBodies:this.transparentBodyCount,bodyMasses:Array.from(this.bodyMassData.subarray(0,this.objectCount||0)),bodyParams:Array.from(this.bodyParamData.subarray(0,(this.objectCount||0)*4)),bodyTypes:Array.from(this.colorData.subarray(0,(this.objectCount||0)*4)),
   warp:{enabled:visibleWarp,index:warp?.index??-1,center:warpCenter.map((v,i)=>v-origin[i]),axis:[...(warp?.frame[2]||[0,0,1])],radius:warpRadius,strength:displayStrength,thickness:Math.min(20,s.warpThickness*(1+s.warpFactor*.04)),local:visibleWarp&&!!warp&&(!s.blackHole||frame.inspectIndex===warp.index||frame.hideIndex===warp.index)},
   inspectIndex:s.metrics||s.spectrum==='geometry'?-1:frame.inspectIndex,hideIndex:frame.hideIndex
  };
 }
 drawScene(frame=this.cameraFrame,options={}){
  if(!this.validateFrameGeometry(frame))return false;
  const g=this.gl;g.useProgram(this.program);g.bindBuffer(g.ARRAY_BUFFER,this.buffer);g.enableVertexAttribArray(this.activeProgram.attribute);g.vertexAttribPointer(this.activeProgram.attribute,2,g.FLOAT,false,0,0);
  this.setDrawUniforms(frame,options);g.drawArrays(g.TRIANGLES,0,3);return true;
 }
 beginPhotoCapture(){
  if(!this.gl||this.contextLost||this.disposed||this.photoActive||this.xr?.active)throw new Error('Still rendering needs an available GPU outside VR.');
  this.fillHoles();this.fillObjects();this.updateCameraFrame();
  if(!this.validateFrameGeometry())throw new Error(this.geometryError);
  this.cancelCapture('Still rendering started.');this.photoActive=true;cancelAnimationFrame(this.raf);this.raf=0;this.lastTime=0;
  const uniforms=[],names=Object.fromEntries(UNIFORM_NAMES.map(name=>[name,name])),recorder={};
  for(const method of ['uniform1f','uniform1i','uniform2f','uniform3f','uniform4f','uniform1fv','uniform2fv','uniform3fv','uniform4fv','uniformMatrix3fv','uniformMatrix4fv'])recorder[method]=(name,...args)=>uniforms.push({name,method,args:args.map(a=>ArrayBuffer.isView(a)||Array.isArray(a)?Array.from(a):a)});
  this.setDrawUniforms(this.cameraFrame,{gl:recorder,uniforms:names,steps:768,detail:3});
  return {focusSurfaceId:this.focusSurfaceId||0,features:{...this.shaderFeatures(),ultra:true},uniforms,width:this.canvas.width,height:this.canvas.height,time:this.time};
 }
 endPhotoCapture(){
  if(!this.photoActive)return;this.photoActive=false;this.lastTime=0;this.lastSubmit=0;this.nextSubmit=0;this.budget.resetTiming(this.now());
  if(this.gl&&!this.contextLost){const g=this.gl;g.bindFramebuffer(g.FRAMEBUFFER,null);if(this.activeProgram){g.useProgram(this.program);g.bindBuffer(g.ARRAY_BUFFER,this.buffer);g.enableVertexAttribArray(this.activeProgram.attribute);g.vertexAttribPointer(this.activeProgram.attribute,2,g.FLOAT,false,0,0);}this.resize();}
  if(!this.disposed&&!document.hidden&&!this.presentationPaused&&!this.xr?.active&&!this.raf)this.raf=requestAnimationFrame(this.frame);
 }
 getVRSupport(){if(!this.xr)this.xr=new XRViewController(this);return this.xr.support();}
 enterVR(session=null){if(!this.xr)this.xr=new XRViewController(this);return this.xr.enter(session);}
 exitVR(){return this.xr?.exit()||Promise.resolve();}
 gateArrivalSurface(){
  // Fixed bridge endpoints share one chart and shader. Only Earth has a
  // photographic map on the Earth–Proxima route; stars draw procedurally.
  if(this.state.bridge){
   return this.sceneId===PROXIMA_GATE_SCENE_ID&&this.transfer?.janusGatePass?.sign<0?1:0;
  }
  const routes=this.janusRoutes;
  const passage=routes?.[this.focusId]?.passage||routes?.[this.driveId]?.passage||
   Object.values(routes||{}).find(route=>route.passage)?.passage;
  return passage?gateWorld(this,this.frameById.get(passage.exitGateId)).host?.surfaceId||0:0;
 }
 render(now=this.now(),fromFrame=false){
  if(this.disposed||this.contextLost||document.hidden||(this.presentationPaused&&!this.captureDrawing)||this.photoActive||this.xr?.active)return false;
  // Retire the outstanding draw before shader compilation/activation. A
  // slow frame must get its budget reduction before another costly GPU job.
  if(!this.gpuAvailable(now))return false;
  if(this.warpProbeDraw)this.completeWarpWorkload(this.warpProbeDraw,now,Math.max(40,now-this.warpProbeDraw.started));
  this.pollProgram();this.requestProgram();
  const poweredWarp=!!this.state.warp&&this.state.warpFactor>0;
  if(this.driveId&&poweredWarp&&!this.lastWarpRendered&&this.quality==='adaptive'&&this.budget.profile.pixels>32768){this.warpWorkloadProbe={};this.resizePending=true;}
  this.lastWarpRendered=poweredWarp;
  // Keep the previous complete image while a newly requested feature compiles.
  // Rendering it with an incompatible program would silently omit its objects.
  if(!this.ready||!this.programSupports(this.shaderFeatures()))return false;
  // Legacy contexts without fences/queries keep a bounded submission cadence.
  const pacing=this.budget.cadence.paced(now)?15:this.canFence?0:40;
  if(fromFrame&&pacing&&this.nextSubmit&&now+.25<this.nextSubmit)return false;
  if(this.resizePending)this.resize();
  const started=this.now(),g=this.gl,u=this.uniforms,s=this.state,c=this.camera,k=this.configCache;
  this.fillHoles();this.protectObserver();const count=this.fillObjects();this.updateCameraFrame();g.useProgram(this.program);
  const features=this.shaderFeatures();
  // Both samplers need a complete texture even in a purely procedural scene.
  // The neutral pixel is local; catalog imagery is requested only below.
  if(features.planetary&&!this.planetTextures)this.planetTextures=new PlanetTextureCache(g);
  if(features.planetary&&this.needsMappedPlanets()){
   let surface=this.getFocusFrame()?.surfaceId?this.getFocusFrame():[...(this.renderObjects||[])].filter(o=>o.surfaceId>0).sort((a,b)=>(b.projectedPixels||0)-(a.projectedPixels||0))[0];
   if(s.bridge&&s.bridgeWorlds==='earth-proxima-star'&&!this.getBridgeStage().far&&!surface){
    // Endpoint spheres live in the bridge chart, outside the ordinary object list.
    const earth=bridgeWorldLayout(false,PROXIMA_GATE_SCENE_ID);
    surface={surfaceId:1,radius:earth.radius*k.bridgeRadius,position:mul(k.primaryBasis[2],earth.distance*k.bridgeRadius)};
   }
   const pixels=surface?surface.radius/Math.max(surface.radius,Math.hypot(...surface.position.map((v,i)=>v-this.cameraFrame.observer[i])))*this.canvas.height/.83:0;
   this.focusSurfaceId=pixels>=40?surface?.surfaceId||0:0;
   const cap=({low:512,medium:1024,high:2048,ultra:4096})[this.scenePreview?'low':this.budget.effectiveQuality]||1024,size=Math.min(cap,Math.max(256,2**Math.ceil(Math.log2(Math.max(1,pixels*4)))));
   if(features.gateObjects||this.sceneId===PROXIMA_GATE_SCENE_ID)this.planetTextures.prepareArrival(this.gateArrivalSurface());
   // Draw procedural surfaces immediately; refine with the atlas/map when its
   // local decode finishes. A failed optional texture must not blank the scene.
   this.textureError=this.planetTextures.error?'Included surface detail unavailable; using procedural/atlas surfaces.':'';
   const maps=this.planetTextures,id=this.focusSurfaceId;
   const changedGateView=(features.gateObjects||this.sceneId===PROXIMA_GATE_SCENE_ID)&&maps.pending&&maps.targetId!==id;
   if(changedGateView||!maps.ready(id,size)&&(!maps.error||maps.targetId!==id))maps.ensure(id,{maxSize:size}).catch(()=>{});
  }
  let query=null;if(this.completionQuery){query=this.completionQuery.createQueryEXT();if(query)this.completionQuery.beginQueryEXT(this.completionQuery.TIME_ELAPSED_EXT,query);}
  let drawn;try{drawn=this.drawScene();}finally{if(query)this.completionQuery.endQueryEXT(this.completionQuery.TIME_ELAPSED_EXT);}
  if(!drawn){if(query)this.completionQuery.deleteQueryEXT(query);return false;}
  this.captureFreshFrame();
  const warmup=this.warmupFrames>0,refiningProgram=!!this.pendingProgram||this.shaderFeatures().ultra!==!!this.activeProgram?.features.ultra;if(warmup)this.warmupFrames--;
  const workload={workloadProbe:this.warpWorkloadProbe,sceneGeneration:this.sceneGeneration,pixels:this.canvas.width*this.canvas.height,steps:this.steps,started:now};
  if(this.canFence){const sync=this.nativeFence?g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0):null;if(sync||query){this.gpuFence={sync,query,...workload,generation:this.budget.generation,scenePreview:!!this.scenePreview,warmup,refiningProgram,polls:0};g.flush();}else this.canFence=false;}
  if(!this.canFence){
   if(this.warpWorkloadProbe)this.warpProbeDraw=workload;
   this.completeScenePreview();this.frames++;if(this.budget.noteCompletion(now,{eligible:!warmup&&!refiningProgram}))this.resizePending=true;
   // A 40Hz ceiling leaves room to measure >30 FPS and probe higher quality.
   // Preserve its phase at 60/120/144Hz rather than rounding every interval.
  }
  if(pacing){const interval=1000/pacing;this.nextSubmit=this.nextSubmit&&Math.abs(now-this.nextSubmit)<interval*2?this.nextSubmit+interval:now+interval;}else this.nextSubmit=0;
  this.lastSubmit=now;this.budget.noteSubmit(now,this.now()-started);return true;
 }
 frame(now){
  this.raf=0;if(this.disposed||document.hidden||this.presentationPaused||this.photoActive||this.captureRequest||this.xr?.active){this.lastTime=0;return;}this.raf=requestAnimationFrame(this.frame);
  if(this.contextLost){this.lastTime=0;return;}
  this.advanceSimulation(now);this.render(now,true);this.emitStats(now);
 }
 // Build a flat local navigation chart without changing the published catalog
 // elements. Its height passes through the current orbital parent, so neither
 // the starting world nor its parked vehicle jumps on chart activation.
 enablePlanarRouteChart(craftId=this.selectedId){
  if(this.state.bridge||this.routeChartY!=null)return;
  this.fillHoles();this.fillObjects();
  const craft=this.objects.find(o=>o.id===craftId)||this.objects.find(o=>['shuttle','enterprise'].includes(o.type));
  const parent=this.getFocusFrame(craft?.parentId),normal=this.configCache.primaryBasis[1];
  this.routeChartY=parent?dot(parent.position,normal):0;
  this.lastGeometryTime=null;this.fillObjects();
 }
 // Advance each wall-clock interval once. A frame crossing a join spends
 // its remainder in the new stage instead of consuming the frame twice.
 advanceChartStages(seconds){
  let left=seconds>1?.1:Math.max(0,seconds);
  for(let stage=0;left>1e-12&&stage<6;stage++){
   if(this.transfer?.active){
    const t=this.transfer,step=Math.min(left,Math.max(0,t.wallSeconds-t.elapsed));
    this.advanceTravel(step);left-=step;
    if(!this.transfer?.active)advanceAutopilot(this,Number.EPSILON);
    continue;
   }
   const q=Object.values(this.flightSequences||{}).find(q=>q.active&&!q.holding);
   if(!q)break;
   if(q.orbitWait||q.pointTurn){const step=Math.min(left,Math.max(1e-10,q.waitSeconds));advanceAutopilot(this,step);left-=step;}
   else {advanceAutopilot(this,Number.EPSILON);if(!q.orbitWait&&!q.pointTurn&&!this.transfer?.active)break;}
  }
 }
 advanceSimulation(now){
  let driveStep=null,anchor=null;
  let priorSceneTime=this.time;const gap=this.lastTime?Math.max(0,now-this.lastTime):0;if(this.budget.noteFrame(now,gap))this.resizePending=true;
  const dt=gap?Math.min(.1,gap/1000):1/60,previousWarp=this.state.warpFactor,wasOnGuidedRoute=!!this.transfer?.active;this.lastTime=now;this.transferClockObjectId=null;
  const localDrive=this.driveId&&this.driveId===this.warpObjectId?this.objectById.get(this.driveId)?.flight:null;
  const previousDrivePhase=localDrive?.gridPhase||0;
  const janusOwner=janusChartOwner(this);this.janusStepOwner=janusOwner;
  if(gap>0&&!this.state.paused&&!this.presentationPaused&&!document.hidden&&!this.photoActive&&!this.photoRunning&&this.sceneLoad?.state!=='loading')advanceJanusExchanges(this,dt*this.effectivePlaybackSpeed());
  this.janusStepOwner=null;
  const companionHelm=!!this.dockingMission&&this.dockingMission.craftId!==this.driveId&&this.navigationModes?.[this.driveId]==='manual';
  const docking=!!this.dockingMission&&!companionHelm;
  if(docking&&!this.state.paused&&gap>0&&!this.presentationPaused&&!document.hidden&&!this.photoActive&&!this.photoRunning&&this.sceneLoad?.state!=='loading'){
   advanceDock(this,dt*this.effectivePlaybackSpeed());
  }
  if(!this.state.paused&&!docking){
   const q=Object.values(this.flightSequences||{}).find(q=>q.active&&!q.holding&&q.nodes?.length>0);
   if(this.clockActors?.length>1){
    const id=this.transfer?.craftId||q?.craftId||this.driveId||
     (this.sceneId==='radiant-descent'&&this.sceneFocusId)||(this.state.bridge&&this.bridgeObjectId)||
     (this.state.warp&&this.warpObjectId);
    anchor=clockAnchor(id&&this.objectById.get(id));
   }
   // Drive coasts in the same fixed-epoch chart as the playlist. Restarting
   // the accelerated planetary ephemeris here would move Earth through a
   // shuttle that advances only real SI seconds along its departure tangent.
   const manualChart=this.routeChartY!=null&&this.navigationModes?.[this.driveId]==='manual'&&this.flightSequences?.[this.driveId]?.nodes?.length;
   const released=this.dockingCoastId&&this.driveId===this.dockingCoastId&&this.navigationModes?.[this.driveId]==='manual';
   const chart=!this.state.bridge&&(q||this.transfer?.active||manualChart&&!released),ready=!this.presentationPaused&&!document.hidden&&!this.photoActive&&!this.photoRunning&&this.sceneLoad?.state!=='loading';
   const wasTransferring=!!this.transfer?.active,heldCraft=!this.state.bridge&&this.driveId&&this.objectById?.get(this.driveId),heldPhase=heldCraft?.flight?.orbitHold?this.currentPhase(heldCraft):0;
   if(chart){
    // Ephemeris stays at the last visible date for this chart; there is no
    // accumulated epoch jump when Play returns to normal orbital propagation.
    this.routeVisualTime=(this.routeVisualTime||0)+dt*this.effectivePlaybackSpeed();
    if(ready&&!companionHelm)this.advanceChartStages(gap/1000);
   }else{
    // No worldline advances before the first timestamp or during a suspended presentation.
    const step=ready&&gap&&!janusOwner&&!companionHelm?dt*(released?this.state.speed/DESCENT_SECONDS_PER_SCENE_SECOND:this.effectivePlaybackSpeed()*this.simulationTimeScale()):0;
    const subject=this.sceneId==='radiant-descent'&&this.state.blackHole&&this.objectById?.get(this.sceneFocusId);
    if(subject?.type==='astronaut'&&this.effectiveBodyMotion(subject)==='infall'){
     if(ready){
      const epoch=subject.motionEpoch||0;
      const elapsed=this.time-epoch+gap/1000*this.effectivePlaybackSpeed();
      this.time=epoch+elapsed%BLUE_FIRE_ARRIVAL;
      this.gapOrbitTime=0;
      if(elapsed>=BLUE_FIRE_ARRIVAL){
       subject.clock=createObjectClock();
       priorSceneTime=epoch;
       this.lastGeometryTime=NaN;
      }
     }
    }else{this.time+=step;this.gapOrbitTime=0;}
    if(ready&&!companionHelm){
     // Preserve the moving bridge scene, but divide a frame at each active
     // journey boundary exactly as in a fixed chart (turn, arc, transfer).
     if(this.state.bridge&&(q||this.transfer?.active))this.advanceChartStages(gap/1000);
     else advanceAutopilot(this,gap/1000);
    }
   }
   const transferring=wasTransferring||!!this.transfer?.active;const obj=this.objects.find(o=>o.id===this.driveId),janusStage=this.janusRoutes?.[obj?.id]?.stage;if(obj?.flight&&!transferring&&(!janusStage||janusStage==='orbit')){if(obj.flight.orbitHold&&((this.flightInput?.speed||0)>0||obj.flight.thrust>0||usesWarpHelm(obj)&&(obj.flight.warpSetting||0)>0))this.releaseOrbitHold(obj);if(heldCraft===obj&&obj.flight.orbitHold){
    // Transport a steered attitude with the circular tangent. This turns
    // the hull with its orbit without turning the orbital velocity vector
    // toward the nose when the user changes heading.
    const angle=heldPhase-this.currentPhase(obj),normal=this.configCache.primaryBasis[1],co=Math.cos(angle),si=Math.sin(angle);
    if(angle)obj.flight.basis=obj.flight.basis.map(v=>add(add(mul(v,co),mul(cross(normal,v),si)),mul(normal,dot(normal,v)*(1-co))));
   }const before=[...obj.flight.position];if(!usesWarpHelm(obj)){this.clockSweepStarts??=new Map();this.clockSweepStarts.set(obj.id,before.map(v=>v/REFERENCE_RG_METERS));}if(!obj.flight.orbitHold)driveStep={id:obj.id,localSeconds:0};
    const gatePilot=this.janusRoutes?.[obj.id];
    if(gatePilot?.berth)obj.flight.position=gatePilot.berth.slice();
    integratePlanar(obj.flight,ready&&gap?dt*this.state.speed:0,this.flightInput,{clockStep:driveStep,janus:isJanusPod(obj),lengthMeters:OBJECT_DIMENSIONS[hullType(obj)].lengthMeters,maxSpeed:usesWarpHelm(obj)?speedForWarp(sceneCruiseWarp(this.sceneId)??9.9999):undefined,warp:usesWarpHelm(obj),maxThrustG:isJanusPod(obj)?JANUS_THRUST_MAX_G:obj.type==='enterprise'?ENTERPRISE_THRUST_MAX_G:SHUTTLE_THRUST_MAX_G,clockExempt:usesWarpHelm(obj),controlled:true});
    if(gatePilot?.berth){
     // Integrate small displacements in metres in the station's moving chart.
     gatePilot.berth=obj.flight.position.slice();
     gatePilot.localVelocity=obj.flight.velocity.slice();gatePilot.localSpeed=obj.flight.speed;
     this.fillObjects();
     const station=this.frameById.get(gatePilot.locationId);
     if(station)obj.flight.position=(station.janusLocalPosition||station.position).map((v,i)=>v*REFERENCE_RG_METERS+gatePilot.berth[i]);
    }
    if(obj.flight.orbitHold)obj.flight.position=before;if(obj.waypointHoldId&&obj.flight.speed>0){delete obj.waypointHoldId;delete obj.waypointHoldBasis;}this.updateDriveEnvironment(obj,dt);if(this.state.bridge&&obj.id===this.bridgeObjectId&&!obj.flight.orbitHold){
 const f=obj.flight,b=this.configCache.bridgeRadius*REFERENCE_RG_METERS,nominal=Math.hypot(...f.position.map((v,i)=>v-before[i])),limit=b*.40*dt*this.state.speed*Math.min(3,usesWarpHelm(obj)?warpForSpeed(f.speed)/4:f.speed/100),travel=Math.min(nominal,limit),direction=nominal>0?f.position.map((v,i)=>(v-before[i])/nominal*(usesWarpHelm(obj)?(f.travelDirection||1):1)):[0,0,0];
 if(this.sceneId==='nearby-wormhole-loop'){
  const axis=this.configCache.primaryBasis[2],scale=nearbyBridgeScale(before,axis,b);
  // Limit only extreme pilot warp steps. At normal flight speed the manual
  // helm inherits the same unpowered motion as the automatic traversal.
  const physicalStep=Math.min(nominal,b*3*dt*this.state.speed);
  const stepDirection=nominal?unit(f.position.map((x,i)=>x-before[i])):[0,0,0];
  const pose=nearbyBridgeOffset(before,mul(stepDirection,physicalStep/scale),axis,b,[...f.basis,f.velocity]);
  f.position=pose.position;f.basis=pose.basis.slice(0,3);f.velocity=pose.basis[3];
  f.travelCompression=nominal?physicalStep/nominal:1;
 }else{
 f.position=[...before];for(let j=0;j<12;j++){const r=Math.hypot(...f.position),conformal=bridgeConformal(r,b),step=travel/12/conformal;f.position=f.position.map((v,i)=>v+direction[i]*step);const radius=Math.hypot(...f.position);if(radius<b*.025)f.position=f.position.map(v=>v/radius*b*.025);}
 f.travelCompression=nominal>0?Math.max(1e-15,travel/nominal):1;
 }
 }obj.drivePosition=obj.flight.position.map(v=>v/REFERENCE_RG_METERS);obj.driveBasis=obj.flight.basis.map(v=>[...v]);if(obj.type==='enterprise'&&obj.id===this.warpObjectId)this.state.warpFactor=this.getFlightState().warpFactor;this.state.warpRadius=effectiveWarpRadius(this.state.warpFactor);}}if(!this.state.paused&&!this.presentationPaused&&!document.hidden&&!this.photoActive&&!this.photoRunning&&this.sceneLoad?.state!=='loading'&&gap>0)
   for(const object of this.objects)if(object.driveReturn&&!(object.driveReturn.attitudeOnly&&this.flightSequences?.[object.id]?.orbitWait))object.driveReturn.elapsed+=dt;
  // Copy the laboratory's displacement, not its absolute phase: switching
  // Drive/Auto must not slide the lines to a different starting position.
  if(!this.state.paused&&!this.presentationPaused&&!document.hidden&&!this.photoActive&&!this.photoRunning&&this.sceneLoad?.state!=='loading'&&gap>0&&this.state.warp&&this.warpObjectId&&(this.sceneId==='warp-lab'||this.warpGridLocalPatch())){
   const step=(this.sceneId==='warp-lab'||this.transfer?.craftType==='enterprise')?dt*this.effectivePlaybackSpeed()*.07*this.state.warpFactor*(localDrive?.travelDirection||1):localDrive?.mode==='warp'?((localDrive.gridPhase||0)-previousDrivePhase)*(localDrive.travelDirection||1):dt*this.effectivePlaybackSpeed()*.07*this.state.warpFactor;
   this.warpLocalGridPhase=(((this.warpLocalGridPhase||0)+step)%4096+4096)%4096;
  }
  // The transfer and orbit guides hand over the same optical pose. A manual
  // bubble refit here would cut directly to a different zoom at contact.
  if(!wasOnGuidedRoute&&!this.transfer?.active&&previousWarp!==this.state.warpFactor&&this.focusId===this.warpObjectId&&!this.excursionFrame(this.getFocusFrame()))this.resumeWarpCameraFit();
  const isLooking=this.state.viewMode==='free'||this.state.viewMode==='look'||Math.abs(this.target.lookYaw)+Math.abs(this.target.lookPitch)>.0001;
  if(this.state.autoRotate&&!this.pointers.size&&!isLooking)this.target.yaw+=dt*.055;
  const smooth=1-Math.exp(-dt*8),travelSmooth=1-Math.exp(-dt*.22);
  for(const key of ['yaw','pitch','lookYaw','lookPitch','focusDistance'])this.camera[key]+=(this.target[key]-this.camera[key])*smooth;
  this.camera.distance+=(this.target.distance-this.camera.distance)*(this.travel?travelSmooth:smooth);
  if(this.state.viewMode==='free'&&this.freePosition&&this.freeTarget){
   const offset=this.freeTarget.map((x,i)=>(x-this.freePosition[i])*smooth);
   if(this.state.bridge&&this.sceneId==='nearby-wormhole-loop'&&this.freeBasis){
    const basis=[this.freeBasis.forward,this.freeBasis.right,this.freeBasis.up,this.freeTarget.map((x,i)=>x-this.freePosition[i])];
    const pose=nearbyBridgeOffset(this.freePosition,offset,this.configCache.primaryBasis[2],this.configCache.bridgeRadius,basis);
    this.freePosition=pose.position;
    if(pose.basis!==basis){
     [this.freeBasis.forward,this.freeBasis.right,this.freeBasis.up]=pose.basis;
     this.freeTarget=add(this.freePosition,mul(pose.basis[3],1-smooth));
    }
   }else this.freePosition=add(this.freePosition,offset);
  }
  if(this.travel&&Math.abs(this.target.distance-this.camera.distance)<.04*this.massScale)this.travel=false;
  if(!this.state.paused&&!this.presentationPaused&&!document.hidden&&!this.photoActive&&!this.photoRunning&&this.sceneLoad?.state!=='loading'&&this.clockActors?.length&&gap>0){
   if(!docking)this.advanceClocks(gap/1000,Math.max(0,this.time-priorSceneTime),driveStep,anchor);
   this.updateMeridianIrises(dt);
  }
  return dt;
 }
 emitStats(now,stateForStats=this.getState){
  if(!this.statsStart)this.statsStart=now;
  if(now-this.statsStart>600){
   this.fps=this.frames*1000/(now-this.statsStart);this.frames=0;this.statsStart=now;
   this.onStats({...stateForStats.call(this),fps:Math.round(this.fps),scale:this.renderScale,steps:this.steps,horizonAU:this.state.mass*1.47662504/149.5978707*horizonRg(this.state.spin),width:this.canvas.width,height:this.canvas.height,webgl:this.webgl2?2:1,discTruncated:this.state.binary&&this.configCache.diskOuter[0]/this.massScale<this.configCache.isco[0]+.4});
  }
 }
 dispose(){this.planetTextures?.dispose();this.xr?.dispose();this.cancelCapture('The renderer was closed before the image was ready.');this.disposed=true;cancelAnimationFrame(this.raf);this.listeners.forEach(remove=>remove());this.observer?.disconnect();if(this.gl&&!this.contextLost){this.releaseFence();this.gl.deleteBuffer(this.buffer);for(const entry of this.programs.values())this.gl.deleteProgram(entry.program);if(this.pendingProgram){this.pendingProgram.shaders.forEach(shader=>this.gl.deleteShader(shader));this.gl.deleteProgram(this.pendingProgram.program);}}this.programs?.clear();this.pendingProgram=null;this.ready=false;}
}
