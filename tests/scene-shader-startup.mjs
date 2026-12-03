import assert from 'node:assert/strict';
import {BlackHoleRenderer} from '../dist/renderer.js';
import {createFragment} from '../dist/shaders.js';
import {fixture} from './render-fixture.mjs';

const renderer=new BlackHoleRenderer(fixture().canvas,{autoStart:false,bindControls:false,deferProgram:true});
renderer.loadScene('disk');
const empty=renderer.shaderFeatures();
assert(empty.emptyObjects);
const compact=createFragment(empty);
assert(!compact.includes('vec4 objectHit(')&&!compact.includes('vec4 debris('));
assert(compact.includes('vec4 discAt('));
assert(empty.isolatedBlackHole);
assert(!compact.includes('vec3 jetField(')&&!compact.includes('vec3 whiteHoleEmission('));
assert(!compact.includes('if(nebulaParams.z>0.0)'));
for(const feature of ['binary','whiteHole','nebula','jets']){
 renderer.update({[feature]:true});
 const changed=renderer.shaderFeatures();
 assert(!changed.isolatedBlackHole);
 assert(!renderer.programSupports(changed,{features:empty}));
 assert(renderer.programSupports(empty,{features:changed}));
 renderer.update({[feature]:false});
}
assert.equal(createFragment({...empty,photo:true}),createFragment({...empty,isolatedBlackHole:false,photo:true}));

renderer.update({planet:true});
let populated=renderer.shaderFeatures();
assert(!populated.emptyObjects);
assert(!renderer.programSupports(populated,{features:empty}));
renderer.update({planet:false,tidalStar:true});
assert(!renderer.shaderFeatures().emptyObjects);
renderer.update({tidalStar:false});
renderer.addObject('shuttle');
populated=renderer.shaderFeatures();
assert(!populated.emptyObjects);
assert(createFragment(populated).includes('vec3 thrusterInspectorEmission('));

renderer.loadScene('janus-solar-tour');
const catalog=renderer.shaderCatalog(),clear=renderer.shaderFeatures();
renderer.setDistanceRg(36);
assert.equal(renderer.shaderCatalog(),catalog);
assert(clear.clearGateSky);
const gate=createFragment(clear);
for(const pattern of ['vec3 thrusterRay(','vec3 warpJetRay(','if(nebulaParams.z>0.0)'])assert(!gate.includes(pattern));
for(const pattern of ['vec4 janusCabin(','vec3 janusJetRay(','vec4 gateLocalSegment('])assert(gate.includes(pattern));
renderer.update({nebula:true});
const nebula=renderer.shaderFeatures();
assert(!nebula.clearGateSky);
assert(createFragment(nebula).includes('if(nebulaParams.z>0.0)'));
assert(!renderer.programSupports(nebula,{features:clear}));
assert(renderer.programSupports(clear,{features:nebula}));
renderer.addObject('shuttle');
assert.notEqual(renderer.shaderCatalog(),catalog);
assert(createFragment(renderer.shaderFeatures()).includes('vec3 thrusterRay('));
renderer.dispose();
console.log('PASS: object-free shaders, model cache invalidation, Janus gate details and live nebula/ship edits.');

// Some offscreen drivers retain the initial link in their command batch
// until it is explicitly submitted. Polling KHR alone must not deadlock.
{
 const f=fixture({parallelCompile:true,compileComplete:false});
 const flush=f.gl.flush;
 f.gl.flush=()=>{flush();f.control.compileComplete=true;};
 const r=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true});
 r.loadScene('disk');
 r.requestProgram();
 assert.equal(f.calls.flush,1);
 assert.equal(f.calls.linkStatus,0);
 r.render(1000);
 assert(r.ready&&f.draws>0);
 r.dispose();
}

// The requested first frame for Ultra is a non-Ultra preview. A driver
// rejecting that preview must take the same bounded ladder as a live shader.
for(const parallelCompile of [false,true]){
 const f=fixture({parallelCompile}),attempts=[],errors=[];
 const get=f.gl.getProgramParameter;
 let limit=4;
 f.gl.getProgramParameter=(program,key)=>{
  if(key!==f.gl.LINK_STATUS)return get(program,key);
  const slots=Number(program.shaders[1].source.match(/uObjects\[(\d+)\]/)[1]);
  attempts.push(slots);
  return slots<=limit;
 };
 const r=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true,onError:e=>{if(e)errors.push(e);}});
 r.loadScene('solar-system');r.setQuality('ultra');
 for(let i=0;i<12;i++)r.render(1000+i*34);
 assert.deepEqual(attempts,[6,4,4],'initial preview retries at four slots and then upgrades to Ultra');
 assert.equal(errors.length,0);assert(f.draws>0&&r.activeProgram.features.ultra);
 r.dispose();

 limit=0;attempts.length=0;
 const renderer=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true,onError:e=>{if(e)errors.push(e);}});
 renderer.loadScene('solar-system');renderer.setQuality('ultra');
 for(let i=0;i<12;i++)renderer.render(1000+i*34);
 assert.deepEqual(attempts,[6,4,2]);
 assert.equal(errors.length,1,'report the terminal error once');
 renderer.loadScene('solar-system-natural');
 assert.equal(renderer.shaderObjectSlots(),6,'a failed preview cannot cap a different scene');
 limit=6;
 for(let i=0;i<12;i++)renderer.render(2000+i*34);
 assert(renderer.ready&&renderer.activeProgram.features.ultra);
 assert.equal(errors.length,1);
 renderer.dispose();
}
console.log('PASS: cold Ultra preview shader retries, successful refinement and bounded per-scene errors.');
{
 const f=fixture({parallelCompile:true,compileComplete:false}),errors=[];
 const r=new BlackHoleRenderer(f.canvas,{autoStart:false,bindControls:false,deferProgram:true,onError:e=>{if(e)errors.push(e);}});
 r.loadScene('disk');r.setQuality('ultra');
 const abandoned=r.pendingProgram,sourceKey=abandoned.key;
 r.loadScene('rainbow-disc');
 assert.equal(r.programKey(r.frameProgramFeatures()),sourceKey,'these scenes can share a successfully linked program');
 f.control.linkSuccess=false;f.control.compileComplete=true;r.pollProgram();
 assert.equal(errors.length,0,'a delayed failure of the abandoned scene cannot fail its replacement');
 r.render(1000);r.render(1034);
 assert.equal(errors.length,1,'rejecting the replacement reports its own error once');
 r.loadScene('disk');f.control.linkSuccess=true;
 for(let i=0;i<6;i++)r.render(2000+i*34);
 assert(r.ready&&r.activeProgram.features.ultra,'another scene with the identical program key can recover');
 r.dispose();
}
