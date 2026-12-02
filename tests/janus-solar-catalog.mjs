import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {SCENE_PRESETS} from '../dist/config.js';
import {solarBodies} from '../dist/solar-catalog.js';
import {fixture} from './render-fixture.mjs';

const preset=SCENE_PRESETS.find(s=>s.id==='janus-solar-tour');
const natural=solarBodies().filter(o=>['star','planet','moon','asteroid','planetoid','ring'].includes(o.type));
const gates=preset.janusRoute.destinations.map(id=>preset.objects.find(o=>o.catalogId===id));
assert(gates.every(g=>g.type==='gate'));
const worlds=gates.map(g=>preset.objects.find(o=>o.key===g.parentKey));
assert.deepEqual(worlds.map(o=>o.name),['Earth','Moon','Sun','Mercury','Venus','Mars','Ceres','Jupiter','Saturn','Uranus','Neptune','Pluto']);
assert.equal(preset.objects.filter(o=>o.type==='gate').length,gates.length);
assert.equal(gates.length,worlds.length);
assert.equal(preset.objects.length,natural.length+gates.length+1);
for(const world of worlds){
 const station=gates.filter(g=>g.parentKey===world.key);
 assert.equal(station.length,1,world.name+' has one installed gate');
 assert(station[0].orbitMeters>world.radiusMeters);
}
const r=new BlackHoleRenderer(fixture({width:390,height:844}).canvas,{autoStart:false,bindControls:false,deferProgram:true});
try{
 r.loadScene(preset.id);
 const pod=r.objectById.get(r.focusId);
 assert.equal(pod.hullModel,'janusPod');
 const station=r.objects.find(o=>o.catalogId===gates[0].catalogId);
 assert.equal(r.getJanusBridge(pod.id).currentId,station.id);
 const route=r.getJanusBridge(pod.id);assert(route.auto&&route.loop);assert.equal(route.currentKind,'gate');assert(!r.state.warp);
 for(const world of worlds){
  const planet=r.objects.find(o=>o.catalogId===world.catalogId);
  assert(r.objects.some(o=>o.type==='gate'&&o.parentId===planet.id),world.name+' gate lost its orbital parent on load');
 }
}finally{r.dispose();}
console.log('PASS: twelve ordered solar stops retain their real orbital hosts and one distinct gate each, with the natural catalog intact.');
