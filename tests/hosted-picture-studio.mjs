import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';

const assets=new URL('../dist/assets/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('entry-manifest.json',assets)));
const app=await readFile(new URL(manifest.current.find(n=>n.startsWith('entry-app-')),assets),'utf8');
const filename=manifest.current.find(n=>n.startsWith('entry-studio-'));
const studio=await readFile(new URL(filename,assets),'utf8');
assert(studio.includes('photoPixelJitter()'));
assert(!app.includes('photoPixelJitter()'),'Heavy still shaders must not ship in the live entry');
const end=app.lastIndexOf('// Module: app.js\n');
const source=app.slice(0,end)+'globalThis.direct=__modules["photo-renderer.js"];globalThis.blob=__modules["render-worker-bundle.js"].renderWorkerBlob();})();';
for(const protocol of ['https:','file:']){
 const tags=[];
 const scope=vm.createContext({URL,Blob,setTimeout,clearTimeout,DOMException,location:{protocol},document:{
  baseURI:protocol+'//example.test/index.html',head:{append:tag=>tags.push(tag)},createElement:()=>({remove(){}})
 }});
 vm.runInContext(source,scope);
 assert.equal(tags.length,0,'Starting the app and its worker requires no studio request');
 const load=scope.__EH_PREPARE_STUDIO;
 const abandoned=new AbortController(),first=load(abandoned.signal),second=load();
 assert.equal(tags.length,1);
 abandoned.abort();await assert.rejects(first,{name:'AbortError'});
 tags[0].onerror();await assert.rejects(second,/Try Render still again/);
 const retry=load();assert.equal(tags.length,2);assert(tags[1].src.endsWith('/assets/'+filename));
 vm.runInContext(studio,scope);tags[1].onload();const script=await retry;
 const baseline={width:64,height:64,blob:new Blob(['live'])};
 const renderer={captureImage:()=>baseline.blob,getState:()=>baseline};
 assert.equal((await scope.direct.createPhotoRender(renderer,{presetId:'quick'})).blob,baseline.blob);
 const workerSource=await scope.blob.text();
 assert(!workerSource.includes('photoPixelJitter()'));
 let imports=0,revoked=false;
 const worker=vm.createContext({Blob,URL:{createObjectURL:()=> 'blob:local-test',revokeObjectURL:()=>{revoked=true;}}});
 const workerStudio=protocol==='file:'?await script.text():studio;
 worker.importScripts=url=>{
  assert.equal(url,protocol==='file:'?'blob:local-test':tags[1].src);
  vm.runInContext(workerStudio,worker);imports++;
 };
 vm.runInContext(workerSource.replace('__modules["render-worker.js"].installRenderWorker(globalThis);','globalThis.proxy=__modules["photo-renderer.js"];'),worker);
 // Finite test budget exercises the actual loaded high-resolution entry and
 // frozen-baseline cleanup without requiring browser GPU hardware.
 let begun=0,ended=0;
 const gpu={gl:{bindFramebuffer(){},bindTexture(){}},beginPhotoCapture:()=>{begun++;return{width:64,height:64};},endPhotoCapture:()=>{ended++;}};
 for(let i=0;i<2;i++){
  const result=await worker.proxy.createPhotoRender(gpu,{presetId:'high',budgetMs:0,baseline,studioScript:script});
  assert.equal(result.blob,baseline.blob);
 }
 assert.equal(begun,2);assert.equal(ended,2);assert.equal(imports,1);assert.equal(revoked,protocol==='file:');
}
console.log('PASS: hosted studio lazy loading, cancellation, retry, and reuse in foreground, worker and extracted file entries.');
