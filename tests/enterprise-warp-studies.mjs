import assert from 'node:assert/strict';
import {SCENE_PRESETS} from '../dist/config.js';
import {warpStudyId} from '../dist/warp-studies.js';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {fixture} from './render-fixture.mjs';
import {hullType} from '../dist/objects.js';
const renderer=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
try{
 for(const scene of SCENE_PRESETS){
  renderer.loadScene(scene.id);
  assert.equal(renderer.objects.some(o=>hullType(o)==='classicEnterprise'),scene.id==='earth-vulcan',scene.id);
 }
 for(const id of ['warp-orbit','warp-excursion']){
  assert(SCENE_PRESETS.some(s=>s.id===id));
  assert(!SCENE_PRESETS.some(s=>s.id==='enterprise-'+id));
  assert.equal(warpStudyId('enterprise-'+id),id);
 }
}finally{renderer.dispose();}
