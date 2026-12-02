// Hosted captures load this release's studio once, after the shutter is pressed.
// Both the direct renderer and the classic Blob worker use the same factories.
export const pictureModules=['still-gas.js','still-worlds.js','still-structures.js','still-lens.js','photo-lens.js','photo-renderer.js'];

export function studioScript(modules,factory){
 const entries=pictureModules.map(name=>'local['+JSON.stringify(name)+']=('+factory(modules.get(name),name)+')(local);');
 return 'globalThis.__EH_STUDIO_FACTORY=function(live){const local=Object.create(live);\n'+entries.join('\n')+'\nreturn local["photo-renderer.js"];};';
}

function prepareStudio(filename){
 let pending;
 return function prepare(signal){
  if(signal?.aborted)return Promise.reject(new DOMException('Picture cancelled.','AbortError'));
  if(!pending)pending=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src=new URL((globalThis.__EVENT_HORIZON_ASSET_BASE||'')+'assets/'+filename,document.baseURI).href;
   const fail=()=>{clearTimeout(timer);tag.remove();pending=null;reject(new Error('Picture studio could not load. Try Render still again.'));};
   const timer=setTimeout(fail,60000);
   tag.onerror=fail;
   tag.onload=()=>{
    if(typeof globalThis.__EH_STUDIO_FACTORY!=='function'){fail();return;}
    clearTimeout(timer);tag.remove();
    // file:// workers cannot import a sibling file. Transfer the already
    // loaded factory as a local script, just as the live worker is created.
    resolve(location.protocol==='file:'?new Blob(['globalThis.__EH_STUDIO_FACTORY=',globalThis.__EH_STUDIO_FACTORY.toString()],{type:'text/javascript'}):tag.src);
   };
   document.head.append(tag);
  });
  if(!signal)return pending;
  return new Promise((resolve,reject)=>{
   const stop=()=>reject(new DOMException('Picture cancelled.','AbortError'));
   signal.addEventListener('abort',stop,{once:true});
   pending.then(resolve,reject).finally(()=>signal.removeEventListener('abort',stop));
  });
 };
}

function studioProxy(modules){
 const {PHOTO_PRESETS}=modules['photo-presets.js'];
 let studio;
 async function createPhotoRender(renderer,options={}){
  if(!globalThis.__EH_STUDIO_FACTORY){
   if(globalThis.__EH_PREPARE_STUDIO)await globalThis.__EH_PREPARE_STUDIO(options.signal);
   else{
    const script=options.studioScript;
    if(!script)throw new Error('Picture studio is unavailable. Try Render still again.');
    const local=typeof script!=='string',url=local?URL.createObjectURL(script):script;
    try{importScripts(url);}finally{if(local)URL.revokeObjectURL(url);}
   }
  }
  studio??=globalThis.__EH_STUDIO_FACTORY(modules);
  return studio.createPhotoRender(renderer,options);
 }
 return {PHOTO_PRESETS,createPhotoRender};
}

export const hostedStudioLoader=name=>'globalThis.__EH_PREPARE_STUDIO=('+prepareStudio.toString()+')('+JSON.stringify(name)+');';
export const hostedStudioProxy=studioProxy.toString();
