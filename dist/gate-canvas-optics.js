import {gateRay} from './gate-ray.js';
import {earthSurfaceClass} from './earth-canvas.js';

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const length=v=>Math.hypot(v[0],v[1],v[2]);
const unit=v=>{const s=1/(length(v)||1);return [v[0]*s,v[1]*s,v[2]*s];};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const background='#02050b';

// A conservative screen rectangle for rays entering the finite lensing region.
// The exact tangent extrema include an off-axis sphere and the near plane.
export function gateScreenBounds(center,range,frame,w,h){
 const z=dot(center,frame.forward),pixels=h/(.83*Math.max(1,1.35*h/w));
 if(z<=-range)return null;
 const cx=dot(center,frame.right),cy=-dot(center,frame.up),slopeX=w/(2*pixels),slopeY=h/(2*pixels);
 if(Math.abs(cx)>z*slopeX+range*Math.hypot(1,slopeX)||Math.abs(cy)>z*slopeY+range*Math.hypot(1,slopeY))return null;
 if(z<=range)return {left:0,right:w,top:0,bottom:h,pixels};
 function extrema(x,middle,limit){
  const denominator=z*z-range*range,spread=range*Math.sqrt(denominator+x*x);
  return [clamp(Math.floor(middle+pixels*(x*z-spread)/denominator),0,limit),
          clamp(Math.ceil(middle+pixels*(x*z+spread)/denominator),0,limit)];
 }
 const [left,right]=extrema(cx,w*.5,w);
 const [top,bottom]=extrema(cy,h*.5,h);
 return right>left&&bottom>top?{left,right,top,bottom,pixels}:null;
}

// Index the same stars that the ordinary Canvas sky draws. A cube map keeps
// rays at the poles and the meridian continuous. It contains no image bytes.
function starCell(v){
 const a=Math.abs(v[0]),b=Math.abs(v[1]),c=Math.abs(v[2]);
 const k=a>b&&a>c?0:b>c?1:2,m=Math.abs(v[k]);
 const x=Math.min(47,Math.floor(24*(1+v[(k+1)%3]/m)));
 const y=Math.min(47,Math.floor(24*(1+v[(k+2)%3]/m)));
 return (2*k+(v[k]<0?1:0))*2304+y*48+x;
}
let indexedStars=null,skyIndex;
function starAt(stars,ray,count){
 if(stars!==indexedStars){
  skyIndex=new Map();
  for(let k=stars.length-1;k>=0;k--)skyIndex.set(starCell(stars[k]),k);
  indexedStars=stars;
 }
 const i=skyIndex.get(starCell(ray));
 return i<count?stars[i]:null;
}
function rotateSky(ray,angle){
 if(!angle)return ray;
 const c=Math.cos(angle),s=Math.sin(angle)/Math.sqrt(3),along=(ray[0]+ray[1]+ray[2])*(1-c)/3;
 return ray.map((v,i)=>c*v+s*(ray[(i+2)%3]-ray[(i+1)%3])+along);
}

function surfaceSampler(world,makeColor,basis){
 const host=world?.host;if(!host)return ()=>null;
 const {center,light}=world,star=host.type==='star',earth=host.surfaceId===1;
 const palette=earth?['#173e64','#687658','#b19668','#dce4e9']:[host.color||'#9eacbd'];
 const shades=palette.map(c=>Array.from({length:32},(_,i)=>makeColor(c,star?'star':'surface',i/31)));
 return ray=>{
  const along=dot(center,ray);if(along<=0)return null;
  const off=center.map((n,i)=>n-along*ray[i]),disc=1-dot(off,off);
  if(disc<0)return null;
  const limb=Math.sqrt(disc),n=off.map((v,i)=>-v-limb*ray[i]);
  const brightness=star ? .7+.3*limb : .13+.87*Math.max(0,dot(n,light));
  const material=earth?earthSurfaceClass(basis.map(axis=>dot(axis,n))):0;
  return shades[material][Math.round(31*brightness)];
 };
}

// Rasterize only the affected rectangle. Adjacent sky and planet samples
// of the same shade become one command; yield between rows for responsive
// cancellation and retain only transmitted runs for the depth-sorted throat.
function* gateSkyStages(ctx,layer,frame,w,h,settings){
 const {view,origin,radius,bounds,transmitted}=layer;
 if(!view||!bounds)return;
 const {left,right,top,bottom,pixels}=bounds,{profile,stars,starColors,state}=settings;
 const area=(right-left)*(bottom-top);
 const cell=Math.max(1,Math.ceil(Math.sqrt(area/Math.max(1800,profile.dysonCells*4))));
 const nearSurface=surfaceSampler(view.near,settings.makeColor,view.near?.host?settings.basis(view.near.host):null);
 const farSurface=surfaceSampler(view,settings.makeColor,view.host?settings.basis(view.host):null);
 const count=state.stars?Math.min(stars.length,Math.floor(profile.stars*state.starDensity)):0;
 const distance=length(origin),limit=18*radius;
 const haze=state.nebula?Array.from({length:12},(_,i)=>settings.makeColor(state.nebulaColor,'nebula',.015*(i+1)*(state.nebulaIntensity||0))):null;
 const skyColor=(direction,sideAngle)=>{
  const raw=rotateSky(direction,sideAngle),star=count&&starAt(stars,raw,count);
  if(star)return starColors[star[3]];
  if(haze){
   const falloff=(dot(direction,[.21,.38,.9])-.7)/.3;
   if(falloff>0)return haze[Math.min(11,Math.floor(falloff*falloff*12))];
  }
  return background;
 };
 for(let y=top;y<bottom;y+=cell){
  const rowHeight=Math.min(cell,bottom-y),dy=(h*.5-y-rowHeight*.5)/pixels;
  let last=null,lastPeer=false,start=left;
  const flush=x=>{
   if(!last||start>=x)return;
   if(lastPeer)transmitted.push([last,start,y,x-start,rowHeight]);
   else{ctx.fillStyle=last;ctx.fillRect(start,y,x-start,rowHeight);}
  };
  for(let x=left;x<right;x+=cell){
   const dx=(x+.5*Math.min(cell,right-x)-w*.5)/pixels;
   const ray=unit(frame.forward.map((v,i)=>v+dx*frame.right[i]+dy*frame.up[i]));
   let shade=null,peer=false;
   const toward=-dot(origin,ray);
   if(distance<=limit||(toward>0&&length(origin.map((v,i)=>v+toward*ray[i]))<limit)){
    const bent=gateRay(origin,ray,radius,view.axis,view.exitAxis);
    peer=bent.peer;
    // Leave the ordinary sky untouched wherever the mapped ray occupies
    // the same pixel. This also retains distant minor moons and stations.
    if(peer||distance<=radius||length(bent.direction.map((v,i)=>v-ray[i]))>.45/pixels){
     shade=(peer?farSurface:nearSurface)(bent.direction);
     if(!shade){
      shade=skyColor(bent.direction,peer?view.exitSky:view.exitSky-view.skyRotation);
     }
    }
   }
   if(shade!==last||lastPeer!==peer){flush(x);start=x;last=shade;lastPeer=peer;}
  }
  flush(right);yield;
 }
}
function* paintGateThroat(ctx,runs){
 for(let j=0;j<runs.length;j++){
  const [color,x,y,w,h]=runs[j];ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  if(j%96===95)yield;
 }
}

export {gateSkyStages,paintGateThroat};
