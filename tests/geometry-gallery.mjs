import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {uiDomFixture} from './ui-dom-fixture.mjs';
import {SCENE_PRESETS} from '../dist/config.js';
import {GEOMETRY_STUDIES} from '../dist/geometry-suite.js';
import {renderRelativityGuide} from '../dist/relativity-math.js';
import {renderMathGuide,renderWormholeGuide} from '../dist/math.js';
import {renderWarpGuide} from '../dist/warp-math.js';

const asset=name=>readFileSync(new URL('../dist/assets/'+name,import.meta.url),'utf8');
const manifest=JSON.parse(asset('entry-manifest.json'));
const mathChunks=manifest.current.filter(name=>/^entry-(math|geometry)[\w-]*\.js$/.test(name))
  .map(asset).filter(content=>content.includes('__EH_MATH_EXPERIMENTS'));
assert.equal(mathChunks.length,1,'the release includes one standalone Math experiment bundle');
const page=uiDomFixture('<dialog id="notebook" open><div id="experiments"></div></dialog>');
const dialog=page.getElementById('notebook');
let drawCalls=0;
const gradient={addColorStop(){}};
const ctx=new Proxy({
  measureText:text=>({width:String(text).length*6}),
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  clearRect(){drawCalls++;}
},{get:(target,key)=>key in target?target[key]:()=>{}});
Object.getPrototypeOf(page).getContext=()=>ctx;
let serial=0;
const frames=new Map();
const requestAnimationFrame=callback=>{frames.set(++serial,callback);return serial;};
const cancelAnimationFrame=id=>frames.delete(id);
function tick(time){
  for(const [id,callback] of Array.from(frames))if(frames.delete(id))callback(time);
}
const scope=vm.createContext({document:page,window:{location:{href:'https://example.org/?scene=edge'},devicePixelRatio:1},URL,requestAnimationFrame,cancelAnimationFrame});
vm.runInContext(mathChunks[0],scope);
const suite=scope.__EH_MATH_EXPERIMENTS;
const apple='newton-einstein-apple';
const expectedIds=[apple,...GEOMETRY_STUDIES.map(p=>p.id)].sort();
assert.equal(new Set(expectedIds).size,33);
assert.deepEqual(Array.from(suite.studies,p=>p.id).sort(),expectedIds);
// Use the rendered notebooks, so a missing chapter or a stale anchor fails here.
const subjects=[
  ['relativity',renderRelativityGuide],['blackholes',renderMathGuide],
  ['warp',renderWarpGuide],['bridge',renderWormholeGuide]
];
const chapters=new Map(), placements=new Map(), books=new Map();
const staticStudies=new Set(['kerr-ergosphere','charged-black-hole']);
const proseSections=['rel-01','rel-08','warp-guide-sources','math-section-10'];

function exerciseParameters(section){
  for(const slider of section.querySelectorAll('.geo-parameters input')){
    for(const value of [slider.min,slider.max]){
      slider.value=value;slider.dispatch('input');
      assert.equal(slider.closest('label').querySelector('output').textContent,String(value));
    }
  }
}
function exerciseClock(section,study){
  const play=section.querySelector('[data-play]'),scrub=section.querySelector('.geo-clock input');
  assert(play&&scrub,study.id+' has a play button and scrubber');
  play.click();assert.equal(play.getAttribute('aria-pressed'),'true');
  tick(1000);tick(1100);
  assert.equal(section.querySelector('.geo-clock output').textContent,'0.1 s');
  for(const seek of [0,study.duration/2,study.duration]){
    scrub.value=seek;scrub.dispatch('input');
    assert.equal(play.getAttribute('aria-pressed'),'false');
    assert.equal(section.querySelector('.geo-clock output').textContent,seek.toFixed(1)+' s');
  }
  play.click();
}

for(const [subject,render] of subjects){
  const container=page.createElement('div');dialog.append(container);render(container);
  books.set(subject,container);
  const sections=Array.from(container.querySelectorAll('details.math-section,details.warp-section'));
  for(const chapter of sections)chapters.set(chapter.id,chapter);
  suite.attach(container,subject);suite.attach(container,subject);
  assert.equal(container.querySelectorAll('canvas').length,0,'Reading the notebook incurs no diagram rendering');
  for(const section of container.querySelectorAll('.experiment-section')){
    const id=section.id.replace(/^experiment-/,'');
    assert(!placements.has(id),id+' has a single home');
    const chapter=section.parentNode.closest('details');
    assert(sections.includes(chapter),id+' belongs to an existing chapter');
    placements.set(id,{container,chapter,section,subject});
  }
}
assert.deepEqual(Array.from(placements.keys()).sort(),expectedIds,'every study is embedded exactly once');
const expectedChapters={
  'rel-03':['rindler-horizon'], 'rel-04':[apple],
  'rel-06':['cosmic-string-lensing','tidal-stretching'], 'rel-07':['de-sitter-horizon','flrw-expansion'],
  'math-section-02':['photon-sphere','charged-black-hole'], 'math-spin':['kerr-orbit-comparison','kerr-ergosphere'],
  'math-section-04':['isco-stability','black-holes-head-on-parallel','black-holes-head-on-opposite','merger','black-holes-spiral-opposite'],
  'math-section-08':['white-hole-fission','white-holes-head-on-parallel','white-holes-head-on-opposite','white-holes-spiral-parallel','white-holes-spiral-opposite','mixed-holes-head-on-parallel','mixed-holes-head-on-opposite','mixed-merger','mixed-holes-spiral-opposite'],
  'math-section-waves':['gw-plus','gw-cross','gw-circular','gw-merger-waveform','gw-memory'],
  'math-section-wh-01':['schwarzschild-bridge-slice'], 'math-section-wh-02':['wormhole-light-travel'],
  'math-section-wh-composite':['nearby-wormhole-mouths','two-bridges-approach']
};
for(const [chapter,ids] of Object.entries(expectedChapters)){
  for(const id of ids)assert.equal(placements.get(id).chapter.id,chapter,id+' opens in the relevant chapter');
}

for(const study of suite.studies){
  const {container,chapter,section,subject}=placements.get(study.id);
  const previous=drawCalls;
  suite.attach(container,subject,study.id);
  assert(chapter.open&&section.open,study.id+' opens the owning chapter and lesson');
  assert(drawCalls>previous,study.id+' paints a figure');
  assert.equal(container.querySelectorAll('canvas').length,1);
  assert(section.querySelector('.experiment-equation')?.textContent);
  assert(study.evidence?.condition&&section.textContent.includes(study.evidence.condition),study.id+' states its assumptions');
  assert(study.evidence?.label&&section.querySelector('.study-evidence')?.textContent.includes(study.evidence.label),study.id+' states its evidence status');
  const links=section.querySelectorAll('.experiment-links a');
  const source=study.sourceUrl||study.sources?.[0];
  if(source)assert.equal(links[0]?.href,source,study.id+' links to the reference for its model');
  const share=new URL(links.at(-1).href);
  assert.equal(share.searchParams.get('math'),study.id);assert.equal(share.searchParams.has('scene'),false);

  if(staticStudies.has(study.id)){
    assert.equal(Boolean(section.querySelector('[data-play]')),false,study.id+' is a parameter diagram');
    assert(section.querySelector('.geo-parameters input'),study.id+' exposes its physical parameter');
  }else exerciseClock(section,study);
  exerciseParameters(section);
  section.open=false;section.dispatch('toggle');tick(1200);
  assert.equal(Boolean(container.querySelector('canvas')),false,study.id+' releases the collapsed figure');
  assert.equal(frames.size,0,study.id+' releases its playback clock');
}
// Closing the outer chapter while its inner lesson is playing releases the clock.
const fall=placements.get(apple);
suite.attach(fall.container,fall.subject,apple);
fall.section.querySelector('[data-play]').click();
fall.chapter.open=false;fall.chapter.dispatch('toggle');
tick(1500);
assert(!fall.container.querySelector('canvas'),'hiding the parent chapter releases the nested player');
assert.equal(frames.size,0);

// The retained inline figures are worked illustrations for their actual
// chapters. Duplicate figures in related chapters can link to one full study.
for(const [subject,entries] of Object.entries(suite.notebooks)){
  if(subject==='hypotheses')continue; // Partitioned views are exercised in math-notebook-navigation.
  for(const entry of entries.filter(item=>!item.reuse)){
    const chapter=chapters.get(entry.sectionId),container=books.get(subject);
    assert(chapter,entry.id+' has a chapter');
    const launch=Array.from(chapter.querySelectorAll('.math-animation-slot button')).find(
      el=>el.getAttribute('aria-label')?.endsWith(' · '+entry.title));
    assert(launch,entry.id+' has a directly accessible demonstration');
    chapter.open=true;chapter.dispatch('toggle');launch.click();
    assert(chapter.querySelector('canvas'),entry.id+' renders');
    chapter.open=false;chapter.dispatch('toggle');
    assert(!container.querySelector('canvas'),entry.id+' releases its canvas');
    assert.equal(frames.size,0);
  }
}
for(const id of proseSections){
  const section=chapters.get(id);
  assert(section,id+' retains its written explanation');
  assert.equal(Boolean(section.querySelector('.math-animation-slot')),false,id+' uses text, equations or a static illustration');
}
// The two native binary encounters also have distinct mathematical diagrams.
// The original sandbox routes must still build binary/bridge configurations.
assert(SCENE_PRESETS.every(preset=>!preset.geometryStudy));
const overlap=SCENE_PRESETS.filter(p=>expectedIds.includes(p.id));
assert.deepEqual(overlap.map(p=>p.id).sort(),['merger','mixed-merger']);
for(const preset of overlap){assert.equal(preset.patch.binary,true);assert.equal(preset.patch.binaryMotion,'merger');}
const black=SCENE_PRESETS.find(p=>p.id==='bridge-blackhole'),white=SCENE_PRESETS.find(p=>p.id==='bridge-whitehole');
assert.deepEqual(white.camera,black.camera);
for(const preset of [black,white])assert.equal(preset.objects[0].type,preset.patch.bridgeTravelerType);
console.log('PASS: all 33 studies belong to notebook chapters, evidence and assumptions are shown, parameter diagrams and dynamic studies work in place, and native scenes remain separate.');
