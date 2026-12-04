globalThis.__EH_STUDIO_FACTORY=function(live){const local=Object.create(live);
local["still-gas.js"]=(function(__modules){
// Additional still-camera materials, evaluated along the scene's own optical rays.
// All coordinates are continuous in object or sky space and independent of tiles.
const accretionGas = `
vec3 photoPlasma(vec3 q,float radius,float orbit,float footprint){
 // A seamless, radially sheared material chart. Stretch eddies along the
 // flow and compress them across it, even where azimuth wraps through pi.
 vec2 arc=rot(log(max(radius,.1))*.64+orbit*.14)*(q.xz/max(radius,.1));
 vec3 flow=vec3(arc*(.74*radius),radius*.94+q.y*.24);
 vec3 fold=vec3(noise(flow*.48+17.2),noise(flow*.48+41.9),noise(flow*.48-12.6))-.5;
 vec3 p=flow+2.4*fold;
 float bank=mix(photoOctaves(p*.39,footprint*.46),photoOctaves(p*.95,footprint*.95),.58);
 float bend=photoOctaves(p*2.8+vec3(bank*.9),footprint*3.4);
 vec3 shear=p*vec3(1.16,.81,1.7)+vec3(bend*.6,bank*.9,bend*1.4);
 float folded=photoOctaves(shear*4.1,footprint*8.0);
 float grain=photoOctaves(shear*14.0+vec3(folded*1.2),footprint*28.0);
 // Smooth the luminous fronts to their coverage mean when unresolved.
 float ridge=.66*exp(-pow(abs((bend-.51)*9.0),2.0))+.34*exp(-pow(abs((folded-.47)*9.5),2.0));
 ridge=mix(ridge,.55,smoothstep(.11,.48,footprint));
 // Gas winds up into long, interrupted shocks. Vary each winding's
 // pitch and emissivity; filter the crest to its average at long range.
 float winding=radius*1.36+7.8*bend+3.15*bank+
   1.12*(arc.x*(arc.y*arc.y*3.0-arc.x*arc.x));
 float shockWidth=.30+1.18*footprint;
 float front=exp(-pow(abs(sin(winding)/shockWidth),2.0))*.30/shockWidth;
 float braid=smoothstep(.17,.76,bend)*front;
 ridge=.60*ridge+1.19*braid;
 float body=clamp(.83+4.5*(bank-.5)+1.65*(bend-.5)+.62*(grain-.5)+.42*(braid-.17),.10,1.85);
 // The hotter inner flow backlights an exposed lip. The offset follows the
 // local radial chart, so densely banked gas shades its outward neighbor.
 float innerColumn=noise((p-vec3(.24*arc,.64))*.88);
 float exposed=clamp(.52+2.1*(bank-innerColumn),.12,1.0);
 return vec3(body,ridge,exposed);
}`;

// A few ordered layers resolve foreground dust lanes in front of emissive
// sheets. A directional density difference models diffuse illumination on
// the face of each sheet. The scene's selected palette supplies its color.
const nebulaLayers = `
  if(uSpectrum==0){
   float layerFootprint=.83/max(uResolution.y,1.0)*3.3*scl;
   vec3 veilColor=vec3(0);float veilTransmission=1.0;
   for(int layer=0;layer<6;layer++){
    float depth=(float(layer)+.5)/6.;
    vec3 p=cloudPosition+nd*(depth*1.9)+vec3(.32,-.17,.08)*depth;
    vec3 drift=vec3(noise(p*1.3+13.4),noise(p*1.3+27.8),noise(p*1.3-6.1))-.5;
    p+=drift*.85;p.y*=1.32;
    float bank=photoOctaves(p*2.1,layerFootprint*3.6);
    float fold=photoOctaves(p*6.2+vec3(bank*1.7),layerFootprint*12.0);
    float sheet=exp(-pow(abs((fold-.475)*9.0),2.0));
    float column=smoothstep(.34,.72,bank)*(.38+.86*sheet);
    float front=noise(p*2.1+vec3(.26,.48,-.21));
    float exposure=clamp(.60+2.9*(bank-front),.16,1.45);
    float dust=smoothstep(.49,.74,bank)*(1.-.70*sheet);
    float tau=cloud*nebulaParams.z*(.28+.82*column+2.25*dust);
    float absorbed=1.-exp(-tau/6.);
    vec3 emission=nebulaHue*(.18+1.42*sheet)*exposure*(1.-.68*dust);
    veilColor+=veilTransmission*absorbed*emission;
    veilTransmission*=1.-absorbed;
   }
   // Luminous knots deeper in the cloud are partially hidden by the
   // six foreground layers. Their fine spatial structure survives a long
   // line of sight, alongside the integrated diffuse scattered light.
   vec3 backgroundGlow=nebulaHue*cloud*nebulaParams.z*(.46+.71*veins);
   c=(c+backgroundGlow)*veilTransmission+.63*veilColor;
  }else{
   c+=nebulaHue*cloud*nebulaParams.z*bandWeight*.85;
  }`;

function enhanceGas(source,features={}){
 if(features.photo===false||!source.includes('uniform float uPhotoDetail;'))return source;
 if(source.includes('vec3 photoPlasma(')){
  source=source.replace(/vec3 photoPlasma\([^}]+\n\}/,accretionGas)
   .replace('vec3 plasma=photoPlasma(',`// Account for oblique footprints and finite integration length.
  footprint=max(.55*footprint*inversesqrt(max(.32,abs(dot(unit(tangent),axis)))),.22*length(q1.xz-q0.xz)/m);
  vec3 plasma=photoPlasma(`)
   .replace('streak=mix(streak,.32+plasma.x*.54+plasma.y*.40,.82);','streak=.36+plasma.x*.52+plasma.y*.42;')
   .replace('emit*=.25+1.25*pow(plasma.x,1.5)+.22*plasma.y;',`// The optically thick midplane self-shadows; elevated wisps catch inner light.
  float surfaceLight=mix(plasma.z,1.0,.42*smoothstep(0.0,1.6,abs(q.y)/max(thick,1e-20)));
  emit*=(.22+1.30*pow(plasma.x,1.55)+.62*plasma.y)*(.34+1.22*surfaceLight);`);
 }
 source=source.replace('cloud*=.50+1.25*veins+.55*(laceCloud-.5);','cloud*=.34+1.65*veins+.60*(laceCloud-.5);')
  .replace(/if\(uSpectrum==0\)c\*=exp\(-cloud\*nebulaParams.z\*\.7\);\s+c\+=nebulaHue\*cloud\*nebulaParams.z\*bandWeight\*\.85;/,nebulaLayers);
 if(source.includes('vec4 nebulaVolumeField(')){
  source=source.replace('float cloud=body*body*(.30+.70*filaments);',`// Fold filaments along the broad billow instead of overlaying screen noise.
 float span=max(.2,params.y)*max(.25,uNebulaVolumeStyle.x);
 float pathFootprint=.83*length(p-uObserver)*span/max(uResolution.y*uNebulaVolumeWorld.w,1e-20);
 // World-space samples also have a finite thickness along the march.
 float binFootprint=nebulaVolumeRange()*span/(96.*max(uNebulaVolumeWorld.w,1e-20));
 float narrow=photoOctaves(point*5.6+vec3(folded*1.4,broad*.9,fine*.6),5.6*max(pathFootprint,binFootprint));
 float fold=exp(-pow(abs((narrow-.46)*8.),2.));
 filaments=mix(filaments,fold,.55);
 float cloud=body*body*(.18+1.12*filaments);
 float lightward=noise(point*.73+vec3(.23,.47,-.32));
 float innerLight=clamp(.56+2.4*(broad-lightward),.08,1.2);`)
   .replace('return vec4(density,n,filaments,clamp(.5+(broad-folded)*2.8,0.0,1.0));','return vec4(density,n,filaments*(.51+.85*innerLight),clamp(.5+(broad-folded)*2.8,0.0,1.0));')
   .replace('mix(24.0,48.0,clamp((uPhotoDetail-1.0)*.5,0.0,1.0))','mix(64.0,96.0,clamp(uPhotoDetail-2.0,0.0,1.0))')
   .replace('for(int bin=0;bin<48;bin++)','for(int bin=0;bin<96;bin++)');
 }
 return source;
}

return {enhanceGas};
})(local);
local["still-worlds.js"]=(function(__modules){
// High Picture materials. All coordinates are body-fixed. Use an angular
// footprint rather than screen-space derivatives inside nonuniform hit loops.
const starMaterial = `
float stillBodyPixel=0.004;
float stillResolved(float frequency){
 return 1.0-smoothstep(.22,.75,stillBodyPixel*frequency);
}

float stillGranules(vec3 p){
 // Nearest two jittered cell centres define irregular intergranular lanes.
 vec3 cell=floor(p),f=fract(p);float first=9.,second=9.;
 for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec3 d=vec3(float(x),float(y),float(z)),c=cell+d;
  vec3 jitter=vec3(hash3(c),hash3(c+vec3(21,8,7)),hash3(c+vec3(4,17,12)));
  vec3 offset=d+.23+.54*jitter-f;float r=dot(offset,offset);
  second=min(second,max(first,r));first=min(first,r);
 }
 // The thermal peak is rounded inside each cell; only a fraction of
 // boundaries cool into a distinct lane.
 return .44*exp(-1.55*first)+.56*smoothstep(0.,.53,sqrt(second)-sqrt(first));
}

vec3 stillPhotosphere(vec3 light,vec3 p,float mu,float style,float spots){
 // Cooler dark lanes separate hot rising cells. Limb darkening depends on
 // wavelength; the existing class tint and compact-star transfer still apply.
 float scale=style>6.5&&style<7.5?9.:style>.5&&style<1.5?23.:76.;
 float resolved=stillResolved(scale);
 float lanes=.53;
 if(resolved>.001){
  vec3 advected=p*scale+.53*vec3(noise(p*6.),noise(p*7.+11.),noise(p*8.+27.));
  lanes=mix(.53,stillGranules(advected),resolved);
 }
 float facula=noise(p*8.+13.),flow=noise(p*19.+3.);
 float gain=.89+(.48+.36*facula)*(lanes-.50)+.48*(facula-.5)+.40*(flow-.5)*stillResolved(19.);
 vec3 temperature=vec3(1.,.94+.12*flow,.82+.36*flow);
 light*=temperature;
 vec3 limb=1.-vec3(.47,.59,.71)*(1.-pow(clamp(mu,0.,1.),.76));
 float plage=smoothstep(.20,.70,spots)*(1.-smoothstep(.7,1.,spots));
 return light*gain*limb+light*vec3(1.1,.83,.62)*(.16*plage*(1.-.6*mu));
}
`;

const stillCorona = `
 // Integrate emission only along the visible chord. A photosphere or
 // foreground hit cuts that chord short. Filaments diverge with radius.
 vec3 closest=cross(rd,cross(ro,rd));
 float impact2=dot(closest,closest),edge=2.7;
 if(impact2>=edge*edge)return vec3(0);
 float halfChord=sqrt(edge*edge-impact2),eye=dot(ro,rd);
 float lo=max(-halfChord,eye),hi=min(halfChord,eye+maximum);
 if(impact2<1.&&eye<0.)hi=min(hi,-sqrt(1.-impact2));
 if(hi<=lo)return vec3(0);
 vec3 glow=vec3(0);float ds=(hi-lo)/12.;
 for(int i=0;i<12;i++){
  vec3 q=closest+rd*(lo+(float(i)+.5)*ds);float radius=length(q);
  vec3 n=q/max(.0001,radius);float h=max(0.,radius-1.);
  n.xz=rot(uStellarTime*.009*properties.w)*n.xz;
  float canopy=noise(n*5.+vec3(7.,-2.,5.)),crossField=noise(n*14.+canopy*2.);
  float streamer=smoothstep(.31,.80,.58*canopy+.42*crossField);
  float plume=exp(-h/(.075+.19*streamer))*streamer;
  // Closed magnetic arches reach varying heights over adjacent active
  // regions. Break the ribbons with a second, nonperiodic surface field.
  float arch=.21*exp(-38.*(canopy-.60)*(canopy-.60));
  float arc=exp(-min(40.,pow(abs((h-arch)/(.018+.04*h)),2.)))*smoothstep(.46,.72,crossField);
  float envelope=1.-smoothstep(1.2,1.7,h);
  glow+=ds*envelope*(mix(tint,vec3(1.,.87,.74),.28)*(.45*plume+.060*exp(-h*2.8))
    +tint*vec3(1.30,.87,.69)*.69*arc*exp(-4.*h));
 }
 return glow*properties.z;
`;

const planetMaterial = `

float stillGiantFlow(vec3 n){
 // Latitude-dependent rotation shears a continuous spherical noise field.
 float shear=.32*sin(8.*n.y+1.7*noise(n*3.))+.045*sin(27.*n.y);
 vec3 p=n;p.xz=rot(shear)*p.xz;
 float bank=noise(p*vec3(12.,31.,12.)+vec3(4,0,9));
 p.xz=rot((bank-.5)*.18)*p.xz;
 float filaments=noise(p*vec3(38.,110.,38.)+3.*bank);
 return (bank-.5)*stillResolved(31.)+.60*(filaments-.5)*stillResolved(110.);
}
`;

const sunlightColumn = `
   // Follow the solar ray through the curved shell. Aerosols settle more
   // rapidly than molecules, so the low horizon is warmer and the tenuous
   // high limb scatters mostly blue on Earth. Airless profiles never enter.
   float solarCos=dot(normal,sun),zenith=r*solarCos;
   float sunlit=smoothstep(-.005,.005,solarCos+sqrt(max(0.,1.-1./(r*r))));
   float toTop=(outer*outer-r*r)/max(.000001,sqrt(max(0.,outer*outer-r*r+zenith*zenith))+zenith);
   float gasSun=0.,dustSun=0.;
   if(sunlit>.0001){
    for(int s=0;s<6;s++){
     float t=(float(s)+.5)/6.,d=toTop*t*t;
     float height=max(0.,sqrt(max(0.,r*r+d*(2.*zenith+d)))-1.);
     float weight=toTop*(2.*t/6.);
     gasSun+=weight*exp(-height/H);dustSun+=weight*exp(-height/(.40*H));
    }
   }
   vec3 illumination=exp(-densityScale/H*(.105*tint*gasSun+vec3(.055)*dustSun));
`;

function enhanceWorlds(source,features={}){
 if(features.photo===false||!source.includes('uniform float uPhotoDetail;'))return source;
 // Keep the stars compact and give the detector response smooth wings. The
 // warp-trail and false-colour paths keep their original profiles.
 source=source.replace('float halo=exp(-length(q)*22.0)*.10;',`float halo=exp(-length(q)*22.0)*.10;
   if(uSpectrum==0){
    float intrinsic=max(.017,rad*.63),sigma2=intrinsic*intrinsic+pix*pix*.18;
    float rr=dot(q,q),core=exp(-.5*rr/sigma2);
    star=1.65*intrinsic*intrinsic/sigma2*core;
    halo=.075/(1.+rr/(3.2*sigma2))/(1.+rr/(3.2*sigma2));
    vec2 edgeDist=min(fract(p),1.-fract(p));
    float softEdge=smoothstep(0.,.018,min(edgeDist.x,edgeDist.y));
    star*=softEdge;halo*=softEdge;
   }`);
 if(!source.includes('vec3 bodySurface('))return source;
 if(source.includes('vec3 coronaRay(')){
  source=source.replace('vec3 point=ro+rd*t;float loops=',`if(uSpectrum==0){${stillCorona}}
 vec3 point=ro+rd*t;float loops=`);
 }
 source=source.replace('vec3 bodySurface(',starMaterial+'\nvec3 bodySurface(');
 if(!source.includes('resolvedEmission=opticalPhotosphere('))source=source.replace('return stellarSpectrum(emission,grain,properties.x)',`if(uSpectrum==0)emission=stillPhotosphere(emission,n,clamp(dot(normal,-rd),0.,1.),properties.x,spots);
  return stellarSpectrum(emission,grain,properties.x)`);
 source=source.replace('return c*(.70+.30*sqrt(max(0.,dot(normal,-rd))))*(1.-.76*spot);',
  'return stillPhotosphere(c,n,clamp(dot(normal,-rd),0.,1.),properties.x,spot)*(1.-.76*spot);');
 // The live, inspection and gate paths measure their own pixel in radii.
 if(source.includes('float bodyPixelFootprint=')){
  source=source.replace('float stillBodyPixel=0.004;', '#define stillBodyPixel bodyPixelFootprint');
 }
 source=source.replace('resolvedEmission=opticalPhotosphere(n,tint,properties.x,properties.y,mu);',`resolvedEmission=opticalPhotosphere(n,tint,properties.x,properties.y,mu);
   if(abs(properties.x-3.)>.5&&abs(properties.x-6.)>.5){
    float scale=abs(properties.x-7.)<.5||abs(properties.x-1.)<.5?48.:300.;
    float resolved=stillResolved(scale);
    if(resolved>.001){
     float detail=stillGranules(n*scale+.45*vec3(noise(n*21.),noise(n*17.+3.),noise(n*19.+9.)));
     resolvedEmission*=1.+.42*resolved*(detail-.45);
    }
   }`);

 if(source.includes('vec3 namedPlanetSurface(')){
  source=source.replace('vec3 namedPlanetSurface(',planetMaterial+'\nvec3 namedPlanetSurface(');
  source=source.replace('vec2 weather=earthWeather(n);',`vec2 weather=earthWeather(n);
  if(uSpectrum==0){
   vec3 sunLocal=planetFrame(lightDirection,profile);
   vec3 tangent=sunLocal-n*dot(n,sunLocal);
   // Displace the cloud deck's shadow sunward on the receiving ground.
   // A second adjacent sample supplies directional relief to cumulus tops.
   // High, sheared cirrus cross the puffier lower decks.
   float shear=.083*sin(n.y*12.+3.*noise(n*5.));
   vec3 cirrusP=n;cirrusP.xz=rot(shear)*cirrusP.xz;
   float curls=noise(cirrusP*vec3(19.,47.,19.)+2.8*noise(n*9.));
   float cirrus=smoothstep(.48,.73,curls)*smoothstep(.40,.69,noise(n*7.+6.));
   float coarse=weather.x;
   float cloudRibs=noise(n*133.+vec3(2.*curls,3.*noise(n*29.),0.));
   float billow=smoothstep(.02,.94,coarse+.26*(cloudRibs-.50)*stillResolved(133.));
   weather.x=clamp(billow+.34*cirrus*(1.-billow),0.,1.);
   float slope=max(.12,dot(normal,lightDirection));
   vec2 shadow=earthWeather(unit(n+tangent*(.0035/slope)));
   vec2 facing=earthWeather(unit(n+tangent*.004));
   float lit=smoothstep(-.02,.13,dot(normal,lightDirection));
   base*=1.-.57*shadow.x*lit*stillResolved(65.);
   weather.y=clamp(.44+1.65*(weather.y-.48)+1.65*(coarse-facing.x)*stillResolved(100.)+.31*(cloudRibs-.5)*stillResolved(133.),0.,1.);
  }`);
  source=source.replace('smoothstep(.13,.91,weather.x)*.74+.26*weather.y',
   'clamp(.40*smoothstep(.11,.91,weather.x)+.74*weather.y,0.,1.)');
  source=source.replace('float diffuse=.028+light*.98;',`if(uSpectrum==0&&((id>3.5&&id<6.5)||(id>7.5&&id<9.5)||abs(id-26.)<.1)){
   float flow=stillGiantFlow(n);base*=1.+flow*(id==4.||id==26.?.29:.15);
  }
  float diffuse=.028+light*.98;
  if(uSpectrum==0&&atmosphere==0.&&abs(id-25.)>.1){
   // Particulate regolith mixes Lambert and Lommel–Seeliger scattering.
   float mu=max(0.,dot(normal,-rd));
   float phase=clamp(dot(lightDirection,-rd),-1.,1.);
   float backscatter=.10*exp(-sqrt(max(0.,1.-phase))/.13);
   diffuse=.018+mix(light,light/max(.04,light+mu),.42)*(1.+backscatter);
  }`);
 }
 if(source.includes('void photoAtmosphere(')){
  const start=source.indexOf('float ds=(hi-lo)/8.0;');
  const end=source.indexOf('// Weak gradient-index optics:',start);
  if(start>=0&&end>start){
   const atmosphere=source.slice(start,end).replace('(hi-lo)/8.0','(hi-lo)/20.0').replace('k<8','k<20')
    .replace(/float solarCos=[\s\S]*?vec3 illumination=[^;]*;/,sunlightColumn)
    .replace('.11*aerosol*mix(tint,vec3(1),.72)', '.14*aerosol*exp(-1.5*max(0.,r-1.)/H)*mix(tint,vec3(1),.82)');
   source=source.slice(0,start)+atmosphere+source.slice(end);
  }
 }
 return source;
}

return {enhanceWorlds};
})(local);
local["still-structures.js"]=(function(__modules){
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
function enhanceStructures(source,features={}){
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

return {enhanceStructures};
})(local);
local["still-lens.js"]=(function(__modules){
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


return {addStillReflections};
})(local);
local["photo-lens.js"]=(function(__modules){
// Picture-only camera response. Spread a small fraction of bright light over
// a compact core and progressively broader wings. Operate on the *assembled*
// linear-light mean (GL bottom row first), never on individual render tiles.
// Inputs are display-linear, not inferred HDR radiance past sensor saturation.
const lensWeights=[.075,.043,.029,.017,.011,.005];
const lensLoss=lensWeights.reduce((a,b)=>a+b,0);
let lensEncode;
function emission(r,g,b){
 const peak=Math.max(r,g,b),v=.35*peak+.65*(.2126*r+.7152*g+.0722*b);
 const x=Math.max(0,Math.min(1,(v/65535-.24)/.55));
 return x*x*(3-2*x);
}
function sampleCoordinates(out,src,step){
 const lo=new Uint32Array(out),hi=new Uint32Array(out),f=new Float32Array(out);
 for(let i=0;i<out;i++){
  const u=Math.max(0,Math.min(src-1,(i+.5)/step-.5));
  lo[i]=Math.floor(u);hi[i]=Math.min(src-1,lo[i]+1);f[i]=u-lo[i];
 }
 return {lo,hi,f};
}
// check() handles cancellation, context loss, and the enclosing capture budget.
async function applyPhotoLens(mean,width,height,ctx,check=()=>{},addReflections){
 if(!lensEncode)lensEncode=Uint8Array.from({length:65536},(_,i)=>{const v=i/65535;return Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));});
 let last=Date.now();
 async function checkpoint(){check();if(Date.now()-last>=12){await new Promise(r=>setTimeout(r,0));check();last=Date.now();}}
 // Bounded scratch irrespective of the output size. Deep levels have a
 // quarter as many samples as their parent, and are released on the way up.
 const stride=Math.max(2,Math.ceil(Math.sqrt(width*height/420000)),Math.ceil(Math.max(width,height)/1400));
 let w=Math.ceil(width/stride),h=Math.ceil(height/stride);
 const base=new Float32Array(w*h*3),levels=[{w,h,data:base}];
 for(let y=0;y<h;y++){
  const y0=y*stride,y1=Math.min(height,y0+stride);
  for(let x=0;x<w;x++){
   let r=0,g=0,b=0;
   const x0=x*stride,x1=Math.min(width,x0+stride);
   for(let sy=y0;sy<y1;sy++)for(let q=(sy*width+x0)*3,end=q+3*(x1-x0);q<end;q+=3){
    const a=mean[q],v=mean[q+1],c=mean[q+2],f=emission(a,v,c);r+=a*f;g+=v*f;b+=c*f;
   }
   const n=(x1-x0)*(y1-y0),i=3*(y*w+x);base[i]=r/n;base[i+1]=g/n;base[i+2]=b/n;
  }
  if(!(y%8))await checkpoint();
 }
 for(let i=1;i<lensWeights.length;i++){
  const prev=levels[i-1],nw=Math.ceil(w/2),nh=Math.ceil(h/2),data=new Float32Array(nw*nh*3);
  for(let y=0;y<nh;y++){
   const y0=y*2*w,y1=Math.min(y*2+1,h-1)*w;
   for(let x=0;x<nw;x++){
    const x0=x*2,x1=Math.min(x*2+1,w-1),a=(y0+x0)*3,b=(y0+x1)*3,c=(y1+x0)*3,d=(y1+x1)*3,j=(y*nw+x)*3;
    for(let k=0;k<3;k++)data[j+k]=.25*(prev.data[a+k]+prev.data[b+k]+prev.data[c+k]+prev.data[d+k]);
   }
   if(!(y%32))await checkpoint();
  }
  levels.push({w:nw,h:nh,data});w=nw;h=nh;
 }
 let broad=null;
 for(let i=levels.length-1;i>=0;i--){
  const {w,h,data}=levels[i],out=new Float32Array(data.length),sx=sampleCoordinates(w,Math.ceil(w/2),2),sy=sampleCoordinates(h,Math.ceil(h/2),2),sw=Math.ceil(w/2);
  for(let y=0;y<h;y++){
   const ym=Math.max(0,y-1)*w,yp=Math.min(h-1,y+1)*w,row=y*w,sy0=sy.lo[y]*sw,sy1=sy.hi[y]*sw,fy=sy.f[y];
   for(let x=0;x<w;x++){
    const j=(row+x)*3,xm=Math.max(0,x-1),xp=Math.min(w-1,x+1),xm4=Math.max(0,x-4),xp4=Math.min(w-1,x+4);
    const a=(sy0+sx.lo[x])*3,b=(sy0+sx.hi[x])*3,c=(sy1+sx.lo[x])*3,d=(sy1+sx.hi[x])*3,fx=sx.f[x];
    for(let k=0;k<3;k++){
     // Raised central lobe plus a weak, elongated aperture-scatter component.
     const core=(4*data[j+k]+2*(data[(row+xm)*3+k]+data[(row+xp)*3+k]+data[(ym+x)*3+k]+data[(yp+x)*3+k])+data[(ym+xm)*3+k]+data[(ym+xp)*3+k]+data[(yp+xm)*3+k]+data[(yp+xp)*3+k])/16;
     const wing=(data[(row+xm4)*3+k]+data[(row+xp4)*3+k])*.5;
     out[j+k]=lensWeights[i]*(.96*core+.04*wing)+(broad?((1-fx)*broad[a+k]+fx*broad[b+k])*(1-fy)+((1-fx)*broad[c+k]+fx*broad[d+k])*fy:0);
    }
   }
   if(!(y%16))await checkpoint();
  }
  broad=out;levels[i].data=null;
 }
 w=levels[0].w;h=levels[0].h;
 if(addReflections)await addReflections(base,broad,w,h,check);
 const sx=sampleCoordinates(width,w,stride),sy=sampleCoordinates(height,h,stride);
 for(let y0=0;y0<height;y0+=16){
  const rows=Math.min(16,height-y0),image=ctx.createImageData(width,rows);
  for(let yy=0;yy<rows;yy++){
   const y=height-1-y0-yy,lo=sy.lo[y]*w,hi=sy.hi[y]*w,fy=sy.f[y];
   for(let x=0;x<width;x++){
    const j=(y*width+x)*3,p=(yy*width+x)*4,a=(lo+sx.lo[x])*3,b=(lo+sx.hi[x])*3,c=(hi+sx.lo[x])*3,d=(hi+sx.hi[x])*3,fx=sx.f[x];
    const direct=1-lensLoss*emission(mean[j],mean[j+1],mean[j+2]);
    for(let k=0;k<3;k++){
     const halo=((1-fx)*broad[a+k]+fx*broad[b+k])*(1-fy)+((1-fx)*broad[c+k]+fx*broad[d+k])*fy;
     image.data[p+k]=lensEncode[Math.max(0,Math.min(65535,Math.round(mean[j+k]*direct+halo)))];
    }
    image.data[p+3]=255;
   }
  }
  ctx.putImageData(image,0,y0);await checkpoint();
 }
}


return {applyPhotoLens};
})(local);
local["photo-renderer.js"]=(function(__modules){
const { enhanceGas }=__modules["still-gas.js"];
const { enhanceWorlds }=__modules["still-worlds.js"];
const { enhanceStructures }=__modules["still-structures.js"];
const { addStillReflections }=__modules["still-lens.js"];
const { applyPhotoLens }=__modules["photo-lens.js"];
const { VERTEX, createFragment }=__modules["shaders.js"];
const { PHOTO_PRESETS }=__modules["photo-presets.js"];

const MAX_PIXELS=5120*2880;
const PHOTO_TILE_SIZE=64;
const TILE_SIZE=PHOTO_TILE_SIZE;
// Keep even Maximum below 26 million maximum ray iterations in flight. The
// actual shader may terminate much sooner. This is a work bound, not a time
// guarantee; weak GPUs are still free to cancel between tiny fenced batches.
const MAX_BATCH_ITERATIONS=26*1024*1024;
function photoBatchSize(preset){return preset.steps?Math.max(1,Math.min(4,Math.floor(MAX_BATCH_ITERATIONS/(TILE_SIZE*TILE_SIZE*preset.steps)))):1;}
const LINEAR=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
const now=()=>typeof performance!=='undefined'?performance.now():Date.now();
const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0));
const pollTask=()=>new Promise(resolve=>setTimeout(resolve,8));
const abortError=message=>Object.assign(new Error(message||'Picture rendering cancelled.'),{name:'AbortError'});
const budgetError=()=>Object.assign(new Error('The picture work budget is complete.'),{name:'PhotoBudgetError'});
function checkBudget(deadline){if(now()>=deadline)throw budgetError();}
async function withinBudget(promise,deadline,signal){
 if(signal?.aborted)throw abortError();
 if(!Number.isFinite(deadline)&&!signal)return promise;
 checkBudget(deadline);let timer,stop;
 try{return await Promise.race([promise,new Promise((_,reject)=>{if(Number.isFinite(deadline))timer=setTimeout(()=>reject(budgetError()),Math.max(0,deadline-now()));stop=()=>reject(abortError());signal?.addEventListener('abort',stop,{once:true});})]);}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);}
}

function photoDimensions(viewWidth,viewHeight,longEdge=1920){
 const aspect=Number(viewWidth)/Number(viewHeight);
 if(!Number.isFinite(aspect)||aspect<=0||Number(viewWidth)<=0||Number(viewHeight)<=0)throw new Error('The view needs a nonzero size before rendering a picture.');
 const edge=Math.max(64,Math.min(5120,Math.round(Number(longEdge)||1920)));
 let width=aspect>=1?edge:edge*aspect,height=aspect>=1?edge/aspect:edge;
 const scale=Math.min(1,Math.sqrt(MAX_PIXELS/(width*height)));
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}

function photoSampleOffset(index,samples){
 if(![1,4,8,16,32].includes(samples)||index<0||index>=samples||!Number.isInteger(index))throw new Error('Invalid photo sample.');
 // A centered Hammersley set gives each column and row exactly one ray,
 // with one ray per equal-area dyadic rectangle. Its centroid is exact
 // even on the small eight-sample preset.
 let reversed=0;
 for(let bit=1;bit<samples;bit*=2)reversed=reversed*2+((index&bit)?1:0);
 return [(index+.5)/samples-.5,(reversed+.5)/samples-.5];
}

// Break up repeated sampling patterns across adjacent pixels. Pixel identity
// uses the global export coordinates, including along tile boundaries. The
// signed permutations keep every sample inside its own pixel.
function photoPixelSampling(source){
 const coordinate='gl_FragCoord.xy-uRayViewport.xy+uPhotoOffset+uPhotoJitter';
 const declaration='uniform vec2 uResolution,uPhotoOffset,uPhotoJitter;';
 return source.replaceAll(coordinate,'gl_FragCoord.xy-uRayViewport.xy+uPhotoOffset+photoPixelJitter()')
  .replace(declaration,declaration+`
vec2 photoPixelJitter(){
 vec2 cell=mod(floor(gl_FragCoord.xy+uPhotoOffset),251.);
 float hash=mod((cell.x+17.)*(cell.y+37.)+cell.x*13.+cell.y*47.,251.);
 vec2 jitter=mod(hash,2.)<1.?uPhotoJitter:uPhotoJitter.yx;
 return jitter*vec2(mod(hash,4.)<2.?1.:-1.,mod(hash,8.)<4.?1.:-1.);
}
`);
}

// An extensible Halton sequence: the first ray is centered and subsequent
// rays fill the pixel footprint uniformly. No antithetic pairing is used: a
// mirrored Halton point can duplicate an earlier ray.
function photoProgressiveSampleOffset(index){
 if(!Number.isSafeInteger(index)||index<0)throw new Error('Invalid progressive photo sample.');
 if(index===0)return [0,0];
 const inverse=(n,base)=>{let value=0,weight=1/base;while(n){value+=(n%base)*weight;n=Math.floor(n/base);weight/=base;}return value;};
 return [inverse(index,2)-.5,inverse(index,3)-.5];
}

// Bounded 16-bit linear-light means cost six bytes/pixel (under 85 MiB at
// 5120×2880), not a growing sample history or a full-image float accumulator.
// Each tile has its own sample count, so a deadline during another pass still
// leaves a completely initialized image; only its local noise level differs.
function mergePhotoTile(mean,imageWidth,tile,sum,samples,previousSamples,destination){
 const encode=v=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055)));
 const count=previousSamples+samples;
 for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){
  const local=(y*tile.width+x)*3,global=((tile.y+y)*imageWidth+tile.x+x)*3,target=((tile.height-1-y)*tile.width+x)*4;
  for(let channel=0;channel<3;channel++){
   const value=(mean[global+channel]/65535*previousSamples+sum[local+channel])/count;
   mean[global+channel]=Math.round(Math.max(0,Math.min(1,value))*65535);if(destination)destination[target+channel]=encode(value);
  }
  if(destination)destination[target+3]=255;
 }
 return destination;
}

function photoTilePlan(width,height,size=TILE_SIZE){
 if(![width,height,size].every(x=>Number.isInteger(x)&&x>0))throw new Error('Picture tile dimensions must be positive integers.');
 const result=[];
 for(let y=0;y<height;y+=size)for(let x=0;x<width;x+=size)result.push({x,y,width:Math.min(size,width-x),height:Math.min(size,height-y)});
 return result;
}

// Predict a COMPLETE image from measured tile throughput. Never enlarge a
// smaller image after rendering or export an unfinished collection of tiles.
function photoAdaptivePlan(viewWidth,viewHeight,preset,tileSampleMs,availableMs,minEdge=64){
 const cost=Math.max(.05,Number(tileSampleMs)||.05)*preset.samples;
 const estimate=dimensions=>Math.ceil(dimensions.width/TILE_SIZE)*Math.ceil(dimensions.height/TILE_SIZE)*cost;
 const target=photoDimensions(viewWidth,viewHeight,preset.width),minimum=photoDimensions(viewWidth,viewHeight,Math.min(preset.width,Math.max(64,minEdge)));
 const allowance=Math.max(0,availableMs)*.72;
 if(estimate(minimum)>allowance)return null;
 if(estimate(target)<=allowance)return {...target,estimatedMs:estimate(target)};
 let low=Math.max(minimum.width,minimum.height),high=Math.max(target.width,target.height);
 while(high-low>1){const mid=Math.floor((low+high)/2);if(estimate(photoDimensions(viewWidth,viewHeight,mid))<=allowance)low=mid;else high=mid;}
 const dimensions=photoDimensions(viewWidth,viewHeight,low);
 return {...dimensions,estimatedMs:estimate(dimensions)};
}

function accumulatePhotoSample(sum,pixels,pixelCount){
 for(let i=0;i<pixelCount;i++){const p=i*4,q=i*3;sum[q]+=LINEAR[pixels[p]];sum[q+1]+=LINEAR[pixels[p+1]];sum[q+2]+=LINEAR[pixels[p+2]];}
}

function resolvePhotoTile(sum,width,height,samples,destination){
 const encode=v=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055)));
 // GL rows begin at the lower left; ImageData begins at the upper left.
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const source=(y*width+x)*3,target=((height-1-y)*width+x)*4;
  destination[target]=encode(sum[source]/samples);destination[target+1]=encode(sum[source+1]/samples);destination[target+2]=encode(sum[source+2]/samples);destination[target+3]=255;
 }
 return destination;
}

function usable(renderer,signal){
 if(signal?.aborted)throw abortError();
 if(renderer.disposed||renderer.contextLost||!renderer.gl)throw new Error('The GPU became unavailable. Retry picture mode after it recovers.');
 if(typeof document!=='undefined'&&document.hidden)throw abortError('Picture rendering stopped while the page was hidden.');
}
async function waitForTextures(cache,id,renderer,signal,high=false,deadline=Infinity){
 if(!cache)return;
 let stop;const aborted=new Promise((_,reject)=>{stop=()=>reject(abortError());signal?.addEventListener('abort',stop,{once:true});});
 try{usable(renderer,signal);await withinBudget(Promise.race([cache.ensure(id||0,{high}),aborted]),deadline);usable(renderer,signal);}
 finally{signal?.removeEventListener('abort',stop);}
}

async function waitForFence(gl,sync,renderer,signal,deadline=Infinity,onWait=()=>{}){
 const started=now();
 // A zero timeout only polls; never block the browser with finish()/waitSync().
 for(;;){
  usable(renderer,signal);
  checkBudget(deadline);
  const status=gl.clientWaitSync(sync,0,0);
  if(status===gl.ALREADY_SIGNALED||status===gl.CONDITION_SATISFIED)return;
  if(status===gl.WAIT_FAILED)throw new Error('The GPU could not finish this picture tile.');
  if(now()-started>30000)throw new Error('The GPU took too long to finish a picture tile. Try the smaller picture preset.');
  onWait();await pollTask();
 }
}

// Live WebGL1 may use an asynchronous timer-query completion fence. Preserve
// its ownership on cancellation/deadline, so the next live frame still waits.
async function waitForLiveFrame(renderer,signal,deadline=Infinity){
 const fence=renderer.gpuFence;if(!fence)return;
 if(!fence.query){await waitForFence(renderer.gl,fence.sync,renderer,signal,deadline);renderer.releaseFence();return;}
 const started=now(),query=renderer.completionQuery;
 if(!query)throw new Error('The pending graphics query is unavailable. Retry graphics.');
 for(;;){
  usable(renderer,signal);checkBudget(deadline);
  if(query.getQueryObjectEXT(fence.query,query.QUERY_RESULT_AVAILABLE_EXT)){renderer.releaseFence();return;}
  if(now()-started>30000)throw new Error('The GPU took too long to finish the live frame. Try a lower quality.');
  await pollTask();
 }
}

async function makeProgram(gl,features,webgl2,renderer,signal,resources,deadline=Infinity,onWait=()=>{}){
 const photoFeatures={...features,ultra:true,photo:true};
 let vertex=VERTEX,fragment=photoPixelSampling(createFragment(photoFeatures));
 fragment=enhanceStructures(enhanceWorlds(enhanceGas(fragment,photoFeatures),photoFeatures),photoFeatures);
 if(webgl2){vertex='#version 300 es\n'+vertex.replace('attribute','in');fragment='#version 300 es\n'+fragment.replace('precision highp float;','precision highp float;\nout vec4 outColor;').replaceAll('gl_FragColor','outColor');}
 const program=gl.createProgram();if(!program)throw new Error('Not enough GPU memory to start picture mode.');resources.program=program;
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);if(!shader)throw new Error('The GPU could not allocate the picture shader.');resources.shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
 }
 gl.linkProgram(program);
 const extension=gl.getExtension('KHR_parallel_shader_compile'),started=now();
 if(extension&&typeof extension.COMPLETION_STATUS_KHR==='number'){
  while(!gl.getProgramParameter(program,extension.COMPLETION_STATUS_KHR)){
   usable(renderer,signal);checkBudget(deadline);if(now()-started>120000)throw new Error('The picture shader took too long to prepare.');onWait();await pollTask();
  }
 }else await yieldTask();
 usable(renderer,signal);
 checkBudget(deadline);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('This GPU could not compile the picture renderer. '+(gl.getProgramInfoLog(program)||''));
 for(const shader of resources.shaders)gl.deleteShader(shader);resources.shaders=[];
 return program;
}

function encodeCanvas(canvas){
 if(typeof canvas.convertToBlob==='function')return canvas.convertToBlob({type:'image/png'});
 if(typeof canvas.toBlob==='function')return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('This browser could not encode the picture.')),'image/png'));
 return Promise.reject(new Error('This browser cannot save a rendered picture.'));
}

async function renderPicture(renderer,{presetId='high',onProgress=()=>{},signal,baseline=null,budgetMs}={}){
 const requestedId=({standard:'high',fine:'maximum'})[presetId]||presetId;
 const preset=PHOTO_PRESETS.find(p=>p.id===requestedId);if(!preset)throw new Error('Choose a picture preset.');
 if(signal?.aborted)throw abortError();
 if(requestedId==='quick'){
  if(typeof renderer?.captureImage!=='function')throw new Error('The current frame cannot be captured yet.');
  const started=now(),blob=await renderer.captureImage({signal,onProgress});if(signal?.aborted)throw abortError();
  const state=renderer.getState?.()||renderer.canvas||{};
  return {blob,width:state.width,height:state.height,samples:1,steps:0,detail:0,presetId:requestedId,elapsedMs:now()-started,complete:true,fallback:false,budgetLimited:false};
 }
 if(typeof renderer?.beginPhotoCapture!=='function'||renderer.cpuMode)throw new Error('Picture mode needs the GPU renderer.');
 const started=now(),workBudgetMs=Number.isFinite(budgetMs)?Math.max(0,budgetMs):preset.budgetMs,deadline=started+workBudgetMs;
 const qualityTarget=!Number.isFinite(workBudgetMs);
 // The host supplies a frozen, complete screenshot before this work begins.
 // It survives a slow shader compiler, timeout, or failed refinement pass.
 let best=baseline?.blob?.size&&baseline.width>0&&baseline.height>0?{...baseline,samples:baseline.samples||1,steps:baseline.steps||0,detail:baseline.detail||0,fallback:true}:null;
 let budgetLimited=false,completedPasses=0,output=null,completed=0,total=0,lastProgress=-Infinity,progressFloor=0,renderStarted=0,stageIndex=0;
 let accumulation=null,tileCounts=null,activeStage=null,activeTiles=null,activeWidth=0,activeHeight=0,completeImage=false,encodingMs=0;
 let renderDeadline=deadline,surfaceWarning;
 // Keep a complete fallback, then size the final pass for genuine multi-ray
 // coverage. A single large, aliased frame is not the final quality target.
 const stages=qualityTarget?[preset]:[{width:1920,samples:1,steps:preset.id==='maximum'?1536:preset.steps,detail:preset.detail,share:.20},
  {...preset,samples:preset.id==='maximum'?4:2,share:.76}];
 const report=(phase,force=false)=>{
  const elapsedMs=now()-started;if(!force&&elapsedMs-lastProgress<100)return;lastProgress=elapsedMs;
  const fraction=qualityTarget?(total?completed/total:0):(workBudgetMs>0?elapsedMs/workBudgetMs:0);
  const progress=phase==='Picture ready'?1:Math.max(progressFloor,Math.min(.99,fraction));progressFloor=progress;
  const remainingBudgetMs=qualityTarget?null:Math.max(0,deadline-now());
  const remainingMs=qualityTarget?(completed>0&&total>completed?(now()-renderStarted)*(total-completed)/completed:null):remainingBudgetMs;
  onProgress({phase,progress,indeterminate:phase!=='Picture ready'&&(!total||/Preparing|Measuring/.test(phase)),completed,total,elapsedMs,remainingMs,remainingBudgetMs,workBudgetMs,completedPasses});
 };
 // Rebuild each complete checkpoint from the unchanged radiance means.
 // A previous checkpoint's halo must never become the next pass's light.
 const encodeFinishedFrame=async()=>{
  report('Resolving camera glare and halos',true);
  await applyPhotoLens(accumulation,activeWidth,activeHeight,output.getContext('2d',{alpha:false}),()=>{usable(renderer,signal);checkBudget(deadline);},addStillReflections);
  return encodeCanvas(output);
 };
 usable(renderer,signal);
 const snapshot=renderer.beginPhotoCapture(),gl=renderer.gl;
 const resources={program:null,shaders:[],buffer:null,texture:null,framebuffer:null,pbo:null,sync:null,pendingGpuWork:false};
 try{
  report('Preparing GPU renderer',true);checkBudget(deadline);
  if(snapshot.features.planetary&&renderer.needsMappedPlanets?.()!==false){
   try{await waitForTextures(renderer.planetTextures,snapshot.focusSurfaceId||0,renderer,signal,true,deadline);}
   catch(error){
    usable(renderer,signal);checkBudget(deadline);
    if(error?.name==='AbortError'||error?.name==='PhotoBudgetError')throw error;
    surfaceWarning='The full-resolution surface map was unavailable. This picture uses the available planetary detail.';
   }
  }
  if(renderer.gpuFence)await waitForLiveFrame(renderer,signal,deadline);
  const program=await makeProgram(gl,{...snapshot.features,photoSteps:preset.steps},renderer.webgl2,renderer,signal,resources,deadline,()=>report('Preparing GPU renderer'));
  gl.useProgram(program);
  const locations=new Map(),location=name=>{if(!locations.has(name))locations.set(name,gl.getUniformLocation(program,name));return locations.get(name);};
  for(const uniform of snapshot.uniforms){const address=location(uniform.name);if(address!==null)gl[uniform.method](address,...uniform.args);}
  gl.uniform1f(location('uDetail'),3);gl.uniform1i(location('uProjectionMode'),0);gl.uniform4f(location('uRayViewport'),0,0,0,0);
  resources.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,resources.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const attribute=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,0,0);
  resources.texture=gl.createTexture();resources.framebuffer=gl.createFramebuffer();
  if(!resources.texture||!resources.framebuffer)throw new Error('The GPU could not allocate the picture tile.');
  if(snapshot.features.planetary&&typeof gl.activeTexture==='function')gl.activeTexture(gl.TEXTURE0+2);
  gl.bindTexture(gl.TEXTURE_2D,resources.texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,TILE_SIZE,TILE_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,resources.framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,resources.texture,0);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('This GPU cannot create a picture render target.');
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  const asyncRead=renderer.webgl2&&typeof gl.fenceSync==='function'&&typeof gl.getBufferSubData==='function'&&typeof gl.PIXEL_PACK_BUFFER==='number';
  const tileBytes=TILE_SIZE*TILE_SIZE*4;
  if(asyncRead){resources.pbo=gl.createBuffer();if(!resources.pbo)throw new Error('The GPU could not allocate the picture transfer buffer.');gl.bindBuffer(gl.PIXEL_PACK_BUFFER,resources.pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,tileBytes*4,gl.STREAM_READ);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
  const pixels=new Uint8Array(tileBytes),sum=new Float32Array(TILE_SIZE*TILE_SIZE*3);
  if(snapshot.features.planetary)renderer.planetTextures?.bind({uPlanetAtlas:location('uPlanetAtlas'),uPlanetFocus:location('uPlanetFocus'),uPlanetAtlasReady:location('uPlanetAtlasReady'),uPlanetFocusId:location('uPlanetFocusId')});
  const setStage=(stage,width,height)=>{gl.uniform2f(location('uResolution'),width,height);gl.uniform1i(location('uSteps'),stage.steps);gl.uniform1f(location('uPhotoDetail'),stage.detail);};
  const renderTile=async(tile,stage,tileIndex=-1)=>{
   usable(renderer,signal);checkBudget(renderDeadline);
   const previousSamples=tileIndex>=0?tileCounts[tileIndex]:0;
   const count=tile.width*tile.height;sum.fill(0,0,count*3);gl.viewport(0,0,tile.width,tile.height);gl.uniform2f(location('uPhotoOffset'),tile.x,tile.y);
   const batchSize=asyncRead?photoBatchSize(stage):1;
   for(let firstSample=0;firstSample<stage.samples;){
    usable(renderer,signal);checkBudget(renderDeadline);
    const batch=qualityTarget&&completed===0?1:Math.min(batchSize,stage.samples-firstSample);
    if(asyncRead)gl.bindBuffer(gl.PIXEL_PACK_BUFFER,resources.pbo);
    for(let slot=0;slot<batch;slot++){
     usable(renderer,signal);checkBudget(renderDeadline);
     const sample=previousSamples+firstSample+slot;
     const jitter=qualityTarget?photoSampleOffset(sample,preset.samples):photoProgressiveSampleOffset(sample);
     gl.uniform2f(location('uPhotoJitter'),...jitter);gl.drawArrays(gl.TRIANGLES,0,3);resources.pendingGpuWork=true;
     if(asyncRead)gl.readPixels(0,0,tile.width,tile.height,gl.RGBA,gl.UNSIGNED_BYTE,slot*tileBytes);
     else{
      await yieldTask();usable(renderer,signal);checkBudget(renderDeadline);gl.readPixels(0,0,tile.width,tile.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels.subarray(0,count*4));
      resources.pendingGpuWork=false;accumulatePhotoSample(sum,pixels,count);completed++;
     }
    }
    if(asyncRead){
     // Each fenced batch is bounded independently of export resolution.
     resources.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!resources.sync)throw new Error('The GPU could not schedule picture readback.');gl.flush();
     await waitForFence(gl,resources.sync,renderer,signal,renderDeadline,()=>report('Waiting for this GPU tile'));gl.deleteSync(resources.sync);resources.sync=null;resources.pendingGpuWork=false;
     for(let slot=0;slot<batch;slot++){gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,slot*tileBytes,pixels,0,count*4);accumulatePhotoSample(sum,pixels,count);completed++;}
     gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    }
    firstSample+=batch;report('Resolving procedural detail');await yieldTask();
   }
   if(tileIndex>=0){
    mergePhotoTile(accumulation,activeWidth,tile,sum,stage.samples,previousSamples);
    tileCounts[tileIndex]=previousSamples+stage.samples;
   }
  };
  // The exact-target path needs no timing probe or partial low-detail pass.
  // Explicitly time-limited callers still get an adaptive complete image.
  let tileSampleMs=0;
  if(!qualityTarget){
   const {width,height}=photoDimensions(snapshot.width,snapshot.height,preset.width),probe={...preset,samples:1};
   setStage(probe,width,height);report('Measuring scene detail',true);
   const w=Math.min(TILE_SIZE,width),h=Math.min(TILE_SIZE,height),measuredAt=now();
   await renderTile({x:Math.floor((width-w)/2),y:Math.floor((height-h)/2),width:w,height:h},probe);
   tileSampleMs=Math.max(.05,now()-measuredAt);completed=0;
  }
  for(stageIndex=0;stageIndex<stages.length;stageIndex++){
   usable(renderer,signal);checkBudget(deadline);
   const stage=stages[stageIndex],reserve=Math.min(500,Math.max(50,workBudgetMs*.015));
   const remaining=Math.max(0,deadline-now()-reserve),minimum=best&&!best.fallback?Math.max(best.width,best.height):Math.min(1280,Math.max(snapshot.width,snapshot.height),stage.width);
   // A Retina live frame can exceed the photo target while containing less
   // procedural detail. Do not let that baseline suppress all refinement.
   // Once a PHOTO pass is complete, later passes retain its resolution.
   if(!qualityTarget&&minimum>stage.width)continue;
   const scaledCost=tileSampleMs*stage.steps/preset.steps;
   const plan=qualityTarget?photoDimensions(snapshot.width,snapshot.height,stage.width):photoAdaptivePlan(snapshot.width,snapshot.height,stage,scaledCost,remaining*stage.share,minimum);
   if(!plan)continue;
   const {width,height}=plan,tiles=photoTilePlan(width,height);
   if(output){output.width=1;output.height=1;}accumulation=null;tileCounts=null;completeImage=false;
   activeStage=stage;activeTiles=tiles;activeWidth=width;activeHeight=height;accumulation=new Uint16Array(width*height*3);tileCounts=new Uint32Array(tiles.length);
   output=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):document.createElement('canvas');output.width=width;output.height=height;
   const context=output.getContext('2d',{alpha:false});if(!context)throw new Error('Not enough memory for the picture. Try Quick.');
   setStage(stage,width,height);completed=0;total=tiles.length*stage.samples;renderStarted=now();report('Rendering a complete image',true);
   for(let i=0;i<tiles.length;i++)await renderTile(tiles[i],stage,i);
   completeImage=true;
   usable(renderer,signal);checkBudget(deadline);report('Encoding complete image',true);
   const encodingAt=now(),blob=await withinBudget(encodeFinishedFrame(),deadline,signal);encodingMs=Math.max(encodingMs,now()-encodingAt);usable(renderer,signal);
   if(!blob?.size)throw new Error('The picture was empty. Try Quick.');
   tileSampleMs=Math.max(tileSampleMs,(now()-renderStarted)/total*preset.steps/stage.steps);
   best={blob,width,height,samples:stage.samples,samplesMax:stage.samples,steps:stage.steps,detail:stage.detail,fallback:false};completedPasses++;
     }
  // Spend the remaining budget on new samples at the best completed resolution.
  // No timer padding: every iteration traces additional subpixel rays, resolves
  // the procedural photo shader and updates the linear-light running mean.
  if(!qualityTarget&&completeImage&&output&&activeStage){
   const reserve=Math.max(40,Math.min(1500,encodingMs*1.7+30));
   renderDeadline=deadline-reserve;
   let pass=0,dirty=false,lastCheckpoint=now();
   try{
    while(now()<renderDeadline){
     usable(renderer,signal);const sampleMs=Math.max(.05,tileSampleMs*activeStage.steps/preset.steps),samples=Math.max(1,Math.min(16,Math.floor((renderDeadline-now())/(sampleMs*activeTiles.length*4))));const stage={...activeStage,samples};
     setStage(stage,activeWidth,activeHeight);completed=0;total=activeTiles.length*samples;renderStarted=now();
     for(let i=0;i<activeTiles.length;i++){await renderTile(activeTiles[i],stage,i);dirty=true;}
     tileSampleMs=Math.max(.05,(now()-renderStarted)/(activeTiles.length*samples)*preset.steps/activeStage.steps);completedPasses++;pass++;report('Refining light and procedural detail',true);
     // Keep a complete encoded fallback while spending most time on rendering.
     // Exponential checkpoints prevent fast tiny images spending the whole
     // budget repeatedly encoding PNGs instead of improving their samples.
     if((pass&(pass-1))===0&&now()-lastCheckpoint>Math.min(3000,workBudgetMs*.15)){
      report('Saving refinement checkpoint',true);const encodeAt=now();
      const blob=await withinBudget(encodeFinishedFrame(),deadline,signal);usable(renderer,signal);
      if(blob?.size){best={blob,width:activeWidth,height:activeHeight,samples:Math.min(...tileCounts),samplesMax:Math.max(...tileCounts),steps:activeStage.steps,detail:activeStage.detail,fallback:false};dirty=false;}
      encodingMs=Math.max(encodingMs,now()-encodeAt);renderDeadline=deadline-Math.max(40,Math.min(1500,encodingMs*1.7+30));lastCheckpoint=now();
     }
    }
   }catch(error){if(error?.name!=='PhotoBudgetError')throw error;budgetLimited=true;}
   if(dirty&&now()<deadline){
    report('Encoding refined image',true);const blob=await withinBudget(encodeFinishedFrame(),deadline,signal);usable(renderer,signal);
    if(blob?.size)best={blob,width:activeWidth,height:activeHeight,samples:Math.min(...tileCounts),samplesMax:Math.max(...tileCounts),steps:activeStage.steps,detail:activeStage.detail,fallback:false};
   }
  }
 }catch(error){
  if(error?.name==='AbortError'||!best)throw error;
  budgetLimited=true;
  // A timeout or unsupported photo shader must not replace a valid frozen
  // screenshot/finished pass with an error or a partly black tiled image.
  if(error?.name!=='PhotoBudgetError')best={...best,refinementError:error?.message||String(error)};
 }finally{
  if(!renderer.contextLost){
   // Keep a pending fence in the live renderer so resuming cannot submit
   // another frame behind an unfinished picture batch.
   if(resources.pendingGpuWork&&!resources.sync&&renderer.webgl2&&typeof gl.fenceSync==='function'){resources.sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}
   if(resources.sync){renderer.gpuFence={sync:resources.sync,started:now(),ignoreLatency:true,polls:0};resources.sync=null;}
   if(resources.pbo){gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.deleteBuffer(resources.pbo);}
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);
   if(resources.texture)gl.deleteTexture(resources.texture);if(resources.framebuffer)gl.deleteFramebuffer(resources.framebuffer);if(resources.buffer)gl.deleteBuffer(resources.buffer);
   for(const shader of resources.shaders)gl.deleteShader(shader);if(resources.program)gl.deleteProgram(resources.program);
  }
  if(output){output.width=1;output.height=1;}accumulation=null;tileCounts=null;
  renderer.endPhotoCapture();
 }
 if(signal?.aborted)throw abortError();
 if(!best)throw new Error('No complete image fitted this work budget. Try Quick.');
 const target=photoDimensions(snapshot.width,snapshot.height,preset.width);
 budgetLimited=budgetLimited||best.fallback||best.width<target.width||best.height<target.height||best.samples<preset.samples||best.steps<preset.steps;
 report('Picture ready',true);
 return {...best,...(surfaceWarning&&!best.fallback?{warning:surfaceWarning}:{}),presetId:requestedId,elapsedMs:now()-started,workBudgetMs,budgetLimited,complete:true,completedPasses};
}

function createPhotoRender(renderer,options={}){return renderPicture(renderer,options);}


return {PHOTO_TILE_SIZE,photoBatchSize,photoDimensions,photoSampleOffset,photoPixelSampling,photoProgressiveSampleOffset,mergePhotoTile,photoTilePlan,photoAdaptivePlan,accumulatePhotoSample,resolvePhotoTile,createPhotoRender,PHOTO_PRESETS,waitForLiveFrame};
})(local);
return local["photo-renderer.js"];};