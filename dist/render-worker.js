import { BlackHoleRenderer } from './renderer.js';
import { CpuRenderer } from './cpu-renderer.js';
import { createPhotoRender } from './photo-renderer.js';
import { restoreRenderer } from './render-state.js';
import { CpuCommandCanvas } from './cpu-commands.js';
import { PLANET_TEXTURE_DATA } from './planet-texture-data.js';
import { captureAnnotationFrame } from './annotations.js';

// Bundled into a local Blob. No imports, network, DOM, or external worker URL
// remain in the generated worker. UI actions are never executed on this thread.
export function installRenderWorker(scope,dependencies={}){
 const Gpu=dependencies.GpuRenderer||BlackHoleRenderer,Cpu=dependencies.CpuRenderer||CpuRenderer,photo=dependencies.createPhotoRender||createPhotoRender;
 const listeners=new Map(),eventTarget={addEventListener(name,fn){listeners.set(name,fn);},removeEventListener(name){listeners.delete(name);}};
 let bitmapFrame=null,bitmapSerial=0,bitmapPresentation=false;
 let renderer=null,viewport={width:640,height:400,dpr:1},signature='',lastReport=0,frameReported=false,photoAbort=null,photoRequestId=null,captureAbort=null,captureRequestId=null,deferredState=null,presentationIntent=false,commandCanvas=null,commandFrame=null,commandSerial=0;
 const send=(message,transfer=[])=>scope.postMessage(message,transfer);
 let lastPhaseKey='',lastRenderAttempt=-Infinity;
 const phase=stage=>{
  if(!renderer)return;
  const key=JSON.stringify([signature,renderer.sceneRevision,stage]);if(key===lastPhaseKey)return;lastPhaseKey=key;
  send({type:'render-phase',phase:stage,signature,sceneRevision:renderer.sceneRevision});
 };
 // The rendering core shares lightweight event interfaces with the Window
 // version; graphics and Canvas APIs still come from the actual worker.
 globalThis.window={...eventTarget,devicePixelRatio:1};globalThis.document={...eventTarget,hidden:false};
 if(typeof globalThis.requestAnimationFrame!=='function'){
  globalThis.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),16);
  globalThis.cancelAnimationFrame=id=>clearTimeout(id);
 }
 const status=(extra={},sample=null)=>{
  if(!renderer)return;
  const s=sample||renderer.getRenderStats?.()||renderer.getState();send({type:'status',stats:{fps:s.fps||0,targetFps:s.targetFps,effectiveQuality:s.effectiveQuality,adaptiveLevel:s.adaptiveLevel,qualityReduced:!!s.qualityReduced,adaptivePixelScale:s.adaptivePixelScale,adaptiveStatus:s.adaptiveStatus,adaptiveReason:s.adaptiveReason,probePending:s.probePending,shaderCompiling:s.shaderCompiling,webgl:s.webgl,width:renderer.canvas.width,height:renderer.canvas.height,scale:renderer.renderScale,steps:renderer.steps,cpu:!!renderer.cpu,surfaceWarning:s.surfaceWarning||'',surfaceRefining:!!s.surfaceRefining,contextLost:renderer.contextLost,...extra}});
 };
 const makeClass=Base=>class extends Base{
  bindControls(){}
  emitStats(now){super.emitStats(now,this.getRenderStats);}
  advanceSimulation(now){const gap=this.lastTime?now-this.lastTime:0;this.lastTime=now;if(this.budget.noteFrame(now,gap))this.resizePending=true;return 0;}
  completed(signatureAtDraw,now,sceneRevision=this.sceneRevision,annotationFrame=null){
   if(annotationFrame?.annotations&&!commandCanvas&&typeof this.canvas.transferToImageBitmap==='function'){
    if(bitmapFrame)return;const bitmap=this.canvas.transferToImageBitmap();bitmapFrame={serial:++bitmapSerial,signature:signatureAtDraw,sceneRevision};bitmapPresentation=true;
    phase('presenting');send({type:'bitmap-frame',...bitmapFrame,bitmap,frame:annotationFrame},[bitmap]);return;
   }
   if(bitmapPresentation){bitmapPresentation=false;send({type:'direct-frame',signature:signatureAtDraw,sceneRevision});}
   if(signatureAtDraw===signature)phase('ready');
   if(!frameReported||now-lastReport>250){frameReported=signatureAtDraw===signature;lastReport=now;status({renderedSignature:signatureAtDraw,sceneRevision,frameReady:true});}if(annotationFrame)send({type:'annotation-frame',signature:signatureAtDraw,sceneRevision,frame:annotationFrame});}
  gpuAvailable(now){const fence=this.gpuFence,available=super.gpuAvailable(now);if(fence&&available&&!this.gpuFence&&!fence.presented)this.completed(fence.renderedSignature||signature,now,fence.sceneRevision,fence.annotationFrame);return available;}
  render(now=this.now(),fromFrame=false,...rest){
   lastRenderAttempt=now;
   if(commandCanvas&&commandFrame||bitmapFrame)return false;
   // Send a real stage before entering a driver call that may be slow. The
   // loading UI never infers shader progress from elapsed time or warmup flags.
   if(!this.presentationPaused&&!document.hidden&&!this.photoActive){
    if(!this.cpu&&(this.pendingProgram||!this.programSupports(this.shaderFeatures())))phase('compiling');
    else if(!frameReported)phase('drawing');
   }
   if(commandCanvas)commandCanvas.beginFrame();
   const capturing=!!this.captureRequest;
   let drawn;try{drawn=super.render(now,fromFrame,...rest);}catch(error){if(capturing){this.cancelCapture(error);return false;}this.setPresentationPaused(true);send({type:'render-error',signature,sceneRevision:this.sceneRevision,message:'This scene could not render: '+(error?.message||error)});return false;}
   // Encoding owns this freshly drawn buffer until it settles. It must not be
   // transferred to a diagnostic ImageBitmap in the same task.
   if(capturing)return drawn;
   if(drawn&&commandCanvas){commandFrame={serial:++commandSerial,signature,sceneRevision:this.sceneRevision,startedAt:now};phase('presenting');send({type:'cpu-frame',serial:commandSerial,signature,sceneRevision:this.sceneRevision,frame:commandCanvas.takeFrame(),annotationFrame:captureAnnotationFrame(this)});return true;}
   if(drawn&&this.gpuFence&&!frameReported)phase('drawing');
   if(drawn){const annotationFrame=captureAnnotationFrame(this);if(annotationFrame?.annotations&&typeof this.canvas.transferToImageBitmap==='function'){if(this.gpuFence)this.gpuFence.presented=true;this.completed(signature,now,this.sceneRevision,annotationFrame);}else if(this.gpuFence){this.gpuFence.renderedSignature=signature;this.gpuFence.sceneRevision=this.sceneRevision;this.gpuFence.annotationFrame=annotationFrame;}else this.completed(signature,now,this.sceneRevision,annotationFrame);}
   return drawn;
  }
 };
 function apply(snapshot,nextViewport){
  if(!renderer)return;
  // Publish new CSS dimensions before restoring its camera, but leave buffer
  // allocation to the next draw. Scene and Drive changes retain fidelity;
  // completed-frame measurements adjust it to the new view's workload.
  if(nextViewport){const changed=viewport.width!==nextViewport.width||viewport.height!==nextViewport.height||viewport.dpr!==nextViewport.dpr;viewport=nextViewport;window.devicePixelRatio=viewport.dpr;window.innerWidth=viewport.cssWidth||viewport.width;window.innerHeight=viewport.cssHeight||viewport.height;if(changed){renderer.resizeMeasurePending=true;renderer.resizePending=true;}}
  if(snapshot)restoreRenderer(renderer,snapshot);
 }
 async function handle(message){
  try{
   if(message.type==='init'){
    // The standalone bundle retains the compressed maps once. GPU workers get
    // one initial structured clone; CPU workers do not receive texture bytes.
    if(!message.cpu&&message.assets)Object.assign(PLANET_TEXTURE_DATA,message.assets);
    signature=message.signature||'';
    viewport=message.viewport;window.devicePixelRatio=viewport.dpr;window.innerWidth=viewport.cssWidth||viewport.width;window.innerHeight=viewport.cssHeight||viewport.height;
    const canvas=message.commandMode?(commandCanvas=new CpuCommandCanvas()):message.canvas;canvas.style={};canvas.getBoundingClientRect=()=>({width:viewport.width,height:viewport.height});
    canvas.setPointerCapture=()=>{};canvas.releasePointerCapture=()=>{};
    // convertToBlob snapshots in this same task, like HTMLCanvas.toBlob.
    if(!canvas.toBlob&&canvas.convertToBlob)canvas.toBlob=(callback,type='image/png')=>canvas.convertToBlob({type}).then(callback,()=>callback(null));
    const Class=makeClass(message.cpu?Cpu:Gpu);
    renderer=new Class(canvas,{bindControls:false,deferProgram:true,onError:error=>send({type:'render-error',signature,sceneRevision:renderer?.sceneRevision,message:String(error||'')}),onStats:sample=>status({},sample)});
    // Allow the browser to restore a transient context loss. The host still
    // enforces its completed-frame deadline if the context never recovers.
    canvas.addEventListener?.('webglcontextlost',event=>{event.preventDefault?.();renderer.ready=false;renderer.contextLost=true;renderer.gpuFence=null;photoAbort?.abort();renderer.cancelCapture('The GPU context was lost.');frameReported=false;status();});
    canvas.addEventListener?.('webglcontextrestored',()=>{renderer.initGL();renderer.resize();frameReported=false;status();});
    if(message.snapshot)apply(message.snapshot);
    presentationIntent=!!message.presentationPaused;renderer.setPresentationPaused(presentationIntent);
    const available=message.cpu?!!renderer.ready:!!renderer.gl;
    send({type:'ready',available,cpu:!!message.cpu,reason:available?'':'WebGL could not start in this worker.'});
    if(!available){renderer.setPresentationPaused(true);return;}
    signature=message.signature||'';status();return;
   }
   if(!renderer)return;
   if(message.type==='frame-probe'){
    send({type:'probe-reply',id:message.id});
    // Worker rAF can be throttled independently of the visible page.
    // Drive at most one overdue draw, without advancing the simulation or
    // starting another animation loop. Respect capture and gallery ownership.
    const now=renderer.now();
    if(now-lastRenderAttempt>=500&&message.signature===signature&&message.sceneRevision===renderer.sceneRevision&&
       !presentationIntent&&!document.hidden&&!photoAbort&&!captureAbort&&!renderer.contextLost)renderer.render(now,true);
    return;
   }
   if(message.type==='state'){
    // Controls may change while an explicitly requested picture is finishing
    // a bounded tile. Keep the latest state, abort it, and restore only
    // after its GL cleanup; never mutate its captured uniforms mid-picture.
    if(photoAbort||captureAbort){photoAbort?.abort();captureAbort?.abort();deferredState=message;return;}
    if(message.assets&&!renderer.cpu)Object.assign(PLANET_TEXTURE_DATA,message.assets);
    if(signature!==message.signature){signature=message.signature;frameReported=false;}apply(message.snapshot,message.viewport);
    presentationIntent=!!message.presentationPaused;renderer.setPresentationPaused(presentationIntent||!!document.hidden);
    send({type:'ack',serial:message.serial});return;
   }
   if(message.type==='bitmap-presented'){
    if(bitmapFrame?.serial===message.serial){const frame=bitmapFrame;bitmapFrame=null;if(!message.cancelled){frameReported=frame.signature===signature;if(frameReported)phase('ready');lastReport=renderer.now();status({renderedSignature:frame.signature,sceneRevision:frame.sceneRevision,frameReady:true});}}return;
   }
   if(message.type==='cpu-presented'){
    if(commandFrame?.serial===message.serial){if(!message.cancelled)renderer.noteCpuCost?.(Math.max(message.costMs||0,renderer.now()-commandFrame.startedAt),renderer.now(),'frame');if(!message.cancelled)renderer.completed(commandFrame.signature,renderer.now(),commandFrame.sceneRevision);commandFrame=null;}return;
   }
   if(message.type==='visibility'){
    document.hidden=!!message.hidden;if(message.presentationPaused!==undefined)presentationIntent=!!message.presentationPaused;renderer.setPresentationPaused(!!message.hidden||presentationIntent);
    if(message.hidden){photoAbort?.abort();captureAbort?.abort();}return;
   }
   if(message.type==='cancel-photo'){if(message.id===undefined||message.id===photoRequestId)photoAbort?.abort();if(message.id===undefined||message.id===captureRequestId)captureAbort?.abort();return;}
   if(message.type==='capture'&&commandCanvas){throw new Error('Command-rendered images are saved by the presentation canvas.');}
   if(message.type==='capture'){
    if(captureAbort||photoAbort)throw new Error('A picture is already being captured.');
    bitmapFrame=null;apply(message.snapshot,message.viewport);captureAbort=new AbortController();captureRequestId=message.id;
    try{const blob=await renderer.captureImage({signal:captureAbort.signal,timeoutMs:message.options?.timeoutMs,allowPreview:message.options?.allowPreview,onProgress:progress=>send({type:'progress',id:message.id,progress})});send({type:'result',id:message.id,value:blob});}
    finally{captureAbort=null;captureRequestId=null;renderer.setPresentationPaused(presentationIntent||!!document.hidden);if(deferredState){const latest=deferredState;deferredState=null;await handle(latest);}}return;
   }
   if(message.type==='photo'){
    if(photoAbort)throw new Error('A still is already rendering.');
    apply(message.snapshot,message.viewport);photoAbort=new AbortController();photoRequestId=message.id;
    try{const result=await photo(renderer,{...message.options,signal:photoAbort.signal,onProgress:progress=>send({type:'progress',id:message.id,progress})});send({type:'result',id:message.id,value:result});}
    finally{photoAbort=null;photoRequestId=null;if(deferredState){const latest=deferredState;deferredState=null;await handle(latest);}}return;
   }
   if(message.type==='dispose'){photoAbort?.abort();captureAbort?.abort();renderer.dispose();renderer=null;scope.close?.();}
  }catch(error){send({type:'error',id:message.id,signature,sceneRevision:renderer?.sceneRevision,name:error?.name||'Error',message:error?.message||String(error)});}
 }
 scope.addEventListener('message',event=>{void handle(event.data);});
 return {handle,get renderer(){return renderer;}};
}
