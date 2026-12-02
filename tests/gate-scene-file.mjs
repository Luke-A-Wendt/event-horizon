import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restoreRenderer} from '../dist/render-state.js';
import {REFERENCE_RG_METERS} from '../dist/objects.js';
import {fixture} from './render-fixture.mjs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {prepareSceneFile,parseScene,serializeSceneData} from '../dist/scene-file.js';

const r=new BlackHoleRenderer(fixture().canvas,{bindControls:false,autoStart:false,deferProgram:true});
try{
 r.loadScene('earth-andromeda-bridge');
 const {snapshot,nodes}=prepareSceneFile(r);
 const [p]=Object.values(snapshot.janusRoutes),[a,b]=r.objects.filter(o=>o.type==='gate');
 const pair={entryGateId:a.id,exitGateId:b.id};
 p.gatePairs=p.stops.map(()=>({...pair}));p.stage='gateApproach';p.destinationId=p.stops[1];p.elapsed=3;
 p.berth=[0,1,-2];
 p.passage={...pair,localLane:true,start:[0,1,-2],basis:[[1,0,0],[0,1,0],[0,0,1]],phase:0};
 const read=()=>parseScene(serializeSceneData(snapshot,nodes)).janusRoutes[p.craftId];
 assert.deepEqual(read().passage,p.passage);
 for(const [stage,seconds] of [['gateAlign',3],['gateApproach',10],['gateDeparture',10]]){
  p.stage=stage;p.elapsed=seconds;assert.equal(read().elapsed,seconds);
  p.elapsed=seconds+.1;assert.throws(read,/exchange time/);
 }
 p.elapsed=1;p.berth=[0,0,101];assert.throws(read,/within 100 m/);
 p.berth=[0,0,0];assert.deepEqual(read().berth,[0,0,0]); // The instant of crossing.
 p.passage.start=[0,0,0];assert.throws(read,/nonzero approach/);
 p.passage.start=[0,0,-84];
 p.localThrustG=.3;assert.equal(read().localThrustG,.3);
 p.localThrustG=.31;assert.throws(read,/local thrust/);
 delete p.localThrustG;
 p.gatePairs[0].exitGateId=a.id;
 assert.throws(read,/two different gates/);
 p.gatePairs[0].exitGateId=p.craftId;
 assert.throws(read,/two different gates/);
 p.gatePairs[0].exitGateId=b.id;
 p.passage.entryGateId='missing-gate';
 assert.throws(read,/two different gates/);
 // This paused YAML was exported by the earlier release after crossing to
 // Andromeda. The pod's former destination was a planetary orbit.
 const previous=readFileSync(new URL('./fixtures/janus-before-short-passes.yaml',import.meta.url),'utf8');
 const saved=parseScene(previous);restoreRenderer(r,saved);
 const route=Object.values(r.janusRoutes)[0],gate=r.frameById.get(route.locationId),pod=r.frameById.get(route.craftId);
 assert.equal(route.stage,'orbit');assert.equal(route.auto,false);assert.equal(route.lastChart,'m31');
 assert.deepEqual(route.stops.map(id=>r.objectById.get(id).name),['Earth gate','Aster Vale gate']);
 assert.equal(gate.id,route.stops[1]);
 const delta=pod.janusLocalPosition.map((x,i)=>(x-gate.janusLocalPosition[i])*REFERENCE_RG_METERS);
 assert(Math.abs(Math.hypot(...delta)-84)<.001);
 assert(r.state.paused&&r.validateFrameGeometry());
 console.log('PASS: bounded local gate stages, zero-distance crossing, distinct gate validation, and paused legacy recovery at the Andromeda station.');
}finally{r.dispose();}
