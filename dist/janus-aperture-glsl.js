// Rotate the local chart's sky in gate tours. The gate owns the aperture.
export function installJanusAperture(source){
 source=source.replace('uniform vec2 uResolution','uniform float uJanusSkyAngle;\nuniform vec2 uResolution');
 source=source.replace('vec3 dir=unit(direction),c=vec3(.0008,.0014,.0025);',`
 float janusAngle=uJanusSkyAngle;
 if(janusAngle!=0.0){
  vec3 a=vec3(.5773502692);float c=cos(janusAngle),s=sin(janusAngle);
  starRay=starRay*c+cross(a,starRay)*s+a*dot(a,starRay)*(1.-c);
  direction=direction*c+cross(a,direction)*s+a*dot(a,direction)*(1.-c);
 }
 vec3 dir=unit(direction),c=vec3(.0008,.0014,.0025);`);
 return source;
}
