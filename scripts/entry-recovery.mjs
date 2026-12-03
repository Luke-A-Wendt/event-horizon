// Runs in the static document before the application bundle arrives. Keep this
// function self-contained: the release builder embeds its source in both entries.
export function monitorEntry(release) {
  const stage=document.getElementById('sceneLoadStage');
  const timing=document.getElementById('sceneLoadTiming');
  const hint=document.getElementById('sceneLoadHint');
  const retry=document.getElementById('entryRetry');
  const url=new URL(location.href);
  const hosted=url.protocol==='https:'||url.protocol==='http:';
  const retried=url.searchParams.get('eh-refresh')===release;
  const write=(node,message)=>{if(node.textContent!==message)node.textContent=message;};
  let visibleSince=performance.now(),wasVisible=!document.hidden,elapsed=0,failed=false,navigating=false;
  let transferPhase='',phaseStart=0,recovering=false;

  function reload(manual=false) {
    if(navigating||window.__EH_APP_STARTED)return;
    navigating=true;
    if(!hosted){location.reload();return;}
    url.searchParams.set('eh-refresh',release);
    if(manual)url.searchParams.set('eh-attempt',String(Date.now()));
    location.replace(url.href);
  }
  const manualRetry=()=>reload(true);
  function update() {
    const now=performance.now();
    if(wasVisible)elapsed+=now-visibleSince;
    wasVisible=!document.hidden;visibleSince=now;
    if(window.__EH_APP_STARTED){
      clearInterval(timer);
      document.removeEventListener('visibilitychange',update);
      window.removeEventListener('online',connectionRestored);
      retry.removeEventListener('click',manualRetry);
      // Share the scene URL without carrying the private retry state forward.
      if(hosted&&url.searchParams.has('eh-refresh')){
        const current=new URL(location.href);
        current.searchParams.delete('eh-refresh');current.searchParams.delete('eh-attempt');
        history.replaceState(history.state,'',current.href);
      }
      return;
    }
    if(document.hidden)return;
    const seconds=Math.floor(elapsed/1000);
    const entry=window.__EH_ENTRY;
    const phase=entry?.styleReady?'script':'stylesheet';
    if(phase!==transferPhase||navigator.onLine===false){
      transferPhase=phase;phaseStart=elapsed;recovering=false;
    }
    if(seconds>=1)write(timing,seconds+' s elapsed');
    if(navigator.onLine===false&&hosted){
      write(stage,'Waiting for a connection');
      write(hint,'Reconnect to continue opening the scene.');
      retry.hidden=true;
    }else if(failed){
      write(stage,'The application could not open');
      write(hint,'Retry the download to reopen this scene.');
      retry.hidden=false;
    }else if(seconds>=8){
      write(stage,'Opening the observatory');
      // A browser need not report an error for a connection that stops
      // delivering bytes. Let the first transfer finish even while a fresh
      // request is in flight, especially on slow mobile connections.
      if(hosted&&!recovering&&elapsed-phaseStart>=(phase==='stylesheet'?15000:30000)){
        recovering=entry?.retryTransfer?.()===true;
      }
      write(hint,recovering?'Retrying the stalled download.':'Waiting for the application download.');
      retry.hidden=false;
    }else{
      write(stage,'Opening the observatory');
      write(hint,'');
      retry.hidden=true;
    }
  }
  function connectionRestored(){if(failed&&!retried)reload();else update();}
  window.eventHorizonEntryFailed=()=>{
    if(window.__EH_APP_STARTED)return;
    failed=true;
    if(hosted&&!retried&&navigator.onLine!==false){reload();return;}
    update();
  };
  retry.addEventListener('click',manualRetry);
  window.addEventListener('online',connectionRestored);
  document.addEventListener('visibilitychange',update);
  const timer=setInterval(update,500);
  update();
}

// Start both transfers as soon as the head arrives. CSS uses a non-matching
// medium until ready so a slow stylesheet cannot suppress the loading screen.
export function preloadEntry(release) {
  const {app,style}=document.currentScript.dataset;
  const params=new URLSearchParams(location.search);
  const recovery=params.get('eh-refresh')===release && /^https?:$/.test(location.protocol);
  const attempt=params.get('eh-attempt')||'';
  const suffix=recovery?'?eh-retry='+release+(/^\d{1,16}$/.test(attempt)?'-'+attempt:''):'';
  const entry={src:app+suffix,styleReady:false,styleFailed:false};
  entry.freshURL=src=>src+(src.includes('?')?'&':'?')+'eh-fresh='+Date.now();
  window.__EH_ENTRY=entry;
  const preload=document.createElement('link');
  preload.rel='preload';preload.as='script';preload.href=entry.src;
  document.head.append(preload);
  let pendingSheets=0,retriedSheet=false;
  function addSheet(src){
    const sheet=document.createElement('link');
    sheet.rel='stylesheet';sheet.media='print';sheet.fetchPriority='high';sheet.href=src;
    pendingSheets++;
    sheet.onload=()=>{
      if(entry.styleReady)return;
      entry.styleReady=true;
      sheet.media='all';
      document.getElementById('entry-paint').media='not all';
      entry.start?.();
    };
    sheet.onerror=()=>{
      if(--pendingSheets||entry.styleReady)return;
      entry.styleFailed=true;window.eventHorizonEntryFailed?.();
    };
    document.head.append(sheet);
  }
  entry.retryTransfer=()=>{
    if(entry.styleReady)return entry.retryScript?.()===true;
    if(retriedSheet||entry.styleFailed)return false;
    retriedSheet=true;
    addSheet(entry.freshURL(style+suffix));return true;
  };
  addSheet(style+suffix);
}

// The shell is fully parsed before app code measures or mutates the stage,
// matching the original defer timing. The preload is reused by its exact URL.
export function deferEntry() {
  const entry=window.__EH_ENTRY;
  let inserted=false,retriedScript=false,pendingScripts=0;
  function addScript(src,backup){
    const script=document.createElement('script');
    // The backup may run first if the original connection is still stuck.
    // The bundle itself guards against initializing the app a second time.
    script.async=backup;script.src=src;pendingScripts++;
    script.onload=()=>{if(!window.__EH_APP_STARTED)window.eventHorizonEntryFailed();};
    script.onerror=()=>{if(--pendingScripts===0&&!window.__EH_APP_STARTED)window.eventHorizonEntryFailed();};
    document.head.append(script);
  }
  entry.start=()=>{
    if(inserted||!entry.styleReady||document.readyState==='loading')return;
    inserted=true;
    addScript(entry.src,false);
  };
  entry.retryScript=()=>{
    if(!inserted||retriedScript||window.__EH_APP_STARTED)return false;
    retriedScript=true;
    addScript(entry.freshURL(entry.src),true);return true;
  };
  if(entry.styleFailed){window.eventHorizonEntryFailed();return;}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',entry.start,{once:true});
  entry.start();
}

// A back/forward restore can reuse the whole old document without making
// an HTTP request. Revalidate the small release identifier in parallel with
// normal startup. Keep an offline session or a scene the user has edited.
export function watchRelease(release) {
  if(!/^https?:$/.test(location.protocol)||typeof fetch!=='function'||typeof AbortController!=='function')return;
  const path=(window.__EVENT_HORIZON_ASSET_BASE||'')+'assets/entry-release.json';
  let pending=false,navigating=false,interacted=false,checkWhenVisible=false;
  for(const type of ['pointerdown','keydown','wheel','input']){
    window.addEventListener(type,()=>{interacted=true;},{capture:true,passive:true,once:true});
  }
  async function check(){
    if(document.hidden){checkWhenVisible=true;return;}
    checkWhenVisible=false;
    if(pending||navigating||navigator.onLine===false)return;
    pending=true;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8000);
    try{
      const response=await fetch(path,{cache:'no-store',signal:controller.signal,priority:'low'});
      if(!response.ok)return;
      const latest=await response.json();
      if(typeof latest!=='string'||!/^[0-9a-f]{16}$/.test(latest))return;
      const url=new URL(location.href);
      if(latest===release){
        if(url.searchParams.get('eh-release')===release){
          url.searchParams.delete('eh-release');
          history.replaceState(history.state,'',url.href);
        }
      }else if(!interacted&&!document.hidden&&!url.searchParams.has('eh-release')){
        navigating=true;
        url.searchParams.set('eh-release',latest);
        location.replace(url.href);
      }
    }catch{
      // A network failure must never hold up the local entry.
    }finally{clearTimeout(timeout);pending=false;}
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)check();});
  window.addEventListener('online',check);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&checkWhenVisible)check();});
  check();
}
