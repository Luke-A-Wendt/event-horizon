import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {PLANET_TEXTURE_DATA} from '../dist/planet-texture-data.js';
import {PlanetTextureCache} from '../dist/planet-textures.js';
import {fixture} from './render-fixture.mjs';

// Evaluate the released URL manifest and transport. A check against every
// original JPEG also catches an old tab requesting a mismatched generation.
const assetDir=new URL('../dist/assets/',import.meta.url);
const {current,previous}=JSON.parse(await readFile(new URL('entry-manifest.json',assetDir),'utf8'));
const controller=await readFile(new URL(current.find(name=>name.startsWith('entry-app-')),assetDir),'utf8');
const {buildPlanetAssets}=await import('../scripts/build-planet-assets.mjs');
const {mkdtemp,mkdir,rm}=await import('node:fs/promises');
const root=await mkdtemp(new URL('../../surface-test-',import.meta.url).pathname);
try {
 await mkdir(root+'/assets');
 const {files,hostedDataExpression,hostedDecodeSetup}=await buildPlanetAssets(root,PLANET_TEXTURE_DATA);
 assert(controller.includes(hostedDataExpression),'page uses this release’s same-origin image manifest');
 for(const name of files){
  assert(current.includes(name));
  const bytes=await readFile(new URL(name,assetDir));
  assert.equal(name,'entry-surface-'+createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.jpg');
  assert.deepEqual(bytes,await readFile(root+'/assets/'+name));
 }
 for(const name of previous.filter(file=>file.startsWith('entry-surface-')))await readFile(new URL(name,assetDir));
 const base='https://observatory.example/trial/index.html';
 const web={URL,location:new URL(base),document:{baseURI:base},__EVENT_HORIZON_ASSET_BASE:'dist/'};
 const references=vm.runInNewContext(hostedDataExpression,web);
 assert(Object.keys(references.maps).length===13&&references.atlas.startsWith('https://observatory.example/trial/dist/assets/'));
 assert(JSON.stringify(references).length<6000,'worker snapshots carry URLs instead of a multi-megabyte data URI catalog');
 const disk={location:{protocol:'file:'}};
 assert.equal(vm.runInNewContext(hostedDataExpression,disk),disk.__EVENT_HORIZON_PLANET_DATA);

 const scope={AbortController,setTimeout,clearTimeout,fetch:async(url,options)=>{
  requested.push([url,options.cache]);
  if(url===references.maps[1]&&options.cache!=='reload')return new Response('',{status:503});
  return new Response(await readFile(new URL(url.slice(url.lastIndexOf('/')+1),assetDir)));
 }};
 const requested=[],oldData={...PLANET_TEXTURE_DATA},originalBitmap=globalThis.createImageBitmap;
 vm.runInNewContext(hostedDecodeSetup,scope);
 const {gl}=fixture();
 try{
  Object.assign(PLANET_TEXTURE_DATA,references);
  globalThis.__EVENT_HORIZON_SURFACE_BLOB=scope.__EVENT_HORIZON_SURFACE_BLOB;
  globalThis.createImageBitmap=async(blob,{resizeWidth})=>{
   assert(blob.size>1000);return {width:resizeWidth,height:resizeWidth/2,close(){}};
  };
  const cache=new PlanetTextureCache(gl),frame=cache.ensure(1,{maxSize:512});
  assert.equal(cache.ensure(1,{maxSize:512}),frame,'repeated frames share their pending request');
  await frame;
  assert.deepEqual(requested,[[references.atlas,'force-cache'],[references.maps[1],'force-cache'],[references.maps[1],'reload']]);
  await cache.ensure(1,{maxSize:256});assert.equal(requested.length,3);
  await cache.ensure(2,{maxSize:512});assert.equal(requested.at(-1)[0],references.maps[2]);
  assert(cache.ready(2,512));cache.dispose();
 }finally{
  Object.assign(PLANET_TEXTURE_DATA,oldData);globalThis.createImageBitmap=originalBitmap;delete globalThis.__EVENT_HORIZON_SURFACE_BLOB;
 }
}finally{await rm(root,{recursive:true,force:true});}
console.log('PASS: exact content-addressed map bytes, portable fallback, active-planet-only downloads and bounded transient retries.');
