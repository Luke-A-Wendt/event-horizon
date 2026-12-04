import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {fixture} from './render-fixture.mjs';
import {parseScene,serializeScene} from '../dist/scene-file.js';
import {PLANET_TEXTURE_DATA} from '../dist/planet-texture-data.js';
import {MAPPED_PLANET_IDS} from '../dist/planet-profiles.js';

assert.deepEqual(MAPPED_PLANET_IDS,Object.keys(PLANET_TEXTURE_DATA.maps).map(Number));
const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
r.loadScene('alpha-centauri-tour');
try{
 const ship=r.objects.find(o=>o.type==='enterprise'),sequence=r.flightSequences[ship.id];
 assert.equal(ship.id,r.focusId);
 assert.deepEqual(sequence.nodes.map(n=>r.objectById.get(n.targetId).catalogId),
  ['proxima-cen-b','proxima-cen-d','proxima-cen','alf-cen-b','alf-cen-a']);
 assert.equal(ship.parentId,sequence.nodes[0].targetId);
 assert.equal(r.objects.filter(o=>o.type==='star').length,3);
 assert.equal(r.objects.filter(o=>o.name.includes('candidate')).length,2);
 assert.deepEqual(r.objects.filter(o=>o.type==='planet').map(o=>o.surfaceId).sort(),[27,28,29,30]);
 assert(r.objects.filter(o=>o.type==='planet').every(o=>o.reference.startsWith('https://')&&o.radiusEstimated));
 assert.equal(parseScene(serializeScene(r)).objects.length,8);
 assert.equal(r.needsMappedPlanets(),false,'Illustrated worlds need no geographic imagery transfer');
 r.sceneLoad=null;r.state.paused=false;r.lastTime=1000;
 const reached=[ship.parentId];
 for(let tick=1;tick<3500&&sequence.legsCompleted<5;tick++){
  r.advanceSimulation(1000+100*tick);
  assert(!sequence.error,sequence.error);
  if(!r.transfer&&ship.parentId!==reached.at(-1))reached.push(ship.parentId);
 }
 assert.deepEqual(reached,[...sequence.nodes.map(n=>n.targetId),sequence.nodes[0].targetId]);
 const home=reached[0];
 r.updateObject(home,{surfaceId:1});
 assert(r.needsMappedPlanets(),'A user changing a world to a geographic profile re-enables imagery');
 r.loadScene('solar-system-natural');
 assert(r.needsMappedPlanets());
}finally{r.dispose();}
console.log('PASS: Centauri tour visits five observed bodies and loops, preserves candidate labels and profiles on export, and loads geographic maps only when needed.');
