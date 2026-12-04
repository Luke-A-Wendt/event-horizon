import { PLANET_TEXTURE_DATA } from './planet-texture-data.js';
// Two bounded GPU textures: a 1024-square overview atlas and one focused map.
// The standalone edition embeds the JPEGs. The hosted edition supplies immutable image URLs.
function dataBlob(uri){
 const comma=uri.indexOf(','),raw=atob(uri.slice(comma+1)),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Blob([bytes],{type:'image/jpeg'});
}
async function decode(uri,maxSize,signal){
 if(typeof createImageBitmap==='function'){
  const blob=uri.startsWith('data:')?dataBlob(uri):await globalThis.__EVENT_HORIZON_SURFACE_BLOB(uri,signal);
  let original;
  try{original=await createImageBitmap(blob,{resizeWidth:maxSize,resizeQuality:'high'});}
  catch{original=await createImageBitmap(blob);} // Older engines may reject resize options.
  if(original.width<=maxSize)return original;
  try{return await createImageBitmap(original,{resizeWidth:maxSize,resizeHeight:Math.max(1,Math.round(original.height*maxSize/original.width)),resizeQuality:'high'});}finally{original.close?.();}
 }
 if(typeof Image!=='undefined')return new Promise((resolve,reject)=>{
  const image=new Image();
  const cancel=()=>{image.onload=image.onerror=null;image.removeAttribute?.('src');reject(Object.assign(new Error('Surface request cancelled.'),{name:'AbortError'}));};
  if(signal?.aborted){cancel();return;}
  signal?.addEventListener('abort',cancel,{once:true});
  image.onload=()=>{signal?.removeEventListener('abort',cancel);try{
   const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
   if(width<=maxSize){resolve(image);return;}
   const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(maxSize,Math.max(1,Math.round(height*maxSize/width))):typeof document!=='undefined'?document.createElement('canvas'):null;
   if(!canvas)throw new Error('This browser cannot resize its included planetary map safely.');
   canvas.width=maxSize;canvas.height=Math.max(1,Math.round(height*maxSize/width));const context=canvas.getContext('2d');if(!context)throw new Error('A planetary map resize canvas could not start.');context.drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas);
  }catch(error){reject(error);}};image.onerror=()=>{signal?.removeEventListener('abort',cancel);reject(new Error('An included planetary surface could not be decoded.'));};image.src=uri;
 });
 return null;
}
export class PlanetTextureCache{
 constructor(gl){
  this.gl=gl;this.atlas=null;this.focus=null;this.atlasReady=false;this.focusId=0;this.targetId=0;this.focusSize=0;this.pending=false;this.error=null;this.disposed=false;this.epoch=0;this.atlasPromise=null;this.atlasSize=0;this.atlasTarget=0;this.focusPromise=null;
  this.maxTextureSize=Number(gl.getParameter(gl.MAX_TEXTURE_SIZE))||2048;
  this.filter=gl.getExtension?.('EXT_texture_filter_anisotropic');
  this.limbSamples=this.filter?Math.min(4,Number(gl.getParameter(this.filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT))||1):1;
  this.atlasRequest=null;this.focusRequest=null;this.targetSize=0;this.arrival=null;
  this.unsupported=typeof createImageBitmap!=='function'&&typeof Image==='undefined';
  this.atlas=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.atlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([127,127,127]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 }
 mapSize(id,size){return Math.min(size,this.maxTextureSize,PLANET_TEXTURE_DATA.meta[id]?.width||Infinity);}
 ready(id=0,size=0){
  if(this.unsupported)return true;
  if(!this.atlasReady)return false;
  if(!PLANET_TEXTURE_DATA.maps[id])return this.atlasSize>=Math.min(size,1024,this.maxTextureSize);
  return this.focusId===Number(id)&&this.focusSize>=this.mapSize(id,size);
 }
 upload(image,old,globe=false){
  const g=this.gl,t=old||g.createTexture();
  try{
   g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,1);
   // Browser GL errors are numeric flags, not JavaScript exceptions.
   for(let i=0;i<4;i++){const error=g.getError?.();if(typeof error!=='number'||error===0)break;}
   g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,image);
   const error=g.getError?.();if(typeof error==='number'&&error!==0)throw new Error('The GPU could not upload an included planetary map (graphics error '+error+').');
   const power=n=>n>0&&(n&(n-1))===0,pot=power(image.width)&&power(image.height);
   // Full-globe maps wrap at the longitude seam. Atlas cells and NPOT
   // textures stay clamped, including on older WebGL 1 implementations.
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,globe&&pot?g.REPEAT:g.CLAMP_TO_EDGE);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
   if(globe&&pot&&this.limbSamples>1)g.texParameterf(g.TEXTURE_2D,this.filter.TEXTURE_MAX_ANISOTROPY_EXT,this.limbSamples);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,pot?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);if(pot){g.generateMipmap(g.TEXTURE_2D);const mipError=g.getError?.();if(typeof mipError==='number'&&mipError!==0)g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);}
   return t;
  }catch(error){if(!old)g.deleteTexture(t);throw error;}finally{image.close?.();}
 }

 // Keep one small, fully uploaded arrival map beside the current focused
 // map. No cold-start work is scheduled until the local atlas is usable.
 prepareArrival(id){
  if(this.arrival?.id===id)return;
  this.clearArrival();
  if(!id||!PLANET_TEXTURE_DATA.maps[id]||this.disposed||!this.atlasReady||this.unsupported||
     id===this.focusId||id===this.targetId&&this.focusPromise)return;
  const slot={id,size:Math.min(512,this.maxTextureSize),request:new AbortController(),texture:null};
  this.arrival=slot;
  slot.done=decode(PLANET_TEXTURE_DATA.maps[id],slot.size,slot.request.signal).then(bitmap=>{
   if(this.arrival!==slot||this.disposed){bitmap?.close?.();return;}
   if(bitmap)slot.texture=this.upload(bitmap,null,true);
  }).catch(()=>{
   // Refinement is optional. Keep a failed attempt bounded until the route
   // changes; the normal focused request can still fetch on arrival.
  });
 }
 clearArrival(){
  const slot=this.arrival;
  if(!slot)return;
  this.arrival=null;slot.request.abort();
  if(slot.texture)this.gl.deleteTexture(slot.texture);
 }
 useArrival(id){
  const slot=this.arrival;
  if(slot?.id!==id||!slot.texture)return;
  if(this.focus)this.gl.deleteTexture(this.focus);
  this.focus=slot.texture;this.focusId=id;this.focusSize=slot.size;this.arrival=null;
 }
 ensure(id=0,options={}){
  if(!PLANET_TEXTURE_DATA.atlas)globalThis.__EVENT_HORIZON_LOAD_PLANETS?.();
  id=PLANET_TEXTURE_DATA.maps[id]?Number(id):0;if(this.disposed)return Promise.reject(new Error('Planet textures were disposed.'));if(this.unsupported||!PLANET_TEXTURE_DATA.atlas)return Promise.resolve();
  const budget=Math.min(options.maxSize||(options.high?4096:2048),this.maxTextureSize);
  const size=this.mapSize(id,budget);
  if(this.ready(id,size)){
   // The observer may turn back to an already uploaded world while its
   // previous focus is waiting on a slow exit-map decode. Keep this world.
   if(this.focusPromise&&this.targetId!==id){
    this.epoch++;this.focusRequest?.abort();this.focusRequest=null;
    this.focusPromise=null;this.targetId=id;this.pending=false;this.error=null;
   }
   return Promise.resolve();
  }
  // A preview can decode a small atlas. Refine it when the overview itself
  // needs more detail. A ready atlas lets a focused map start immediately.
  if(!this.atlasReady||!id)this.atlasTarget=Math.max(this.atlasTarget,Math.min(1024,budget));
  if(!this.atlasPromise&&this.atlasSize<this.atlasTarget){
   this.atlasRequest=new AbortController();
   this.atlasPromise=(async()=>{
    while(!this.disposed&&this.atlasSize<this.atlasTarget){
     const width=this.atlasTarget;
     const bitmap=await decode(PLANET_TEXTURE_DATA.atlas,width,this.atlasRequest.signal);
     if(this.disposed||!bitmap){bitmap?.close?.();return;}
     this.atlas=this.upload(bitmap,this.atlas);this.atlasReady=true;this.atlasSize=width;
    }
   })().finally(()=>{this.atlasPromise=null;});
  }
  // Frames can arrive much faster than an image. Share the in-flight decode
  // and fold quality upgrades into one request for the newest required size.
  if(this.targetId===id&&this.focusPromise){
   this.targetSize=Math.max(this.targetSize,size);return this.focusPromise;
  }
  this.focusRequest?.abort();
  const request=new AbortController(),epoch=++this.epoch;
  this.focusRequest=request;this.targetId=id;this.targetSize=size;this.pending=true;this.error=null;
  this.useArrival(id);
  this.focusPromise=(async()=>{
   await this.atlasPromise;
   const slot=this.arrival;
   if(slot?.id===id){
    await slot.done;
    if(epoch!==this.epoch||this.disposed)return;
    this.useArrival(id);
   }
   if(!id&&epoch===this.epoch)this.focusId=0;
   while(id&&!this.disposed&&epoch===this.epoch&&(this.focusId!==id||this.focusSize<this.targetSize)){
    const targetSize=this.targetSize;
    const bitmap=await decode(PLANET_TEXTURE_DATA.maps[id],targetSize,request.signal);
    if(this.disposed||epoch!==this.epoch){bitmap?.close?.();return;}
    if(!bitmap)return;
    this.focus=this.upload(bitmap,this.focus,true);this.focusId=id;this.focusSize=targetSize;
   }
  })().catch(error=>{if(epoch===this.epoch){this.error=error;throw error;}}).finally(()=>{
   if(epoch===this.epoch){this.pending=false;this.focusPromise=null;this.focusRequest=null;}
  });
  return this.focusPromise;
 }
 bind(uniforms){
  const g=this.gl;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.atlas);g.uniform1i(uniforms.uPlanetAtlas,0);
  g.activeTexture(g.TEXTURE0+1);g.bindTexture(g.TEXTURE_2D,this.focus||this.atlas);g.uniform1i(uniforms.uPlanetFocus,1);
  g.uniform1f(uniforms.uPlanetAtlasReady,this.atlasReady?1:0);g.uniform1f(uniforms.uPlanetFocusId,this.focusId||0);g.activeTexture(g.TEXTURE0);
 }
 dispose(){this.disposed=true;this.epoch++;this.clearArrival();this.atlasRequest?.abort();this.focusRequest?.abort();if(this.atlas)this.gl.deleteTexture(this.atlas);if(this.focus)this.gl.deleteTexture(this.focus);this.atlas=this.focus=null;}
}
