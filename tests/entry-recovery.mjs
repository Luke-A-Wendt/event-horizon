import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {monitorEntry,preloadEntry,deferEntry,watchRelease} from '../scripts/entry-recovery.mjs';

function boot(address,{online=true}={}){
 const nodes=new Map(),events=()=>new EventTarget(),document=events(),window=events();
 for(const id of ['sceneLoadStage','sceneLoadTiming','sceneLoadHint','entryRetry']){
  nodes.set(id,Object.assign(events(),{hidden:id==='entryRetry',textContent:id==='sceneLoadStage'?'Opening the observatory':''}));
 }
 document.getElementById=id=>nodes.get(id);document.hidden=false;
 const navigator={onLine:online},navigations=[],historyWrites=[];
 const location={href:address,replace:url=>navigations.push(url),reload:()=>navigations.push(address)};
 const history={state:{key:'saved'},replaceState:(state,title,url)=>historyWrites.push({state,url})};
 let now=0,tick;
 runInNewContext('('+monitorEntry.toString()+')("current")',{
  document,window,navigator,location,history,URL,performance:{now:()=>now},
  setInterval:callback=>{tick=callback;return 1;},clearInterval:()=>{tick=null;}
 });
 return {nodes,document,window,navigator,navigations,historyWrites,
  advance:ms=>{now+=ms;tick?.();},fire:(node,name)=>node.dispatchEvent(new Event(name))};
}

const address='https://example.com/observatory/?scene=earth-andromeda-bridge&view=orbit#scene';
const slow=boot(address);
slow.advance(3500);
assert.equal(slow.nodes.get('sceneLoadTiming').textContent,'3 s elapsed');
slow.document.hidden=true;slow.fire(slow.document,'visibilitychange');slow.advance(120000);
slow.document.hidden=false;slow.fire(slow.document,'visibilitychange');
assert.equal(slow.nodes.get('sceneLoadTiming').textContent,'3 s elapsed');
assert(slow.nodes.get('entryRetry').hidden);
slow.advance(5000);
assert(!slow.nodes.get('entryRetry').hidden);
assert.equal(slow.navigations.length,0,'A slow but active download is allowed to finish');
slow.fire(slow.nodes.get('entryRetry'),'click');
slow.window.eventHorizonEntryFailed();
assert.equal(slow.navigations.length,1,'A late failure cannot race a manual retry');
const next=new URL(slow.navigations[0]);
assert.equal(next.searchParams.get('eh-refresh'),'current');
assert.equal(next.searchParams.get('scene'),'earth-andromeda-bridge');
assert(next.searchParams.has('eh-attempt'));
assert.equal(next.hash,'#scene');

const offline=boot(address,{online:false});
assert.match(offline.nodes.get('sceneLoadStage').textContent,/connection/i);
offline.window.eventHorizonEntryFailed();
assert.equal(offline.navigations.length,0,'Must wait during disconnection');
offline.navigator.onLine=true;offline.fire(offline.window,'online');
assert.equal(offline.navigations.length,1,'A failed download restarts when the connection returns');

const brief=boot(address,{online:false});
brief.advance(500);
brief.navigator.onLine=true;brief.fire(brief.window,'online');
assert.equal(brief.nodes.get('sceneLoadStage').textContent,'Opening the observatory');
assert(!brief.nodes.get('sceneLoadHint').textContent.includes('Reconnect'));
assert(brief.nodes.get('entryRetry').hidden);

const retried=boot(next.href);
retried.window.eventHorizonEntryFailed();
assert.equal(retried.navigations.length,0,'Second failure waits for an explicit retry');
assert(!retried.nodes.get('entryRetry').hidden);
retried.fire(retried.nodes.get('entryRetry'),'click');
assert(new URL(retried.navigations[0]).searchParams.has('eh-attempt'));

const recovered=boot(retried.navigations[0]);
recovered.window.__EH_APP_STARTED=true;
recovered.advance(500);
assert.deepEqual(recovered.historyWrites,[{state:{key:'saved'},url:address}]);
recovered.fire(recovered.nodes.get('entryRetry'),'click');
recovered.window.eventHorizonEntryFailed();
assert.equal(recovered.navigations.length,0,'The application owns the controls after startup');

const local=boot('file:///tmp/site/index.html?scene=bridge');
local.window.eventHorizonEntryFailed();
assert.equal(local.navigations.length,0);
local.fire(local.nodes.get('entryRetry'),'click');
assert.deepEqual(local.navigations,['file:///tmp/site/index.html?scene=bridge']);

// A transfer can hang forever without an error event. Simulate the primary
// stylesheet and controller doing that, then finishing after their backups.
const stalled=boot(address);
const {document,window}=stalled,requests=[];
document.currentScript={dataset:{app:'assets/app.js',style:'assets/style.css'}};
document.readyState='interactive';
document.createElement=tag=>({tag});
document.head={append:node=>requests.push(node)};
const paint={media:'all'},originalLookup=document.getElementById;
document.getElementById=id=>id==='entry-paint'?paint:originalLookup(id);
const env={document,window,URLSearchParams,location:new URL(address)};
runInNewContext('('+preloadEntry.toString()+')("release")',env);
runInNewContext('('+deferEntry.toString()+')()',env);
stalled.advance(15500);
const [preload,originalSheet,freshSheet]=requests;
assert.match(freshSheet.href,/style\.css\?eh-fresh=/);
assert.equal(paint.media,'all');
stalled.advance(30000);
assert.equal(requests.length,3,'Only one fresh stylesheet request per visit');
freshSheet.onload();originalSheet.onload();
assert.equal(requests.length,4,'Only one controller starts after the stylesheet race');
const originalApp=requests[3];
assert.equal(originalApp.src,preload.href);
stalled.advance(500);stalled.advance(31000);
assert.equal(requests.length,5);
const freshApp=requests[4];
assert.match(freshApp.src,/app\.js\?eh-fresh=/);assert.equal(freshApp.async,true);
originalApp.onerror();
assert.equal(stalled.navigations.length,0,'A pending backup can still succeed');
stalled.advance(80000);
assert.equal(requests.length,5,'A slow connection can complete without a forced restart');
window.__EH_APP_STARTED=true;freshApp.onload();stalled.advance(500);
assert.equal(stalled.navigations.length,0);

const here='0123456789abcdef',newer='1123456789abcdef';
function releaseCheck({href=address,version=here,click=false,abort=true,hidden=false}={}){
 const window=new EventTarget(),navigation=[],rewrites=[],requests=[],document=new EventTarget();
 document.hidden=hidden;
 const location=Object.assign(new URL(href),{replace:u=>navigation.push(u)});
 let serve=version;
 const fetch=async(path,opts)=>{requests.push([path,opts.cache]);return {ok:true,json:async()=>serve};};
 const env={window,document,location,fetch,URL,AbortController:abort?AbortController:undefined,setTimeout,clearTimeout,navigator:{onLine:true},history:{replaceState:(state,title,u)=>rewrites.push(u)}};
 runInNewContext('('+watchRelease.toString()+')('+JSON.stringify(here)+')',env);
 if(click)window.dispatchEvent(new Event('pointerdown'));
 return {window,document,navigation,rewrites,requests,restore(v){serve=v;window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const current=releaseCheck();await settle();
assert.deepEqual(current.requests,[['assets/entry-release.json','no-store']]);
assert.equal(current.navigation.length,0);
current.restore(newer);await settle();
const freshPage=new URL(current.navigation[0]);assert.equal(freshPage.searchParams.get('eh-release'),newer);
assert.equal(freshPage.searchParams.get('scene'),'earth-andromeda-bridge');assert.equal(freshPage.hash,'#scene');
const disagreement=releaseCheck({href:freshPage.href,version:newer});await settle();
assert.equal(disagreement.navigation.length,0,'An inconsistent manifest and page cannot cause a reload loop');
freshPage.searchParams.set('eh-release',here);
const matched=releaseCheck({href:freshPage.href});await settle();assert.deepEqual(matched.rewrites,[address]);
const dirty=releaseCheck({version:newer,click:true});await settle();assert.equal(dirty.navigation.length,0);
const portable=releaseCheck({href:'file:///site/index.html'});await settle();assert.equal(portable.requests.length,0);
const legacy=releaseCheck({abort:false});await settle();assert.equal(legacy.requests.length,0);
const background=releaseCheck({hidden:true});await settle();assert.equal(background.requests.length,0);
background.document.hidden=false;background.document.dispatchEvent(new Event('visibilitychange'));await settle();
assert.equal(background.requests.length,1);
console.log('PASS: startup download feedback, hidden time, connection restoration, bounded recovery, scene URL cleanup and local export.');
