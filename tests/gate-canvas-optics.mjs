import assert from 'node:assert/strict';
import {gateScreenBounds,gateSkyStages,paintGateThroat} from '../dist/gate-canvas-optics.js';
import {earthSurfaceClass} from '../dist/earth-canvas.js';
import {gateRay} from '../dist/gate-ray.js';

const w=60,h=40,basis=[[1,0,0],[0,1,0],[0,0,1]];
const frame={right:[1,0,0],up:[0,1,0],forward:[0,0,-1]},axis=[0,0,1];
const normalize=v=>v.map(n=>n/Math.hypot(...v));
const world=(color,center)=>({host:{type:'star',color},center,light:[0,0,1]});
const local=world('#fffefd',[0,0,-1.1]),remote=world('#ec4600',[0,0,-1.1]);
const settings={profile:{dysonCells:720,stars:40},stars:[],starColors:[],state:{stars:false},
 basis:()=>basis,makeColor:c=>c};
function paint(origin,normal,near,far,f=frame){
 const bounds=gateScreenBounds(origin.map(v=>-v),18,f,w,h);
 const pixels=Array(w*h).fill(null);
 let commands=0;
 const ctx={fillRect(x,y,width,height){commands++;
  assert([x,y,width,height].every(Number.isFinite));
  for(let row=y;row<y+height;row++)pixels.fill(this.fillStyle,row*w+x,row*w+x+width);
 }};
 const layer={view:{...far,near,axis:normal,exitSky:.8,skyRotation:.8},origin,radius:1,bounds,transmitted:[]};
 let yielded=0;
 for(const _ of gateSkyStages(ctx,layer,f,w,h,settings))yielded++;
 for(const _ of paintGateThroat(ctx,layer.transmitted))yielded++;
 assert(yielded>=5&&commands<=w*h);
 return {pixels,commands};
}
const inbound=paint([0,0,3],axis,local,remote);
assert.equal(inbound.pixels[(h/2)*w+w/2],'#ec4600','The incoming central ray looks into the selected exit.');
assert(inbound.pixels.includes('#fffefd'),'Returning rays also resolve the resident host.');
assert(inbound.pixels.includes('#02050b'));

// The two chart labels change at the midpoint. Rays see the same worlds
// immediately on either side, even for a cockpit displaced above the axis.
const sideFrame={right:[0,0,1],up:[0,1,0],forward:[1,0,0]};
const wideLocal=world('#fffefd',[.8,0,-.4]),wideRemote=world('#ec4600',[.8,0,-.4]);
const before=paint([0,.23,1e-8],axis,wideLocal,wideRemote,sideFrame);
const after=paint([0,.23,-1e-8],[0,0,-1],wideRemote,wideLocal,sideFrame);
assert.deepEqual(before.pixels,after.pixels);
assert(before.pixels.includes('#fffefd')&&before.pixels.includes('#ec4600'));
for(const axis of [[0,1,0],[0,0,1]])assert(gateRay([0,0,0],axis.map(n=>-n),1,axis).peer);
const hidden=gateScreenBounds([0,0,20],18,frame,w,h);assert.equal(hidden,null);
assert.equal(gateScreenBounds([1e9,0,0],18,frame,w,h),null,'A distant lateral peer cannot consume the CPU body budget.');
assert.deepEqual(gateScreenBounds([0,0,10],18,frame,w,h).right,w);
assert.equal(earthSurfaceClass(normalize([0,-.2,1])),0,'An open-ocean ray samples the embedded ocean mask.');
console.log('PASS: Canvas gate lenses both skies and worlds, preserves an off-axis eye across the throat and bounds command replay.');
