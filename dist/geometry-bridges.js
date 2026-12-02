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
export const BRIDGE_STUDIES=[
 {id:'schwarzschild-bridge-slice',sourceUrl:'https://www.damtp.cam.ac.uk/user/tong/gr/grhtml/S6.html',sourceTitle:'David Tong · Kruskal spacetime',title:'Einstein–Rosen bridge in Schwarzschild spacetime',subtitle:'Two exterior regions on a time-symmetric slice',description:'The Flamm embedding joins two exteriors at r = 2M. In Kruskal coordinates, inward light rays from both exteriors enter the future interior and meet its singular boundary. Each ray terminates at its own event.',model:'Exact Schwarzschild geometry',duration:16,draw:kruskal},
 {id:'two-bridges-approach',sourceUrl:'https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.61.1446',sourceTitle:'Morris, Thorne & Yurtsever · Conditions for a traversable throat',title:'Two traversable bridges in close approach',subtitle:'Four mouths with two independent links',description:'The cyan A mouths and amber B mouths each preserve their own optical link. Two near mouths approach and recede in the foreground. Each aperture shows the exterior from its partner. These prescribed flat-space windows illustrate connectivity in a moving arrangement.',model:'Prescribed optical geometry',duration:20,controls:[separation(2.5,2.2,4.5)],draw:(c,w,h,t,p={})=>optics(c,w,h,t,p,true)},
 {id:'nearby-wormhole-mouths',sourceUrl:'https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.61.1446',sourceTitle:'Morris, Thorne & Yurtsever · Conditions for a traversable throat',title:'Two mouths of one wormhole in close approach',subtitle:'A beacon and two linked apertures in one exterior',description:'Turn the mouths toward one another or vary their closest separation. Their rims enclose the partner’s view of the common exterior. Overlapping sightlines can show repeated mouth images. The finite-gap motion reverses before contact. The camera traces up to three links using flat-space projection.',model:'Prescribed optical geometry',duration:20,controls:[separation(2.5,2.1,5),{key:'orientation',label:'Facing angle (degrees)',min:-85,max:85,step:1,value:53}],draw:(c,w,h,t,p={})=>optics(c,w,h,t,p,false)},
 {id:'wormhole-light-travel',sourceUrl:'https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.61.1446',sourceTitle:'Morris, Thorne & Yurtsever · Conditions for a traversable throat',title:'Light travel through and around a wormhole',subtitle:'Two simultaneous pulses and one receiver clock',description:'The emitter and receiver sit at synchronized stationary mouths in an ultrastatic model. The exterior route has length D and the throat has optical length L. At unit light speed, each arrival time in seconds equals its route length in light-seconds. The curved route on the screen is schematic.',model:'Ultrastatic light-time model',duration:14,controls:[{key:'separation',label:'Exterior length (light-seconds)',min:2,max:16,step:.5,value:8},{key:'length',label:'Throat length (light-seconds)',min:.5,max:8,step:.5,value:2}],draw:lightClock}
];
