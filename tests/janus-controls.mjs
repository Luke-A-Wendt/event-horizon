import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {RenderHost} from '../dist/render-host.js';
import {installRenderWorker} from '../dist/render-worker.js';
import {installViewportUI} from '../dist/viewport-ui.js';
import {installPilotControls} from '../dist/pilot-ui.js';
import {fixture} from './render-fixture.mjs';
import {uiDomFixture} from './ui-dom-fixture.mjs';
const fx=fixture({width:375,height:667}),d=uiDomFixture(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'));
globalThis.document=d;d.body=d.querySelector('body');globalThis.window=d.createElement('window');
Object.assign(window,{innerWidth:375,innerHeight:667,devicePixelRatio:1,matchMedia:()=>({matches:false})});
Object.defineProperty(Object.getPrototypeOf(d),'parentElement',{configurable:true,get(){return this.parentNode;}});
const create=d.createElement;d.createElement=tag=>{const e=create(tag);if(tag==='progress')Object.defineProperty(e,'max',{writable:true,value:1});return e;};
const r=new BlackHoleRenderer(fx.canvas,{autoStart:false,bindControls:false,deferProgram:true}),$=id=>d.getElementById(id);
const controls=installPilotControls({mount:$('pilotControls'),renderer:()=>r,state:()=>r.state,refresh(){},setPaused(v){r.state.paused=v;}});
try{
 r.loadScene('earth-andromeda-bridge');r.sceneLoad=null;controls.update();
 const craft=r.objects.find(o=>o.hullModel==='janusPod'),gates=r.objects.filter(o=>o.type==='gate');
 assert.equal(gates.length,2);
 assert.equal($('pilotFlightStage').textContent,'Holding at Earth gate');
 assert.equal($('pilotDestination').textContent,'Aster Vale gate');
 const optics=d.createElement('details');optics.className='geometry-panel';d.querySelector('.view-toolbar').append(optics);
 const viewport=installViewportUI({renderer:()=>r,objects:()=>r.getObjects(),state:()=>r.state,selectObject:id=>r.selectObject(id),selectComponent(){},setFeature(){},refresh(){},syncViewMode(){},toast(){},openDialog:id=>$(id).showModal(),onDialogClose(){},activePreset:()=>r.sceneId,showPlaylist:(id,dest)=>controls.openPlaylist(id,dest)});
 await new Promise(resolve=>setImmediate(resolve)); // Complete the viewport’s capability probe on this DOM.
 viewport.openMap(gates[1].id);$('mapQuickQueue').click();
 assert(!$('orbitMapDialog').open&&$('vehiclePlaylistDialog').open);
 assert.equal($('planEntryGate').value,gates[1].id);assert.equal($('planExitGate').value,gates[0].id);
 assert.equal($('janusDialog'),null);
 $('vehiclePlaylistDialog').close();
 viewport.select(gates[0].id);$('inspectorGateRoute').click();
 assert.equal($('planEntryGate').value,gates[0].id);$('planAddPassage').click();
 const last=r.getFlightSequence(craft.id).nodes.at(-1);
 assert.equal(last.entryGateId,gates[0].id);assert.equal(last.exitGateId,gates[1].id);
 viewport.dispose();
}finally{controls.dispose();r.dispose();}
console.log('PASS: mobile Map and Objects share the Janus gate editor and preserve selected endpoints.');

// Paused workers receive route-control mutations even before time advances.
const prev=globalThis.Worker,workers=[];
globalThis.Worker=class{constructor(){this.messages=[];this.listeners=new Map();workers.push(this);}addEventListener(n,fn){this.listeners.set(n,fn);}postMessage(m){this.messages.push(m);}emit(m){this.listeners.get('message')?.({data:m});}terminate(){}};
const f=fixture();f.canvas.transferControlToOffscreen=()=>({});
const host=new RenderHost(f.canvas,{}, {presentationPaused:true}),worker=workers.at(-1),threads=[];
try{
 worker.emit({type:'ready',available:true});await host.startup;host.loadScene('earth-andromeda-bridge');
 const id=host.objects.find(o=>o.hullModel==='janusPod').id,[entry,exit]=host.objects.filter(o=>o.type==='gate');
 const rev=host.controlRevision,result=host.startGateTransit(id,entry.id,exit.id);assert(result&&!result.error,result?.error);
 assert(host.controlRevision>rev,'A paused gate command invalidates its published snapshot');
 host.mailbox.acknowledge(host.mailbox.serial);host.queueSnapshot();
 for(const cpu of [false,true]){
  const wf=fixture(),thread=installRenderWorker({postMessage(){},addEventListener(){},close(){}});threads.push(thread);
  // A route edit publishes only a delta to an initialized worker. Replay
  // the initialization and prior catalogs before delivering the paused edit.
  for(const message of worker.messages){
   if(message.type==='init')await thread.handle({...message,cpu,commandMode:cpu,canvas:wf.canvas});
   else if(message.type==='state')await thread.handle(message);
  }
  const state=thread.renderer.getJanusBridge(id);assert.equal(state.entryGateId,entry.id);assert.equal(state.exitGateId,exit.id);assert(state.active);
 }
}finally{for(const t of threads)await t.handle({type:'dispose'});host.dispose();if(prev)globalThis.Worker=prev;else delete globalThis.Worker;}
console.log('PASS: Janus controls invalidate paused snapshots and reach GPU and CPU worker renderers.');
