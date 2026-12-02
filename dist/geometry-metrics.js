// Analytic radial and null solutions. Each drawing uses normalized physical
// coordinates, then maps them into a responsive, clipped diagram.
const ink='#dcebf7', faint='#92acc2', grid='#223447', gold='#f8bb75', blue='#7bd9f2', violet='#b29ce6';
const tau=2*Math.PI;
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function setting(values,key,base,lo,hi){const n=Number(values?.[key]??base);return Number.isFinite(n)?clamp(n,lo,hi):base;}
function cycle(t,seconds){return clamp(t/seconds,0,1);}
function text(c,s,x,y,color=ink,size=12,align='left'){
 c.fillStyle=color;c.font=size+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
}
function line(c,x1,y1,x2,y2,color,width=1,dash=[]){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
function background(c,w,h){
 const a=c.createLinearGradient(0,0,w,h);a.addColorStop(0,'#0a1828');a.addColorStop(.64,'#07101e');a.addColorStop(1,'#101b2b');c.fillStyle=a;c.fillRect(0,0,w,h);
}
function clip(c,x,y,w,h,draw){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();draw();c.restore();}
function box(x,y,w,h,x0,x1,y0,y1){
 return {x,y,w,h,X:v=>x+(v-x0)*w/(x1-x0),Y:v=>y+h-(v-y0)*h/(y1-y0)};
}
function ticks(c,p,n=4){
 for(let i=0;i<=n;i++){const u=i/n;line(c,p.x+p.w*u,p.y,p.x+p.w*u,p.y+p.h,grid);line(c,p.x,p.y+p.h*u,p.x+p.w,p.y+p.h*u,grid);}
}
function path(c,p,t0,t1,point,color,width=2){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width;
 for(let i=0;i<=80;i++){const [x,y]=point(t0+(t1-t0)*i/80);if(i)c.lineTo(p.X(x),p.Y(y));else c.moveTo(p.X(x),p.Y(y));}c.stroke();
}
function plotDot(c,p,x,y,r,color){dot(c,p.X(x),p.Y(y),r,color);}
function footer(c,w,h,s1,s2){
 c.textAlign='left';c.textBaseline='middle';c.fillStyle=ink;c.font=(w<430?12:14)+'px system-ui, sans-serif';c.fillText(s1,16,h-31,Math.max(1,w-32));
 c.fillStyle=faint;c.font=(w<430?10:12)+'px system-ui, sans-serif';c.fillText(s2,16,h-11,Math.max(1,w-32));
}
function sidePanels(w,h){
 const m=16,g=24,usable=h-66;
 if(w>=550){const width=(w-2*m-g)/2;return [[m,33,width,usable-24],[m+width+g,33,width,usable-24]];}
 const height=(usable-53)/2;return [[m,28,w-2*m,height],[m,58+height,w-2*m,height]];
}
function ruler(c,p,label){text(c,label,p.x+5,p.y+p.h-11,faint,10);}
function starField(c,x,y,w,h){
 for(let i=0;i<94;i++){const a=(i*.618033989+.38)%1,b=(i*i*.173205081+i*.331+.28)%1;dot(c,x+a*w,y+b*h,i%7===0?1.15:.65,i%4===0?'#98aec9':'#536d84');}
}
function halo(c,x,y,r,stops){
 const g=c.createRadialGradient(x,y,0,x,y,r);for(const [k,v] of stops)g.addColorStop(k,v);
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
// Resolved stellar disc and arms are body-fixed. Reusing this same source on
// both sides of the string produces geometrically identical subimages.
function galaxy(c,x,y,r){
 c.save();c.translate(x,y);c.rotate(-.28);c.scale(1,.59);
 halo(c,0,0,r,[[0,'#f2d39bbf'],[.2,'#c2b8b57a'],[.55,'#91a8be41'],[1,'#65829e00']]);
 for(let arm=0;arm<3;arm++)for(let i=0;i<125;i++){
  const u=(i+.5)/125,a=tau*arm/3+u*5.4,rad=r*(.085+.85*u),a2=a+.16*Math.sin(i*1.76);
  const px=Math.cos(a2)*rad,py=Math.sin(a2)*rad;
  dot(c,px,py,Math.max(.55,r*(.025-.013*u)),i%9===0?'#f5c78fba':'#aed1eb77');
 }
 halo(c,0,0,r*.28,[[0,'#fff4cd'],[.25,'#f8cf97dd'],[1,'#ebb09c00']]);c.restore();
}

function rindler(c,w,h,time,params){
 background(c,w,h);
 const timeScale=setting(params,'acceleration',1,.5,2);
 const eta=3.35*cycle(time,20),xBeacon=.52;
 const [left,right]=sidePanels(w,h),lp=box(...left,0,3.2,-.38,2.98),rp=box(...right,0,2.2,0,3.35);
 // Same right-moving light lines: x-ct=k in Minkowski and rho/L=k exp(eta)
 // in Rindler coordinates. Only positive k lies in the rocket's right wedge.
 const emissions=[-.25,0,.27,.47,.65],ct=Math.sinh(eta),x=Math.cosh(eta);
 text(c,'INERTIAL  ·  ct/L ↑',lp.x,lp.y-13,ink,11);text(c,'ACCELERATED  ·  cτ/L ↑',rp.x,rp.y-13,ink,11);
 for(const p of [lp,rp])ticks(c,p);
 clip(c,...left,()=>{
  line(c,lp.X(0),lp.Y(0),lp.X(3.2),lp.Y(3.2),violet,1.5,[5,4]);
  line(c,lp.X(xBeacon),lp.Y(-.38),lp.X(xBeacon),lp.Y(2.98),faint,1);
  path(c,lp,0,1.88,e=>[Math.cosh(e),Math.sinh(e)],blue,2.5);
  for(const te of emissions){const k=xBeacon-te;
   if(ct<te)continue;
   path(c,lp,te,Math.min(ct,3.1),t=>[k+t,t],k>0?gold:'#df879b',1.3);plotDot(c,lp,k+ct,ct,2.8,k>0?gold:'#df879b');
  }
  plotDot(c,lp,x,ct,4.3,blue);ruler(c,lp,'x / L →');
 });
 clip(c,...right,()=>{
  line(c,rp.X(1),rp.Y(0),rp.X(1),rp.Y(3.35),blue,2.5);
  line(c,rp.X(.007),rp.Y(0),rp.X(.007),rp.Y(3.35),violet,2,[4,4]);
  path(c,rp,0,eta,e=>[xBeacon/Math.cosh(e),e],faint,1);
  for(const te of emissions){const k=xBeacon-te;if(k<=0)continue;
   const start=Math.max(0,Math.atanh(te/xBeacon));if(eta<start)continue;
   path(c,rp,start,eta,e=>[k*Math.exp(e),e],gold,1.4);plotDot(c,rp,k*Math.exp(eta),eta,2.8,gold);
  }
  plotDot(c,rp,1,eta,4.3,blue);ruler(c,rp,'ρ / L →');
 });
 const received=emissions.filter(te=>xBeacon>te&&-Math.log(xBeacon-te)<=eta).length;
 footer(c,w,h,'Rocket clock '+(eta/timeScale).toFixed(2)+' s    ·    Pulses received '+received+' / 5',
 'Cyan rocket  ·  Gold pulses  ·  Violet horizon  ·  L = c²/a');
}

function cosmicString(c,w,h,time,params){
 background(c,w,h);
 const tension=setting(params,'tension',1,.1,2.2)*1e-7;
 const splitArcsec=8*Math.PI*tension*.5*(180/Math.PI)*3600;
 const cy=h*.46,r=Math.max(1,Math.min(w*.18,h*.27)),cx=w*.5;
 const shift=r*.56*(tension/1e-7); // Half the image separation in pixels.
 const sx=cx+Math.sin(tau*cycle(time,22))*(r+shift)*1.22;
 const top=24,bottom=h-62;
 clip(c,0,top,w,bottom-top,()=>{
  starField(c,0,top,w,bottom-top);
  clip(c,0,top,sx,bottom-top,()=>galaxy(c,cx-shift,cy,r));
  clip(c,sx,top,w-sx,bottom-top,()=>galaxy(c,cx+shift,cy,r));
  line(c,sx,top,sx,bottom,violet,1,[5,5]);
 });
 text(c,'SKY PLANE',16,16,faint,11);
 // Show the scale of the separation for any source point with two images.
 const unit=shift*2/splitArcsec,bar=Math.min(.25,Math.max(.02,(w*.2)/unit)),len=unit*bar;
 line(c,18,bottom-4,18+len,bottom-4,faint);
 text(c,bar.toFixed(2)+'″',18,bottom-14,ink,10);
 footer(c,w,h,'Image splitting '+splitArcsec.toFixed(3)+'″    ·    Dₗₛ / Dₛ = ½',
 'Dashed line marks the string. Both images preserve surface brightness.');
}

function flrw(c,w,h,time,params){
 background(c,w,h);
 const z=setting(params,'redshift',1,.1,3),aEnd=1+z,tEnd=aEnd**1.5;
 const t=1+(tEnd-1)*cycle(time,18),a=t**(2/3),chiEnd=3*(Math.sqrt(aEnd)-1);
 const chi=3*(Math.cbrt(t)-1); // c=t_emit=a_emit=1, ∫dt/a(t).
 const x0=28,scale=(w-56)/(aEnd*chiEnd),gal=x0+scale*a*chiEnd;
 const photon=x0+scale*a*chi,y=h*.42,step=a*chiEnd/8*scale;
 starField(c,0,16,w,h*.49);
 for(let i=0;i<8;i++){const px=x0+step*i;line(c,px,y+16,px,y+23,grid);}
 line(c,x0,y,gal,y,grid,1);line(c,x0,y,photon,y,gold,1.6);
 galaxy(c,x0,y,Math.min(16,w*.036));galaxy(c,gal,y,Math.min(18,w*.045));
 dot(c,photon,y,3.8,gold);text(c,'Emitter',x0,y-30,blue,11);
 text(c,'Receiver',gal,y-16,blue,11,gal>w-65?'right':'center');
 text(c,'Proper distance',16,17,faint,11);
 // Equal length rulers, fixed in proper units, in each galaxy's local frame.
 const rulerLength=scale*chiEnd*.085;for(const x of [x0,gal-rulerLength]){line(c,x,y+32,x+rulerLength,y+32,blue,1.6);line(c,x,y+28,x,y+35,blue);line(c,x+rulerLength,y+28,x+rulerLength,y+35,blue);}
 const row=h*.69;const pitch=Math.max(9,w*.032)*a;
 text(c,'Wavelength at the passing comoving observer',16,row-20,faint,11);
 c.strokeStyle=gold;c.lineWidth=1.6;c.beginPath();
 for(let i=0;i<w-32;i++){const v=row+7*Math.sin(tau*i/pitch);if(i)c.lineTo(16+i,v);else c.moveTo(16+i,v);}c.stroke();
 footer(c,w,h,'a / aₑ '+a.toFixed(2)+'    ·    λ '+Math.round(450*a)+' nm    ·    z '+(a-1).toFixed(2),
 'Matter-dominated flat universe. Blue rulers retain their proper length.');
}
function deSitter(c,w,h,time,params){
 background(c,w,h);
 const selected=setting(params,'radius',.78,.2,1.6),t=2.25*cycle(time,20);
 const q=box(23,35,w-46,h-108,0,2.2,0,2.25);ticks(c,q);
 text(c,'Proper distance D / (c/H) →',q.x,17,ink,11);text(c,'cosmic time Ht ↑',q.x+3,q.y+10,faint,10);
 clip(c,q.x,q.y,q.w,q.h,()=>{
  line(c,q.X(1),q.Y(0),q.X(1),q.Y(2.25),violet,2,[5,4]);
  line(c,q.X(.003),q.Y(0),q.X(.003),q.Y(2.25),faint,2);
  for(const [d,color] of [[.54,blue],[1.32,'#e28ea3'],[selected,gold]]){
   const arrival=d<1?-Math.log1p(-d):Infinity,end=Math.min(t,arrival);
   path(c,q,0,end,k=>[1+(d-1)*Math.exp(k),k],color,2.3);
   plotDot(c,q,d,0,3,color);plotDot(c,q,1+(d-1)*Math.exp(end),end,4,color);
  }
  text(c,'Observer',q.X(.025),q.Y(.10),faint,10);text(c,'Horizon',q.X(1)+5,q.Y(.1),violet,10);
 });
 const arrival=selected<1?-Math.log1p(-selected):Infinity;
 footer(c,w,h,'Gold pulse emitted at '+selected.toFixed(2)+' c/H',Number.isFinite(arrival)?'Arrival at Ht = '+arrival.toFixed(2)+'    ·    Clock Ht = '+t.toFixed(2):'This pulse never reaches the observer.');
}

function charged(c,w,h,time,params){
 background(c,w,h);
 const q=setting(params,'charge',.76,0,1),d=Math.sqrt(1-q*q),outer=1+d,inner=1-d;
 const [left,right]=sidePanels(w,h),cx=left[0]+left[2]/2,cy=left[1]+left[3]/2;
 const unit=Math.max(1,Math.min(left[2],left[3])*.225),rad=outer*unit;
 text(c,'HORIZONS  ·  radial section',left[0],left[1]-12,ink,11);
 clip(c,...left,()=>{
  starField(c,...left);
  halo(c,cx,cy,rad*1.24,[[0,'#5aa8c700'],[.74,'#5aa8c700'],[.80,'#57a6bc36'],[1,'#34607000']]);
  dot(c,cx,cy,rad,'#10283b');if(inner>0)dot(c,cx,cy,inner*unit,'#211d34');
  for(const [r,color] of [[outer,blue],[inner,violet]]){
   if(r===0)continue;c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(cx,cy,r*unit,0,tau);c.stroke();
  }
  dot(c,cx,cy,2,gold);line(c,cx,cy,cx+rad,cy,'#a5d9ed99',1,[2,4]);
 });
 const p=box(...right,0,3.2,-1,1.14);ticks(c,p);
 text(c,'METRIC FUNCTION  ·  f(r)',p.x,p.y-12,ink,11);
 clip(c,...right,()=>{
  line(c,p.X(0),p.Y(0),p.X(3.2),p.Y(0),faint);
  path(c,p,.015,3.2,r=>[r,1-2/r+q*q/(r*r)],gold);
  for(const [r,color] of [[outer,blue],[inner,violet]])if(r>0){line(c,p.X(r),p.y,p.X(r),p.y+p.h,color,1,[2,5]);plotDot(c,p,r,0,3,color);}
  ruler(c,p,'r / M →');
 });
 footer(c,w,h,'Outer '+outer.toFixed(3)+' M    ·    '+(inner===0?'No inner horizon':'Inner '+inner.toFixed(3)+' M'),
 'Idealized charged vacuum interior  ·  G = c = 1');
}
export const METRIC_STUDIES=[
 {id:'rindler-horizon',sources:['https://www.phy.olemiss.edu/~luca/Topics/st_types/rindler.html'],title:'Rindler horizon under constant acceleration',subtitle:'One rocket, two coordinate systems',description:'The same five light pulses appear in inertial and accelerating coordinates. A pulse emitted behind the future horizon misses the rocket. The late-time rocket leaves the inertial diagram but stays at a fixed Rindler position.',model:'Exact metric',duration:20,controls:[{key:'acceleration',label:'Acceleration (c/s)',min:.5,max:2,step:.1,value:1}],draw:rindler},
 {id:'cosmic-string-lensing',sources:['https://adsabs.harvard.edu/pdf/1985ApJ...288..422G'],title:'Cosmic-string double imaging',subtitle:'A straight string crosses a resolved galaxy',description:'A thin, straight string perpendicular to the line of sight removes a wedge of space. Its lens equation gives two undistorted images wherever the source overlaps the double-image strip. The dashed string position is a guide.',model:'Thin-string lens',duration:22,controls:[{key:'tension',label:'Tension Gμ/c² (×10⁻⁷)',min:.1,max:2.2,step:.1,value:1}],draw:cosmicString},
 {id:'flrw-expansion',sources:['https://www.astro.ucla.edu/~wright/cosmoall.htm'],title:'Expansion in an FLRW universe',subtitle:'A photon between comoving galaxies',description:'In a flat, matter-dominated universe the scale factor grows as cosmic time to the two-thirds power. Follow a null ray from a galaxy emitting 450 nm light. The local ruler retains its proper length while the photon wavelength grows with the scale factor.',model:'Exact metric',duration:18,controls:[{key:'redshift',label:'Arrival redshift',min:.1,max:3,step:.1,value:1}],draw:flrw},
 {id:'de-sitter-horizon',sources:['https://arxiv.org/abs/hep-th/0110007'],title:'Cosmological horizon in de Sitter spacetime',subtitle:'Which inward light pulses can arrive?',description:'At constant expansion rate H, simultaneous inward pulses start on either side of the event horizon c/H. Their proper distances obey dD/dt = HD − c. Vary the gold source to put it inside, on, or beyond the horizon.',model:'Exact metric',duration:20,controls:[{key:'radius',label:'Gold source distance (c/H)',min:.2,max:1.6,step:.02,value:.78}],draw:deSitter},
 {id:'charged-black-hole',visual:'diagram',sources:['https://www.damtp.cam.ac.uk/user/tong/gr/grhtml/S6.html'],title:'Charged black hole — Reissner–Nordström geometry',subtitle:'The inner and outer horizons',description:'Change charge at fixed mass. The metric function crosses zero at each horizon and touches zero in the extremal case. The central singularity and idealized vacuum interior are shown in a radial section.',model:'Exact metric',duration:16,controls:[{key:'charge',label:'Charge magnitude |Q| / M',min:0,max:1,step:.01,value:.76}],draw:charged}
];
