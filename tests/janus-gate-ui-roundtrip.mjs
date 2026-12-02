import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {installViewportUI} from '../dist/viewport-ui.js';
import {installPilotControls} from '../dist/pilot-ui.js';
import {parseScene,serializeScene} from '../dist/scene-file.js';
import {restoreRenderer} from '../dist/render-state.js';
import {fixture} from './render-fixture.mjs';
import {uiDomFixture} from './ui-dom-fixture.mjs';

const f=fixture(),document=uiDomFixture(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'));globalThis.document=document;document.body=document.querySelector('body');
Object.defineProperty(Object.getPrototypeOf(document),'parentElement',{configurable:true,get(){return this.parentNode;}});
const create=document.createElement;document.createElement=t=>{const e=create(t);if(t==='progress')Object.defineProperty(e,'max',{writable:true,value:1});return e;};
globalThis.window=document.createElement('window');Object.assign(window,{innerWidth:375,innerHeight:667,devicePixelRatio:1,matchMedia:()=>({matches:false})});
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
const makeRenderer=()=>new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true});
const r=makeRenderer(),c=makeRenderer();r.loadScene('empty-space');r.sceneLoad=null;

const ids=['Aster','Birch','Cedar'].map((name,i)=>r.addChildObject('space','gate',{name,x:400+200*i,y:10,z:10}).id);
let ui,pilot;const el=id=>document.getElementById(id);
const api={renderer:()=>r,objects:()=>r.getObjects(),state:()=>r.state,updateParameter:(k,v)=>r.update({[k]:v}),setFeature(){},selectObject:id=>r.selectObject(id),selectComponent(){},refresh:()=>ui?.refresh(r.getState()),syncRendererState(){},markCustom(){},setPaused:value=>r.update({paused:value}),syncViewMode:mode=>r.setViewMode(mode),stageMutation:(_reason,fn)=>fn(),toast(){},openDialog:id=>el(id).showModal(),onDialogClose(){},openScenes(){},openHelp(){},activePreset:()=>r.sceneId,showPlaylist:(id,target)=>pilot.openPlaylist(id,target)};
const optics=document.createElement('details');optics.className='geometry-panel';document.querySelector('.view-toolbar').append(optics);
ui=installViewportUI(api);pilot=installPilotControls({...api,mount:el('pilotControls')});
try{
 r.fillObjects();ui.select(ids[0]);assert(!el('inspectorGatePod').hidden);el('inspectorGatePod').click();
 const janus=r.objects.find(o=>o.hullModel==='janusPod');assert.equal(r.getJanusBridge(janus.id).currentId,ids[0]);
 ui.select(ids[0]);assert(el('inspectorGatePod').hidden);el('inspectorGateRoute').click();assert(el('vehiclePlaylistDialog').open);assert.equal(el('planEntryGate').value,ids[0]);el('vehiclePlaylistDialog').close();
 ui.openMap(ids[1]);el('mapQuickQueue').click();assert(el('vehiclePlaylistDialog').open);assert.equal(el('planEntryGate').value,ids[1]);
 el('planExitGate').value=ids[0];el('planAddPassage').click();const q=()=>r.getFlightSequence(janus.id);assert.deepEqual(q().nodes.map(n=>[n.entryGateId,n.exitGateId]),[[ids[1],ids[0]]]);
 const edit=el('flightPlanStops').querySelector('[data-plan-exit="0"]');edit.value=ids[2];edit.dispatch('change');assert.equal(q().nodes[0].exitGateId,ids[2]);
 el('vehiclePlaylistDialog').close();
 // Test direct flight separately from scheduled passages.
 ui.select(ids[2]);el('inspectorGatePod').click();
 const pod=r.objects.find(o=>o.hullModel==='janusPod'&&o.id!==janus.id);
 assert.equal(r.getJanusBridge(pod.id).currentId,ids[2]);
 assert(pilot.openPlaylist(pod.id,ids[2]));
 el('planExitGate').value=ids[1];assert(!el('planFlyPassage').disabled);
 el('planFlyPassage').click();assert(!el('vehiclePlaylistDialog').open);assert(!r.state.paused);
 assert(r.getJanusBridge(pod.id).active);
 let now=1000;r.now=()=>now;c.now=()=>now;r.lastTime=c.lastTime=now;
 const tick=o=>{o.advanceSimulation(now);o.fillObjects();o.updateCameraFrame();};let captured=false,done=false;
 for(let i=0;i<2200;i++){
  now+=50;tick(r);const w=r.getJanusBridge(pod.id);
  if(i===10){assert.equal(w.stage,'gateApproach');const text=serializeScene(r);restoreRenderer(c,parseScene(text));c.state.paused=false;c.lastTime=now;c.sceneLoad=null;captured=true;continue;}
  if(captured){
   tick(c);const other=c.getJanusBridge(pod.id);assert.equal(other.stage,w.stage);assert.equal(other.exchanges,w.exchanges);
   if(w.exchanges>0&&!w.active){assert.equal(w.currentId,ids[1]);assert.equal(other.currentId,w.currentId);done=true;break;}
  }
 }
 assert(captured&&done);assert.equal(r.state.warp,false);assert.equal(c.state.warp,false);console.log('PASS ordinary scene, object and map planning, edit, multiple pods, in-flight YAML resume, final arrival');
}finally{pilot.dispose();ui.dispose();r.dispose();c.dispose();}
