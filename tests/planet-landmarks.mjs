import assert from 'node:assert/strict';
import {fixture} from './render-fixture.mjs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {surfaceBasis} from '../dist/planet-surface-basis.js';

const renderer=new BlackHoleRenderer(fixture({width:900,height:640}).canvas,{autoStart:false,bindControls:false,deferProgram:true});
renderer.loadScene('solar-system-natural');renderer.fillObjects();
const jupiter=renderer.objects.find(o=>o.surfaceId===4);
renderer.focusTarget(jupiter.id,'track');renderer.camera={...renderer.target};
renderer.fillObjects();renderer.updateCameraFrame();
const world=renderer.frameById.get(jupiter.id),sun=renderer.objectFrames.find(o=>o.name==='Sun');
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const direction=(a,b)=>{const v=a.map((x,i)=>x-b[i]);return v.map(x=>x/Math.hypot(...v));};
// Centre of the observed oval in NASA Cassini PIA07782, as a fraction of
// the unaltered cylindrical mosaic's width and height.
const lon=(.5-.365)*2*Math.PI,lat=(.5-.612)*Math.PI;
const point=[Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)];
const frame=surfaceBasis(world,renderer.configCache.primaryBasis,renderer.time);
const spot=[0,1,2].map(i=>frame.reduce((sum,axis,k)=>sum+axis[i]*point[k],0));
assert(dot(spot,direction(renderer.cameraFrame.observer,world.position))>.72,'First Track sees the Great Red Spot well inside the limb.');
assert(dot(spot,direction(sun.position,world.position))>.72,'The sun lights the observed storm on the first visit.');
const ring=renderer.objects.find(o=>o.parentId===jupiter.id&&o.type==='ring');
assert(ring.opacity>0&&ring.opacity<.00002,'Jupiter’s optically thin dust ring transmits its cloud belts and storm.');
const terrains=renderer.objectFrames.filter(o=>o.surfaceId>=22&&o.surfaceId<=24).map(o=>o.terrainSeed);
assert(terrains.length>300&&new Set(terrains).size>terrains.length*.98,'Catalog minor bodies have stable individual illustrative terrain.');
renderer.time+=1;renderer.fillObjects();
assert.deepEqual(renderer.objectFrames.filter(o=>o.surfaceId>=22&&o.surfaceId<=24).map(o=>o.terrainSeed),terrains);
renderer.dispose();
console.log('PASS: Jupiter presents its mapped Great Red Spot in daylight on first Track, and small moons retain distinct terrain.');
