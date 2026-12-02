(()=>{const __modules=Object.create(null);__modules["geometry-collisions.js"]=(function(__modules){
// Equal-mass encounters. Coordinates and clock below prescribe a comparison
// trajectory. Only the angular momentum diagnostics have physical units.
const TAU=2*Math.PI;
const DURATION=20;
const CONTACT=14;
const smooth=x=>{const u=Math.min(1,Math.max(0,x));return u*u*(3-2*u);};
const signed=x=>Math.abs(x)<.0005?'0.00':(x<0?'−':'+')+Math.abs(x).toFixed(2);
const source={
 spin:'https://arxiv.org/abs/0904.2577',
 fission:'https://arxiv.org/abs/gr-qc/0205038'
};

function projected(x,y,z=0){return [x+.24*y,.58*y-.11*x-z*.81];}

function orbitPoint(t,spiral,stopsShort){
 const u=smooth(Math.max(0,Math.min(t/CONTACT,1)));
 const halfSeparation=7.5*(1-u)+(stopsShort?1.38:0)*u;
 const angle=spiral?.22+2.1*Math.PI*(.23*u+.77*u*u):0;
 return [halfSeparation*Math.cos(angle),halfSeparation*Math.sin(angle)];
}

// Barausse–Rezzolla aligned-spin fit specialized to nu=1/4 and equal masses.
function spiralRemnant(chi1,chi2){
 const a=(chi1+chi2)/2,nu=.25;
 return a+a*nu*(-.1229*a+.4537*nu-2.8904)+nu*(2*Math.sqrt(3)-3.5171*nu+2.5763*nu*nu);
}

function collisionState(study,time,params={}){
 const {spiral,opposite,pair,fission}=study;
 const magnitude=Math.min(.9,Math.max(0,Number.isFinite(Number(params.spin))?Number(params.spin):.8));
 const clock=Math.max(0,Math.min(DURATION,time)),t=fission?DURATION-clock:clock;
 const spin1=fission?-magnitude:magnitude,spin2=opposite?-spin1:spin1;
 const uncertain=pair!=='black'&&!fission;
 const [x,y]=orbitPoint(t,spiral,uncertain);
 const positions=[[-x,-y],[x,y]];
 const spinSum=(spin1+spin2)/4||0;
 // Leading Newtonian circular-orbit estimate, at initial separation 15 M.
 const orbital=spiral?(fission?-1:1)*Math.sqrt(15)/4:0;
 const remnant=uncertain?null:spiral?spiralRemnant(spin1,spin2):spinSum;
 const single=uncertain?0:smooth((t-(CONTACT-1))/1.35);
 return {t,clock,positions,spin1,spin2,spinSum,orbital,remnant,single,uncertain};
}

function stroke(ctx,points,project){
 ctx.beginPath();
 for(let i=0;i<points.length;i++){
  const p=project(points[i]);
  if(i===0)ctx.moveTo(...p);else ctx.lineTo(...p);
 }
 ctx.stroke();
}

function drawGrid(ctx,state,toPixel){
 const centers=state.positions;
 function distort(x,y){
  let depth=0;
  for(const [cx,cy] of centers){
   const q=(x-cx)**2+(y-cy)**2;
   depth+=.93/Math.sqrt(.62+q*.26);
  }
  return projected(x,y,-depth);
 }
 ctx.lineWidth=.85;
 for(let line=-13;line<=13;line++){
  ctx.strokeStyle=line===0?'rgba(96,179,206,.47)':'rgba(83,145,169,.24)';
  const rows=[],columns=[];
  for(let j=-24;j<=24;j++){
   rows.push(distort(j*.55,line));columns.push(distort(line,j*.55));
  }
  stroke(ctx,rows,toPixel);stroke(ctx,columns,toPixel);
 }
}

function drawPath(ctx,state,study,side,toPixel){
 const points=[];
 const begin=study.fission?Math.min(DURATION,state.t+3.5):Math.max(0,state.t-3.5);
 for(let k=0;k<=34;k++){
  const p=orbitPoint(begin+(state.t-begin)*k/34,study.spiral,state.uncertain);
  points.push(projected(p[0]*side,p[1]*side));
 }
 ctx.strokeStyle='rgba(130,206,236,.64)';ctx.lineWidth=1.7;
 stroke(ctx,points,toPixel);
}

function drawPulse(ctx,t,toPixel){
 // Retarded pulse envelopes move outward for the merger. The same field with
 // t reversed is ingoing during white-hole fission.
 for(let i=0;i<4;i++){
  const rad=(t-11.1-i*.65)*2.05;
  if(rad<=0||rad>15)continue;
  const opacity=.48*smooth(rad*.7)*(1-smooth((rad-5)/10));
  ctx.strokeStyle='rgba(109,190,229,'+opacity+')';
  ctx.lineWidth=1.3;
  const points=[];
  for(let k=0;k<=88;k++){
   const a=TAU*k/88;
   points.push(projected(rad*Math.cos(a),rad*Math.sin(a),.10*Math.cos(2*a)));
  }
  stroke(ctx,points,toPixel);
 }
}

function glyph(ctx,center,radius,white,spin,t,axial,weight,scale){
 if(weight<.005)return;
 ctx.save();ctx.globalAlpha*=weight;
 const [x,y]=center;
 const glow=ctx.createRadialGradient(x,y,.1*radius,x,y,radius*1.65);
 glow.addColorStop(0,white?'#effaff':'#02070b');glow.addColorStop(.60,white?'#b0e8f5':'#07101a');
 glow.addColorStop(.63,white?'rgba(159,232,255,.8)':'rgba(140,185,217,.9)');
 glow.addColorStop(1,'rgba(103,176,212,0)');
 ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,radius*1.65,0,TAU);ctx.fill();
 ctx.fillStyle=white?'#daeff2':'#03070c';ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill();
 // Spin markers revolve about the collision axis in the head-on experiment
 // and about the orbital normal in the inspiral experiment.
 if(Math.abs(spin)>.001){
  const ellipse=a=>{
   const i=Math.cos(a)*radius*1.27,j=Math.sin(a)*radius*1.27;
   return axial?[x+.24*i,y+.58*i-.81*j]:[x+i+.24*j,y+.58*j-.11*i];
  };
  const sign=Math.sign(spin);
  ctx.strokeStyle=white?'#61b8d2':'#e9b378';ctx.lineWidth=Math.max(1.3,scale*.046);
  const angle=TAU*.17+t*spin*1.7;
  const arc=[];
  for(let k=0;k<=28;k++)arc.push(ellipse(angle-sign*(28-k)*.07));
  stroke(ctx,arc,p=>p);
  const tip=ellipse(angle),back=ellipse(angle-.035*sign),dx=tip[0]-back[0],dy=tip[1]-back[1],len=Math.hypot(dx,dy)||1;
  const ux=dx/len,uy=dy/len,l=Math.max(3,radius*.26);
  ctx.beginPath();ctx.moveTo(...tip);ctx.lineTo(tip[0]-ux*l-uy*l*.45,tip[1]-uy*l+ux*l*.45);
  ctx.lineTo(tip[0]-ux*l+uy*l*.45,tip[1]-uy*l-ux*l*.45);ctx.closePath();ctx.fillStyle=ctx.strokeStyle;ctx.fill();
 }
 ctx.restore();
}

function paint(study,ctx,w,h,time,params){
 const state=collisionState(study,time,params);
 ctx.save();
 ctx.fillStyle='#07121c';ctx.fillRect(0,0,w,h);
 const ox=w/2,oy=h*.45,scale=Math.max(.1,Math.min(w/20,h/13));
 const pixel=([x,y])=>[ox+x*scale,oy+y*scale];
 ctx.save();ctx.beginPath();ctx.rect(0,0,w,h*.77);ctx.clip();
 drawGrid(ctx,state,pixel);if(!state.uncertain)drawPulse(ctx,state.t,pixel);
 for(let i=0;i<2;i++)drawPath(ctx,state,study,i===0?-1:1,pixel);
 const clock=study.fission?state.clock:state.t;
 for(let i=0;i<2;i++){
  const p=state.positions[i],spin=i?state.spin2:state.spin1,white=study.fission||study.pair==='white'||study.pair==='mixed'&&i===1;
  glyph(ctx,pixel(projected(...p)),scale*1.10,white,spin,clock,!study.spiral,1-state.single,scale);
 }
 glyph(ctx,pixel([0,0]),scale*1.75,study.fission,state.remnant||0,clock,!study.spiral,state.single,scale);
 ctx.restore();
 const font=Math.max(9,Math.min(14,w/38,h/25)),left=Math.max(12,w*.044);
 const bottom=h*.775;
 ctx.fillStyle='#091725';ctx.fillRect(0,bottom,w,h-bottom);
 ctx.strokeStyle='#314b5a';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(left,bottom+.5);ctx.lineTo(w-left,bottom+.5);ctx.stroke();
 ctx.fillStyle='#d7ebf4';ctx.font='600 '+font+'px system-ui';ctx.textBaseline='middle';
 const outcome=state.uncertain?'Closest approach':study.fission?'White-hole fission':study.spiral?'Binary inspiral':'Axial collision';
 const label=state.t<CONTACT&&state.uncertain?'Approach':outcome;
 ctx.fillText(label+'   ·   χ₁ '+signed(state.spin1)+'   χ₂ '+signed(state.spin2),left,bottom+h*.040);
 ctx.fillStyle='#abc6d5';ctx.font=font+'px system-ui';
 ctx.fillText((study.fission?'Daughters S/M² ':'Initial S/M² ')+signed(state.spinSum)+'     L/M² '+(study.spiral?'≈ ':'')+signed(state.orbital),left,bottom+h*.103);
 const final=state.uncertain?'Evolution ends at closest approach':study.fission?'Initial white hole   χ ≈ '+signed(state.remnant):state.remnant===0?'Remnant    Schwarzschild   χ = 0':'Remnant    Kerr   χ ≈ '+signed(state.remnant);
 ctx.fillStyle='#e2bd8f';ctx.fillText(final,left,bottom+h*.166);
 ctx.restore();
}

const kinds=[
 {pair:'black',name:'Black holes'},
 {pair:'white',name:'White holes'},
 {pair:'mixed',name:'Black and white holes'}
];
const definitions=[];
for(const {pair,name} of kinds){
 for(const spiral of [false,true]){
  for(const opposite of [false,true]){
   let id=pair+'-holes-'+(spiral?'spiral':'head-on')+'-'+(opposite?'opposite':'parallel');
   if(spiral&&!opposite&&pair==='black')id='merger';
   if(spiral&&!opposite&&pair==='mixed')id='mixed-merger';
   const title=name+' — '+(spiral?'spiral':'head-on')+', '+(opposite?'opposite':'parallel')+' spins';
   const description='Equal component masses and spin magnitudes. '+(spiral?'The spin axes lie along the orbital normal. Orbital angular momentum uses the Newtonian starting estimate at separation 15 M. ':'Both spin axes lie along the collision line. The initial orbital angular momentum is zero. ')+(pair!=='black'?'Both masses are positive. This prescribed trajectory stops at a finite gap. The horizon glyphs distinguish incoming and outgoing causal boundaries.':spiral?'The remnant spin uses the Barausse–Rezzolla aligned-spin fit. Pulse rings indicate wave travel.':'The axial angular momenta add. The remnant estimate uses the sum of the initial masses, neglecting radiated energy. Equal opposing spins cancel by symmetry. Pulse rings indicate wave travel.');
   definitions.push({id,title,subtitle:pair==='black'?'Orbital and spin angular momentum':'Hypothetical two-horizon encounter',description,model:pair==='black'?'Prescribed trajectory':'Hypothetical encounter',pair,spiral,opposite,fission:false});
  }
 }
}
definitions.push({id:'white-hole-fission',title:'One white hole splitting into two',subtitle:'Time reversal of a head-on merger',model:'Time-reversed trajectory',pair:'white',spiral:false,opposite:false,fission:true,description:'The axial black-hole merger is played in reverse with the signs of both spins reversed. An incoming pulse converges as one white-hole marker separates into two. The initial spin estimate neglects radiated energy.'});
const COLLISION_STUDIES=definitions.map(study=>({...study,duration:DURATION,
 controls:[{key:'spin',label:'Component spin χ',min:0,max:.9,step:.05,value:.8}],
 sourceUrl:study.fission?source.fission:study.pair==='black'&&study.spiral?source.spin:null,
 sourceTitle:study.fission?'Gómez et al. · A white-hole fission calculation':study.pair==='black'&&study.spiral?'Binary remnant spin':null,
 draw(ctx,w,h,time,params={}){paint(study,ctx,w,h,time,params);}
}));

return {collisionState,COLLISION_STUDIES};
})(__modules);
__modules["geometry-bridges.js"]=(function(__modules){
// G = c = 1 in the Schwarzschild diagrams. The optical experiments instead
// join circular windows in flat space by an explicit map of their local frames.
const TAU=2*Math.PI;
const up=[0,1,0];
const cyan='#83dce6', amber='#ffbd79', violet='#b1a4ff', faint='#476679';
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const scale=(a,k)=>a.map(x=>x*k);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const unit=a=>scale(a,1/Math.max(.0001,Math.hypot(...a)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const limit=(x,a,b)=>Math.min(b,Math.max(a,x));
const cycle=(time,duration)=>((time%duration)+duration)%duration/duration;
function line(c,points,color,width=1,close=false){
 if(points.length<2)return;
 c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 if(close)c.closePath();c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function text(c,value,x,y,color,size,align='center'){
 c.fillStyle=color;c.textAlign=align;c.font='500 '+size+'px system-ui, sans-serif';c.fillText(value,x,y);
}
function disc(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();}
function sky(c,w,h){
 const grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#040b16');grad.addColorStop(.5,'#0a1727');grad.addColorStop(1,'#030a14');
 c.fillStyle=grad;c.fillRect(0,0,w,h);
}
function glow(c,x,y,r,rgb){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+rgb+',.72)');g.addColorStop(.25,'rgba('+rgb+',.22)');g.addColorStop(1,'rgba('+rgb+',0)');disc(c,x,y,r,g);}
function kruskal(c,w,h,t){
 sky(c,w,h);const portrait=w<h*.98;
 const panels=portrait?[[0,h*.08,w,h*.40],[0,h*.51,w,h*.39]]:[[0,h*.18,w*.49,h*.63],[w*.50,h*.18,w*.50,h*.63]];
 const [a,b]=panels,fs=limit(w*.023,12,16);
 // Flamm embedding x,y are embedding-plane coordinates in Schwarzschild
 // radii. On each sheet, z = +/-2 sqrt(r-1) reproduces the exact slice metric.
 const [x,y,bw,bh]=a,k=Math.min(bw/8.7,bh/7.9),cx=x+bw/2,cy=y+bh*.52;
 const tilt=.28,ang=.2+.16*Math.sin(TAU*cycle(t,16));
 function project(r,p,z){return[cx+k*r*Math.cos(p+ang),cy+k*(r*Math.sin(p+ang)*tilt-z*Math.sqrt(1-tilt**2))];}
 for(const half of [1,-1]){
  for(let i=0;i<17;i++){
   const z=half*i*.184,r=1+z*z/4;
   const ring=Array.from({length:73},(_,j)=>project(r,TAU*j/72,z));
   line(c,ring,i===0?'#eef6fc':half>0?'#448a98':'#766dad',i===0?1.9:.82);
  }
  for(let i=0;i<26;i++){
   const points=Array.from({length:29},(_,j)=>{const z=half*3*j/28;return project(1+z*z/4,TAU*i/26,z);});
   line(c,points,half>0?'#406775':'#504d73',.82);
  }
 }
 text(c,'Spatial slice at T = 0',cx,y+bh*.035,'#d9e9f4',fs);
 text(c,'r = 2M',cx+k*1.88,cy-2,amber,fs);
 const [u,v,pw,ph]=b,g=Math.min(pw/5.6,ph/4.7),ox=u+pw/2,oy=v+ph*.54;
 const P=(X,T)=>[ox+g*X,oy-g*T];
 for(const sign of [1,-1]){
  // Exterior null horizon; singular boundaries T²-X²=1.
  line(c,[P(-1.53,sign*1.53),P(1.53,-sign*1.53)],'#6b8da0',1.4);
  const singular=Array.from({length:81},(_,j)=>{const X=-1.28+j*2.56/80;return P(X,sign*Math.sqrt(1+X*X));});
  line(c,singular,'#e4a88a',1.8);
 }
 const start=.92,end=(1+start*start)/(2*start),phase=cycle(t,8);
 for(const side of [-1,1]){
  const X=side*start,finishX=side*(start-end);
  line(c,[P(X,0),P(finishX,end)],side<0?violet:cyan,2);
  const f=Math.min(1,phase*1.25);disc(c,...P(X+(finishX-X)*f,end*f),3.5,side<0?violet:cyan);
  const kx=side*1.29,ky=-.15;
  line(c,[P(kx-.21,ky+.21),P(kx,ky),P(kx+.21,ky+.21)],'#a6bccd',1);
 }
 text(c,'Kruskal causal diagram',ox,v+ph*.035,'#d9e9f4',fs);
 text(c,'future singularity',ox,oy-g*1.19,'#edbaa2',fs*.88);
 text(c,'exterior III',ox-g*1.55,oy+g*.28,violet,fs*.9);
 text(c,'exterior I',ox+g*1.55,oy+g*.28,cyan,fs*.9);
}
function mouth(id,peer,p,angle,r,color){
 return{id,peer,p,n:[Math.sin(angle),0,-Math.cos(angle)],s:[Math.cos(angle),0,Math.sin(angle)],r,color};
}
// A π rotation around the mouth's up axis preserves handedness and maps
// inward momentum in the first frame to outward momentum in the second.
function transfer(v,a,b){
 return add(scale(b.s,-dot(v,a.s)),add(scale(up,dot(v,up)),scale(b.n,-dot(v,a.n))));
}
const sphereStars=Array.from({length:620},(_,i)=>{
 const y=(i+.5)/310-1,angle=i*2.39996322972865,r=Math.sqrt(1-y*y);
 return{v:[r*Math.cos(angle),y,r*Math.sin(angle)],r:i%13===0?1.45:.78,color:i%6===0?'#efc29c':'#afc9e0'};
});
function makeView(p,aim){const d=unit(sub(aim,p)),right=unit(cross(up,d));return{p,d,right,up:cross(d,right)};}
function mapCamera(cam,a,b){return{p:add(b.p,transfer(sub(cam.p,a.p),a,b)),d:transfer(cam.d,a,b),right:transfer(cam.right,a,b),up:transfer(cam.up,a,b)};}
function optics(c,w,h,time,params,paired){
 const d=params.separation??(paired?2:2.5),yaw=(params.orientation??53)*Math.PI/180;
 const phase=cycle(time,20),approach=.5-.5*Math.cos(TAU*phase),gap=d+(1-approach)*1.6;
 const gates=paired?[
  mouth('A1','A2',[-gap/2,.48,.45],.24,1.,cyan),mouth('A2','A1',[2.55,1.35,4.1],-1.38,.88,cyan),
  mouth('B1','B2',[gap/2,-.46,1.02],-.28,1.,amber),mouth('B2','B1',[-2.9,-1.25,4.4],1.28,.88,amber)
 ]:[mouth('A','B',[-gap/2,0,0],yaw,1,cyan),mouth('B','A',[gap/2,0,0],-yaw,1,amber)];
 const cam=makeView([paired?.25:1.05,.86,-8.8],[0,.08,.8]);
 const f=Math.min(w*1.0,h*1.42),cx=w*.50,cy=h*.51,fs=limit(w*.023,12,16);
 function render(v,depth,exit,planeSign){
  const dir=q=>{const z=dot(q,v.d);return z>.04?[cx+f*dot(q,v.right)/z,cy-f*dot(q,v.up)/z,z]:null;};
  const proj=p=>dir(sub(p,v.p));
  const visible=p=>!exit||planeSign*dot(sub(p,exit.p),exit.n)>.002;
  sky(c,w,h);
  // A broad distant emission region gives each viewing direction a recognizable sky.
  const cloud=dir(unit([-.45,.25,1.]));
  if(cloud){const [x,y]=cloud;const glow=c.createRadialGradient(x,y,0,x,y,f*.74);glow.addColorStop(0,'rgba(79,94,145,.24)');glow.addColorStop(.47,'rgba(52,89,115,.12)');glow.addColorStop(1,'rgba(32,57,89,0)');c.fillStyle=glow;c.fillRect(0,0,w,h);}
  for(const s of sphereStars){
   if(exit&&planeSign*dot(s.v,exit.n)<0)continue;
   const p=dir(s.v);if(p&&p[0]>=0&&p[0]<=w&&p[1]>=0&&p[1]<=h)disc(c,p[0],p[1],s.r,s.color);
  }
  const items=[
   {p:paired?[-.8,1.4,5.2]:[.12,.18,.12],kind:'beacon',name:'Beacon',color:'#ffcc84'},
   {p:[4.5,-.73,7.6],kind:'planet',r:.85,color:'#698ba8',name:'Blue world'},
   {p:[-4.8,.65,8.2],kind:'planet',r:1.08,color:'#b08463',name:'Ochre world'},...gates
  ].filter(o=>o!==exit&&visible(o.p)).map(o=>({o,p:proj(o.p)})).filter(i=>i.p).sort((a,b)=>b.p[2]-a.p[2]);
  for(const {o,p} of items){
   const [x,y,z]=p,rad=f*(o.r||.16)/z;
   if(x+rad*2<0||x-rad*2>w||y+rad*2<0||y-rad*2>h)continue;
   if(o.kind==='planet'){
    const fill=c.createRadialGradient(x-rad*.38,y-rad*.37,0,x,y,rad);
    fill.addColorStop(0,o.color);fill.addColorStop(.78,'#263244');fill.addColorStop(1,'#101827');disc(c,x,y,rad,fill);continue;
   }
   if(o.kind==='beacon'){
    glow(c,x,y,rad*2.9,'255,170,82');disc(c,x,y,rad*.32,'#fff2ca');
    line(c,[[x-rad,y],[x+rad,y]],o.color,1.2);line(c,[[x,y-rad],[x,y+rad]],o.color,1.2);
    if(!depth)text(c,'Beacon',x,y-rad*1.5,o.color,fs*.82);continue;
   }
   const ring=Array.from({length:53},(_,i)=>{const a=i*TAU/52;return proj(add(o.p,add(scale(o.s,o.r*Math.cos(a)),scale(up,o.r*Math.sin(a)))));});
   if(ring.some(q=>!q))continue;
   c.beginPath();c.moveTo(ring[0][0],ring[0][1]);for(const q of ring.slice(1))c.lineTo(q[0],q[1]);c.closePath();
   c.save();c.clip();
   if(depth<3){
    const peer=gates.find(g=>g.id===o.peer),next=mapCamera(v,o,peer);
    render(next,depth+1,peer,dot(sub(v.p,o.p),o.n)>=0?1:-1);
   }else{c.fillStyle='#162c3c';c.fillRect(0,0,w,h);}
   c.restore();line(c,ring.map(q=>q.slice(0,2)),o.color,depth?1:2,true);
   if(!depth)text(c,o.id,x,y+rad+fs*1.1,o.color,fs);
  }
 }
 c.save();render(cam,0,null,1);c.restore();
}
function lightClock(c,w,h,t,params){
 sky(c,w,h);const D=params.separation??8,L=params.length??2;
 const scaleTime=Math.max(D,L)+2,elapsed=limit(t/14,0,1)*scaleTime;
 const xA=w*.13,xB=w*.87,yA=h*.43,mid=w*.50,depth=Math.min(h*.23,w*.24);
 const fs=limit(w*.029,12,17),p=u=>[xA+(xB-xA)*u,yA+depth*Math.sin(Math.PI*u)];
 line(c,[[xA,yA],[xB,yA]],amber,2);
 line(c,Array.from({length:75},(_,i)=>p(i/74)),cyan,2);
 for(const [x,title] of [[xA,'Emitter A'],[xB,'Receiver B']]){
  glow(c,x,yA,15,'160,203,219');disc(c,x,yA,4,'#cde5ec');text(c,title,x,yA-fs*1.6,'#d9e9f4',fs);
 }
 text(c,'Exterior   '+D.toFixed(1)+' light-seconds',mid,yA-fs*.8,amber,fs);
 text(c,'Throat   '+L.toFixed(1)+' light-seconds',mid,yA+depth+fs*1.6,cyan,fs);
 for(const [len,route,col] of [[D,u=>[xA+(xB-xA)*u,yA],amber],[L,p,cyan]]){
  const a=route(limit(elapsed/len,0,1));glow(c,...a,13,col===amber?'255,185,99':'111,230,248');disc(c,...a,3.5,col);
 }
 text(c,'Receiver clock   '+elapsed.toFixed(2)+' s',mid,h*.77,'#e7f2fa',fs);
 const first=Math.min(D,L),second=Math.max(D,L);
 const receipt=elapsed<first?'Awaiting signals':elapsed>=second?'Both received  ·  Δt = '+Math.abs(D-L).toFixed(1)+' s':(D<L?'Exterior':'Throat')+' signal received';
 text(c,receipt,mid,h*.77+fs*1.7,elapsed<first?faint:'#b1cbd9',fs*.9);
}
const separation=(value,min,max)=>({key:'separation',label:'Minimum separation (mouth radii)',min,max,step:.1,value});
const BRIDGE_STUDIES=[
 {id:'schwarzschild-bridge-slice',sourceUrl:'https://www.damtp.cam.ac.uk/user/tong/gr/grhtml/S6.html',sourceTitle:'David Tong · Kruskal spacetime',title:'Einstein–Rosen bridge in Schwarzschild spacetime',subtitle:'Two exterior regions on a time-symmetric slice',description:'The Flamm embedding joins two exteriors at r = 2M. In Kruskal coordinates, inward light rays from both exteriors enter the future interior and meet its singular boundary. Each ray terminates at its own event.',model:'Exact Schwarzschild geometry',duration:16,draw:kruskal},
 {id:'two-bridges-approach',sourceUrl:'https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.61.1446',sourceTitle:'Morris, Thorne & Yurtsever · Conditions for a traversable throat',title:'Two traversable bridges in close approach',subtitle:'Four mouths with two independent links',description:'The cyan A mouths and amber B mouths each preserve their own optical link. Two near mouths approach and recede in the foreground. Each aperture shows the exterior from its partner. These prescribed flat-space windows illustrate connectivity in a moving arrangement.',model:'Prescribed optical geometry',duration:20,controls:[separation(2.5,2.2,4.5)],draw:(c,w,h,t,p={})=>optics(c,w,h,t,p,true)},
 {id:'nearby-wormhole-mouths',sourceUrl:'https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.61.1446',sourceTitle:'Morris, Thorne & Yurtsever · Conditions for a traversable throat',title:'Two mouths of one wormhole in close approach',subtitle:'A beacon and two linked apertures in one exterior',description:'Turn the mouths toward one another or vary their closest separation. Their rims enclose the partner’s view of the common exterior. Overlapping sightlines can show repeated mouth images. The finite-gap motion reverses before contact. The camera traces up to three links using flat-space projection.',model:'Prescribed optical geometry',duration:20,controls:[separation(2.5,2.1,5),{key:'orientation',label:'Facing angle (degrees)',min:-85,max:85,step:1,value:53}],draw:(c,w,h,t,p={})=>optics(c,w,h,t,p,false)},
 {id:'wormhole-light-travel',sourceUrl:'https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.61.1446',sourceTitle:'Morris, Thorne & Yurtsever · Conditions for a traversable throat',title:'Light travel through and around a wormhole',subtitle:'Two simultaneous pulses and one receiver clock',description:'The emitter and receiver sit at synchronized stationary mouths in an ultrastatic model. The exterior route has length D and the throat has optical length L. At unit light speed, each arrival time in seconds equals its route length in light-seconds. The curved route on the screen is schematic.',model:'Ultrastatic light-time model',duration:14,controls:[{key:'separation',label:'Exterior length (light-seconds)',min:2,max:16,step:.5,value:8},{key:'length',label:'Throat length (light-seconds)',min:.5,max:8,step:.5,value:2}],draw:lightClock}
];

return {BRIDGE_STUDIES};
})(__modules);
__modules["geometry-wave-data.js"]=(function(__modules){
// GW150914 numerical-relativity waveform, projected onto Hanford. GWOSC event release,
// DOI 10.7935/K5MW2F23, file GW150914_4_NR_waveform.txt, zero-based rows 1760–2768.
// 4096 samples/s, strain rounded to nearest 1e-24. Local copy for offline use.
const GW150914_START=-0.19071660899999998;
const GW150914_H1=[
 -455,-450,-445,-438,-431,-423,-414,-404,-393,-382,-370,-357,-343,-329,-314,-298,-282,-265,-248,-230,
 -211,-193,-173,-154,-134,-113,-93,-72,-51,-30,-9,12,33,54,75,96,117,137,157,177,
 197,216,235,253,271,288,305,321,337,351,366,379,391,403,414,424,433,442,449,456,
 461,466,469,472,474,474,474,473,470,467,463,457,451,444,436,426,416,406,394,381,
 368,353,338,323,306,289,271,253,234,214,194,174,153,132,110,89,67,45,22,0,
 -22,-45,-67,-89,-111,-133,-154,-176,-196,-217,-237,-256,-275,-293,-311,-328,-345,-360,-375,-389,
 -402,-415,-426,-436,-446,-454,-462,-468,-474,-478,-482,-484,-485,-485,-484,-482,-479,-475,-469,-463,
 -455,-447,-437,-427,-415,-403,-389,-375,-360,-344,-327,-309,-291,-272,-252,-232,-211,-190,-168,-146,
 -123,-100,-77,-53,-30,-6,17,41,65,88,112,135,157,180,202,224,245,265,285,305,
 323,341,358,375,390,405,418,431,442,453,462,471,478,484,489,493,495,497,497,496,
 494,490,486,480,473,465,456,446,434,422,408,393,378,361,344,325,306,286,266,244,
 222,200,177,153,129,105,80,55,30,5,-20,-45,-71,-96,-120,-145,-169,-193,-216,-239,
 -261,-283,-304,-324,-343,-362,-379,-396,-412,-426,-440,-452,-464,-474,-483,-491,-497,-502,-506,-509,
 -510,-510,-508,-506,-502,-496,-489,-481,-472,-462,-450,-437,-423,-407,-391,-373,-355,-335,-315,-294,
 -272,-249,-225,-201,-176,-151,-125,-99,-73,-46,-19,8,35,62,88,115,141,167,193,218,
 242,266,289,312,333,354,374,393,410,427,442,457,470,481,492,501,508,514,519,522,
 524,525,523,521,517,511,504,495,485,474,461,447,432,415,397,378,358,336,314,291,
 267,242,216,189,162,135,107,78,50,21,-8,-37,-66,-95,-123,-152,-180,-207,-234,-260,
 -285,-310,-334,-357,-378,-399,-418,-437,-454,-469,-483,-496,-507,-517,-525,-531,-536,-539,-541,-541,
 -539,-536,-530,-524,-515,-505,-493,-480,-465,-448,-431,-411,-391,-369,-346,-322,-296,-270,-243,-214,
 -186,-156,-126,-95,-64,-33,-2,30,61,92,123,154,185,214,243,272,299,326,352,376,
 399,421,442,461,479,495,509,522,533,542,549,555,559,560,560,558,554,548,540,530,
 518,505,489,472,453,433,411,387,363,336,309,280,250,219,188,155,122,89,55,20,
 -14,-49,-83,-117,-151,-184,-217,-249,-280,-311,-340,-368,-395,-420,-444,-466,-486,-505,-522,-537,
 -550,-560,-569,-576,-580,-582,-582,-580,-575,-568,-559,-548,-534,-519,-501,-481,-460,-436,-411,-384,
 -355,-325,-293,-260,-226,-191,-155,-119,-81,-44,-6,33,71,109,146,183,220,256,290,324,
 356,387,417,445,471,495,517,536,554,569,582,593,600,606,608,608,605,600,592,581,
 568,552,533,512,489,463,436,406,374,340,305,268,230,190,150,108,66,24,-19,-62,
 -105,-147,-189,-230,-270,-309,-347,-383,-417,-450,-480,-508,-534,-557,-578,-596,-611,-623,-631,-637,
 -640,-639,-635,-627,-617,-603,-586,-566,-543,-516,-487,-456,-422,-385,-346,-305,-262,-218,-172,-126,
 -78,-29,20,68,117,166,213,260,306,350,392,432,470,505,538,568,594,617,637,653,
 665,673,678,678,674,666,653,637,617,593,564,533,497,458,417,372,324,274,222,169,
 114,57,0,-57,-114,-171,-227,-282,-336,-387,-436,-483,-526,-566,-602,-634,-662,-685,-703,-716,
 -725,-727,-725,-717,-703,-684,-660,-630,-595,-556,-511,-462,-409,-353,-293,-230,-165,-98,-29,40,
 110,179,248,315,379,441,500,555,605,651,691,724,752,772,786,792,791,782,765,740,
 708,668,621,567,506,440,367,291,210,125,39,-50,-139,-227,-314,-398,-479,-555,-626,-690,
 -746,-793,-831,-859,-876,-882,-876,-857,-827,-784,-730,-664,-586,-499,-403,-299,-188,-72,48,169,
 290,408,521,627,725,811,883,940,980,1001,1002,982,940,877,792,686,561,419,263,95,
 -79,-257,-433,-601,-756,-893,-1006,-1090,-1139,-1149,-1118,-1044,-927,-768,-572,-344,-94,168,429,676,
 893,1066,1181,1226,1196,1086,900,648,348,19,-310,-612,-858,-1024,-1093,-1058,-922,-698,-413,-97,
 213,482,681,790,799,715,552,336,99,-129,-320,-452,-515,-506,-436,-318,-173,-23,114,221,
 289,313,295,243,166,77,-12,-90,-149,-183,-191,-174,-137,-85,-28,27,74,106,122,120,
 102,73,37,-1,-34,-60,-74,-78,-70,-54,-32,-9,13,31,42,47,45,37,26,12,
 -1,-13,-22,-27,-28,-25,-20,-12,-4,4,10,15,17,17,15,11,6,0,-5,-8,
 -11,-11,-10,-8,-5,-2,2,4,6,7,7,6,4,2,0,-2,-3,-4,-4,-4,
 -3,-2,-1,1,2,2,3,2,2,2,1,0,-1,-1,-1,-2,-1,-1,-1,0,
 0,1,1,1,1,1,1,0,0,0,0,-1,-1,-1,0,0,0,0,0,0,
 0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
 0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
 0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
 0,0,0,0,0,0,0,0,0
];


return {GW150914_START,GW150914_H1};
})(__modules);
__modules["geometry-waves.js"]=(function(__modules){
const { GW150914_START, GW150914_H1 }=__modules["geometry-wave-data.js"];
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
function studyStrain(kind,p){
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
function detectorResponse(components,angle){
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
const WAVE_STUDIES=definitions.map(([id,title,subtitle,description,model,kind])=>({
 id,title,subtitle,description,model,duration,
 ...(kind==='merger'?mergerReference:kind==='memory'?memoryReference:tensorReference),
 controls:[{key:'angle',label:'Arm angle (°)',min:0,max:90,step:1,value:0},{key:'gain',label:'Visual gain (×10²⁰)',min:1,max:6,step:.5,value:4}],
 draw:(ctx,w,h,t,params)=>drawWave(kind,ctx,w,h,t,params)
}));

return {studyStrain,detectorResponse,WAVE_STUDIES};
})(__modules);
__modules["geometry-orbits.js"]=(function(__modules){
// Equatorial orbits use G=c=M=1. The disk diagrams are maps of the
// Schwarzschild/Boyer–Lindquist radial coordinate, not camera images.
const TAU=2*Math.PI;
const ice='#83d8fa',gold='#ffd19a',rose='#ff97a2',pale='#e0eff8',muted='#94aec2';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=(n,d=2)=>Number(n).toFixed(d);
function circular(ctx,x,y,r,stroke,fill,dash=[]){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill();}
 if(stroke){ctx.setLineDash(dash);ctx.strokeStyle=stroke;ctx.stroke();ctx.setLineDash([]);}
}
function line(ctx,x0,y0,x1,y1,color){
 ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
}
function label(ctx,x,y,text,color=pale,size=12,align='center'){
 ctx.font='500 '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';
 ctx.fillStyle=color;ctx.fillText(text,x,y);
}
function background(ctx,w,h){
 const glow=ctx.createRadialGradient(w*.52,h*.45,0,w*.52,h*.45,Math.max(w,h)*.69);
 glow.addColorStop(0,'#132331');glow.addColorStop(.57,'#08131d');glow.addColorStop(1,'#030811');
 ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);ctx.lineWidth=1;
 for(let i=0;i<90;i++){
  const x=((i*71.23+.38)%97)/97*w,y=((i*i*13.71+i*1.63+.25)%91)/91*h;
  ctx.fillStyle=i%4===0?'#596571':'#2e414f';ctx.fillRect(x,y,i%9===0?1.4:.8,1);
 }
}
function sheet(ctx,w,h,extent){
 background(ctx,w,h);
 const x=w*.5,y=h*.42,unit=Math.min(w*.46,h*.32)/extent;
 for(let r=2;r<=extent;r+=2)circular(ctx,x,y,r*unit,'#263b49');
 for(let i=0;i<16;i++){const a=TAU*i/16;line(ctx,x,y,x+extent*unit*Math.cos(a),y+extent*unit*Math.sin(a),'#1c303f');}
 return {x,y,unit,w,h};
}
function horizon(ctx,c,r){
 const rad=r*c.unit;const glow=ctx.createRadialGradient(c.x,c.y,rad*.97,c.x,c.y,rad*1.44);
 glow.addColorStop(0,'rgba(107,181,223,.21)');glow.addColorStop(1,'rgba(82,155,189,0)');
 circular(ctx,c.x,c.y,rad*1.44,null,glow);circular(ctx,c.x,c.y,rad,'#65839a','#02060b');
}
function key(ctx,w,h,rows){
 const dy=clamp(h*.043,13,21),font=clamp(Math.min(w/28,h/31),10,14);
 rows.forEach(([text,color],i)=>label(ctx,w*.5,h*.84+(i-(rows.length-1)/2)*dy,text,color,font));
}
function dot(ctx,x,y,color,r=3){circular(ctx,x,y,r+3,null,color+'29');circular(ctx,x,y,r,null,color);}
function path(ctx,c,points,i,color){
 ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.beginPath();
 for(let j=0;j<=i;j++){const p=points[j],x=c.x+c.unit*p[0],y=c.y-c.unit*p[1];if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
 ctx.stroke();ctx.lineWidth=1;
 const p=points[i];dot(ctx,c.x+c.unit*p[0],c.y-c.unit*p[1],color);
}
function param(p,k,v,min,max){return clamp(Number.isFinite(+p?.[k])?+p[k]:v,min,max);}
function rk4(state,h,rate){
 const shift=(s,k,dx)=>s.map((v,i)=>v+k[i]*dx);
 const a=rate(state),b=rate(shift(state,a,h/2)),c=rate(shift(state,b,h/2)),d=rate(shift(state,c,h));
 return state.map((v,i)=>v+h/6*(a[i]+2*b[i]+2*c[i]+d[i]));
}
function singleCache(build){let key,points;return arg=>{if(arg!==key){points=build(arg);key=arg;}return points;};}
const orbitText='https://www.damtp.cam.ac.uk/user/tong/gr/grhtml/S1.html';
const kerrText='https://duetosymmetry.com/tool/kerr-isco-calculator/';
const spin={key:'spin',label:'Black-hole spin χ',min:0,max:.998,step:.01,value:.8};
const timeFraction=(t,d)=>clamp(t/d,0,1);
function tidal(ctx,w,h,t,p){
 background(ctx,w,h);
 const r0=param(p,'start',12,6,20),rEnd=2.04;
 const q=Math.pow(1-timeFraction(t,18)*(1-(rEnd/r0)**1.5),2/3),r=q*r0;
 // Jacobi solutions for radial infall from infinity. All test masses
 // initially have zero relative velocity in the centre's free-fall frame.
 const major=.2*q*q+.8/Math.sqrt(q),minor=2*Math.sqrt(q)-q;
 const x=w*.5,y=h*.43,s=Math.min(w*.188,h*.19),rx=s*major,ry=s*minor;
 line(ctx,w*.06,y,w*.94,y,'#3c5263');circular(ctx,x,y,s,'#627b8a',null,[3,5]);
 const ball=ctx.createRadialGradient(x-rx*.12,y-ry*.32,0,x,y,rx);
 ball.addColorStop(0,'rgba(111,210,240,.25)');ball.addColorStop(1,'rgba(95,160,224,.04)');
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=ball;ctx.fill();
 // Project an orthographic view of the sphere, keeping its radial axis horizontal.
 for(let i=0;i<208;i++){
  const a=1-2*(i+.5)/208,b=Math.sqrt(1-a*a),theta=i*2.39996322973;
  const z=b*Math.sin(theta);if(z<0)continue;
  dot(ctx,x+rx*a,y+ry*b*Math.cos(theta),z>.5?ice:'#679bad',.8+z*1.7);
 }
 dot(ctx,x,y,gold,3);
 key(ctx,w,h,[[`Free-fall frame   ·   r = ${round(r)} M`,gold],[`Radial length  ×${round(major)}     Transverse  ×${round(minor)}`,ice],['Dashed circle   ·   initial cloud',muted]]);
}
const photonPaths=singleCache(delta=>{
 const critical=Math.sqrt(27);
 return [-delta,-.0000001,delta].map(d=>{
  const b=critical*(1+d),u=1/12;let s=[u,Math.sqrt(1/(b*b)-u*u+2*u*u*u)];
  const points=[];
  for(let j=0;j<=1500;j++){
   const angle=j*.015+Math.PI,r=1/s[0];points.push([r*Math.cos(angle),r*Math.sin(angle)]);
   if(r<=2||r>14)break;
   s=rk4(s,.015,([x,v])=>[v,3*x*x-x]);
  }
  return {points,b,turn:(points.length-1)*.015/TAU};
 });
});
function photons(ctx,w,h,t,p){
 const c=sheet(ctx,w,h,12),d=param(p,'offset',.027,.002,.08),paths=photonPaths(d);
 horizon(ctx,c,2);circular(ctx,c.x,c.y,3*c.unit,'#b8bfc3',null,[4,5]);
 const i=Math.floor(timeFraction(t,18)*Math.max(...paths.map(a=>a.points.length-1)));
 paths.forEach((a,j)=>path(ctx,c,a.points,Math.min(i,a.points.length-1),[rose,gold,ice][j]));
 key(ctx,w,h,[[`Captured  b = ${round(paths[0].b,3)} M`,rose],[`Near critical  b ≈ √27 M   ·   photon sphere r = 3 M`,gold],[`Scattered  b = ${round(paths[2].b,3)} M`,ice]]);
}
const iscoPaths=singleCache(kick=>[5.3,6,7.9].map((radius,i)=>{
 const L=radius/Math.sqrt(radius-3);
 let state=[radius,-kick,TAU/3*i+.7];const points=[];
 for(let step=0;step<=1500;step++){
  const [r,,a]=state;
  points.push([r*Math.cos(a),r*Math.sin(a)]);
  if(r<=2)break;
  state=rk4(state,.12,([r,v])=>[v,-1/(r*r)+L*L/(r**3)-3*L*L/(r**4),L/(r*r)]);
 }
 return points;
}));
function stability(ctx,w,h,t,p){
 const c=sheet(ctx,w,h,9.4),k=param(p,'kick',.012,.001,.03),pts=iscoPaths(k);
 horizon(ctx,c,2);circular(ctx,c.x,c.y,6*c.unit,'#af945e',null,[4,4]);
 pts.forEach((arr,i)=>path(ctx,c,arr,Math.min(arr.length-1,Math.floor(timeFraction(t,18)*1500)),[rose,gold,ice][i]));
 key(ctx,w,h,[['5.3 M   ·   unstable orbit',rose],['6.0 M   ·   marginally stable orbit',gold],['7.9 M   ·   stable orbit',ice]]);
}
function kerrRadii(a){
 const z1=1+Math.cbrt(1-a*a)*(Math.cbrt(1+a)+Math.cbrt(1-a));
 const z2=Math.sqrt(3*a*a+z1*z1),d=Math.sqrt(Math.max(0,(3-z1)*(3+z1+2*z2)));
 return [3+z2-d,3+z2+d];
}
function kerr(ctx,w,h,t,p){
 const a=param(p,'spin',.8,0,.998),radii=kerrRadii(a),period=radii.map((r,i)=>TAU*(r**1.5+(i===0?a:-a)));
 const c=sheet(ctx,w,h,10);horizon(ctx,c,1+Math.sqrt(1-a*a));
 radii.forEach((r,i)=>{
  const color=i===0?gold:ice,phase=(i===0?1:-1)*TAU*(t*8/period[i])+i*Math.PI;
  circular(ctx,c.x,c.y,r*c.unit,color+'7a',null,i?[3,3]:[]);
  for(let j=18;j>=0;j--){const th=phase-(i===0?1:-1)*j*.028;ctx.globalAlpha=1-j/19;
   dot(ctx,c.x+c.unit*r*Math.cos(th),c.y-c.unit*r*Math.sin(th),color,j?1.6:3.6);}
  ctx.globalAlpha=1;
 });
 key(ctx,w,h,[[`Prograde ISCO  ${round(radii[0])} M    T = ${round(period[0],1)} M`,gold],[`Retrograde ISCO  ${round(radii[1])} M    T = ${round(period[1],1)} M`,ice],['Periods measured in time at infinity',muted]]);
}
function ergosphere(ctx,w,h,time,p){
 const a=param(p,'spin',.8,0,.998),height=param(p,'height',.16,.015,1.25);
 const c=sheet(ctx,w,h,3.4),rh=1+Math.sqrt(1-a*a),r=rh+height;
 ctx.beginPath();
 for(let i=0;i<=180;i++){
  const theta=TAU*i/180,R=1+Math.sqrt(1-a*a*Math.cos(theta)**2);
  const x=c.x+c.unit*R*Math.sin(theta),y=c.y-c.unit*R*Math.cos(theta);
  if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
 }
 ctx.closePath();ctx.fillStyle='#6e5235';ctx.fill();ctx.strokeStyle=gold;ctx.stroke();
 horizon(ctx,c,rh);line(ctx,c.x,c.y-2.6*c.unit,c.x,c.y+2.6*c.unit,'#749aad66');
 dot(ctx,c.x+c.unit*r,c.y,ice,4);
 const den=r*r+a*a+2*a*a/r;
 const midpoint=2*a/r/den,half=Math.sqrt(Math.max(0,r*r-2*r+a*a))/den;
 const left=w*.12,right=w*.88,range=Math.max(.06,Math.abs(midpoint)+half)*1.14;
 const at=v=>(left+right)/2+v/range*(right-left)/2,gy=h*.736;
 line(ctx,left,gy,right,gy,'#4a6274');line(ctx,at(0),gy-6,at(0),gy+6,pale);
 ctx.lineWidth=4;line(ctx,at(midpoint-half),gy,at(midpoint+half),gy,ice);ctx.lineWidth=1;
 // The endpoints are the two null directions; timelike observers lie between them.
 dot(ctx,at(midpoint-half),gy,ice,2.5);dot(ctx,at(midpoint+half),gy,ice,2.5);
 key(ctx,w,h,[[`Equatorial observer   r = ${round(r)} M`,ice],[`Allowed ΩM   ${round(midpoint-half,3)} to ${round(midpoint+half,3)}`,pale],[r<2?'Inside static limit   ·   must corotate':'Outside static limit   ·   hovering possible',gold]]);
}
const ORBIT_STUDIES=[
 {id:'tidal-stretching',title:'Tidal stretching in Schwarzschild spacetime',subtitle:'An initially spherical cloud in radial free fall',description:'Follow a small cloud falling from rest at infinity. In the freely falling central frame its own acceleration is zero. Neighboring particles stretch along the radial axis and squeeze across it. The plot magnifies their separation and ends just outside the horizon.',model:'Geodesic deviation',sourceUrl:'https://edu.itp.phys.ethz.ch/hs08/gr/ex12.pdf',sourceTitle:'ETH Zürich · Geodesic deviation',duration:18,controls:[{key:'start',label:'Initial cloud radius from centre (M)',min:6,max:20,step:.5,value:12}],draw:tidal},
 {id:'photon-sphere',title:'Photon sphere and unstable light orbits',subtitle:'Three light rays near the critical impact parameter',description:'Three initially inward null rays leave the same point. A tiny change in impact parameter decides whether each ray escapes or falls inside the horizon. The dashed circle marks the photon sphere. Rays advance by equal azimuth for comparison.',model:'Schwarzschild null geodesics',sourceUrl:orbitText,sourceTitle:'David Tong · Geodesics in Spacetime',duration:18,controls:[{key:'offset',label:'Fractional offset of outer rays',min:.002,max:.08,step:.001,value:.027}],draw:photons},
 {id:'isco-stability',title:'Innermost stable circular orbit',subtitle:'The same inward impulse on three orbiting tracers',description:'Each tracer begins with the angular momentum of its circular timelike geodesic. The same small inward radial velocity is then applied. The stable outer tracer oscillates. Inside the ISCO the orbit is unstable, while a finite inward disturbance at the marginal orbit also leads to a plunge.',model:'Schwarzschild timelike geodesics',sourceUrl:orbitText,sourceTitle:'David Tong · Geodesics in Spacetime',duration:18,controls:[{key:'kick',label:'Initial inward speed |dr/dτ|',min:.001,max:.03,step:.001,value:.012}],draw:stability},
 {id:'kerr-orbit-comparison',title:'Prograde and retrograde Kerr orbits',subtitle:'Compare the two innermost stable equatorial orbits',description:'Two test particles circle at their respective innermost stable radii. Vary spin to see the orbits separate. Periods use Boyer–Lindquist time as measured at infinity. Radius and time are in geometric mass units.',model:'Exact circular Kerr orbits',sourceUrl:kerrText,sourceTitle:'Leo Stein · Kerr ISCO calculator',duration:24,controls:[spin],draw:kerr},
 {id:'kerr-ergosphere',visual:'diagram',title:'Ergosphere of a Kerr black hole',subtitle:'Where every stationary-radius observer must rotate',description:'The meridional section shows the event horizon inside the outer static-limit surface. Select an equatorial observing radius above the horizon. The bar gives the angular velocities between the two local light directions. Inside the ergosphere both point in the sense of the spin. The white tick marks zero angular velocity.',model:'Exact Kerr geometry',sourceUrl:'https://beta.duetosymmetry.com/tool/kerr-calculator-v2/',sourceTitle:'Leo Stein · Kerr calculator',duration:20,controls:[spin,{key:'height',label:'Radius above horizon (M)',min:.015,max:1.25,step:.005,value:.16}],draw:ergosphere}
];

return {ORBIT_STUDIES};
})(__modules);
__modules["geometry-metrics.js"]=(function(__modules){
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
const METRIC_STUDIES=[
 {id:'rindler-horizon',sources:['https://www.phy.olemiss.edu/~luca/Topics/st_types/rindler.html'],title:'Rindler horizon under constant acceleration',subtitle:'One rocket, two coordinate systems',description:'The same five light pulses appear in inertial and accelerating coordinates. A pulse emitted behind the future horizon misses the rocket. The late-time rocket leaves the inertial diagram but stays at a fixed Rindler position.',model:'Exact metric',duration:20,controls:[{key:'acceleration',label:'Acceleration (c/s)',min:.5,max:2,step:.1,value:1}],draw:rindler},
 {id:'cosmic-string-lensing',sources:['https://adsabs.harvard.edu/pdf/1985ApJ...288..422G'],title:'Cosmic-string double imaging',subtitle:'A straight string crosses a resolved galaxy',description:'A thin, straight string perpendicular to the line of sight removes a wedge of space. Its lens equation gives two undistorted images wherever the source overlaps the double-image strip. The dashed string position is a guide.',model:'Thin-string lens',duration:22,controls:[{key:'tension',label:'Tension Gμ/c² (×10⁻⁷)',min:.1,max:2.2,step:.1,value:1}],draw:cosmicString},
 {id:'flrw-expansion',sources:['https://www.astro.ucla.edu/~wright/cosmoall.htm'],title:'Expansion in an FLRW universe',subtitle:'A photon between comoving galaxies',description:'In a flat, matter-dominated universe the scale factor grows as cosmic time to the two-thirds power. Follow a null ray from a galaxy emitting 450 nm light. The local ruler retains its proper length while the photon wavelength grows with the scale factor.',model:'Exact metric',duration:18,controls:[{key:'redshift',label:'Arrival redshift',min:.1,max:3,step:.1,value:1}],draw:flrw},
 {id:'de-sitter-horizon',sources:['https://arxiv.org/abs/hep-th/0110007'],title:'Cosmological horizon in de Sitter spacetime',subtitle:'Which inward light pulses can arrive?',description:'At constant expansion rate H, simultaneous inward pulses start on either side of the event horizon c/H. Their proper distances obey dD/dt = HD − c. Vary the gold source to put it inside, on, or beyond the horizon.',model:'Exact metric',duration:20,controls:[{key:'radius',label:'Gold source distance (c/H)',min:.2,max:1.6,step:.02,value:.78}],draw:deSitter},
 {id:'charged-black-hole',visual:'diagram',sources:['https://www.damtp.cam.ac.uk/user/tong/gr/grhtml/S6.html'],title:'Charged black hole — Reissner–Nordström geometry',subtitle:'The inner and outer horizons',description:'Change charge at fixed mass. The metric function crosses zero at each horizon and touches zero in the extremal case. The central singularity and idealized vacuum interior are shown in a radial section.',model:'Exact metric',duration:16,controls:[{key:'charge',label:'Charge magnitude |Q| / M',min:0,max:1,step:.01,value:.76}],draw:charged}
];

return {METRIC_STUDIES};
})(__modules);
__modules["geometry-suite.js"]=(function(__modules){
const { COLLISION_STUDIES }=__modules["geometry-collisions.js"];
const { BRIDGE_STUDIES }=__modules["geometry-bridges.js"];
const { WAVE_STUDIES }=__modules["geometry-waves.js"];
const { ORBIT_STUDIES }=__modules["geometry-orbits.js"];
const { METRIC_STUDIES }=__modules["geometry-metrics.js"];
const GEOMETRY_STUDIES=[...ORBIT_STUDIES,...COLLISION_STUDIES,...BRIDGE_STUDIES,...WAVE_STUDIES,...METRIC_STUDIES];

return {GEOMETRY_STUDIES};
})(__modules);
__modules["math-study-notes.js"]=(function(__modules){
// The key is also the permanent lesson address. Equations use geometric units
// (G = c = 1) for compact objects unless conventional units are written out.
function note(equation,...paragraphs){return {equation,paragraphs};}
const STUDY_NOTES={
 'tidal-stretching':note(
  'd²ξᵣ/dτ² = 2Mξᵣ/r³     ·     d²ξ⊥/dτ² = −Mξ⊥/r³',
  'Imagine releasing a cloud of beads whose members initially have zero velocity relative to its center. Each bead is freely falling. A ruler carried by the center measures a separation ξ between neighboring beads. Its second derivative with respect to proper time τ measures their relative acceleration.',
  'With G = c = 1, M is the central mass and r is the falling center’s areal radius. Curvature stretches a radial separation and compresses each of the two transverse separations. Halving r multiplies those tidal coefficients by eight. The dashed circle records the initial shape so you can see both changes in the falling frame.'),
 'photon-sphere':note(
  'd²u/dφ² + u = 3Mu²     ·     u = 1/r     ·     bcrit = 3√3 M',
  'An equatorial light ray in Schwarzschild spacetime can be plotted against its azimuth φ using the reciprocal radius u. For a circular ray the second derivative is zero, giving u = 3Mu². Its positive root gives r = 3M. A small disturbance then grows. To first order its perturbation obeys δu″ = δu.',
  'The impact parameter b is angular momentum divided by energy for a ray arriving from far away. Reduce the separation between the three launch parameters. Near the threshold, a ray can sweep through a large angle before its eventual capture or escape. Playback advances all rays by the same angle.'),
 'isco-stability':note(
  'V(r) = (1 − 2M/r)(1 + ℓ²/r²)     ·     (dr/dτ)² = E² − V(r)',
  'Here ℓ and E are angular momentum and energy per unit rest mass. Differentiate the radial energy equation along the orbit to obtain d²r/dτ² = −½ dV/dr. A circular orbit sits at zero slope. At a minimum, displacement to either side produces acceleration back toward the circular radius. At r = 6M the minimum and maximum meet and the restoring term vanishes.',
  'Give all three particles the same small inward velocity. The outer tracer at 7.9M oscillates about a stable orbit. At 5.3M the disturbance grows, and even the tracer starting exactly at 6M can plunge after a finite inward kick.'),
 'kerr-orbit-comparison':note(
  'Tpro/M = 2π(Rpro³ᐟ² + χ)     ·     Tretro/M = 2π(Rretro³ᐟ² − χ)',
  'R = r/M is the equatorial orbit radius in mass units, and χ = J/M² is the dimensionless spin. Each particle is placed at its own innermost stable circular orbit. These periods refer to time measured at infinity.',
  'Turn the spin down to zero. Both radii reach 6M and both periods agree, even though the particles still travel in opposite directions. Increasing spin draws the prograde orbit inward and pushes the retrograde orbit outward.'),
 'kerr-ergosphere':note(
  'rstatic(θ) = M + √(M² − a² cos²θ)     ·     r₊ = M + √(M² − a²)',
  'The spin length a = J/M sets two distinct surfaces. The horizon r₊ has constant coordinate radius. The outer static limit depends on latitude θ. They touch at the poles and separate at the equator.',
  'At fixed radius and latitude, insert Ω = dφ/dt into ds² = 0. The two roots of gφφΩ² + 2gtφΩ + gtt = 0 give the angular speeds of light. A massive observer must lie strictly between them. Move the equatorial observer into the ergosphere. Both bounds then point in the spin direction, and the zero mark falls outside the allowed interval.'),
 'black-holes-head-on-parallel':note(
  'Jinitial = 2χm²     ·     χf ≈ Jinitial/(2m)² = χ/2',
  'Take two equal masses m, each carrying spin angular momentum χm² along the collision axis. A straight approach contributes zero orbital angular momentum. With parallel arrows their angular momenta add.',
  'The spin readout divides by the square of the final mass. At χ = 0.8, doubling both the angular momentum and the component mass gives an estimated remnant spin of 0.4. This estimate neglects radiated energy and angular momentum.'),
 'black-holes-head-on-opposite':note(
  'Jinitial = (+χm²) + (−χm²) + 0 = 0',
  'Equal masses and equal, opposite axial spins allow a half-turn about a transverse axis that exchanges the holes and reverses the collision axis. Add the two signed spins and the zero orbital term. The net angular momentum vanishes even when the individual spins are large.',
  'Increase the component spin and follow the final marker. The remnant stays nonrotating in this symmetric configuration. Outgoing radiation can carry energy even when its net angular momentum vanishes.'),
 'merger':note(
  'Jf = S₁ + S₂ + L − Jrad     ·     χf = Jf/Mf²',
  'For this aligned inspiral, both spin vectors S and the orbital angular momentum L point along the same axis. At initial separation 15M the leading circular estimate gives L/M² = √15/4 for equal masses. Here M is the sum of the initial masses.',
  'The remnant readout uses a fit to numerical black-hole mergers by Barausse and Rezzolla. The orbit drawn on the grid is prescribed. Set the component spin to zero and the final marker still rotates because the orbit supplied angular momentum.'),
 'black-holes-spiral-opposite':note(
  'S₁ + S₂ = 0     ·     Jf = L − Jrad',
  'One hole spins with the orbit and the other spins against it. For equal masses and equal spin magnitudes, the intrinsic spins cancel. The initial orbital angular momentum points perpendicular to the plane and survives that cancellation.',
  'The fit first averages the two signed spins. Their mean stays zero as the slider changes. The orbital contribution then gives a fitted dimensionless remnant spin of about 0.69. Compare the opposite-spin head-on case, whose orbital contribution is zero.'),
 'white-holes-head-on-parallel':note(
  'L = 0     ·     (S₁ + S₂)/M² = χ/2',
  'A white-hole horizon reverses the causal orientation of the black-hole boundary. A positive mass m still contributes positively to the total mass M = 2m. Here the two spins point along the same global axis, giving 2χm² of intrinsic angular momentum.',
  'Watch the gap reach its minimum and compare the orbital and spin readouts. The diagram prescribes the approach up to this separation. A physical continuation would require initial data for the surrounding spacetime and its radiation.'),
 'white-holes-head-on-opposite':note(
  'L = 0     ·     S₁/M² = +χ/4     ·     S₂/M² = −χ/4',
  'Using the total mass M = 2m to scale each component’s angular momentum gives equal and opposite contributions. The two spin arrows remain visible while their sum stays zero through the straight approach.',
  'Zero total angular momentum is one constraint on initial data. It does not select a unique spacetime evolution for two approaching white-hole boundaries. The experiment holds the pair at a finite gap.'),
 'white-holes-spiral-parallel':note(
  'Jinitial/M² ≈ χ/2 + ¼√(d/M)',
  'At separation d the leading circular estimate is L = μ√(Md), where the reduced mass μ equals M/4 for an equal-mass pair. Both white-hole spins are parallel to the orbital normal, so their signed sum adds to L.',
  'Compare the initial orbital marker with the same-spin head-on experiment. The prescribed sweep introduces the orbital contribution. The displayed number describes the starting orbit, while the drawn boundary motion illustrates a hypothetical encounter.'),
 'white-holes-spiral-opposite':note(
  '(S₁ + S₂)/M² = 0     ·     Linitial/M² ≈ √15/4',
  'The two white-hole spins cancel along the orbital normal. Their centers still circle a common midpoint, carrying a leading orbital angular momentum of √15/4 in units of M² at d = 15M.',
  'Change the spin magnitude and watch which readout responds. Each component changes by the same amount in opposite directions, while the prescribed starting orbit retains its original angular momentum estimate. The subsequent strong-field outcome is unspecified.'),
 'mixed-holes-head-on-parallel':note(
  'M = mBH + mWH = 2m     ·     S₁ + S₂ = 2χm²',
  'The horizon symbols distinguish a future black-hole boundary and a past white-hole boundary. For this experiment each component has the same positive mass m. Aligned spins therefore add with the same sign despite the different horizon types.',
  'Along a straight line the two centers have no orbital angular momentum about their midpoint. The approach stops with a gap. The two opposite causal orientations alone give no mechanism for mass or spin annihilation.'),
 'mixed-holes-head-on-opposite':note(
  'S₁ + S₂ = 0     ·     Linitial = 0     ·     Minitial = 2m',
  'Here the black-hole spin and white-hole spin point in opposite directions along the collision line. Equal magnitudes cancel in the angular momentum sum. The initial masses still add.',
  'Scrub to closest approach and compare the spin arrows with the mass scale. Vanishing net spin by itself cannot establish a flat exterior or the formation of a Schwarzschild remnant in this hypothetical mixed pair.'),
 'mixed-merger':note(
  'Jinitial/M² ≈ χ/2 + √15/4',
  'Both equally massive components rotate with the orbital motion. The first term measures their combined intrinsic spin in units of total mass squared. The second estimates the initial orbital contribution at d = 15M.',
  'Follow the dark and light boundaries as they spiral inward. Their shapes designate black and white horizons. The curve is prescribed and ends at a finite separation, so the exercise assigns an initial angular momentum budget without assuming a final remnant.'),
 'mixed-holes-spiral-opposite':note(
  'Jinitial ≈ L     ·     L ≈ (M/4)√(Md)',
  'The signed intrinsic spins of the black and white components cancel normal to the orbital plane. Each moving center also contributes position crossed with momentum. Those two orbital contributions point in the same direction.',
  'Increasing the two spin magnitudes leaves the initial net budget unchanged. Compare the straight mixed encounter to isolate the effect of the orbit. Both reach a prescribed minimum separation.'),
 'white-hole-fission':note(
  't → −t     ·     p → −p     ·     J → −J',
  'Reversing a merger reverses the momenta p of matter and the angular momentum J. It also reverses the radiation boundary conditions. Outgoing wavefronts in the merger become incoming wavefronts in the reversed history.',
  'Watch a pulse converge and the single white-hole marker resolve into two separating daughters. This is a specially prepared time reversal of an axial trajectory. Generic perturbations of an isolated white hole pose a separate stability problem.'),
 'schwarzschild-bridge-slice':note(
  'z(r) = ±2√[2M(r − 2M)]     ·     dT = ±dX for radial light',
  'On the time-symmetric slice of the extended Schwarzschild spacetime, the embedding height z reproduces proper lengths around the equator. The two signs give two exterior sheets joined at the sphere r = 2M. The vertical embedding direction represents geometry of the slice.',
  'Now follow either inward light ray in Kruskal coordinates X and T. Future-directed radial light follows a 45° line and meets the future singularity. The spatial connection seen on the left therefore provides no causal route between the exteriors.'),
 'two-bridges-approach':note(
  'dlocal = (dside, dup, dnormal) → (−dside, dup, −dnormal)',
  'Each circular aperture has a local side, up, and outward-normal axis. On crossing, the ray direction d undergoes a half-turn about the up axis and is expressed in its partner’s frame. Applying the reverse map brings the ray back to its original orientation.',
  'Follow a landmark inside a cyan aperture as an amber rim approaches. Cyan links to cyan and amber to amber throughout. Only the positions and viewing angles change. This window construction illustrates two independent pairings in a flat exterior.'),
 'nearby-wormhole-mouths':note(
  'pexit = B + R(pentry − A)     ·     dexit = R dentry',
  'Here A and B are the mouth centers, and R carries a point offset or ray direction from one mouth frame to its partner’s frame with a half-turn. A ray emerging into the common exterior can strike a mouth again and undergo the same mapping.',
  'Vary orientation while holding the minimum separation fixed. The beacon can appear directly and through a mouth, while facing apertures can frame smaller views of each other. The renderer follows up to three links. The finite-gap trajectory supplies an optical experiment without prescribing a topology change.'),
 'wormhole-light-travel':note(
  'texterior = D/c     ·     tthroat = L/c     ·     |Δt| = |D − L|/c',
  'A single emission event sends two pulses to the same stationary receiver. D is the exterior optical length and L is the throat optical length. In this ultrastatic example synchronized clocks share a common time and each travel time equals path length divided by c.',
  'Lengths on the controls are light-seconds, so the numerical values also give travel times in seconds. Make the routes equally long to see both pulses register together. The curve drawn between the mouths illustrates the route and carries no independent distance scale.'),
 'gw-plus':note(
  'δLₐ/L = ½h₊ cos(2α)     ·     δLᵦ/L = −½h₊ cos(2α)',
  'Along the two transverse axes the squared length factors are 1 + h₊ and 1 − h₊. Taking their square roots to first order gives fractional length changes +h₊/2 and −h₊/2. For two equal arms of length L, α is the angle of arm A to the plus axis. In the long-wavelength limit a strain h₊ of 10⁻²¹ gives a 2-attometre change in each aligned 4 km arm.',
  'Rotate the arms to 45°. The ring still deforms, but the differential arm response vanishes. Visual gain magnifies the ring while the physical strain and arm readouts keep their original scale.'),
 'gw-cross':note(
  '(δLₐ − δLᵦ)/L = h× sin(2α)',
  'Cross polarization shears a transverse ring along axes rotated 45° from the plus axes. Its strain h× contributes to the differential arm signal through sin(2α), where α is the orientation of arm A in the drawing.',
  'Start with horizontal and vertical arms. Their first-order length changes vanish even as the ring shears. Rotate the detector by 45° and the same wave now produces the maximum differential response.'),
 'gw-circular':note(
  'h₊ = h₀ cos(ωt)     ·     h× = h₀ sin(ωt)',
  'Equal amplitudes h₀ with a quarter-cycle phase offset produce circular polarization. The principal stretching direction turns through half the strain phase because an ellipse has the same axes after a 180° turn.',
  'Follow a single mass around its reference position, then watch the whole ring. Rotating the arms shifts the phase of their differential signal. For this normally incident ideal circular wave the response amplitude stays the same.'),
 'gw-merger-waveform':note(
  'Δt = 1/4096 s     ·     ΔLₐ − ΔLᵦ = L hdet',
  'Each sampled value hdet is the dimensionless strain of the published GW150914 numerical-relativity template projected onto Hanford. The display interpolates between 1,009 samples spaced about 0.244 milliseconds apart. The source sketch follows the template phase.',
  'Scrub across the crest of the chirp and compare the spacing and height of peaks during ringdown. The arm diagram treats this single projected component as a plus wave to illustrate a response. Recovering both sky polarizations would require more information.'),
 'gw-memory':note(
  'Δh = hafter − hbefore     ·     ΔLₐ/L = ½Δh cos(2α)',
  'An oscillatory burst rides on a gradual strain step in this model. After the oscillations decay, the step leaves a net change Δh between the initial and final states. The distance between free masses can retain a permanent offset.',
  'Scrub past the end of the burst. Compare the final ring with the dashed initial ring and read the remaining differential arm displacement. Its size depends on detector angle, even though the imposed wave memory is unchanged.'),
 'rindler-horizon':note(
  'x = L cosh(aτ/c)     ·     ct = L sinh(aτ/c)     ·     L = c²/a',
  'A rocket with constant proper acceleration a traces a hyperbola in inertial coordinates x and ct. Its own clock reads τ. A right-moving light pulse obeys x − ct = k, fixed by its emission event. The rocket’s x − ct approaches zero from above.',
  'A pulse emitted with k ≤ 0 can never catch the rocket. The accelerated-coordinate plot puts the rocket at a fixed position and covers only its Rindler wedge. Compare which pulses intersect the rocket in the two coordinate systems.'),
 'cosmic-string-lensing':note(
  'δ = 8πGμ/c²     ·     Δθ = δ Dₗₛ/Dₛ',
  'An ideal thin, straight cosmic string with mass per unit length μ produces a conical angular deficit δ. With the string perpendicular to the line of sight, a point source behind the string can send light along two paths. Their apparent angular separation Δθ depends on the lens–source distance relative to the observer–source distance.',
  'The diagram fixes Dₗₛ/Dₛ at one half. Raise the dimensionless tension Gμ/c² to widen the duplicated strip. Follow a spiral arm as the string passes over it. Each portion that appears twice retains its original surface brightness.'),
 'flrw-expansion':note(
  'a(t) ∝ t²ᐟ³     ·     dχ/dt = c/a(t)     ·     1 + z = λobs/λemit = aobs/aemit',
  'In this flat, matter-dominated universe the two galaxies have fixed comoving coordinates χ. Their proper separation grows with the scale factor a(t). A radial light ray covers progressively less comoving distance per unit cosmic time, although its locally measured speed is c.',
  'The emitted wavelength is 450 nm. Select arrival redshift z = 1 and the scale factor doubles over the trip, giving a received wavelength of 900 nm. Compare the increasing separation of the galaxies with the short local rulers, whose proper lengths stay fixed.'),
 'de-sitter-horizon':note(
  'dD/dt = HD − c     ·     D(t) = c/H + (D₀ − c/H) eᴴᵗ',
  'D is an inward photon’s proper distance from the observer on a slice of constant cosmic time. De Sitter expansion has constant H. Write D = aχ. Differentiating gives dD/dt = HD + a dχ/dt. For an inward ray a dχ/dt = −c, so the two terms cancel at D = c/H.',
  'Move the gold emitter across the horizon and compare its pulse with the two references. An interior pulse eventually reaches D = 0. A pulse emitted exactly on the horizon stays there, and an exterior pulse moves to greater proper distance.'),
 'charged-black-hole':note(
  'f(r) = 1 − 2M/r + Q²/r²     ·     r± = M ± √(M² − Q²)',
  'The static Reissner–Nordström solution describes a spherically symmetric charged black hole in electrovacuum. In geometric units M and charge Q have dimensions of length. Set f(r) = 0 and multiply by r² to obtain r² − 2Mr + Q² = 0. Its positive roots give the horizon radii.',
  'At Q = 0 only the Schwarzschild horizon at 2M remains. Increasing |Q| separates the inner horizon from the singular center and moves the outer horizon inward. At |Q| = M both roots coincide and the curve touches zero. The diagram displays the ideal solution’s interior.')
};

// Evidence describes the particular claim being illustrated, independently
// of whether its equation is exact for the chosen geometry.
function evidence(label,condition){return {label,condition};}
const ideal=condition=>evidence('Idealized solution',condition);
const hypothetical=condition=>evidence('Speculative construction',condition);
const headOn=condition=>evidence('Idealized encounter',condition);
const inspiral=condition=>evidence('Observed phenomenon · modeled example',condition);
const whitePair=hypothetical('Requires a spacetime containing two white-hole past horizons. Their approach is prescribed. No initial data or evolution establishing this encounter is supplied, and no white hole has been identified.');
const mixedPair=hypothetical('Requires initial data containing a black-hole future horizon and a white-hole past horizon. A white hole has no established astrophysical formation mechanism. The plotted paths specify a viewing geometry only.');
const STUDY_EVIDENCE={
 'newton-einstein-apple':evidence('Experimentally tested','An accelerometer measures support while the apple is held and reads zero during free fall in vacuum. The uniform-field approximation applies over a short drop. Tidal differences require measurements at separated points.'),
 'tidal-stretching':evidence('Tested effect · idealized field','Gravity gradients are measurable. These coefficients follow for nearby freely falling particles around a spherical, nonrotating mass, with a cloud small enough for linear geodesic deviation.'),
 'photon-sphere':ideal('The radius 3GM/c² follows for a spherical, nonrotating black hole. Telescope images resolve emission around a central brightness depression. The colored lines here are calculated individual light rays.'),
 'isco-stability':ideal('Assumes freely orbiting particles outside a Schwarzschild black hole. Interpreting real disk emission using the innermost stable orbit also requires a model of gas pressure, radiation, and magnetic stresses.'),
 'kerr-orbit-comparison':ideal('These radii and periods follow for test particles on equatorial circular geodesics of an isolated Kerr black hole. Astronomers infer spin from observations using additional orbit or emission models.'),
 'kerr-ergosphere':ideal('An isolated rotating Kerr geometry predicts a region outside the horizon where holding fixed azimuth is impossible. Its exact plotted boundary is calculated from the metric.'),
 'black-holes-head-on-parallel':headOn('The illustration assumes equal masses, parallel axial spins and zero orbital angular momentum. Its spin estimate neglects losses to gravitational radiation.'),
 'black-holes-head-on-opposite':headOn('An exactly axial collision with equal and opposite spins has a symmetry that forces the final angular momentum to vanish. A small departure from those conditions can leave a rotating remnant.'),
 merger:inspiral('Gravitational-wave observations establish that black holes inspiral and merge. The drawn orbit is schematic and the final spin comes from a fit to numerical solutions for binaries.'),
 'black-holes-spiral-opposite':inspiral('Gravitational waves establish binary black-hole mergers. Equal masses and exactly opposite spins are chosen here to isolate the angular momentum contributed by the orbit.'),
 'white-holes-head-on-parallel':whitePair,
 'white-holes-head-on-opposite':whitePair,
 'white-holes-spiral-parallel':whitePair,
 'white-holes-spiral-opposite':whitePair,
 'mixed-holes-head-on-parallel':mixedPair,
 'mixed-holes-head-on-opposite':mixedPair,
 'mixed-merger':mixedPair,
 'mixed-holes-spiral-opposite':mixedPair,
 'white-hole-fission':hypothetical('A time-reversed merger requires reversing the radiation and the initial and final boundary data as well as the velocities. No such astrophysical system has been identified.'),
 'schwarzschild-bridge-slice':ideal('The eternal vacuum Schwarzschild solution has two exterior regions. Its time-symmetric spatial connection is nontraversable. An ordinary star collapsing in one exterior does not supply the second exterior drawn here.'),
 'two-bridges-approach':hypothetical('Two independent, open traversable throats are assumed. Classical static flaring throats require a violation of the null energy condition. This optical mapping provides no stress tensor, stability calculation, or mechanism to move them.'),
 'nearby-wormhole-mouths':hypothetical('Requires one stable traversable throat opening twice into the same exterior. Classical static flaring throats need stresses violating the null energy condition. The rotating apertures demonstrate possible sightlines in an imposed geometry.'),
 'wormhole-light-travel':hypothetical('Requires stationary synchronized mouths, an open traversable throat and a common time coordinate with unit lapse along both routes. No traversable throat has been observed.'),
 'gw-plus':evidence('Tested theory · idealized signal','Detectors measure differential strain. This pure plus component is one basis pattern in weak-field general relativity, evaluated for a plane wave perpendicular to short detector arms.'),
 'gw-cross':evidence('Tested theory · idealized signal','Plus and cross are two basis tensors defined relative to chosen sky axes. This pure cross waveform isolates how rotating the arms changes their differential signal.'),
 'gw-circular':evidence('Tested theory · idealized signal','Equal-amplitude tensor components in quadrature give this ideal circular wave. Inferring a real source’s polarization requires detector projections and a source or signal model.'),
 'gw-merger-waveform':evidence('Observed event · fitted waveform','Hanford and Livingston recorded GW150914. The curve here samples a numerical-relativity waveform projected onto Hanford, so it shows the modeled signal without the detector noise.'),
 'gw-memory':evidence('Predicted effect · illustrative signal','General relativity predicts a lasting displacement after some wave bursts. The size and shape of the step in this exercise are chosen to show how two freely falling masses retain a new separation.'),
 'rindler-horizon':ideal('This horizon belongs to an observer who continues to accelerate forever in flat spacetime. Ending the acceleration changes which later signals can reach the observer.'),
 'cosmic-string-lensing':hypothetical('Requires a nearly straight cosmic string with the specified tension crossing the line of sight. No confirmed cosmic string has been identified. The model treats its core as negligibly thin.'),
 'flrw-expansion':evidence('Observed expansion · idealized model','Galaxy redshifts and distance measurements support cosmic expansion. The plotted power law applies in a spatially flat universe filled with pressureless matter and a vanishing cosmological constant.'),
 'de-sitter-horizon':ideal('An empty universe with a positive cosmological constant has constant H and an event horizon at c/H. Our measured expansion history includes matter and has a changing H.'),
 'charged-black-hole':ideal('This solution requires spherical symmetry, a persistent electric charge, and electrovacuum outside the source. Astrophysical plasma tends to neutralize large charge. The inner horizon is sensitive to perturbations.')
};

return {STUDY_NOTES,STUDY_EVIDENCE};
})(__modules);
__modules["math-apple.js"]=(function(__modules){
// The two charts share one Earth-frame height history. A projective change of
// drawing coordinates fans the relativistic grid and preserves straight lines.
const release = 0.30;
const traceSeconds = 3.6;
const gridHeight = 0.32;
const fallCoefficient = gridHeight / (1 - release) ** 2;
const colors = {
  ink: '#deedf5', muted: '#9ab1c3', grid: '#385568', minor: '#283f50',
  support: '#68e99b', weight: '#ff726e', path: '#8cd9ef', paper: '#09131e'
};

function fallingDepth(u) {
  return (Math.max(0, u - release) / (1 - release)) ** 2;
}

function appleFrame(seconds) {
  const u = Math.max(0, Math.min(1, seconds / traceSeconds));
  return {u, depth: fallingDepth(u), supported: u < release};
}

function appleChartPoint(einstein, u, depth) {
  if (!einstein) return [u, gridHeight * depth];
  // This first map expresses Earth-fixed heights in a freely falling frame.
  // A released apple's quadratic height term cancels the grid's quadratic lift.
  const y = gridHeight * depth - fallCoefficient * u * u;
  const perspective = 1 - 0.55 * y;
  return [u / perspective, y / perspective];
}

function polyline(ctx, points, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  ctx.stroke();
}

function arrow(ctx, x, y, dx, dy, color, width) {
  const len = Math.hypot(dx, dy);
  const ex = x + dx, ey = y + dy;
  const nx = dx / len, ny = dy / len;
  const head = Math.min(len * .44, width * 3.2), wing = head * .60;
  polyline(ctx, [[x, y], [ex - nx * head * .55, ey - ny * head * .55]], color, width);
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - nx * head - ny * wing, ey - ny * head + nx * wing);
  ctx.lineTo(ex - nx * head + ny * wing, ey - ny * head - nx * wing);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

function label(ctx, text, x, y, size, weight, color, align = 'left') {
  ctx.fillStyle = color; ctx.font = weight + ' ' + size + 'px system-ui,sans-serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y);
}

function apple(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.scale(r, r);
  polyline(ctx, [[-.06,-.54],[.01,-1.01],[.25,-1.31]], '#bba279', .15);
  ctx.beginPath(); ctx.moveTo(.03,-.96);
  ctx.bezierCurveTo(.14,-1.32,.55,-1.32,.71,-1.24);
  ctx.bezierCurveTo(.56,-1.00,.39,-.92,.03,-.96);
  ctx.fillStyle = '#75ac70'; ctx.fill();
  const skin = ctx.createRadialGradient(-.38,-.42,.04,.03,.06,1.25);
  skin.addColorStop(0,'#ffb69a'); skin.addColorStop(.25,'#e96553');
  skin.addColorStop(.68,'#bb3742'); skin.addColorStop(1,'#771f36');
  ctx.fillStyle = skin; ctx.strokeStyle = '#873441'; ctx.lineWidth = .10;
  ctx.beginPath(); ctx.moveTo(0,-.62);
  ctx.bezierCurveTo(.48,-.99,1.17,-.64,.94,.10);
  ctx.bezierCurveTo(.81,.65,.55,1.03,.14,.91);
  ctx.bezierCurveTo(-.10,.77,-.28,1.03,-.55,.80);
  ctx.bezierCurveTo(-.90,.44,-1.15,-.25,-.83,-.59);
  ctx.bezierCurveTo(-.64,-.83,-.34,-.83,0,-.62);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

function drawPanel(ctx, w, h, state, einstein) {
  const small = w < 235, pad = small ? 10 : 15;
  const cx = pad + (small ? 16 : 23), sx = w - cx - pad;
  const graphTop = Math.max(32, h * .145), graphBottom = h - (small ? 44 : 50);
  const sy = Math.max(1, Math.min((graphBottom - graphTop) / .96, sx * 1.25));
  const y0 = .5 * (graphTop + graphBottom) + .045 * sy;
  const point = (u, d) => {
    const [x,y] = appleChartPoint(einstein, u, d);
    return [cx + x * sx, y0 + y * sy];
  };
  const titleSize = Math.max(13, Math.min(21, w * .075));
  label(ctx, einstein ? 'Einstein' : 'Newton', w / 2, Math.max(titleSize, h * .073), titleSize, 600, colors.ink, 'center');

  // Fixed-height lines and equal-time slices share the apple's coordinates.
  const top = -.16, bottom = 1.10;
  const heightCurve = (d, end = 1) => Array.from({length:41}, (_,i) => point(end * i / 40, d));
  const rim = [...heightCurve(top), ...heightCurve(bottom).reverse()];
  ctx.beginPath(); rim.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath(); ctx.fillStyle = '#102131'; ctx.fill();
  for (let i = 0; i <= 6; i++) {
    polyline(ctx, heightCurve(top + (bottom - top) * i / 6), i % 2 ? colors.minor : colors.grid, .85);
  }
  for (let i = 0; i <= 12; i++) {
    polyline(ctx, [point(i/12,top), point(i/12,bottom)], i % 2 ? colors.minor : colors.grid, .85);
  }

  const track = u => point(u, fallingDepth(u));
  const history = Array.from({length:61}, (_,i) => track(state.u * i / 60));
  polyline(ctx, history, colors.path, small ? 1.8 : 2.25);
  const arrowSize = Math.max(5.0, Math.min(13.5, Math.min(sx,sy) * .066));
  const samples = small ? 15 : 24;
  for (let i = 1; i / samples <= state.u; i++) {
    const u = i / samples, d = fallingDepth(u), [x,y] = point(u,d);
    const [belowX,belowY] = point(u,d+.01);
    const length = Math.hypot(belowX-x,belowY-y);
    const dx = arrowSize * (belowX-x) / length, dy = arrowSize * (belowY-y) / length;
    if (u < release) arrow(ctx,x,y,-dx,-dy,colors.support,small ? .95 : 1.2);
    if (!einstein) arrow(ctx,x,y,dx,dy,colors.weight,small ? .95 : 1.2);
  }
  const [frontX,frontY] = track(state.u);
  ctx.fillStyle = colors.path; ctx.beginPath(); ctx.arc(frontX,frontY,small ? 2.0 : 2.65,0,2*Math.PI); ctx.fill();

  // The separate apple acts as a laboratory-height indicator, as in the clip.
  const appleX = pad + (small ? 4 : 6), appleY = y0 + gridHeight * state.depth * sy;
  const r = small ? 4.3 : 6.3, liveLen = Math.max(9, arrowSize * 1.55);
  if (state.supported) arrow(ctx,appleX,appleY-r*1.35,0,-liveLen,colors.support,small ? 1.5 : 2.1);
  if (!einstein) arrow(ctx,appleX,appleY+r,0,liveLen,colors.weight,small ? 1.5 : 2.1);
  apple(ctx,appleX,appleY,r);

  const [tx,ty] = point(0,bottom);
  const axisY = ty + (small ? 10 : 13);
  const axisFont = small ? 9 : 11;
  label(ctx,'time',cx,axisY,axisFont,500,colors.muted);
  const axisX = tx + (small ? 23 : 29);
  arrow(ctx,axisX,axisY,small ? 16 : 25,0,colors.muted,1.15);
  const [hx,hy] = point(1,.42), [upperX,upperY] = point(1,.3);
  const angle = Math.atan2(upperY-hy,upperX-hx);
  const margin = small ? 4 : 8;
  ctx.save(); ctx.translate(hx-Math.sin(angle)*margin,hy+Math.cos(angle)*margin); ctx.rotate(angle);
  label(ctx,'height',0,0,axisFont,500,colors.muted,'center');
  ctx.restore();
  const held = state.supported;
  const caption = einstein ? (held ? 'Support only' : 'Force-free') : (held ? 'Forces balance' : 'Gravity only');
  label(ctx,caption,w/2,h-16,small ? 11 : 13,600,einstein && !held ? colors.ink : held ? colors.support : colors.weight,'center');
}

function drawApple(ctx, w, h, time) {
  const state = appleFrame(time);
  ctx.save(); ctx.fillStyle = colors.paper; ctx.fillRect(0,0,w,h);
  polyline(ctx,[[w/2,13],[w/2,h-12]],'#2c4658',1);
  drawPanel(ctx,w/2,h,state,false); ctx.translate(w/2,0); drawPanel(ctx,w/2,h,state,true);
  ctx.restore();
}

const APPLE_STUDY = {
  id: 'newton-einstein-apple', title: 'The falling apple · Newton and Einstein',
  subtitle: 'Newtonian forces and Einsteinian free fall',
  model: 'Local uniform-field comparison', duration: 5.52, controls: [],
  description: 'Two apples fall together. Time advances to the right on both charts. Green arrows show upward support. Red arrows show Newtonian gravity. The apple left of each grid shows its present height, and the light-blue trace records its history.',
  equation: 'm d²y/dt² = N − mg     ·     ∇ᵤu = 0 in free fall',
  formula: 'm\\ddot{y}=N-mg,\\qquad a^\\mu=u^\\nu\\nabla_\\nu u^\\mu=0\\quad\\text{(free fall)}',
  writeup: 'Take height y upward. While the apple is held, the support force N equals its Newtonian weight mg. At release N drops to zero, so its height decreases by ½gΔt². In relativity an accelerometer on the held apple reads about g upward. Once released, it reads zero as the apple follows a geodesic. The symbol ∇ᵤu denotes the change of its four-velocity u along that path, accounting for the coordinates. On the right, lines of fixed Earth-frame height bend away from that straight free-fall path. The curved grid illustrates a choice of coordinates near Earth. Measuring tidal differences between nearby falling paths would reveal spacetime curvature.',
  sourceUrl: 'https://www.einstein-online.info/en/spotlight/geometry_force/',
  sourceTitle: 'Einstein Online · Gravity from weightlessness to curvature',
  draw: drawApple
};

return {appleFrame,appleChartPoint,APPLE_STUDY};
})(__modules);
__modules["math-blackhole-demos.js"]=(function(__modules){
// Inline notebook figures. Length and time use G = c = M = 1 wherever marked.
const TAU = 2 * Math.PI;
const ink = '#deedf5', muted = '#9ab1c3', blue = '#78d8ee', gold = '#ffc585', rose = '#eb94a4', grid = '#2c4658';
const control = (key, label, min, max, step, value) => ({ key, label, min, max, step, value });
const reuse = (sectionId, id) => ({ sectionId, reuse: id });
function line(c, points, color, width = 1) {
  c.beginPath();
  points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function circle(c, x, y, r, color, fill = false, width = 1) {
  c.beginPath(); c.arc(x,y,r,0,TAU);
  if (fill) { c.fillStyle = color; c.fill(); }
  else { c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
}
function label(c, x, y, value, color = ink, align = 'center', size = 12) {
  c.font = '500 '+size+'px system-ui, sans-serif'; c.textAlign = align;
  c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(value,x,y);
}
function figure(sectionId, id, title, description, controls, paint) {
  return { sectionId, id, title, subtitle: title, model: 'Interactive calculation', description, controls, duration: 12,
    draw(c,w,h,time,p) {
      // Fixed design coordinates keep narrow screens legible without distorting circles.
      c.fillStyle = '#09131e'; c.fillRect(0,0,w,h);
      const scale = Math.min(w/340,h/196);
      if (scale <= 0) return;
      c.save(); c.translate(w/2-170*scale,h/2-98*scale); c.scale(scale,scale);
      try { paint(c,time,p); } finally { c.restore(); }
    }
  };
}
function clock(c,x,y,r,seconds,color,name) {
  circle(c,x,y,r,color);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    line(c,[[x+(r-4)*Math.sin(a),y-(r-4)*Math.cos(a)],[x+r*Math.sin(a),y-r*Math.cos(a)]],grid);
  }
  const a=TAU*seconds/12;
  line(c,[[x,y],[x+(r-7)*Math.sin(a),y-(r-7)*Math.cos(a)]],color,2);
  circle(c,x,y,2,color,true); label(c,x,y+r+13,name,color);
  label(c,x,y+r+30,seconds.toFixed(2)+' s',ink);
}
function radialRays(whiteHole) {
  return (c,t,p)=>{
    // Horizon-penetrating PG coordinates, plotted in units of the Schwarzschild radius.
    const x = r => 24+88*r, y = u => 155-44*u;
    line(c,[[x(1),18],[x(1),159]],gold);
    label(c,x(1),175,'Horizon',gold);
    line(c,[[x(0),157],[320,157]],grid);
    label(c,315,175,'Radius →',muted,'right');
    label(c,15,12,'Time ↑',muted,'left');
    for(const [sign,color] of [[1,blue],[-1,rose]]){
      let r=p.r, elapsed=0;
      const speed=v=>(whiteHole?1:-1)/Math.sqrt(Math.max(.02,v))+sign;
      const points=[[x(r),y(0)]];
      const steps=Math.floor(t/12*305);
      for(let i=0;i<steps;i++){
        // Midpoint integration. End the trajectory at the chart boundary.
        const dt=.01, next=r+dt*speed(r+.5*dt*speed(r));
        if(next<.035 || next>3.3) break;
        elapsed+=dt; r=next; points.push([x(r),y(elapsed)]);
      }
      line(c,points,color,2); circle(c,x(r),y(elapsed),3,color,true);
    }
    circle(c,x(p.r),y(0),3,ink,true);
    label(c,300,14,'Outward aim',blue,'right',11);
    label(c,300,29,'Inward aim',rose,'right',11);
  };
}
const clocks=figure('math-section-02','static-clock-rate','Two clocks outside a Schwarzschild hole',
  'A supported clock held at radius r accumulates √(1 − 2M/r) seconds per second on the distant clock. Moving it closer to the horizon makes the difference visible.',[
  control('r','Supported clock radius (M)',2.05,20,.05,4)],
  (c,t,{r})=>{clock(c,90,76,43,t,blue,'Distant clock');clock(c,250,76,43,t*Math.sqrt(1-2/r),gold,'Supported clock');label(c,170,175,'Local rate  '+Math.sqrt(1-2/r).toFixed(3)+' × distant rate',muted);});
const gridLight=figure('model-notes','ray-and-grid','Light crossing an infalling grid',
  'Ingoing Painlevé–Gullstrand coordinates give radial light speeds dr/dt = −√(2M/r) ± 1. Emit two light pulses at one event and follow the radial directions on the time–radius diagram.',[
  control('r','Emission radius (horizon radii)',1.03,2.5,.01,1.35)],radialRays(false));
const white=figure('math-section-08','white-radial-rays','Light inside a white-hole horizon',
  'The time-reversed Painlevé–Gullstrand chart has dr/dt = +√(2M/r) ± 1. Inside the past horizon even a future light ray aimed inward initially moves to larger areal radius. The outgoing ray can escape to the exterior.',[
  control('r','Emission radius (horizon radii)',.3,.95,.01,.62)],radialRays(true));
const interior=figure('math-section-interior','interior-radial-rays','Where can a signal go inside?',
  'Inside a Schwarzschild future horizon even outward-aimed light proceeds toward smaller radius. In the regular ingoing Painlevé–Gullstrand chart the two slopes are dr/dt = −√(2M/r) ± 1. The curves end as they approach the singularity.',[
  control('r','Emission radius (horizon radii)',.35,.99,.01,.83)],radialRays(false));
const lens=figure('math-section-weak','weak-field-deflection','Bending a grazing ray',
  'The leading weak-field deflection is α ≈ 4GM/(bc²). A thin-lens sketch joins the incoming and outgoing asymptotes at the lens plane. The plotted angle is enlarged by ten so that the change is visible.',[
  control('b','Impact parameter (GM/c²)',60,160,1,90)],
  (c,t,{b})=>{
    const y=123-b*.4,angle=10*4/b;
    circle(c,160,123,11,gold,true);line(c,[[160,35],[160,148]],grid);line(c,[[12,y],[326,y]],grid);
    const pos=x=>[x,y+(x>160?(x-160)*Math.tan(angle):0)];
    line(c,[pos(12),pos(160),pos(326)],blue,2);circle(c,...pos(12+314*t/12),4,ink,true);
    label(c,14,18,'Thin-lens ray',blue,'left');label(c,170,178,'Physical deflection  '+(4/b*180/Math.PI).toFixed(2)+'°',gold);
  });
const collapse=figure('math-section-stellar','contraction-angular-momentum','Why a contracting star spins up',
  'A uniformly contracting sphere of fixed mass conserves angular momentum when no torque acts. Its moment of inertia scales as R², so ω = ω₀(R₀/R)². Follow the same surface marker throughout contraction.',[
  control('f','Final / initial radius',.3,.85,.05,.5)],
  (c,t,{f})=>{
    const u=t/12,R=1-(1-f)*u,angle=TAU*1.5*u/R,x=106,y=95,k=69;
    circle(c,x,y,k,grid);circle(c,x,y,k*R,'#734a34',true);circle(c,x,y,k*R,gold);
    const ex=x+k*R*Math.cos(angle),ey=y+k*R*Math.sin(angle);
    line(c,[[x,y],[ex,ey]],gold);circle(c,ex,ey,4,ink,true);
    label(c,204,60,'Radius / initial',muted,'left');label(c,204,79,R.toFixed(2),blue,'left',18);
    label(c,204,109,'Spin / initial',muted,'left');label(c,204,129,(1/(R*R)).toFixed(2)+'×',gold,'left',18);
    label(c,170,180,'Torque-free contraction',muted);
  });
const flight=figure('math-section-flight','cruise-proper-time','Proper time on a coasting ship',
  'Flat spacetime at constant speed v gives Δτ = Δt √(1 − v²/c²). Each dial shows elapsed time between the same departure and current ship event, using the reference frame’s coordinate time and the ship’s own clock.',[
  control('v','Cruise speed (fraction of c)',0,.99,.01,.8)],
  (c,t,{v})=>{clock(c,90,76,43,t,blue,'Reference frame');clock(c,250,76,43,t*Math.sqrt(1-v*v),gold,'Ship clock');label(c,170,176,'Lorentz factor  γ = '+(1/Math.sqrt(1-v*v)).toFixed(2),muted);});
const cylinder=figure('math-section-cylinder','rotating-habitat','Why the habitat floor feels heavy',
  'This end-on inertial view tracks a floor marker on a 720 km cylinder. Its velocity points along the tangent and its acceleration points toward the axis. Arrows show directions. At a 28.4 minute period the floor supplies about one Earth gravity. Playback compresses time.',[
  control('period','Rotation period (minutes)',20,60,.2,28.4)],
  (c,t,{period})=>{
    const x=106,y=98,r=66,a=TAU*t/12*28.4/period;
    circle(c,x,y,r,muted,false,3);
    for(let i=0;i<16;i++){
      const v=a+TAU*i/16,cs=Math.cos(v),sn=Math.sin(v);
      line(c,[[x+(r-7)*cs,y+(r-7)*sn],[x+r*cs,y+r*sn]],muted);
    }
    const dx=Math.cos(a),dy=Math.sin(a),px=x+r*dx,py=y+r*dy;
    function arrow(ax,ay,color){const hx=px+ax,hy=py+ay;line(c,[[px,py],[hx,hy]],color,2);line(c,[[hx-ax*.2-ay*.11,hy-ay*.2+ax*.11],[hx,hy],[hx-ax*.2+ay*.11,hy-ay*.2-ax*.11]],color,2);}
    arrow(-34*dy,34*dx,blue);arrow(-40*dx,-40*dy,gold);circle(c,px,py,4,ink,true);
    label(c,202,68,'Tangential velocity',blue,'left');label(c,202,90,'Inward acceleration',gold,'left');
    label(c,202,125,(720000*(TAU/(period*60))**2/9.80665).toFixed(2)+' g',ink,'left',19);
  });
const habitat=figure('math-section-habitat','shell-temperature','Radiating the same luminosity from a larger shell',
  'An ideal complete shell reradiating one solar luminosity outward has T = [L☉/(4πσr²)]¼. The moving packets trace starlight to the shell; their flight is compressed for display. A larger radiating area lowers the effective temperature.',[
  control('au','Shell radius (AU)',.25,2,.05,1)],
  (c,t,{au})=>{
    const x=98,y=98,r=au*34+9;
    circle(c,x,y,r,blue,false,2);circle(c,x,y,6,gold,true);
    for(let i=0;i<18;i++){const a=TAU*i/18,d=6+(r-6)*((t/3+i*.307)%1);circle(c,x+d*Math.cos(a),y+d*Math.sin(a),1.6,gold,true);}
    label(c,193,65,'Shell radius',muted,'left');label(c,193,86,au.toFixed(2)+' AU',blue,'left',18);
    label(c,193,116,'Effective temperature',muted,'left');label(c,193,138,Math.round(393.62/Math.sqrt(au))+' K',gold,'left',18);
    label(c,170,181,'One solar luminosity emitted outward',muted);
  });
const catalog=figure('math-section-catalog','catalog-orbital-phases','An orbital period does not set today’s position',
  'Earth and Mars follow circular illustrative orbits with mean radii of 1 and 1.524 AU and periods of 365.256 and 686.980 days. The slider changes only Mars’s starting phase. Mean orbital data alone do not identify the current sky position.',[
  control('phase','Mars starting phase (degrees)',0,360,1,96)],
  (c,t,{phase})=>{
    const x=108,y=95,s=44,days=t/12*365.256*2;
    circle(c,x,y,5,gold,true);
    for(const [r,period,offset,color] of [[1,365.256,0,blue],[1.524,686.98,phase*Math.PI/180,rose]]){
      circle(c,x,y,s*r,grid);const a=TAU*days/period+offset;
      circle(c,x+s*r*Math.cos(a),y-s*r*Math.sin(a),4,color,true);
    }
    label(c,205,62,'Earth · 1.000 AU',blue,'left'); label(c,205,87,'Mars · 1.524 AU',rose,'left');
    label(c,205,129,'Day '+Math.floor(days),ink,'left',17);label(c,170,181,'Illustrative starting phases',muted);
  });
catalog.sourceUrl = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html';
catalog.sourceTitle = 'NASA · Mars and Earth orbital data';
const BLACKHOLE_DEMOS = [
  clocks, reuse('math-spin','kerr-ergosphere'), reuse('math-section-04','kerr-orbit-comparison'),
  gridLight, reuse('math-section-06','tidal-stretching'), white,
  reuse('math-section-09','schwarzschild-bridge-slice'), lens, collapse, interior, flight,
  reuse('math-section-waves','gw-merger-waveform'), cylinder, habitat, catalog
];

return {BLACKHOLE_DEMOS};
})(__modules);
__modules["math-relativity-demos.js"]=(function(__modules){
// Canvas diagrams for the numbered sections of the relativity notebook.
// Axes in spacetime plots have equal scales and use c = 1.
const blue='#82d9f6',gold='#ffc985',muted='#9db7c9',grid='#284151',red='#f3a599';
const TAU=2*Math.PI;
function stroke(c,points,color=muted,width=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function dot(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
}
function ring(c,x,y,r,color,width=1){
 c.beginPath();c.arc(x,y,r,0,TAU);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function label(c,s,x,y,color=muted,size=12,align='left'){
 c.font=size+'px system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);
}
function curve(c,count,point,color,width=1.5){
 const points=[];for(let i=0;i<=count;i++)points.push(point(i/count));stroke(c,points,color,width);
}
function panel(c,w,h,title,formula){
 c.fillStyle='#07111b';c.fillRect(0,0,w,h);
 label(c,title,14,19,'#e4f1f9',w<420?13:16);
 label(c,formula,w/2,h-16,muted,w<420?11:13,'center');
}
function arrow(c,from,to,color){
 if(Math.hypot(to[0]-from[0],to[1]-from[1])<1)return;
 stroke(c,[from,to],color,2);
 const theta=Math.atan2(to[1]-from[1],to[0]-from[0]);
 stroke(c,[[to[0]-7*Math.cos(theta-.5),to[1]-7*Math.sin(theta-.5)],to,
  [to[0]-7*Math.cos(theta+.5),to[1]-7*Math.sin(theta+.5)]],color,2);
}
function dial(c,x,y,r,t,color,name){
 ring(c,x,y,r,color,2);
 for(let k=0;k<12;k++){
  const a=k*TAU/12,dx=Math.sin(a),dy=-Math.cos(a);
  stroke(c,[[x+(r-4)*dx,y+(r-4)*dy],[x+r*dx,y+r*dy]],grid,2);
 }
 const a=TAU*t/12;
 arrow(c,[x,y],[x+.71*r*Math.sin(a),y-.71*r*Math.cos(a)],color);
 dot(c,x,y,2.5,color);label(c,name,x,y+r+15,color,12,'center');
 label(c,t.toFixed(2)+' s',x,y+r+32,muted,12,'center');
}
function clocks(c,w,h,t,{beta=.8}){
 const tau=t*Math.sqrt(1-beta*beta),r=Math.min(w*.16,h*.20),y=h*.39;
 panel(c,w,h,'Clocks compared in the laboratory','τ = t √(1 − β²)     •     β = v/c');
 dial(c,.26*w,y,r,t,gold,'Laboratory');dial(c,.74*w,y,r,tau,blue,'Moving clock');
 const y0=h-35;stroke(c,[[w*.13,y0],[w*.87,y0]],grid,2);dot(c,w*.13+w*.74*beta*t/10,y0,5,blue);
 label(c,'x',w*.89,y0,muted);
}
function energy(c,w,h,t,{burn=.16}){
 const eta=burn*t,E=Math.cosh(eta),p=Math.sinh(eta),max=Math.max(2.5,Math.cosh(burn*10)*1.12);
 panel(c,w,h,'Four-momentum under constant acceleration','(E/mc²)² − (p/mc)² = 1');
 const x0=.17*w,y0=h-57,s=Math.min(w*.65/max,(y0-42)/max);
 const at=(x,y)=>[x0+s*x,y0-s*y];
 stroke(c,[at(0,max),at(0,0),at(max,0)],grid,2);
 label(c,'E/mc²',x0-8,at(0,max)[1],muted,12,'right');label(c,'p/mc',at(max,0)[0]+5,y0,muted);
 stroke(c,[at(0,0),at(max,max)],'#384e5d');
 curve(c,85,u=>{const m=u*Math.sqrt(max*max-1);return at(m,Math.hypot(1,m));},blue,2.5);
 arrow(c,at(0,0),at(p,E),gold);dot(c,...at(p,E),4,gold);
 label(c,'E/mc² = '+E.toFixed(2)+'     p/mc = '+p.toFixed(2),w/2,h-38,gold,12,'center');
}
function transport(c,w,h,t){
 panel(c,w,h,'One straight geodesic in polar coordinates','∇ᵤu = 0        ṙ = v cos θ        rθ̇ = −v sin θ');
 const r=Math.min(w*.39,(h-91)*.49),cx=w/2,cy=43+r;
 for(let j=1;j<=4;j++)ring(c,cx,cy,r*j/4,grid);
 for(let i=0;i<16;i++){const a=TAU*i/16;stroke(c,[[cx,cy],[cx+r*Math.cos(a),cy-r*Math.sin(a)]],grid);}
 const y=cy-r*.30,x=cx+(t/10*1.70-.85)*r,L=.36*r;
 stroke(c,[[cx-.9*r,y],[cx+.9*r,y]],muted);
 const theta=Math.atan2(cy-y,x-cx),cs=Math.cos(theta),sn=Math.sin(theta);
 const mid=[x+L*cs*cs,y-L*cs*sn];
 arrow(c,[x,y],mid,blue);arrow(c,mid,[x+L,y],red);arrow(c,[x,y],[x+L,y],gold);dot(c,x,y,4,gold);
 label(c,'Radial',w*.20,h-40,blue,12,'center');label(c,'Azimuthal',w*.48,h-40,red,12,'center');label(c,'Tangent',w*.77,h-40,gold,12,'center');
}
function friedmann(c,w,h,t){
 const age=1+t*.4,a=age**(2/3),H=2/(3*age),rho=1/(6*Math.PI*age*age);
 panel(c,w,h,'How a uniform dust universe expands','H² = 8πGρ/3     •     a ∝ t^(2/3)     •     ρ ∝ a⁻³');
 const cx=w/2,cy=h*.46,r=Math.min(w*.35,(h-118)*.55)*a/(5**(2/3));
 ring(c,cx,cy,r,blue,1.5);
 for(let i=0;i<85;i++){
  const angle=i*2.39996,rad=Math.sqrt((i+.5)/85)*r;
  dot(c,cx+rad*Math.cos(angle),cy+rad*Math.sin(angle),1.75,gold);
 }
 label(c,'Comoving dust sphere · fixed enclosed mass',cx,h-67,muted,12,'center');
 label(c,'a = '+a.toFixed(2)+'     H = '+H.toFixed(3)+'     Gρ = '+rho.toFixed(4),cx,h-43,blue,12,'center');
}
function staticClock(c,w,h,t,{radius=5}){
 const rate=Math.sqrt(1-2/radius),y=h*.39,r=Math.min(w*.16,h*.18);
 panel(c,w,h,'Stationary clocks at different radii','dτ/dt = √(1 − 2GM/rc²)');
 dial(c,w*.26,y,r,t,gold,'Clock at infinity');dial(c,w*.74,y,r,t*rate,blue,'Hovering clock');
 label(c,'r = '+radius.toFixed(1)+' GM/c²      clock rate = '+rate.toFixed(3),w/2,h-43,muted,12,'center');
}
function ellis(c,w,h,t,{throat=1}){
 const l=-3+6*t/10,R=Math.hypot(throat,l),at=l=>[w*.5+Math.asinh(l/throat)*throat*w*.123,Math.hypot(throat,l)*Math.min(w*.073,h*.077)];
 panel(c,w,h,'A light pulse through an ultrastatic throat','R² = ℓ² + b²       radial light: dℓ/dt = c');
 const cy=h*.50;
 for(const sign of [-1,1])curve(c,90,u=>{const [x,y]=at(-3+6*u);return [x,cy+sign*y];},blue,2);
 for(let j=-3;j<=3;j+=.5){
  const [x,y]=at(j);c.beginPath();c.ellipse(x,cy,y*.13,y,0,0,TAU);c.strokeStyle=grid;c.stroke();
 }
 const [x,y]=at(l);dot(c,x,cy-y,5,gold);
 label(c,'ℓ/b₀ = '+l.toFixed(2)+'      R/b₀ = '+R.toFixed(2),w/2,h-40,gold,12,'center');
}
const slider=(key,label,min,max,step,value)=>({key,label,min,max,step,value});
function demo(section,id,title,description,model,draw,controls=[]){
 return {id:'rel-'+id,sectionId:'rel-'+section,title,subtitle:description,description,model,duration:10,controls,draw};
}
const RELATIVITY_DEMOS=[
 demo('02','moving-clock','Time dilation','Start both clocks at their meeting event. At 0.8c, let the laboratory clock reach 5 s. The moving clock reads 3 s. Set the speed to zero and repeat to see the two readings agree.','Inertial clocks',clocks,[slider('beta','Clock speed v/c',0,.95,.05,.8)]),
 demo('03','mass-shell','Energy and momentum during a burn','The horizontal and vertical components of the gold arrow give momentum and energy. Increase the burn rate and watch its tip remain on the same hyperbola of fixed rest mass. The gray diagonal is the photon relation E = pc. Time here is onboard time.','Constant proper acceleration',energy,[slider('burn','Rapidity gain per second',.04,.24,.01,.16)]),
 {sectionId:'rel-04',reuse:'newton-einstein-apple'},
 demo('05','parallel-transport','A parallel tangent in a rotating basis','Track a freely moving point on a flat plane. Its tangent stays fixed, while its radial and azimuthal components change with the polar coordinate basis.','Flat-space geodesic',transport),
 {sectionId:'rel-06',reuse:'tidal-stretching'},
 demo('07','dust-expansion','Matter density and expansion','The outlined sphere expands with pressureless matter in a spatially flat universe with zero cosmological constant. The diagram shows a projection. H and Gρ use the initial cosmic age as the time unit.','Exact dust FLRW solution',friedmann),
 demo('09','hovering-clock','Gravitational time dilation','Both clocks are stationary. At r = 8 GM/c² the hovering clock gains about 0.87 s per second at infinity. Bring it closer and compare the two hands again.','Schwarzschild exterior',staticClock,[slider('radius','Hover radius r/(GM/c²)',2.2,16,.1,5)]),
 {sectionId:'rel-10',reuse:'kerr-orbit-comparison'},
 demo('12','ellis-radius','Crossing the Ellis throat','The light pulse advances uniformly in proper radial distance ℓ. The circumferential radius reaches its minimum b at the throat. Lengths are expressed in the fixed reference unit b₀.','Equatorial Ellis embedding',ellis,[slider('throat','Throat radius b/b₀',.5,1.5,.1,1)])
];

return {RELATIVITY_DEMOS};
})(__modules);
__modules["math-field-demos.js"]=(function(__modules){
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
const FIELD_DEMOS=[
 warp('light','Follow light in the ship frame','Forward pulses follow dξ/dt = c − vₛ(1 − f). In units c = R = 1, vary vₛ across light speed and watch the stationary light surfaces appear.','Axial null curves',8,axial,[control('beta','Bubble speed vₛ/c',.3,2.5,.05,1.6)]),
 warp('energy','Measure the energy around the wall','The violet shading gives the magnitude of the negative Eulerian energy density in a meridional slice. A probe circles the wall at r = R. At fixed radius the density varies as −sin²θ and vanishes on the travel axis.','Alcubierre stress-energy',14,energy,[wallControl]),
 warp('flight','Follow the tangent through a turn','At zero torsion and constant curvature κ, a unit-speed trajectory sweeps a circular arc with heading angle κs. The arrow shows its instantaneous tangent.','Prescribed flight kinematics',12,heading,[control('curvature','Curvature κ (inverse length)',.12,.7,.01,.49)]),
 warp('implementation','Trace rays through the display lens','A bundle of parallel rays samples the transverse acceleration used for the warp display. Adjust lens strength to change the ray paths. The central ray stays on the axis.','Illustrative compact lens',10,lens,[control('strength','Lens strength',0,3,.1,1.6)]),
 bridge('wh-03','Trace a ray past the Ellis throat','The ray follows the gradient of ln F in isotropic coordinates. An impact parameter below the throat radius b carries the ray into the second exterior; above b it returns to the first. The cursor advances in Euclidean ray arclength.','Ellis optical ray',12,ellisOptics,[control('impact','Impact parameter / b',.75,1.3,.01,1.07)]),
 bridge('wh-janus','Fly Janus between two local charts','The pod begins at rest 84 m from the entry mouth. A sinusoidal acceleration carries it through at ten seconds, then reverses to brake it across the next 84 m. Peak thrust is 2.64 m/s². The space between charts marks the change of station.','Illustrative gate itinerary',20,gate),
 bridge('wh-04','Read the traveler’s clock during a crossing','The dot shows position; the curve below gives the traveler’s clock rate relative to a stationary clock. Look for the lowest rate when the traveler crosses the throat. The slider changes b at fixed frequency to set peak speed. One round trip spans 52.4 model seconds.','Timelike path in the Ellis model',16,traveler,[control('peak','Peak speed / c',.1,.95,.05,.8)])
];

return {FIELD_DEMOS};
})(__modules);
__modules["math-animation-ui.js"]=(function(__modules){
// Only the open, visible section can run a diagram clock.
function element(tag,className,text){
 const node=document.createElement(tag);
 if(className)node.className=className;
 if(text)node.textContent=text;
 return node;
}
function button(text){
 const node=element('button','',text);
 node.setAttribute('type','button');
 return node;
}
const books=new WeakMap();
function book(container){
 if(books.has(container))return books.get(container);
 const state={player:null,plots:new Map()};
 const dialog=container.closest('dialog');
 function closePlayer(){state.player?.dispose();state.player=null;}
 // A player can be nested two levels deep. Closing either level releases it.
 container.addEventListener('toggle',event=>{
  const section=event.target;
  if(!section.open&&state.player&&section.contains(state.player.slot.host))closePlayer();
 },true);
 dialog.addEventListener('close',closePlayer);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)state.player?.pause();});
 state.show=(slot,study,auto=false)=>{
  if(state.player?.slot===slot)return;
  closePlayer();
  state.player=drawPlayer(slot,study,auto);
 };
 state.close=slot=>{if(state.player?.slot===slot)closePlayer();};
 books.set(container,state);return state;
}

function drawPlayer(slot,study,auto){
 const {host,launch}=slot;
 const figure=element('div','math-animation');
 figure.innerHTML='<div class="math-animation-plot"><canvas role="img"></canvas></div><div class="geo-clock"><button type="button" data-play aria-pressed="false">Play</button><input type="range" min="0" step="0.01" aria-label="Animation time"><output></output><button type="button" data-save>Save PNG</button></div><div class="geo-parameters"></div>';
 if(slot.caption)figure.prepend(element('p','math-figure-caption',study.description));
 host.append(figure);launch.hidden=true;
 const canvas=figure.querySelector('canvas'),play=figure.querySelector('[data-play]');
 const scrub=figure.querySelector('.geo-clock input'),elapsed=figure.querySelector('output');
 canvas.setAttribute('aria-label',study.description||study.title);
 if(study.staticFigure){play.remove();scrub.remove();elapsed.remove();}
 else scrub.setAttribute('max',String(study.duration));
 let time=slot.time||0,frame=0,last=null,playing=false,disposed=false;
 const params=slot.params;
 function draw(){
  if(disposed||!host.closest('dialog')?.open)return;
  const box=canvas.getBoundingClientRect(),w=box.width,h=box.height;
  if(w<1||h<1)return;
  const ratio=Math.min(2,window.devicePixelRatio||1),width=Math.round(w*ratio),height=Math.round(h*ratio);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const c=canvas.getContext('2d');
  if(!c)return;
  c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);c.save();
  try{study.draw(c,w,h,time,params);}finally{c.restore();}
  scrub.value=time;elapsed.textContent=time.toFixed(1)+' s';
 }
 function setPlaying(next){
  playing=next;last=null;cancelAnimationFrame(frame);frame=0;
  play.textContent=next?'Pause':'Play';play.setAttribute('aria-pressed',String(next));
  if(next)frame=requestAnimationFrame(tick);
 }
 function tick(now){
  if(!playing||disposed)return;
  if(document.hidden||!host.closest('details')?.open||!host.closest('dialog')?.open){setPlaying(false);return;}
  if(last!==null)time=(time+Math.min(.12,(now-last)/1000))%study.duration;
  last=now;draw();frame=requestAnimationFrame(tick);
 }
 for(const control of study.controls||[]){
  const label=element('label'),slider=element('input'),value=element('output');
  slider.setAttribute('type','range');
  for(const key of ['min','max','step'])slider.setAttribute(key,String(control[key]));
  params[control.key]??=Number(control.value);
  slider.value=params[control.key];value.textContent=slider.value;
  label.append(element('span','',control.label),slider,value);
  figure.querySelector('.geo-parameters').append(label);
  slider.addEventListener('input',()=>{params[control.key]=Number(slider.value);value.textContent=slider.value;draw();});
 }
 play.addEventListener('click',()=>setPlaying(!playing));
 scrub.addEventListener('input',()=>{setPlaying(false);time=Number(scrub.value);draw();});
 figure.querySelector('[data-save]').addEventListener('click',()=>canvas.toBlob(blob=>{
  if(!blob)return;const link=element('a'),url=URL.createObjectURL(blob);
  link.download=study.id+'.png';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }));
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;
 resize?.observe(canvas);
 const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting&&playing)setPlaying(false);
 }):null;
 visibility?.observe(canvas);
 draw();if(auto&&!study.staticFigure)setPlaying(true);
 return {slot,pause:()=>setPlaying(false),dispose(){disposed=true;slot.time=time;setPlaying(false);resize?.disconnect();visibility?.disconnect();figure.remove();launch.hidden=false;}};
}
function mount(container,section,body,study,atStart){
 const state=book(container);
 if(state.plots.has(section))return state.plots.get(section);
 const host=element('div','math-animation-slot');
 const action=study.staticFigure?'Explore diagram':'Play animation';
 const launch=button(atStart?action+' · '+study.title:action);
 launch.setAttribute('aria-label',action+' · '+study.title);
 host.append(launch);body.append(host);
 const slot={host,launch,params:{},time:0,caption:atStart};
 launch.addEventListener('click',()=>state.show(slot,study,true));
 section.addEventListener('toggle',()=>{
  if(!section.open){state.close(slot);return;}
  if(!atStart&&container.closest('dialog').open)state.show(slot,study);
 });
 state.plots.set(section,slot);return slot;
}
function addNotes(body,study){
 const equation=study.equation||study.formula;
 if(equation)body.append(element('p','experiment-equation',equation));
 const paragraphs=study.paragraphs||(Array.isArray(study.writeup)?study.writeup:[study.writeup]);
 for(const text of paragraphs.filter(Boolean))body.append(element('p','',text));
 const links=element('div','experiment-links');
 const source=study.sourceUrl||study.sources?.[0];
 if(source){
  const a=element('a','',study.sourceTitle||'Scientific reference');
  a.href=source;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
 }
 const url=new URL(window.location.href);
 if(['https:','http:'].includes(url.protocol)){
  url.searchParams.delete('scene');url.searchParams.set('math',study.id);url.hash='';
  const a=element('a','','Link to this experiment');a.href=url.href;links.append(a);
 }
 body.append(links);
}

function addStudy(container,body,study){
 const section=element('details','experiment-section math-section');
 section.id='experiment-'+study.id;
 const summary=element('summary');
 const chevron=element('span','math-chevron','＋');chevron.setAttribute('aria-hidden','true');
 summary.append(element('span','',study.title),chevron);
 const lesson=element('div','math-section-body');
 const status=element('div','study-evidence');status.append(element('strong','',study.evidence.label),element('p','',study.evidence.condition));
 lesson.append(status,element('p','',study.description));
 addNotes(lesson,study);
 section.append(summary,lesson);body.append(section);
 mount(container,section,lesson,study,false);
}
function mountNotebook(container,entries,byId,chapters,requested){
 const state=book(container);
 if(!state.attached){
  for(const def of entries){
   const area=container.querySelector('#'+def.sectionId);
   const body=area?.querySelector('.math-section-body,.warp-section-body');
   if(!body)continue;
   if(!def.reuse){mount(container,area,body,def,true);continue;}
   if(chapters.some(([,anchor,ids])=>anchor===def.sectionId&&ids.includes(def.reuse)))continue;
   const link=button(byId.get(def.reuse).title);
   link.className='study-reference';link.setAttribute('data-open-study',def.reuse);body.append(link);
  }
  for(const [,anchor,ids] of chapters){
   const chapter=container.querySelector('#'+anchor);
   const body=chapter.querySelector('.math-section-body,.warp-section-body');
   const shelf=body.querySelector('.chapter-examples')||element('div','chapter-examples');
   if(!shelf.querySelector('h4'))shelf.append(element('h4','','Worked examples'));
   for(const id of ids)addStudy(container,shelf,byId.get(id));
   body.append(shelf);
  }
  state.attached=true;
 }
 const target=requested&&container.querySelector('#experiment-'+requested);
 if(target){
  const chapter=target.parentNode.closest('details');
  chapter.open=true;target.open=true;
  state.show(state.plots.get(target),byId.get(requested));
  requestAnimationFrame(()=>{if(container.closest('dialog').open)target.scrollIntoView({block:'start'});});
 }
}

return {mountNotebook};
})(__modules);
__modules["math-curriculum.js"]=(function(__modules){
// One home for each complete lesson. Cross-references use the same stable ID.
const STUDY_CHAPTERS=[
 ['relativity','rel-03',['rindler-horizon']],
 ['relativity','rel-04',['newton-einstein-apple']],
 ['relativity','rel-06',['tidal-stretching','cosmic-string-lensing']],
 ['relativity','rel-07',['flrw-expansion','de-sitter-horizon']],
 ['blackholes','math-section-02',['photon-sphere','charged-black-hole']],
 ['blackholes','math-spin',['kerr-ergosphere','kerr-orbit-comparison']],
 ['blackholes','math-section-04',['isco-stability','black-holes-head-on-parallel','black-holes-head-on-opposite','merger','black-holes-spiral-opposite']],
 ['blackholes','math-section-08',['white-hole-fission','white-holes-head-on-parallel','white-holes-head-on-opposite','white-holes-spiral-parallel','white-holes-spiral-opposite','mixed-holes-head-on-parallel','mixed-holes-head-on-opposite','mixed-merger','mixed-holes-spiral-opposite']],
 ['blackholes','math-section-waves',['gw-plus','gw-cross','gw-circular','gw-merger-waveform','gw-memory']],
 ['bridge','math-section-wh-01',['schwarzschild-bridge-slice']],
 ['bridge','math-section-wh-02',['wormhole-light-travel']],
 ['bridge','math-section-wh-composite',['nearby-wormhole-mouths','two-bridges-approach']]
];
function studyHome(id){return partitionedChapters.find(([, ,ids])=>ids.includes(id));}

const hypotheticalChapters=['rel-11','rel-12','math-section-08','math-section-09','math-section-interior','math-section-flight','math-section-cylinder','math-section-power','math-section-habitat'];
const predictions=['rindler-horizon','cosmic-string-lensing','de-sitter-horizon','charged-black-hole','gw-memory','kerr-ergosphere','black-holes-head-on-parallel','black-holes-head-on-opposite'];
const partitionedChapters=STUDY_CHAPTERS.flatMap(([subject,anchor,ids])=>{
 if(hypotheticalChapters.includes(anchor))return [['hypotheses',anchor,ids]];
 const observed=ids.filter(id=>!predictions.includes(id)),models=ids.filter(id=>predictions.includes(id));
 return [...(observed.length?[[subject,anchor,observed]]:[]),...(models.length?[['hypotheses','hyp-predictions',models]]:[])];
});

return {STUDY_CHAPTERS,studyHome,hypotheticalChapters,partitionedChapters};
})(__modules);
__modules["math-experiment-suite.js"]=(function(__modules){
const { GEOMETRY_STUDIES }=__modules["geometry-suite.js"];
const { STUDY_NOTES, STUDY_EVIDENCE }=__modules["math-study-notes.js"];
const { APPLE_STUDY }=__modules["math-apple.js"];
const { BLACKHOLE_DEMOS }=__modules["math-blackhole-demos.js"];
const { RELATIVITY_DEMOS }=__modules["math-relativity-demos.js"];
const { FIELD_DEMOS }=__modules["math-field-demos.js"];
const { mountNotebook }=__modules["math-animation-ui.js"];
const { STUDY_CHAPTERS, partitionedChapters, hypotheticalChapters, studyHome }=__modules["math-curriculum.js"];
const studies=[APPLE_STUDY,...GEOMETRY_STUDIES].map(study=>({...study,...STUDY_NOTES[study.id],
 evidence:STUDY_EVIDENCE[study.id],staticFigure:study.visual==='diagram'}));
const byId=new Map(studies.map(s=>[s.id,s]));
const notebooks={hypotheses:[...BLACKHOLE_DEMOS,...RELATIVITY_DEMOS].filter(d=>hypotheticalChapters.includes(d.sectionId)),relativity:RELATIVITY_DEMOS,blackholes:BLACKHOLE_DEMOS,
 warp:FIELD_DEMOS.filter(d=>d.notebook==='warp'),bridge:FIELD_DEMOS.filter(d=>d.notebook==='bridge')};
const MATH_EXPERIMENTS={studies,notebooks,
 attach(container,subject,id,partitioned=false){const demos=notebooks[subject].filter(d=>!partitioned||!d.reuse||subject==='hypotheses'||studyHome(d.reuse)?.[0]!=='hypotheses');mountNotebook(container,demos,byId,(partitioned?partitionedChapters:STUDY_CHAPTERS).filter(row=>row[0]===subject),id);}
};

return {MATH_EXPERIMENTS};
})(__modules);;globalThis.__EH_MATH_EXPERIMENTS=__modules["math-experiment-suite.js"].MATH_EXPERIMENTS;})();