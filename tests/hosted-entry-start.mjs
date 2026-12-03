import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {uiDomFixture} from './ui-dom-fixture.mjs';

for(const entry of ['index.html','dist/index.html']){
  const page=await readFile(new URL('../'+entry,import.meta.url),'utf8');
  const head=page.match(/<script id="scene-entry-preload" data-app="([^"]+)" data-style="([^"]+)">([\s\S]+?)<\/script>/);
  const start=page.match(/<script id="scene-entry-start">([\s\S]+?)<\/script>/)[1];
  const appPath=head[1],stylePath=head[2],release=appPath.match(/entry-app-([a-f0-9]+)\.js/)[1];
  const prefix=entry==='index.html'?'dist/assets/':'assets/';
  assert(appPath.startsWith(prefix)&&stylePath.startsWith(prefix));
  assert(!page.includes('<link rel="stylesheet"'),'A delayed stylesheet does not block loading feedback');
  assert(page.indexOf('id="entry-paint"')<page.indexOf(head[0]));
  assert(page.indexOf('id="scene-entry-recovery"')<page.indexOf('id="scene-entry-start"'));
  for(const {protocol,query,suffix} of [
    {protocol:'https:',query:'?scene=bridge',suffix:''},
    {protocol:'http:',query:'?eh-refresh='+release,suffix:'?eh-retry='+release},
    {protocol:'https:',query:'?eh-refresh='+release+'&eh-attempt=1234',suffix:'?eh-retry='+release+'-1234'},
    {protocol:'https:',query:'?eh-refresh=old-release',suffix:''},
    {protocol:'file:',query:'?eh-refresh='+release,suffix:''}
  ]){
    for(const outcome of ['early','late','failed-before','failed-after']){
      const requested=[],events={},paint={media:'all'};
      const document={
        currentScript:{dataset:{app:appPath,style:stylePath}},readyState:'loading',
        createElement:tag=>({tag}),head:{append:element=>requested.push(element)},
        addEventListener:(type,fn)=>events[type]=fn,getElementById:()=>paint
      };
      let failures=0;
      const context={URLSearchParams,window:{},location:{protocol,search:query},document};
      const run=source=>vm.runInNewContext(source,context);
      run(head[3]);
      assert.equal(requested.length,2);
      const [preload,sheet]=requested;
      assert.equal(preload.rel,'preload');assert.equal(preload.as,'script');
      assert.equal(preload.href,appPath+suffix);assert.equal(sheet.href,stylePath+suffix);
      assert.equal(sheet.media,'print');
      if(outcome==='early')sheet.onload();
      if(outcome==='failed-before')sheet.onerror();
      context.window.eventHorizonEntryFailed=()=>{failures++;};
      run(start);
      assert.equal(requested.length,2,'The app cannot execute against a partially parsed DOM');
      document.readyState='interactive';events.DOMContentLoaded?.();
      if(outcome==='late'){
        assert.equal(requested.length,2,'A stalled stylesheet leaves the inline shell active');
        assert.equal(paint.media,'all');
        sheet.onload();sheet.onload();
      }else if(outcome==='failed-after')sheet.onerror();
      if(outcome.startsWith('failed')){
        assert.equal(failures,1,'An error before or after the footer reaches recovery');
        assert.equal(paint.media,'all');assert.equal(requested.length,2);
      }else{
        assert.equal(paint.media,'not all');assert.equal(sheet.media,'all');
        assert.equal(requested.length,3);const script=requested[2];
        assert.equal(script.src,preload.href,'Browser reuses the exact preloaded request');assert.equal(script.async,false);
        script.onerror();assert.equal(failures,1);
        script.onload();assert.equal(failures,2,'An HTML error response with no running app triggers recovery');
        context.window.__EH_APP_STARTED=true;script.onload();assert.equal(failures,2);
      }
    }
  }
}
// Run both successful requests' actual packaged bytes against the same page.
// Leave animation frame callbacks queued so GPU hardware is unnecessary.
const dist=new URL('../dist/',import.meta.url);
const html=await readFile(new URL('index.html',dist),'utf8');
const app=await readFile(new URL(html.match(/data-app="([^"]+)"/)[1],dist),'utf8');
const document=uiDomFixture(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,''));
document.body=document.querySelector('body');document.documentElement=document.querySelector('html');
document.baseURI='https://example.test/?scene=disk';
document.createElementNS=(_,tag)=>document.createElement(tag);
const events=[];
const scope={
  document,URL,URLSearchParams,Blob,performance,location:new URL(document.baseURI),navigator:{},
  matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},
  setTimeout:()=>1,clearTimeout(){},setInterval:()=>1,clearInterval(){},console,
  addEventListener:type=>events.push(type),removeEventListener(){},devicePixelRatio:1,
  MutationObserver:class{observe(){}}
};
scope.window=scope;
let starts=0;
Object.defineProperty(scope,'__EH_APP_STARTED',{get:()=>starts>0,set:()=>{starts++;}});
const context=vm.createContext(scope),bundle=new vm.Script(app);
bundle.runInContext(context);bundle.runInContext(context);
assert.equal(starts,1);
assert.equal(events.filter(type=>type==='pagehide').length,1,'Only one app lifecycle is installed');
console.log('PASS: root/dist hosted and file entries paint through a slow or failed stylesheet, wait for parsed controls, reuse the preload, and recover failed cached transfers with release-bound fresh URLs.');
