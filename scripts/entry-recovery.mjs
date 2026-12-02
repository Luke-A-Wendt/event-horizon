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
      write(hint,'Still waiting for the application. You can keep waiting or retry the download.');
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
  window.__EH_ENTRY=entry;
  const preload=document.createElement('link');
  preload.rel='preload';preload.as='script';preload.href=entry.src;
  document.head.append(preload);
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';sheet.media='print';sheet.fetchPriority='high';sheet.href=style+suffix;
  sheet.onload=()=>{
    sheet.media='all';
    document.getElementById('entry-paint').media='not all';
    entry.styleReady=true;entry.start?.();
  };
  sheet.onerror=()=>{entry.styleFailed=true;window.eventHorizonEntryFailed?.();};
  document.head.append(sheet);
}

// The shell is fully parsed before app code measures or mutates the stage,
// matching the original defer timing. The preload is reused by its exact URL.
export function deferEntry() {
  const entry=window.__EH_ENTRY;
  let inserted=false;
  entry.start=()=>{
    if(inserted||!entry.styleReady||document.readyState==='loading')return;
    inserted=true;
    const script=document.createElement('script');
    script.async=false;script.src=entry.src;
    script.onload=()=>{if(!window.__EH_APP_STARTED)window.eventHorizonEntryFailed();};
    script.onerror=window.eventHorizonEntryFailed;
    document.head.append(script);
  };
  if(entry.styleFailed){window.eventHorizonEntryFailed();return;}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',entry.start,{once:true});
  entry.start();
}
