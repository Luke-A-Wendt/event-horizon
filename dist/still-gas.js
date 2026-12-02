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

export function enhanceGas(source,features={}){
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
