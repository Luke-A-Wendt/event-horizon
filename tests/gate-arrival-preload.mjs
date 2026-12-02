import assert from 'node:assert/strict';
import {fixture} from './render-fixture.mjs';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {renderSignature,snapshotRenderer,restoreRenderer} from '../dist/render-state.js';
import {PlanetTextureCache} from '../dist/planet-textures.js';
import {PLANET_TEXTURE_DATA} from '../dist/planet-texture-data.js';

// Exercise the two-sided, 526-object Solar route with actual async texture
// work. The worker can cross on a pose-only packet with the same shader.
const originals={bitmap:globalThis.createImageBitmap,load:globalThis.__EVENT_HORIZON_SURFACE_BLOB,data:{...PLANET_TEXTURE_DATA}};
const atlas='https://test.invalid/atlas.jpg',earth='https://test.invalid/earth.jpg',moon='https://test.invalid/moon.jpg',mars='https://test.invalid/mars.jpg';
Object.assign(PLANET_TEXTURE_DATA,{atlas,maps:{1:earth,2:moon,3:mars}});
let block=null;const requests=[],images=[];
globalThis.__EVENT_HORIZON_SURFACE_BLOB=async(url,signal)=>{
 requests.push({url,signal});if(block?.url===url)await block.done;
 return {url};
};
globalThis.createImageBitmap=async(blob,{resizeWidth})=>{
 const img={url:blob.url,width:resizeWidth,height:resizeWidth/2,closed:false,close(){this.closed=true;}};
 images.push(img);return img;
};
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
function make(){return new BlackHoleRenderer(fixture({width:780,height:540}).canvas,{autoStart:false,bindControls:false,deferProgram:true});}
const r=make(),worker=make();
try{
 r.loadScene('janus-solar-tour');r.setQuality('low');r.sceneLoad=null;
 const craft=r.focusId;let now=1000;r.now=()=>now;
 for(let i=0;i<5;i++){r.render(now+=50);await tick();}
 assert.deepEqual([...new Set(requests.map(s=>s.url))],[atlas,earth],'paused first frame only requests its own maps');
 r.state.paused=false;r.lastTime=now;
 // Establish a valid full snapshot, then transfer only the craft and current
 // itinerary on both sides of the chart exchange.
 restoreRenderer(worker,snapshotRenderer(r));
 const geometry=r.geometryRevision,objects=r.objects,signature=renderSignature(r);
 let warmed=false,crossed=false;
 for(let i=0;i<180&&!crossed;i++){
  now+=100;r.advanceSimulation(now);r.render(now);await tick();
  const stage=r.janusRoutes[craft].stage;
  if(stage==='gateApproach'&&r.planetTextures.arrival?.texture){
   warmed=true;assert.equal(r.planetTextures.arrival.id,2);
   assert.equal(r.planetTextures.focusId,1,'exit detail cannot replace the departing map');
  }
  if(stage==='gateDeparture'){
   crossed=true;assert(warmed,'the destination was decoded and uploaded during approach');
   assert.equal(r.planetTextures.focusId,2);assert.equal(requests.filter(x=>x.url===moon).length,1);
   assert.equal(r.objects,objects);assert.equal(r.geometryRevision,geometry,'the host does not invalidate its catalog on exchange');
   assert.equal(renderSignature(r),signature);
   const delta=snapshotRenderer(r,{includeObjects:false,objectIds:[craft]});
   assert(!delta.objects&&delta.objectUpdates.length===1);
   const old=worker.objects;restoreRenderer(worker,delta);
   assert.equal(worker.objects,old);assert.equal(worker.janusRoutes[craft].passage.exitGateId,r.janusRoutes[craft].passage.exitGateId);
   assert.deepEqual(worker.getFocusFrame().position,r.getFocusFrame().position);
  }
 }
 assert(crossed);assert(!requests.some(x=>x.url===mars));

 // A user can attach the exit gate to a station instead of directly to a
 // planet, or leave it floating beside a world in a selected local chart.
 const world={id:'earth',type:'planet',surfaceId:1,radius:1,position:[3,0,0]};
 const other={id:'moon',type:'moon',surfaceId:2,radius:1,position:[12,0,0]};
 const station={id:'station',type:'habitat',parentId:world.id,position:[2.9,0,0]};
 const free={id:'exit',type:'gate',parentId:'space',position:[11.9,0,0]};
 const context={state:{},objects:[world,other,station,free],focusId:'pod',
  frameById:new Map([world,other,station,free].map(o=>[o.id,o])),
  janusRoutes:{pod:{passage:{exitGateId:'exit'}}}};
 const destination=()=>BlackHoleRenderer.prototype.gateArrivalSurface.call(context);
 assert.equal(destination(),2,'free gates prepare their largest apparent world');
 free.referenceId=station.id;assert.equal(destination(),1,'station gates prepare their enclosing world');
 delete context.janusRoutes.pod.passage;assert.equal(destination(),0,'cancelling an itinerary releases its destination');
 context.state.bridge=true;context.sceneId='earth-proxima-gates';context.transfer={janusGatePass:{sign:1}};
 assert.equal(destination(),0,'a star has no surface JPEG');context.transfer.janusGatePass.sign=-1;
 assert.equal(destination(),1,'fixed bridge on a return passage prepares the Earth');

 // A destination decode may have started before a reroute. Its result must be
 // closed, even when the image decoder returns after the request was aborted.
 const cache=new PlanetTextureCache(fixture().gl);await cache.ensure(1,{maxSize:512});
 try{
  let unblock;block={url:moon,done:new Promise(resolve=>{unblock=resolve;})};
  cache.prepareArrival(2);const abandoned=cache.arrival;
  cache.prepareArrival(3);assert(abandoned.request.signal.aborted);
  unblock();await Promise.all([cache.arrival.done,abandoned.done]);block=null;
  assert(images.filter(img=>img.url===moon).every(img=>img.closed));
  assert.equal(cache.arrival.id,3);assert.equal(cache.focusId,1);
  const standby=cache.arrival.texture;await cache.ensure(3,{maxSize:512});
  assert.equal(cache.focus,standby);assert.equal(cache.focusId,3);

  // A pending decode is shared when the ship reaches the mouth early.
  let release;block={url:moon,done:new Promise(resolve=>{release=resolve;})};
  const before=requests.filter(entry=>entry.url===moon).length;
  cache.prepareArrival(2);const foreground=cache.ensure(2,{maxSize:512});
  release();await foreground;block=null;
  assert.equal(cache.focusId,2);assert.equal(requests.filter(entry=>entry.url===moon).length,before+1);

  // A changed focus after the crossing must not be replaced by an old
  // outstanding upload, even if the new map was already on the GPU.
  let releaseOld;block={url:earth,done:new Promise(resolve=>{releaseOld=resolve;})};
  cache.prepareArrival(1);const previous=cache.ensure(1,{maxSize:512});await tick();
  cache.prepareArrival(0);await cache.ensure(2,{maxSize:512});
  releaseOld();await previous;block=null;
  assert.equal(cache.focusId,2);assert.equal(cache.pending,false);
 }finally{cache.dispose();}
}finally{
 worker.dispose();r.dispose();Object.assign(PLANET_TEXTURE_DATA,originals.data);
 if(originals.bitmap)globalThis.createImageBitmap=originals.bitmap;else delete globalThis.createImageBitmap;
 if(originals.load)globalThis.__EVENT_HORIZON_SURFACE_BLOB=originals.load;else delete globalThis.__EVENT_HORIZON_SURFACE_BLOB;
}
console.log('PASS: gate maps prepare on approach, the first exit frame reuses uploaded detail, pose-only worker handoff, cancellation and in-flight reuse.');
