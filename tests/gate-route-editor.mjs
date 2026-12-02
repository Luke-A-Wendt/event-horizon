import assert from 'node:assert/strict';
import {uiDomFixture} from './ui-dom-fixture.mjs';
import {installPlaylistEditor} from '../dist/playlist-ui.js';

const d=uiDomFixture('<dialog open><div id="editor"></div></dialog>'),mount=d.getElementById('editor'),el=id=>d.getElementById(id);
const pod={id:'janus',type:'enterprise',hullModel:'janusPod'},gates=['a','b','c'].map(id=>({type:'gate',gate:true,waypoint:true,id,name:'Gate '+id}));
let q={nodes:[],active:true,index:0,loop:false},departure=null,playing=false;
const r={objects:[pod,...gates],sceneId:'test',state:{},sceneLoad:{state:'ready'},getTravelTargets:()=>gates,
 getFlightSequence:()=>q,setFlightSequence(id,nodes,options){return q={...q,nodes,loop:options.loop};},
 startGateTransit(...ids){departure=ids;return {active:true};}
};
const editor=installPlaylistEditor(mount,{renderer:()=>r,setPaused:paused=>{playing=!paused;}});
editor.refresh(pod,q);editor.chooseEntry('c');
const entry=el('planEntryGate'),exit=el('planExitGate');
assert.equal(entry.value,'c');assert(!exit.innerHTML.includes('value="c"'));
exit.value='a';el('planAddPassage').click();
assert.deepEqual(q.nodes,[{kind:'waypoint',targetId:'a',entryGateId:'c',exitGateId:'a'}]);
assert.equal(entry.value,'a','Next passage continues from the last added exit');
const row=mount.querySelector('[data-plan-exit="0"]');row.value='b';row.dispatch('change');
assert.deepEqual(q.nodes,[{kind:'waypoint',targetId:'b',entryGateId:'c',exitGateId:'b'}]);
assert(!mount.querySelector('[data-plan-warp]'));
r.sceneLoad.state='loading';editor.refresh(pod,q);assert(el('planFlyPassage').disabled);
r.sceneLoad.state='ready';editor.refresh(pod,q);assert(!el('planFlyPassage').disabled);
entry.value='b';entry.dispatch('change');exit.value='c';el('planFlyPassage').click();
assert.deepEqual(departure,['janus','b','c']);assert(playing);assert(!mount.closest('dialog').open);
q={nodes:['a','b','c'].map((id,i)=>({kind:'waypoint',targetId:id,entryGateId:['c','a','b'][i],exitGateId:id})),active:true,index:0,loop:true};
editor.refresh(pod,q);mount.querySelector('[data-stop-index="2"]').querySelector('.route-grip').dispatch('keydown',{key:'ArrowUp'});
assert.deepEqual(q.nodes.map(n=>[n.entryGateId,n.exitGateId]),[['b','a'],['a','c'],['c','b']]);
mount.querySelector('[data-plan-remove="1"]').click();
assert.deepEqual(q.nodes.map(n=>[n.entryGateId,n.exitGateId]),[['b','a'],['a','b']]);
r.objects=[pod,gates[0]];editor.refresh(pod,q);assert(el('planFlyPassage').disabled);assert(el('planAddPassage').disabled);
console.log('PASS: three-gate selection, explicit queue endpoints, editable exit, immediate flight and single-gate guard');
