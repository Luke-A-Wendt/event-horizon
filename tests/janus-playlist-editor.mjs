import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fixture} from './render-fixture.mjs';
import {uiDomFixture} from './ui-dom-fixture.mjs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {installPilotControls} from '../dist/pilot-ui.js';
const make=()=>new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true}),r=make();
const d=uiDomFixture(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'));
globalThis.document=d;d.body=d.querySelector('body');globalThis.window=d.createElement('window');Object.assign(window,{innerWidth:375,innerHeight:667,devicePixelRatio:1,matchMedia:()=>({matches:false})});
Object.defineProperty(Object.getPrototypeOf(d),'parentElement',{configurable:true,get(){return this.parentNode;}});
const create=d.createElement;d.createElement=tag=>{const e=create(tag);if(tag==='progress')Object.defineProperty(e,'max',{writable:true,value:1});return e;};
const el=id=>d.getElementById(id);
const controls=installPilotControls({mount:el('pilotControls'),renderer:()=>r,state:()=>r.state,refresh(){},setPaused(on){r.state.paused=on;}});
try{
 r.loadScene('empty-space');r.sceneLoad=null;
 const a=r.addChildObject('space','gate'),b=r.addChildObject('space','gate'),c=r.addChildObject('space','gate');
 for(const [i,o] of [a,b,c].entries())r.updateObject(o.id,{name:'Gate '+i,x:1e5+1e4*i,y:100,z:-4e4});
 const pod=r.addJanusAtGate(a.id);r.fillObjects();r.focusTarget(pod.id,'track',false,true);controls.update();
 assert(controls.openPlaylist(pod.id,a.id));assert.equal(el('planEntryGate').value,a.id);
 el('planExitGate').value=c.id;el('planFlyPassage').click();
 assert(!el('vehiclePlaylistDialog').open);
 const travel=r.getJanusBridge(pod.id);
 assert.equal(travel.entryGateId,a.id);assert.equal(travel.exitGateId,c.id);
 assert.equal(r.state.paused,false);assert.equal(r.state.warp,false);
 assert.equal(el('janusJump'),null);
 console.log('PASS: real Janus flight from the shared gate editor starts with the specified entry and exit; the cabin jump button is absent.');
}finally{controls.dispose();r.dispose();}
