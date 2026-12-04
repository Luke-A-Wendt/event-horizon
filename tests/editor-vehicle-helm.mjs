import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {hullType,objectRadiusMeters,REFERENCE_RG_METERS} from '../dist/objects.js';
import {installPilotControls} from '../dist/pilot-ui.js';
import {parseScene,serializeScene} from '../dist/scene-file.js';
import {restoreRenderer} from '../dist/render-state.js';
import {fixture} from './render-fixture.mjs';
import {uiDomFixture} from './ui-dom-fixture.mjs';

const f=fixture(),d=uiDomFixture(readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'));
globalThis.document=d;d.body=d.querySelector('body');globalThis.window=d.createElement('window');
Object.assign(window,{innerWidth:390,innerHeight:844,devicePixelRatio:1,matchMedia:()=>({matches:false})});
Object.defineProperty(Object.getPrototypeOf(d),'parentElement',{configurable:true,get(){return this.parentNode;}});
const create=d.createElement;d.createElement=tag=>{const e=create(tag);if(tag==='progress')Object.defineProperty(e,'max',{writable:true,value:1});return e;};
const byId=id=>d.getElementById(id);
const r=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true});
const pilot=installPilotControls({mount:byId('pilotControls'),renderer:()=>r,state:()=>r.state,refresh(){},setPaused:on=>{r.state.paused=on;}});

try{
 for(const model of ['shuttle','heritageShuttle','enterprise','classicEnterprise','janusPod','heighliner']){
  r.loadScene('empty-space');r.sceneLoad=null;
  const host=r.addChildObject('space','planet');
  const ship=r.addChildObject(host.id,model);
  assert.equal(hullType(ship),model);
  assert.equal(r.objectRadius(ship)*REFERENCE_RG_METERS,objectRadiusMeters(model));
  // A save made before any control repaint already contains the child's parent.
  const persisted=parseScene(serializeScene(r));
  assert.equal(persisted.janusRoutes?.[ship.id]?.stops[0]??persisted.flightSequences?.[ship.id]?.nodes[0]?.targetId,host.id);
  restoreRenderer(r,persisted);
  assert.equal(r.getFlightSequence(ship.id).nodes[0].kind,'orbit',model);
  r.focusTarget(ship.id,'onboard');pilot.update();assert.equal(byId('pilotControls').hidden,false);
  byId('pilotPlaylist').click();assert(byId('vehiclePlaylistDialog').open);byId('vehiclePlaylistDialog').close();
  byId('pilotModeDrive').click();assert.equal(r.driveId,ship.id);assert.equal(r.getNavigationState(ship.id).mode,'manual');
  const flight=r.setFlightPower(.1);assert(flight.active);
  assert.equal(flight.canWarp,['enterprise','classicEnterprise'].includes(model));
  assert.equal(parseScene(serializeScene(r)).driveId,ship.id);
  byId('pilotModeAuto').click();assert.equal(r.getNavigationState(ship.id).mode,'auto');
  r.focusTarget(host.id,'track');r.selectObject(ship.id);pilot.update();assert(byId('pilotControls').hidden,'tracking a planet releases the visible helm');
 }
 // Saved files created with the original editor used the hull as the raw type.
 for(const model of ['heritageShuttle','classicEnterprise','heighliner']){
  r.loadScene('empty-space');const ship=r.addObject(model);
  const old=serializeScene(r).replace('type: "'+ship.type+'"','type: "'+model+'"').replace(/^ +hullModel: .+\n/m,'');
  restoreRenderer(r,parseScene(old));r.focusTarget(ship.id,'track');
  assert.equal(hullType(r.objectById.get(ship.id)),model);assert(r.setNavigationMode(ship.id,'manual'));
 }
 r.loadScene('disk');r.fillHoles();const pod=r.addChildObject('primary','janusPod');assert(pod);
 assert.equal(r.getFlightSequence(pod.id).nodes[0].targetId,'primary');assert(parseScene(serializeScene(r)));
 r.loadScene('bridge-planets');const guild=r.objectById.get(r.bridgeObjectId);
 assert.equal(hullType(guild),'heighliner');assert.equal(r.getFocusFrame().type,'heighliner');
 assert.equal(r.getBridgeStage().open,0);assert.equal(r.state.bridgeTravel,true);assert.equal(r.autopilot,null);
 r.focusTarget(guild.id,'track');pilot.update();assert.equal(byId('pilotControls').hidden,false);
 assert(r.setNavigationMode(guild.id,'manual'));assert(r.setFlightPower(.2));assert(parseScene(serializeScene(r)));
 assert(r.setNavigationMode(guild.id,'auto'));assert.equal(r.driveId,null);assert.equal(r.state.bridgeTravel,true);
 for(const scene of ['earth-mars-station-ferry','warp-excursion']){
  r.loadScene(scene);r.sceneLoad=null;r.presentationPaused=false;
  const dock=r.dockingMission,previous=dock?.craftId||r.autopilot?.craftId;
  const other=r.addChildObject('space','janusPod',{x:8000});
  r.focusTarget(other.id,'track');assert(r.setNavigationMode(other.id,'manual'));r.state.paused=false;
  assert(r.setFlightPower(.2));r.advanceSimulation(1800);r.advanceSimulation(1900);r.advanceSimulation(2000);
  assert(r.getFlightState().speed>0,scene+' allows thrust during a second vehicle’s flight');
  assert(parseScene(serializeScene(r)));assert(r.setNavigationMode(other.id,'auto'));
  if(dock){assert.equal(r.driveId,previous);assert.equal(r.dockingMission.craftId,previous);}
 }
 console.log('PASS: six editor models, parent orbit playlists, camera ownership, manual and Auto, saved and legacy hulls, and the scripted Heighliner.');
}finally{pilot.dispose();r.dispose();}
