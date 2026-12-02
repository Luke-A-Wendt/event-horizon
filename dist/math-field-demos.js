// The field notebooks use time in seconds and all distances in the units named on the plot.
const ice='#9de6f5', gold='#ffca7b', lilac='#d6b7ff', ink='#e1edf6', muted='#9babbe', grid='#27394b';
const tau=2*Math.PI;
const width=440, height=218;
function stroke(c,points,color,lineWidth=1.3){
 if(!points.length)return;
 c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 c.strokeStyle=color;c.lineWidth=lineWidth;c.stroke();
}
function samples(count,point){return Array.from({length:count+1},(_,i)=>point(i/count));}
function line(c,x,y,X,Y,color=grid,weight=1){stroke(c,[[x,y],[X,Y]],color,weight);}
function dot(c,x,y,r,color,fill=true){
 c.beginPath();c.arc(x,y,r,0,tau);if(fill){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.lineWidth=1.2;c.stroke();}
}
function label(c,text,x,y,color=muted,align='left',size=12){
 c.fillStyle=color;c.font=size+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y);
}
function arrow(c,x,y,X,Y,color){
 line(c,x,y,X,Y,color,1.7);const a=Math.atan2(Y-y,X-x);
 stroke(c,[[X-5*Math.cos(a-.5),Y-5*Math.sin(a-.5)],[X,Y],[X-5*Math.cos(a+.5),Y-5*Math.sin(a+.5)]],color,1.7);
}
function render(paint){
 return (c,w,h,time,params={})=>{
  c.save();c.fillStyle='#080f18';c.fillRect(0,0,w,h);
  const scale=Math.min(w/width,h/height);
  c.translate((w-width*scale)/2,(h-height*scale)/2);c.scale(scale,scale);
  c.lineJoin='round';c.lineCap='round';
  try{paint(c,time,params);}finally{c.restore();}
 };
}
const control=(key,label,min,max,step,value)=>({key,label,min,max,step,value});
function warp(id,title,description,model,duration,paint,controls=[]){
 return {id:'warp-notes-'+id,sectionId:'warp-guide-'+id,notebook:'warp',title,subtitle:title,description,model,duration,draw:render(paint),controls};
}
function bridge(id,title,description,model,duration,paint,controls=[]){
 return {id:'bridge-notes-'+id,sectionId:'math-section-'+id,notebook:'bridge',title,subtitle:title,description,model,duration,draw:render(paint),controls};
}
function shape(r,k=4){return (Math.tanh(k*(r+1))-Math.tanh(k*(r-1)))/(2*Math.tanh(k));}
function derivative(r,k=4){return k*(Math.tanh(k*(r-1))**2-Math.tanh(k*(r+1))**2)/(2*Math.tanh(k));}
function axial(c,t,p){
 const beta=p.beta??1.6;
 const vel=x=>1-beta*(1-shape(Math.abs(x)));
 const X=x=>220+51*x, Y=s=>174-18*s;
 label(c,'Forward light pulses in the ship frame',18,17,ink);
 c.save();c.beginPath();c.rect(18,32,404,143);c.clip();
 for(let x=-4;x<=4;x++)line(c,X(x),33,X(x),174,grid);
 for(let j=0;j<=8;j+=2)line(c,18,Y(j),422,Y(j),grid);
 if(beta>1){
  let lo=0,hi=4;for(let i=0;i<26;i++){const mid=(lo+hi)/2;if(vel(mid)>0)lo=mid;else hi=mid;}
  for(const x of [-hi,hi]){c.setLineDash([3,4]);line(c,X(x),32,X(x),174,gold);c.setLineDash([]);}
 }
 for(const initial of [-3,-1.8,-1.1,-.4,.3,1.15,1.8,3]){
  let x=initial;const path=[[X(x),Y(0)]];const n=140,dt=t/n;
  for(let i=1;i<=n;i++){x+=dt*vel(x+.5*dt*vel(x));path.push([X(x),Y(i*dt)]);}
  stroke(c,path,ice,1.3);dot(c,X(x),Y(t),2.3,ice);
 }c.restore();
 label(c,'↑ time',22,191);label(c,'Ship at ξ = 0',220,191,ink,'center');label(c,beta>1?'Dashed: stationary light':'No stationary light',419,207,gold,'right');
}
function energy(c,t,p){
 const k=p.sharpness??4, cx=200,cy=108,r=61;
 // At fixed radius the negative energy density has angular weight sin²θ.
 for(let j=0;j<16;j++)for(let i=0;i<80;i++){
  const a=tau*i/80,rr=.48+j*.072;
  const weight=(derivative(rr,k)*Math.sin(a)/3.6)**2;
  if(weight<.002)continue;
  const alpha=Math.min(.95,1.8*weight);
  dot(c,cx+r*rr*Math.cos(a),cy-r*rr*Math.sin(a),2.7,'rgba(215,162,252,'+alpha+')');
 }
 line(c,51,cy,348,cy,grid);arrow(c,331,cy,364,cy,ice);
 const angle=tau*t/14;const x=cx+r*Math.cos(angle),y=cy-r*Math.sin(angle);
 line(c,cx,cy,x,y,'#637886');dot(c,x,y,4,gold);
 label(c,'Meridional slice · travel axis →',18,18,ink);
 label(c,'Equator',cx+8,39,lilac);label(c,'Axis',369,cy,ice);label(c,'Energy / |equatorial energy|',18,194);
 label(c,(-(Math.sin(angle)**2)).toFixed(2),417,194,gold,'right');
}
function heading(c,t,p){
 const curvature=p.curvature??.49;const L=3.8;
 const X=s=>111+46*Math.sin(curvature*s)/curvature,Y=s=>162-46*(1-Math.cos(curvature*s))/curvature;
 c.save();c.beginPath();c.rect(10,30,420,137);c.clip();
 for(let x=29;x<430;x+=28)line(c,x,32,x,166,grid);for(let y=47;y<=166;y+=28)line(c,17,y,423,y,grid);
 const pts=samples(100,f=>[X(L*f),Y(L*f)]);
 stroke(c,pts,'#375d70',2);stroke(c,samples(68,f=>[X(L*t/12*f),Y(L*t/12*f)]),ice,2);
 const s=L*t/12,x=X(s),y=Y(s),dx=46*Math.cos(curvature*s),dy=-46*Math.sin(curvature*s),len=Math.hypot(dx,dy);
 arrow(c,x,y,x+22*dx/len,y+22*dy/len,gold);dot(c,x,y,4,ice);c.restore();
 label(c,'Planar flight · torsion = 0',18,17,ink);label(c,'Cyan path',18,194,ice);label(c,'Gold arrow follows the tangent',419,194,gold,'right');
}
// Integrate a unit-speed optical ray by a normalized midpoint step; acceleration is transverse.
function rayPath(x,y,steps,ds,deflect,stop){
 let dx=1,dy=0;const path=[[x,y]];
 for(let i=0;i<steps;i++){
  const [ax,ay]=deflect(x,y,dx,dy);let mx=dx+.5*ds*ax,my=dy+.5*ds*ay;
  const m=Math.hypot(mx,my);mx/=m;my/=m;
  const [bx,by]=deflect(x+.5*ds*mx,y+.5*ds*my,mx,my);
  x+=ds*mx;y+=ds*my;dx+=ds*bx;dy+=ds*by;const norm=Math.hypot(dx,dy);dx/=norm;dy/=norm;
  path.push([x,y]);if(stop(x,y))break;
 }
 return path;
}
function cached(fn){
 let key,paths;return value=>{if(key!==value){key=value;paths=fn(value);}return paths;};
}
const lensPaths=cached(strength=>[-1.7,-1.25,-.85,-.45,0,.45,.85,1.25,1.7].map(offset=>
 rayPath(-3.6,offset,325,.024,(x,y,dx,dy)=>{
  const r=Math.max(.001,Math.hypot(x,y));if(r>2.5)return [0,0];
  const nx=x/r,ny=y/r,parallel=nx*dx+ny*dy,A=strength*derivative(r)*(.24+.12*nx);
  return [A*(nx-parallel*dx),A*(ny-parallel*dy)];
 },x=>x>3.6)));
function lens(c,t,p){
 const colStrength=p.strength??1.6,paths=lensPaths(colStrength),X=x=>220+52*x,Y=y=>105-40*y;
 label(c,'Parallel rays enter from the left',18,17,ink);
 c.save();c.beginPath();c.rect(15,32,410,145);c.clip();
 c.beginPath();c.ellipse(220,105,52,40,0,0,tau);c.strokeStyle='#355568';c.stroke();
 for(const path of paths){
  const pts=path.map(([x,y])=>[X(x),Y(y)]);stroke(c,pts,'#526e80',1);
  const j=Math.min(path.length-1,Math.floor((t/10)*300));stroke(c,pts.slice(Math.max(0,j-17),j+1),ice,2);dot(c,...pts[j],2.5,ice);
 }c.restore();label(c,'Midpoint integration · compact optical deflection',18,197);
}
const ellisRay=cached(impact=>{
 let y=impact;
 for(let j=0;j<12;j++)y=impact/(1+.25/(16+y*y)); // impact = nρ sinψ = n y on the horizontal launch line
 return rayPath(-4,y,3400,.004,(x,y,dx,dy)=>{
  const rr=x*x+y*y,den=rr*(rr+.25),gx=-.5*x/den,gy=-.5*y/den;
  const parallel=gx*dx+gy*dy;return [gx-parallel*dx,gy-parallel*dy];
 },(x,y)=>Math.hypot(x,y)<.055||Math.hypot(x,y)>4.9);
});
function ellisOptics(c,t,p){
 const impact=p.impact??1.07,path=ellisRay(impact);
 const X=x=>221+46*x,Y=y=>117-46*y;
 label(c,'Ellis light ray · isotropic chart',18,18,ink);
 c.save();c.beginPath();c.rect(16,38,408,137);c.clip();
 line(c,18,117,422,117,grid);line(c,221,38,221,175,grid);dot(c,221,117,23,gold,false);
 const full=path.map(([x,y])=>[X(x),Y(y)]);stroke(c,full,'#375367');
 const j=Math.floor((path.length-1)*t/12);
 stroke(c,full.slice(0,j+1),ice,1.8);dot(c,...full[j],3.5,ice);c.restore();
 const result=impact<1?'Crossing ray':impact>1?'Scattering ray':'Critical ray';
 label(c,'Gold circle: throat at ρ = b/2',18,190,gold);label(c,result,416,206,ice,'right');
}
function localDistance(t){
 const u=(t<=10?t:20-t)/10;
 const fromStart=84*(u-Math.sin(Math.PI*u)/Math.PI);
 return t<=10?fromStart-84:84-fromStart;
}
function gate(c,t){
 const d=localDistance(t),entry=t<=10;
 label(c,'Two local station charts',18,18,ink);
 for(const [x,color,text] of [[171,ice,'Entry'],[269,lilac,'Exit']]){
  label(c,text+' gate',x,47,color,'center');
  for(const radius of [22,31]){
   const poly=samples(5,f=>[x+radius*.46*Math.cos(tau*f-Math.PI/2),109+radius*Math.sin(tau*f-Math.PI/2)]);
   stroke(c,poly,color,1.4);
  }
 }
 line(c,36,109,171,109,'#476474');line(c,269,109,404,109,'#605775');
 c.setLineDash([3,5]);line(c,189,109,251,109,grid);c.setLineDash([]);
 const x=(entry?171:269)+1.52*d;
 dot(c,x,109,5,gold);stroke(c,[[x+2,105],[x+6,109],[x+2,113]],ink);
 const u=(entry?t:20-t)/10;const speed=8.4*(1-Math.cos(Math.PI*u)),accel=84*Math.PI/100*Math.sin(Math.PI*u)*(entry?1:-1);
 label(c,entry?'Approaching the mouth':'Clearing the far gate',18,166,ink);
 label(c,'Range '+Math.abs(d).toFixed(1)+' m',18,196);label(c,'Speed '+speed.toFixed(1)+' m/s',151,196);
 label(c,'Thrust '+accel.toFixed(2)+' m/s²',421,196,gold,'right');
}
function traveler(c,t,p){
 const angle=tau*t/16,ell=6*Math.cos(angle),x=220+26*ell,peak=p.peak??.8;
 const clockRate=phase=>Math.sqrt(1-(peak*Math.sin(phase))**2);
 label(c,'Proper-distance itinerary · one round trip',18,18,ink);
 line(c,48,86,220,86,'#6a427e',3);line(c,220,86,392,86,'#667482',3);
 dot(c,220,86,9,gold,false);dot(c,x,86,4.5,ell<0?lilac:ice);
 label(c,'Sky A',48,57,lilac);label(c,'Sky B',392,57,ice,'right');label(c,'ℓ = 0',220,57,gold,'center');
 const Y=phase=>168-44*clockRate(phase);
 line(c,38,124,402,124,grid);line(c,38,168,402,168,grid);
 label(c,'1',33,124,muted,'right',10);label(c,'0',33,168,muted,'right',10);
 const pts=samples(160,f=>[38+364*f,Y(tau*f)]);
 stroke(c,pts,'#476071');stroke(c,pts.slice(0,Math.floor(t/16*160)+1),ice,1.7);
 dot(c,38+364*t/16,Y(angle),3,ice);
 label(c,'Clock rate dτ/dt = '+clockRate(angle).toFixed(3),18,195,ink);
 label(c,'Model time '+(angle/.12).toFixed(1)+' s',421,195,muted,'right');
}
const wallControl=control('sharpness','Wall sharpness σR',1,7,.25,4);
export const FIELD_DEMOS=[
 warp('light','Follow light in the ship frame','Forward pulses follow dξ/dt = c − vₛ(1 − f). In units c = R = 1, vary vₛ across light speed and watch the stationary light surfaces appear.','Axial null curves',8,axial,[control('beta','Bubble speed vₛ/c',.3,2.5,.05,1.6)]),
 warp('energy','Measure the energy around the wall','The violet shading gives the magnitude of the negative Eulerian energy density in a meridional slice. A probe circles the wall at r = R. At fixed radius the density varies as −sin²θ and vanishes on the travel axis.','Alcubierre stress-energy',14,energy,[wallControl]),
 warp('flight','Follow the tangent through a turn','At zero torsion and constant curvature κ, a unit-speed trajectory sweeps a circular arc with heading angle κs. The arrow shows its instantaneous tangent.','Prescribed flight kinematics',12,heading,[control('curvature','Curvature κ (inverse length)',.12,.7,.01,.49)]),
 warp('implementation','Trace rays through the display lens','A bundle of parallel rays samples the transverse acceleration used for the warp display. Adjust lens strength to change the ray paths. The central ray stays on the axis.','Illustrative compact lens',10,lens,[control('strength','Lens strength',0,3,.1,1.6)]),
 bridge('wh-03','Trace a ray past the Ellis throat','The ray follows the gradient of ln F in isotropic coordinates. An impact parameter below the throat radius b carries the ray into the second exterior; above b it returns to the first. The cursor advances in Euclidean ray arclength.','Ellis optical ray',12,ellisOptics,[control('impact','Impact parameter / b',.75,1.3,.01,1.07)]),
 bridge('wh-janus','Fly Janus between two local charts','The pod begins at rest 84 m from the entry mouth. A sinusoidal acceleration carries it through at ten seconds, then reverses to brake it across the next 84 m. Peak thrust is 2.64 m/s². The space between charts marks the change of station.','Illustrative gate itinerary',20,gate),
 bridge('wh-04','Read the traveler’s clock during a crossing','The dot shows position; the curve below gives the traveler’s clock rate relative to a stationary clock. Look for the lowest rate when the traveler crosses the throat. The slider changes b at fixed frequency to set peak speed. One round trip spans 52.4 model seconds.','Timelike path in the Ellis model',16,traveler,[control('peak','Peak speed / c',.1,.95,.05,.8)])
];
