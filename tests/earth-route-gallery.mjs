import assert from 'node:assert/strict';
import {sceneGalleryOrder} from '../dist/scene-gallery.js';
import {SCENE_PRESETS,SCENE_PROGRESSIONS} from '../dist/config.js';

const cards=sceneGalleryOrder(SCENE_PRESETS);
assert.deepEqual(cards.slice(0,6),['disk','horizon-watch','nasa-shuttle','warp-lab','warp-orbit','warp-excursion']);
assert.deepEqual(cards,sceneGalleryOrder([...SCENE_PRESETS].reverse()),'Every current scene has a stable authored place');
assert.deepEqual([...cards].sort(),SCENE_PRESETS.map(scene=>scene.id).sort());
assert(!cards.includes('shkadov-thruster'));
for(const [left,right] of [['bridge-planets','earth-vulcan'],['warp-orbit','warp-excursion'],['warp-cruise','gravity-anomaly'],['earth-proxima-gates','earth-andromeda-bridge'],['shuttle-proxima-direct','warp-proxima-direct'],['shuttle-sgra-direct','warp-sgra-direct'],['dyson-swarm','toroid-swarm'],['prism-disc','rainbow-disc']]){
 const index=cards.indexOf(left);
 assert(index>=0);
 if(left!=='dyson-swarm'&&left!=='prism-disc')assert.equal(index%2,0,left+' starts a desktop row');
 assert.equal(cards[index+1],right);
}
const gatesThenOpenMouths=['bridge','janus-solar-tour','earth-proxima-gates','earth-andromeda-bridge','nearby-wormhole-loop','bridge-nebulae'];
for(const order of [cards,SCENE_PROGRESSIONS.Wormholes]){
 const first=order.indexOf('bridge');
 assert.deepEqual(order.slice(first,first+gatesThenOpenMouths.length),gatesThenOpenMouths);
}
const nearby=SCENE_PRESETS.find(s=>s.id==='nearby-wormhole-loop');
assert.equal(nearby.patch.bridgeLifecycle,'steady');assert.equal(nearby.patch.nebula,false);assert.equal(nearby.patch.bridgeOtherNebula,false);
assert.equal(SCENE_PRESETS.find(s=>s.id==='bridge-nebulae').title,'Open wormhole between nebulae');
for(const [category,ids] of Object.entries(SCENE_PROGRESSIONS)){
 assert.deepEqual([...ids].sort(),SCENE_PRESETS.filter(p=>p.category===category).map(p=>p.id).sort());
}
const neighbors=['solar-system-natural','alpha-centauri-tour','proxima-centauri','alpha-centauri'];
for(const order of [cards,SCENE_PROGRESSIONS['Solar systems']]){
 const i=order.indexOf(neighbors[0]);
 assert.equal(i%2,0,'Our solar system begins a paired row');
 assert.deepEqual(order.slice(i,i+4),neighbors);
}
