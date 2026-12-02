import { GW150914_START, GW150914_H1 } from './geometry-wave-data.js';

const TAU=2*Math.PI;
const cyan='#81e9f3', amber='#f7c17b', muted='#93acbb';
const duration=16;
const endIndex=GW150914_H1.length-1;
const sampleRate=4096;
const peakIndex=GW150914_H1.reduce((max,v,i)=>Math.abs(v)>Math.abs(GW150914_H1[max])?i:max,0);
const upcrossings=[];
for(let i=1;i<GW150914_H1.length;i++){
 if(GW150914_H1[i-1]<=0&&GW150914_H1[i]>0){
  upcrossings.push(i-1-GW150914_H1[i-1]/(GW150914_H1[i]-GW150914_H1[i-1]));
 }
}

function clamp(n,a,b){return Math.min(b,Math.max(a,n));}
function remap(t,a,b){return clamp((t-a)/(b-a),0,1);}
function sampleNR(p){
 const sample=clamp(p,0,1)*endIndex, i=Math.floor(sample), f=sample-i;
 return (GW150914_H1[i]*(1-f)+GW150914_H1[Math.min(i+1,endIndex)]*f)*.001;
}
function physicalTime(kind,p){
 if(kind==='merger')return (GW150914_START+p*endIndex/sampleRate)*1000;
 return p*(kind==='memory'?150:1000/15);
}
// Components in 10^-21. Memory includes an oscillatory burst plus a
// lasting step. Its scale and time dependence illustrate a wave with memory.
export function studyStrain(kind,p){
 if(kind==='merger')return [sampleNR(p),0];
 if(kind==='memory'){
  const u=remap(p,.25,.69),step=u*u*(3-2*u);
  const envelope=Math.sin(Math.PI*u)**2;
  return [.67*step+.64*envelope*Math.sin(TAU*3*u),0];
 }
 const phase=TAU*4*p;
 return [kind==='cross'?0:Math.cos(phase),kind==='circular'?Math.sin(phase):kind==='cross'?Math.cos(phase):0];
}
// Normal incidence, long wavelength and equal 4 km arms.
// (delta L1 - delta L2)/L = h+ cos(2a) + hx sin(2a).
export function detectorResponse(components,angle){
 return components[0]*Math.cos(2*angle)+components[1]*Math.sin(2*angle);
}
function text(c,s,x,y,size=12,color=muted,align='left'){
 c.font=size+'px system-ui, sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
}
function line(c,x,y,x2,y2,color,width=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function ellipse(c,x,y,rx,ry,color,width=1,fill=false){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);
 if(fill){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.lineWidth=width;c.stroke();}
}
function ring(c,x,y,r,components,angle,gain){
 const [hp,hx]=components,scale=gain*.05;
 function transform(a,rr){
  const xx=Math.cos(a)*rr,yy=Math.sin(a)*rr;
  return [x+xx*(1+hp*scale)+yy*hx*scale,y-yy*(1-hp*scale)-xx*hx*scale];
 }
 // The small reference dots stay at their original proper separations.
 c.setLineDash([2,5]);ellipse(c,x,y,r,r,'#586b7b');c.setLineDash([]);
 for(let i=0;i<60;i++){
  const a=i*TAU/60,rr=r*1.26;
  line(c,x+Math.cos(a)*rr,y-Math.sin(a)*rr,x+Math.cos(a)*(rr+(i%5===0?5:2)),y-Math.sin(a)*(rr+(i%5===0?5:2)),'#304754');
 }
 for(let i=0;i<48;i++){
  const a=i*TAU/48;
  const p=transform(a,r),q=transform((i+1)*TAU/48,r);
  line(c,...p,...q,'rgba(96,211,222,.26)');
  if(i%2===0){
   ellipse(c,...p,5,5,'rgba(98,219,235,.11)',1,true);
   ellipse(c,...p,2.3,2.3,cyan,1,true);
  }
 }
 for(let arm=0;arm<2;arm++){
  const a=angle+arm*Math.PI*.5,armColor=arm?amber:cyan;
  const [xx,yy]=transform(a,r);
  line(c,x,y,xx,yy,armColor,2);
  const nx=-Math.sin(a)*4,ny=-Math.cos(a)*4;
  line(c,xx-nx,yy-ny,xx+nx,yy+ny,armColor,3);
  text(c,arm?'B':'A',x+(xx-x)*.64+nx*2.4,y+(yy-y)*.64+ny*2.4,11,armColor,'center');
 }
 ellipse(c,x,y,3,3,'#ffffff',1,true);
}
// Match the schematic orbit phase to half the NR strain phase through
// the estimated merger. Interpolated positive-going zeros give a local period.
function sourceSketch(c,x,y,r,p){
 const i=Math.min(p*endIndex,peakIndex);
 let a=upcrossings.findIndex(z=>z>i);
 if(a<1)a=i<upcrossings[0]?1:upcrossings.length-1;
 const period=upcrossings[a]-upcrossings[a-1],cycles=a-1+(i-upcrossings[a-1])/period;
 const angle=cycles*Math.PI,post=p*endIndex-peakIndex;
 const sep=r*.63*(period/(upcrossings[1]-upcrossings[0]))**(2/3);
 const objectRadius=r*.12;
 if(post<0){
  ellipse(c,x,y,sep,sep*.42,'#30444f');
  for(const sign of [-1,1]){
   const xx=x+sign*Math.cos(angle)*sep, yy=y+sign*Math.sin(angle)*sep*.42;
   ellipse(c,xx,yy,objectRadius,objectRadius,'#060a0d',1,true);
   ellipse(c,xx,yy,objectRadius,objectRadius,amber,1.6);
  }
 }else{
  const bounce=Math.sin(post*.27)*Math.exp(-post/37)*.14;
  ellipse(c,x,y,r*.22*(1+bounce),r*.22*(1-bounce),amber,2);
 }
 text(c,'Source schematic',x,y+r*.67,11,muted,'center');
}
function trace(c,left,top,width,height,sample,color){
 c.beginPath();
 // Draw the complete 4096 Hz trace even when there are more data samples
 // than screen pixels. Otherwise small canvases can lose the peak entirely.
 const count=Math.max(250,endIndex);
 for(let i=0;i<=count;i++){
  const u=i/count,x=left+u*width,y=top+height*(.5-.33*sample(u));
  if(i)c.lineTo(x,y);else c.moveTo(x,y);
 }
 c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
}
function scientific(v){return (Math.abs(v)<.0005?'0.000':v.toFixed(3)).replace('-','−');}

function drawWave(kind,c,w,h,t,params={}){
 if(w<1||h<1)return;
 c.save();
 const p=clamp(t/duration,0,1), compact=w<560;
 const angle=Number(params.angle??0)*Math.PI/180,gain=Number(params.gain??4);
 const incident=studyStrain(kind,p);
 const response=detectorResponse(incident,angle);
 const pad=Math.max(13,Math.min(40,w*.052)),plotHeight=clamp(h*.19,38,114);
 const plotY=h-plotHeight-30,diagramHeight=Math.max(85,plotY-82);
 const r=Math.min(diagramHeight*.37,w*(kind==='merger'?.21:.28),145);
 const cx=kind==='merger'?w*.63:w*.5,cy=56+diagramHeight*.53;
 const bg=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.76);
 bg.addColorStop(0,'#10232d');bg.addColorStop(.48,'#08141d');bg.addColorStop(1,'#040910');
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 text(c,kind==='merger'?'GW150914 · Hanford template':'Free masses · two 4 km arms',pad,16,compact?11:13,'#daedf3');
 text(c,'Visual gain '+gain+' × 10²⁰',w-pad,16,compact?10:12,amber,'right');
 text(c,'A '+scientific(2*response)+' am     B '+scientific(-2*response)+' am',pad,37,compact?10:12,muted);
 if(kind==='merger')sourceSketch(c,w*.205,cy,Math.min(r*.86,w*.155),p);
 ring(c,cx,cy,Math.max(8,r),incident,angle,gain);
 let label=kind==='merger'?'H1 strain':kind==='circular'?'Incident  +  /  ×':kind==='cross'?'Incident  ×':'Incident  +';
 text(c,label+'   [10⁻²¹]',pad,plotY-13,11,cyan);
 const elapsed=physicalTime(kind,p);
 text(c,elapsed.toFixed(1)+' ms',w-pad,plotY-13,11,'#d4e7ec','right');
 const width=w-pad*2;
 c.fillStyle='#061017';c.fillRect(pad,plotY,width,plotHeight);
 for(let i=0;i<=8;i++)line(c,pad+width*i/8,plotY,pad+width*i/8,plotY+plotHeight,'#1c303b');
 for(let i=0;i<=4;i++)line(c,pad,plotY+plotHeight*i/4,pad+width,plotY+plotHeight*i/4,i===2?'#42555e':'#172a36');
 trace(c,pad,plotY,width,plotHeight,u=>studyStrain(kind,u)[kind==='cross'?1:0],cyan);
 if(kind==='circular')trace(c,pad,plotY,width,plotHeight,u=>studyStrain(kind,u)[1],amber);
 const xx=pad+width*p;
 line(c,xx,plotY,xx,plotY+plotHeight,'#d5f5fa');
 const value=incident[kind==='cross'?1:0];
 ellipse(c,xx,plotY+plotHeight*(.5-.33*value),2.8,2.8,'#fff',1,true);
 const footer=kind==='merger'?'LIGO/Virgo · GWOSC · numerical relativity':
  kind==='memory'?'Dashed ring marks the initial separation':'A, B show arm length changes in attometers';
 text(c,footer,pad,h-14,compact?10:11,muted);
 c.restore();
}
const definitions=[
 ['gw-plus','Gravitational wave — plus polarization','The ring stretches along two fixed axes','Watch a plane wave alternately stretch and compress a ring of freely falling masses. Rotate the arms through 45° to find the detector null.','Linearized plane wave','plus'],
 ['gw-cross','Gravitational wave — cross polarization','The axes sit 45° from the plus axes','With the detector arms horizontal and vertical, cross polarization shears the ring and produces zero differential arm strain. Rotate the arms through 45° to recover the signal.','Linearized plane wave','cross'],
 ['gw-circular','Circularly polarized gravitational wave','A rotating tidal deformation','Two equal wave components differ in phase by a quarter cycle. The ellipse turns while each individual mass makes a small excursion about its original location.','Linearized plane wave','circular'],
 ['gw-merger-waveform','Black-hole merger waveform','GW150914 at the Hanford detector','A schematic source follows the chirp beside the published GW150914 numerical-relativity template projected onto Hanford. The ring illustrates this single modeled detector projection as a plus wave. The time axis is relative to the template merger epoch. LIGO/Virgo and GWOSC, DOI 10.7935/K5MW2F23.','Numerical waveform','merger'],
 ['gw-memory','Gravitational-wave memory','A pulse leaves a lasting displacement','Compare the moving masses with the dashed reference ring before and after the burst. The oscillation ends while a permanent change in arm separation remains until the experiment repeats.','Illustrative memory waveform','memory']
];
const tensorReference={sourceUrl:'https://ligo.org/science-summaries/GW170814/',sourceTitle:'LIGO · Testing tensor polarizations with GW170814'};
const mergerReference={sourceUrl:'https://ligo.org/science-summaries/gw150914/',sourceTitle:'LIGO · The observation and waveform of GW150914'};
const memoryReference={sourceUrl:'https://arxiv.org/abs/1003.3486',sourceTitle:'Marc Favata · Gravitational-wave memory'};
export const WAVE_STUDIES=definitions.map(([id,title,subtitle,description,model,kind])=>({
 id,title,subtitle,description,model,duration,
 ...(kind==='merger'?mergerReference:kind==='memory'?memoryReference:tensorReference),
 controls:[{key:'angle',label:'Arm angle (°)',min:0,max:90,step:1,value:0},{key:'gain',label:'Visual gain (×10²⁰)',min:1,max:6,step:.5,value:4}],
 draw:(ctx,w,h,t,params)=>drawWave(kind,ctx,w,h,t,params)
}));
