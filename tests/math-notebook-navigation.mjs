import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {uiDomFixture} from './ui-dom-fixture.mjs';
import {observedGuide,renderHypotheses} from '../dist/math-partitions.js';
import {studyHome,hypotheticalChapters} from '../dist/math-curriculum.js';
import {renderMathGuide,renderWormholeGuide} from '../dist/math.js';
import {renderWarpGuide} from '../dist/warp-math.js';
import {renderRelativityGuide} from '../dist/relativity-math.js';
import {warpStudyId} from '../dist/warp-studies.js';
import {SCENE_PRESETS} from '../dist/config.js';

const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const scripts=JSON.parse(read('assets/entry-manifest.json')).current;
const entry=read('assets/'+scripts.find(name=>name.startsWith('entry-app-')));
const figures=read('assets/'+scripts.find(name=>name.startsWith('entry-geometry-')));
const navigation=entry.slice(entry.indexOf('const mathBooks='),entry.indexOf("document.querySelectorAll('[data-open-help]')",entry.indexOf('const mathBooks=')));
const boot=entry.slice(entry.indexOf('const query=window.location?.search&&new URLSearchParams'),entry.indexOf('window.__EH_APP_STARTED=true;'));
assert(navigation.length&&boot.length);

async function visit(search){
 const document=uiDomFixture(read('index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''));
 globalThis.document=document;
 const $=id=>document.getElementById(id);
 const location=new URL('https://example.test/'+search);
 const gradient={addColorStop(){}};
 const context2d=new Proxy({measureText:s=>({width:s.length*6}),createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(a,k)=>a[k]||(()=>{})});
 Object.getPrototypeOf(document).getContext=()=>context2d;
 const context=vm.createContext({document,$,URL,URLSearchParams,observedGuide,renderHypotheses,hypotheticalChapters,studyHome,warpStudyId,SCENE_PRESETS,
  renderMathGuide,renderWormholeGuide,renderWarpGuide,renderRelativityGuide,openers:new Map(),
  window:{location,history:{replaceState:(_,title,url)=>{location.href=url;}}},
  setupDialog(){},openDialog:(id,opener)=>{context.openers.set(id,opener);$(id).showModal();},initRenderer(){},
  replaceSceneAddress:()=>location.searchParams.delete('scene'),requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
 vm.runInContext(figures,context);
 context.__EH_LOAD_MATH_EXPERIMENTS=()=>Promise.resolve(context.__EH_MATH_EXPERIMENTS);
 vm.runInContext(navigation+'\n'+boot,context);
 await new Promise(resolve=>setImmediate(resolve));
 return {document,$,location};
}
for(const [link,study] of [['?math=newton-einstein-apple','newton-einstein-apple'],['?scene=gw-plus','gw-plus'],['?math=schwarzschild-bridge-slice','schwarzschild-bridge-slice']]){
 const {$,location}=await visit(link);
 const inner=$('experiment-'+study);
 assert(inner?.open&&$(studyHome(study)[1]).open&&inner.closest('dialog').open);
 assert(inner.querySelector('canvas'));
 assert.equal(location.search,'?math='+study);
 inner.closest('dialog').close();assert.equal(location.search,'');
}
const {$,document,location}=await visit('?math=experiments');
assert($('mathHubDialog').open);assert.equal(location.search,'?math=curriculum');
$('mathHubDialog').querySelector('[data-section="rel-04"]').click();
await new Promise(resolve=>setImmediate(resolve));
assert($('rel-04').open&&$('relativityDialog').open);
assert(!/white.hole|wormhole|alcubierre/i.test($('relativityContent').textContent));
$('relativityDialog').querySelector('[data-math-back]').click();
assert($('mathHubDialog').open);
$('mathHubDialog').querySelector('[data-open-study="newton-einstein-apple"]').click();
await new Promise(resolve=>setImmediate(resolve));
assert($('experiment-newton-einstein-apple').open);
assert.equal(document.querySelectorAll('dialog[open]').length,1);
console.log('PASS: shipped Math links, legacy aliases, evidence and subject navigation, and return to curriculum.');

for(const [link,dialog] of [['blackholes','mathDialog'],['white-hole-fission','hypothesesDialog'],['rel-11','hypothesesDialog'],['charged-black-hole','hypothesesDialog']]){
 const page=await visit('?math='+link);
 assert(page.$(dialog).open,link);
 if(link==='blackholes')assert(!/white.hole|wormhole|alcubierre/i.test(page.$('mathContent').textContent));
}
