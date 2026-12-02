// Photo material pass. All coordinates belong to the rotating part, so rays
// from different tiles and accumulation samples see the same finish.
const metalLighting = `
vec3 stillMetal(vec3 base,vec3 n,vec3 view,vec3 light,vec3 reflection,float roughness){
 // GGX lobe with a finite-width key and a Schlick Fresnel term. Keep the
 // stamped panel's diffuse image; add only the directional reflected light.
 vec3 hv=view+light;
 float nv=clamp(dot(n,view),0.,1.),nl=clamp(dot(n,light),0.,1.);
 vec3 halfVector=hv*inversesqrt(max(dot(hv,hv),1.e-7));
 float nh=clamp(dot(n,halfVector),0.,1.),vh=clamp(dot(view,halfVector),0.,1.);
 float a2=roughness*roughness;
 float h=1.+(a2-1.)*nh*nh;
 float distribution=a2/(3.14159265*h*h);
 vec3 fresnel=mix(reflection,vec3(1.),pow(1.-vh,5.));
 float visibility=1./max(.08,2.*(nl+nv));
 return base+fresnel*min(2.2,distribution*visibility)*nl;
}
float stillSeam(float x,float width,float footprint){
 float d=abs(fract(x+.5)-.5);
 float aa=clamp(footprint*.5,.0003,.25);
 float value=1.-smoothstep(max(0.,width-aa),width+aa,d);
 return mix(value,2.*width,smoothstep(.2,.55,footprint));
}
`;

const dysonShell = `
 if(uSpectrum==0){
  // A retaining lip catches light on one side of each recessed cassette.
  float fp=footprint*24./max(.12,abs(dot(n,ray)));
  vec2 cell=fract(panel+.5)-.5;
  float join=max(stillSeam(panel.x,.017,fp),stillSeam(panel.y,.017,fp));
  float lipX=stillSeam(panel.x-.027,.016,fp)-stillSeam(panel.x+.027,.016,fp);
  float lipY=stillSeam(panel.y-.027,.016,fp)-stillSeam(panel.y+.027,.016,fp);
  vec3 T=vec3(-n.z,0.,n.x);T*=inversesqrt(max(dot(T,T),1.e-6));
  vec3 N=normalize(n+.25*(lipX*T+lipY*cross(n,T)));
  vec3 L=normalize(vec3(-.5,.8,.4));
  float bay=mix(.5,section,1.-smoothstep(.22,.8,fp));
  vec3 titanium=mix(vec3(.24,.275,.31),vec3(.53,.52,.48),bay);
  float shade=.31+.70*max(0.,dot(N,L));
  vec3 surface=titanium*shade*(1.-.64*join);
  // Carry the mid-scale geodesic frame across multiple rows of cassettes.
  // Its pitch matches the braces retained when the hull is cut away.
  vec2 bayUV=vec2(uv.x*12.,uv.y*8.);
  float girderAA=footprint*3.0/max(.12,abs(dot(n,ray)));
  float rib=max(stillSeam(bayUV.x,.028,girderAA),stillSeam(bayUV.y,.032,girderAA));
  float diagonal=stillSeam(bayUV.x-bayUV.y,.017,1.42*girderAA);
  float occlusion=max(stillSeam(bayUV.x-.044,.045,girderAA),stillSeam(bayUV.y+.036,.049,girderAA));
  surface*=1.-.52*occlusion;
  vec3 spine=mix(vec3(.36,.43,.48),vec3(.64,.58,.46),smoothstep(.24,.68,n.y))*(.31+.94*shade);
  surface=mix(surface,spine,max(rib,.78*diagonal));
  float bus=stillSeam(bayUV.y-.095,.016,girderAA);
  float link=stillSeam(panel.x+.23,.16,fp);
  surface+=vec3(.16,.36,.43)*bus*link;
  float pins=length(abs(cell)-vec2(.43,.39));
  surface+=vec3(.52,.42,.25)*(1.-smoothstep(.013,.030,pins))*(1.-smoothstep(.015,.080,fp));
  return stillMetal(surface,N,-ray,L,mix(vec3(.27,.34,.42),vec3(.66,.59,.47),bay),.26+.19*bay);
 }`;

const brainShell = `
 if(uSpectrum==0){
  // Brackets sit over the recessed cabinets. The shallow contact shadow
  // stops at the footprint of the bracket, including near the outer rim.
  float frameDistance=min(.89-ax,.78-ay);
  float shadow=exp(-max(frameDistance,0.)*18.)*step(0.,frameDistance);
  c*=1.-.42*shadow*plate*detail;
  vec3 face=inward?-n:n,view=-d;
  vec3 keyLight=inward?-n:normalize(vec3(-.39,.78,.46));
  vec3 alloy=mix(steel,brass,clamp(.72-.2*tier,0.,1.));
  float roughness=.31+.12*variation;
  float frame=max(web,step(.785,ay));
  if(frame>.10){
   // Riveted splice plates connect lengths of box girder. Coordinates
   // follow each girder so diagonal braces have the same profile as rails.
   float edgeMember=step(.785,ay);
   float spine=uv.x;
   float across=mix(uv.y-sign(uv.y*uv.x+.0001)*.81*uv.x,ay-.89,edgeMember);
   float splice=stillSeam(spine*2.+.25,.091,2.*footprint);
   float lip=stillSeam(spine*2.+.18,.018,2.*footprint);
   float ridge=1.-smoothstep(.008,.023+footprint*.5,abs(across-.054));
   float bolt=length(vec2(fract(spine*2.+.75)-.5,6.*(abs(across)-.044)));
   float head=(1.-smoothstep(.031,.053+footprint,bolt))*(1.-smoothstep(.015,.085,footprint));
   c=mix(c,c*1.25+alloy*.20,frame*splice);
   c+=frame*(edge*.22*lip+edge*.20*ridge+brass*.70*head)*detail;
   roughness=mix(.40,.24,splice);
  }
  c=stillMetal(c,face,view,keyLight,alloy,roughness);
  // Paired service conduits pick up the warm/cool energy of each shell.
  float mainPipe=stillSeam((uv.y+.15*uv.x+.35)*1.4,.024,1.4*footprint);
  float cap=1.-smoothstep(.61,.73,abs(uv.x));
  if(plate>.5)c+=interior*(.10+.13*variation)*mainPipe*cap*detail;
 }`;

const cylinderGround = `
 if(uSpectrum==0){
  // Atmospheric path length to the opposite farm wall is already applied by
  // cylinderHit. Light leaves the axial diffuser toward the shore and water.
  vec3 face=vec3(-v,0.);
  vec3 along=vec3(-v.y,v.x,0.);
  float fp=t/(max(uResolution.y,1.)*max(.08,abs(dot(rd,face))));
  if(coast<0.){
   float fine=(1.-smoothstep(.015,.09,fp));
   vec3 micro=normalize(face+fine*(along*(noise(g*28.)-.5)*.093+vec3(0,0,(noise(g*25.+6.)-.5)*.14)));
   c=stillMetal(c,micro,-rd,normalize(face+vec3(0,0,.17)),vec3(.095,.11,.125),.20);
  }else{
   float folds=noise(g*8.+drift)-noise(g*8.+drift+vec3(.52,-.23,.34));
   c*=1.+.47*folds*(1.-.74*ag);
   c+=vec3(.12,.088,.051)*town*developed;
  }
 }`;

const cylinderHull = `
 if(uSpectrum==0){
  vec3 N=normalize(vec3(p.xy,0.)),L=normalize(vec3(-.8,.65,-.32));
  float fp=h.x*35./(max(uResolution.y,1.)*max(.08,abs(dot(N,rd))));
  float channel=stillSeam(panel.y+.053,.035,fp);
  c*=1.-.33*channel;
  c=stillMetal(c,N,-rd,L,mix(vec3(.28,.35,.40),vec3(.57,.52,.40),pick),.31+.13*pick);
 }`;

// The authored meshes determine silhouettes, cutaways, depth and opacity.
// Refine the materials at their existing hits. Unrelated shader variants
// never receive these functions.
export function enhanceStructures(source,features={}){
 const materials=[];
 if(features.dyson){
  materials.push(
   ['  return surfaceSpectrum(steel,light,.2,.95);',dysonShell],
   ['  return surfaceSpectrum(plate*light+beacon',`
 if(uSpectrum==0){
  vec3 L=normalize(vec3(-.5,.8,.4));
  plate=stillMetal(plate,n,-ray,L,vec3(.53,.49,.40),.28+.18*skin);
 }`],
   [' return surfaceSpectrum(surface*(.014+.96*light)',`
 if(uSpectrum==0&&light>.001){
  if(!garden){
   float grazing=1.-abs(dot(n,ray));
   surface=mix(surface,vec3(.065,.115,.155),.19+.28*grazing*grazing);
   surface=stillMetal(surface,-n,-ray,-n,vec3(.09,.13,.19),.34);
  }else{
   float shore=gardenWaterDistance(uv.x,n.y/DYSON_TUBE);
   float water=1.-smoothstep(-.018,.004,shore);
   surface=mix(surface,stillMetal(surface,-n,-ray,-n,vec3(.11,.14,.15),.27),water);
  }
 }`],
   [' float alpha=mix(.063+.48*grazing',`
 if(uSpectrum==0){
  vec3 N=dot(normal,ray)<0.?normal:-normal;
  c=stillMetal(c,N,-ray,-normalize(p),mix(vec3(.045,.057,.067),vec3(.53,.51,.43),rib),mix(.16,.39,rib));
 }`]
  );
 }
 if(features.brain)materials.push([' return c;\n}\n// Each latitude',brainShell]);
 if(features.cylinder)materials.push([' return c;\n}\nvec4 cylinderHit',cylinderGround],[' }else if(h.y<3.5){',cylinderHull]);
 if(features.swarm)materials.push(['   swarmPart(hit,h,col);',`
   if(uSpectrum==0){
    vec3 N=normalize(vec3(0.,-tilt,1.));
    if(dot(N,d)>0.)N=-N;
    float grazing=1.-abs(dot(N,d));
    col*=mix(vec3(.77,.91,1.07),vec3(1.13,.90,1.05),grazing);
    col=stillMetal(col,N,-d,vec3(0,0,-1),mix(vec3(.14,.22,.31),vec3(.52,.56,.57),grid),.28);
   }`]);
 if(features.toroid)materials.push(['   gold*=.87+',`
   if(uSpectrum==0){
    // Sunlight reaches the inward-facing gold leaf. A shallow segmented dish
    // varies the reflection smoothly over each hexagon without a fine grid.
    vec3 face=denom>0.?-normal:normal;
    vec3 tilted=normalize(face-.095*(local.x*along+local.y*n));
    gold=stillMetal(gold*(.78+.13*(1.-rim)),tilted,-rd,-normal,vec3(1.,.74,.32),.24+.13*tile);
   }`]);
 if(features.kardashev&1)materials.push([' hit=vec4(col*illum,t);',`
 if(uSpectrum==0){
  vec3 L=normalize(vec3(-.4,.67,.62));
  vec3 reflection=m<1.5?vec3(.22,.32,.41):m<3.5?vec3(.53,.42,.26):vec3(.35,.42,.45);
  col=stillMetal(col,n,-d,L,reflection,m>.5&&m<1.5?.23:.41);
 }`]);
 if(features.kardashev&2)materials.push([' if(found){col*=.79+',`
 if(found&&uSpectrum==0){
  vec3 face=dv>0.?-normal:normal;
  col=stillMetal(col,face,-d,normalize(vec3(-.4,.77,.5)),i<.5?vec3(.69,.48,.21):vec3(.28,.37,.42),i<.5?.28:.39);
 }`]);
 if(!materials.length)return source;
 const firstMaterial=source.search(/^(?:vec[34]|float|void) (?:dyson|mb|cyl|swarm|toroid|k1|k2)\w*\(/m);
 if(firstMaterial<0)return source;
 for(const [anchor,extra] of materials)source=source.replace(anchor,extra+'\n'+anchor);
 return source.slice(0,firstMaterial)+metalLighting+source.slice(firstMaterial);
}
