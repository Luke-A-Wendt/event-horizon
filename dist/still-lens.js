// Two faint internal reflections of visible highlights, resolved in linear RGB
// across the assembled still. A defocused reflection carries the entrance
// pupil's shape. Filtering the source field also works for extended emitters.
const reflections=[
 {scale:-.54,gain:.013,pupil:.075,transmission:[.90,.96,1]},
 {scale:.27,gain:.008,pupil:.12,transmission:[1,.88,.83]}
];

function brightness(r,g,b){
 return (.65*(.2126*r+.7152*g+.0722*b)+.35*Math.max(r,g,b))/65535;
}

async function addStillReflections(base,broad,width,height,check=()=>{}){
 let last=Date.now();
 async function checkpoint(){
  check();
  if(Date.now()-last>=12){await new Promise(done=>setTimeout(done,0));check();last=Date.now();}
 }

 // Bin into square detector samples. Adding a rim around this field lets an
 // off-axis source produce a complete soft ghost even at the edge of the image.
 const bin=Math.max(1,Math.ceil(Math.max(width,height)/240));
 const sw=Math.ceil(width/bin),sh=Math.ceil(height/bin);
 const sums=new Float32Array(3*sw*sh),counts=new Uint16Array(sw*sh);
 let min=Infinity,max=0,mean=0;
 for(let y=0;y<height;y++){
  const row=Math.floor(y/bin)*sw;
  for(let x=0;x<width;x++){
   const i=3*(y*width+x),cell=row+Math.floor(x/bin),j=3*cell;
   sums[j]+=base[i];sums[j+1]+=base[i+1];sums[j+2]+=base[i+2];counts[cell]++;
   const light=brightness(base[i],base[i+1],base[i+2]);
   mean+=light;min=Math.min(min,light);max=Math.max(max,light);
  }
  if(!(y%16))await checkpoint();
 }
 if(max<.15||max-min<.015)return;
 mean/=width*height;
 const threshold=Math.max(.12,mean+.05),prefix=new Float32Array(3*(sw+1)*sh);
 const selection=new Float32Array(sw*sh);
 let any=false;
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
  const cell=y*sw+x,j=3*cell,p=3*(y*(sw+1)+x),n=counts[cell];
  const r=sums[j]/n,g=sums[j+1]/n,b=sums[j+2]/n;
  const t=Math.min(1,Math.max(0,(brightness(r,g,b)-threshold)/.32));
  const weight=t*t*(3-2*t);
  selection[cell]=weight;
  any||=weight>0;
  for(let c=0;c<3;c++){
   prefix[p+3+c]=prefix[p+c]+sums[j+c]*weight/n;
  }
 }
 if(!any)return;

 for(const {scale,gain,pupil,transmission} of reflections){
  const radius=Math.max(1.5,pupil*Math.min(sw,sh)),pad=Math.ceil(radius)+1;
  const gw=sw+2*pad,gh=sh+2*pad;
  const defocus=new Float32Array(3*gw*gh);
  // Integrate a round pupil using fractional scanline endpoints. Prefix
  // integrals keep the cost linear in pupil diameter even for broad ghosts.
  let area=0;const slices=[];
  for(let dy=-Math.floor(radius);dy<=Math.floor(radius);dy++){
   const extent=Math.sqrt(radius*radius-dy*dy);
   slices.push({dy,extent});area+=2*extent;
  }
  for(let y=0;y<gh;y++){
   for(const {dy,extent} of slices){
    const sy=y-pad+dy;if(sy<0||sy>=sh)continue;
    const start=3*sy*(sw+1),row=3*y*gw;
    for(let x=0;x<gw;x++){
     const center=x-pad+.5,left=Math.max(0,center-extent),right=Math.min(sw,center+extent);
     if(right<=left)continue;
     const a=Math.floor(left),b=Math.min(sw-1,Math.floor(right));
     const fa=left-a,fb=right-b,pa=start+3*a,pb=start+3*b;
     for(let c=0;c<3;c++){
      const integral=prefix[pb+c]*(1-fb)+prefix[pb+3+c]*fb-prefix[pa+c]*(1-fa)-prefix[pa+3+c]*fa;
      defocus[row+3*x+c]+=integral/area;
     }
    }
   }
   if(!(y%8))await checkpoint();
  }
  for(let y=0;y<height;y++){
   const oy=(height*.5+(y+.5-height*.5)/scale)/bin+pad-.5,iy=Math.floor(oy),fy=oy-iy;
   const line=iy>=0&&iy+1<gh;
   for(let x=0;x<width;x++){
    const ox=(width*.5+(x+.5-width*.5)/scale)/bin+pad-.5,ix=Math.floor(ox),fx=ox-ix;
    const j=3*(y*width+x),cell=Math.floor(y/bin)*sw+Math.floor(x/bin);
    const visible=line&&ix>=0&&ix+1<gw;
    const a=3*(iy*gw+ix),b=a+3*gw;
    for(let c=0;c<3;c++){
     const reflected=visible?((1-fx)*defocus[a+c]+fx*defocus[a+3+c])*(1-fy)+
                              ((1-fx)*defocus[b+c]+fx*defocus[b+3+c])*fy:0;
     // The refocused image covers scale² times the detector area. Subtract
     // that fraction at its emitter; light spilled off-sensor stays lost.
     const loss=base[j+c]*selection[cell]*scale*scale;
     broad[j+c]+=gain*transmission[c]*(reflected-loss);
    }
   }
   if(!(y%16))await checkpoint();
  }
 }
}

export {addStillReflections};
