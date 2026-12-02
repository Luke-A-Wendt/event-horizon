import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {SCENE_PRESETS} from '../dist/config.js';
import {sceneGalleryOrder} from '../dist/scene-gallery.js';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {fixture} from './render-fixture.mjs';
import {uiDomFixture} from './ui-dom-fixture.mjs';

// Exercise the shipped gallery event wiring with an already-selected deep link.
const document=uiDomFixture('<dialog id="atlasDialog"><div id="sceneFilters"></div><div id="scenesCount"></div><div id="atlasGrid"></div></dialog>');
const $=id=>document.getElementById(id);
const source=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
const gallery=source.slice(source.indexOf('let selectSceneCategory;'),source.indexOf('function toast('));
const chosen=[];
let setups=0;
const state={$,SCENE_PRESETS,sceneGalleryOrder,activePreset:'janus-solar-tour',custom:false,
 icon:()=>'',selectCatalogScene:id=>chosen.push(id),sceneThumbnails:null,
 installSceneThumbnails:()=>{setups++;return{refresh(){}};}
};
vm.runInNewContext(gallery,state);
const grid=$('atlasGrid');
assert.equal(grid.children.length,0,'A linked scene starts without constructing the closed gallery');
state.ensureSceneGallery();
const cards=grid.querySelectorAll('[data-scene]');
assert.deepEqual(cards.slice(0,6).map(el=>el.dataset.scene),['disk','horizon-watch','nasa-shuttle','warp-lab','warp-orbit','warp-excursion']);
assert.deepEqual(cards.map(el=>el.dataset.scene),sceneGalleryOrder(SCENE_PRESETS));
assert.equal(grid.querySelector('[data-scene="janus-solar-tour"]').getAttribute('aria-pressed'),'true');
$('sceneFilters').querySelector('[data-scene-filter="Wormholes"]').click();
const visible=cards.filter(el=>!el.hidden);
assert(visible.length>0&&visible.every(el=>el.dataset.sceneCategory==='Wormholes'));
visible[0].querySelector('h3').click();
assert.deepEqual(chosen,[visible[0].dataset.scene]);
$('sceneFilters').querySelector('[data-scene-filter="All"]').click();
state.ensureSceneGallery();
assert.equal(setups,1);
assert.deepEqual(grid.querySelectorAll('[data-scene]'),cards,'Reopening preserves card and thumbnail instances');

// Opening the editor on a large catalog may validate hundreds of parents.
// Its entire synchronous check uses one hierarchy, and later mutations use fresh state.
const r=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
try{
 r.loadScene('solar-system');
 const earth=r.objects.find(o=>o.name==='Earth'),moon=r.objects.find(o=>o.name==='Moon');
 const tree=r.getObjectTree(),allowed=r.allowedChildTypes(earth.id);
 const getTree=r.getObjectTree.bind(r);
 let rebuilt=0;
 r.getObjectTree=()=>{rebuilt++;return getTree();};
 assert.deepEqual(r.allowedChildTypes(earth.id,tree),allowed);
 const candidates=tree.filter(n=>r.canParentObject(moon.type,n.id,moon.id,{},tree).ok);
 assert(candidates.some(n=>n.id===earth.id));
 assert(!candidates.some(n=>n.id===moon.id));
 assert.equal(rebuilt,0);
 r.canParentObject(moon.type,earth.id,moon.id);
 assert.equal(rebuilt,1,'A standalone edit validates the current hierarchy');
}finally{r.dispose();}
console.log('PASS: demand-built gallery, deep-link selection, filtering, first click, card reuse and large-scene editor hierarchy reuse.');
