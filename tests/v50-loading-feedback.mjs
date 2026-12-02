import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {uiDomFixture} from './ui-dom-fixture.mjs';
const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const html=read('index.html'),app=read('app.js'),css=read('style.css');
assert(!/id=["']loading["']/.test(html));
const document=uiDomFixture(html),$=id=>document.getElementById(id);
assert.equal($('sceneLoadStage').textContent,'Opening the observatory');
assert.equal($('sceneLoadTiming').getAttribute('aria-live'),'off');
assert.equal($('entryRetry').hidden,true);
assert.equal($('restoreGPUGraphics').hidden,true);
assert.equal($('playPause').disabled,true);
assert.equal($('sceneTitle').textContent,'The edge of infinity');
const update=new Function('$','document',app.slice(app.indexOf('const sceneLoadStages='),app.indexOf('function handleStats(stats)'))+'return updateSceneLoadCopy;')($,document);
update({phase:'compiling',loadElapsedMs:4200,nextAction:'retry',remainingMs:7800});
assert.equal($('sceneLoadStage').textContent,'Compiling scene graphics');
assert.equal($('sceneLoadTiming').textContent,'4 s elapsed · automatic retry in 8 s');
assert.match($('sceneLoadHint').textContent,/retry automatically/);
update({phase:'starting',loadElapsedMs:100,nextAction:'offer-recovery',remainingMs:15600,recoveryAttempt:1});
assert.equal($('sceneLoadStage').textContent,'Starting graphics');
assert.match($('sceneLoadHint').textContent,/restarted/);
assert.match($('sceneLoadTiming').textContent,/recovery options in 16 s/);
// An ordinary slow compile keeps its diagnostics and stays on the GPU.
update({phase:'compiling',loadElapsedMs:15000,nextAction:'retry',remainingMs:21000});
assert.match($('sceneLoadTiming').textContent,/15 s elapsed/);
assert.equal($('slowScenePreview'),null);
assert.equal($('previewCPU'),null);
for(const region of [$('sceneLoading'),$('renderError')]){
 assert(!region.querySelectorAll('button').some(button=>/CPU/i.test(button.textContent)));
}
assert.equal($('cpuFallbackPrompt').hidden,true);
assert($('cpuFallbackPrompt').contains($('continueCPU')));
update({phase:'preparing'});
assert.equal($('sceneLoadTiming').textContent,'');
assert.equal($('sceneLoadHint').textContent,'');
const choice=new Function('$',app.slice(app.indexOf('function showGraphicsChoice(show)'),app.indexOf('function handleError(error)'))+'return showGraphicsChoice;')($);
choice(true);
assert.equal($('sceneLoading').hidden,true);
assert.equal($('cpuFallbackPrompt').hidden,false);
choice(false);
assert.equal($('sceneLoading').hidden,false);
assert.equal($('cpuFallbackPrompt').hidden,true);
assert.match(css,/scene-awaiting-frame[^}]*scene-loading-label/);
assert(!/createLoadingIndicator|loadingIndicator|loadingSceneTitle/.test(app));
assert(!/#loading\b|loader-orbit/.test(css));
assert(html.includes('id="renderError"')&&html.includes('id="retryRenderer"'));
const fn=app.match(/function stageMutation\(reason,operation\)\{[^\n]+\}/)[0];
const events=[];
const run=new Function('renderer','handleStats','handleError',`let mutationSerial=0;${fn};return stageMutation;`)(
 {prepareMutation:()=>events.push('prepare'),finishMutation:()=>events.push('finish'),getState:()=>({})},
 ()=>events.push('stats'),()=>assert.fail('Unexpected error'));
assert.equal(run('Track target',()=>{events.push('edit');return 7;}),7);
assert.deepEqual(events,['prepare','edit','finish','stats']);
const viewport=read('viewport-ui.js');
const noticeMarkup=viewport.match(/<div id="cpuQualityNotice"[\s\S]*?<\/div>/)[0];
const notice=uiDomFixture(noticeMarkup).getElementById('cpuQualityNotice');
const retry=notice.querySelector('#retryGpuFromNotice');
assert(retry&&retry.tagName==='BUTTON'&&/GPU/i.test(retry.textContent),'CPU mode exposes a clearly labeled return-to-GPU action in the notice');
// Selecting compatibility graphics is possible only through the separate
// hardware-unavailable prompt. A GPU retry cannot switch the user to CPU.
assert.equal([...app.matchAll(/initRenderer\(true\)/g)].length,1);
assert.match(app,/\$\('continueCPU'\)\.addEventListener\('click',\(\)=>initRenderer\(true\)\)/);
console.log('PASS: pre-app loading, renderer phases, elapsed time, conditional retry, accessible feedback, recovery controls, and scene edits.');
