varying vec3 wp,wn;
varying vec2 uv0,uv1,softShade;
uniform sampler2D albedo,bounceA,bounceB,depthTex,refSurface,refTile;
uniform mat4 smat,mp,fp;
uniform vec3 tint,sun;
uniform vec3 mixBase;
uniform float mixWeight,bounceScale;
uniform float rough,metal,emit,kind,role,relative;
uniform float shade,cloud,cut,exposure,shadowSize,capture,mirrorType,canFloor;
uniform vec2 selection,drawState;
uniform sampler2D fabricLight;
uniform sampler2D vanityLight;
uniform vec4 doorPose;
uniform float bakedDraw,dusk,circuit,panelWindow,nightFill,nightGain,nightGlaze;
uniform vec3 nightBase,nightSky,nightView,nightHorizon,nightWest;
uniform sampler2D cityField,spillA,spillB;
uniform vec4 plane;
const vec3 lum=vec3(.2126,.7152,.0722);
float sat(float v){return clamp(v,.0,1.);}
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
}
vec3 grade(vec3 v){
 vec3 a=max(v*exposure,vec3(.00001));
 vec3 t=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14);
 t=mix(t,vec3(dot(lum,t)),.066);
 return pow(clamp(t,vec3(.0),vec3(1.)),vec3(.45454545));
}
float rayVisibility(vec3 n,float cosine){
 if(cloud>.5||cosine<=0.||shade>=.999||cut>.5)return 0.;
 float x=wp.x+sun.x*(.12-wp.z)/min(sun.z,-.0001);
 float fac=shade<.0001?1.:1.-smoothstep(-.055,.055,x-9.92*(1.-shade));
 if(fac<.001)return 0.;
 vec4 clip=smat*vec4(wp+n*.008,1.);
 vec3 p=.5+clip.xyz*.5/clip.w;
 if(max(abs(p.x-.5),abs(p.y-.5))>.499)return 0.;
 float bias=.00005+.000073*(1.-cosine);
 float att=0.;
 for(int a=-1;a<=1;a++){
  for(int b=-1;b<=1;b++){
   float d=texture2D(depthTex,p.xy+vec2(float(a),float(b))*1.33/shadowSize).r;
   att+=step(p.z-bias,d);
  }
 }
 return fac*att/9.;
}
vec3 sky(vec3 dir){
 vec2 p=dir.xz/(max(.01,dir.y)+.51)*2.24+vec2(-.56,3.8);
 float c=noise(p)*.48+noise(p*2.24)*.25+noise(p*5.2)*.14+noise(p*12.8)*.09+noise(p*30.)*.04;
 if(dusk>.5){
  float edge=1.-smoothstep(-.042,.541,dir.y);
  float band=pow(sat(dot(dir.xz,normalize(sun.xz))),6.)*edge*edge;
  vec3 skyColor=mix(nightSky,nightHorizon,edge)+band*nightWest;
  float haze=smoothstep(.33,.79,c)*.23+cloud*.62;
  return mix(skyColor,vec3(.94,.963,1.)*dot(skyColor,lum)*(.82+.36*c),haze);
 }
 float light=clamp(sun.y/.63444,0.,1.),a=sat(dot(sun,dir));
 vec3 pale=mix(vec3(.72,.78,.90),vec3(.10,.36,.86),smoothstep(-.06,.6,dir.y));
 pale=mix(pale,vec3(.78,.86,.94),smoothstep(.55,.85,c));
 pale+=vec3(1.03,.66,.31)*(1.-light)*pow(a,3.)*.77;
 pale+=vec3(1.,.876,.73)*(8.*pow(a,890.)+.58*pow(a,16.));
 vec3 grey=vec3(.57,.602,.64)*(.60+.69*c)+vec3(.21,.192,.157)*pow(a,80.);
 return mix(1.66*pale*vec3(.93,1.09,1.36),1.57*grey,cloud)*(.71+.29*light);
}
vec3 outside(vec3 base,vec3 n,vec3 ray){
 if(role==1.)return sky(ray);
 if(dusk>.5){
  // Existing city panels have per-window occupancy. The south terrain carries
  // a second light field in its measured UV coordinates, not a sky rectangle.
  vec3 lamps=vec3(.0);
  if(panelWindow>.5) lamps=vec3(uv0,uv1.y);
  if(role==2.)lamps=texture2D(cityField,vec2(uv0.x,((1.-uv0.y)*2622.-960.)/692.)).rgb;
  vec3 litColor=mix(vec3(1.,.554,.274),vec3(.739,.846,1.),lamps.b)*(dusk<1.5?lamps.r:lamps.g);
  vec3 reflected=base*(role==2.?nightView:nightBase)*relative;
  if(role==2.)reflected+=nightHorizon*.056;
  if(role==8.)reflected+=nightHorizon*.052;
  if(dusk<1.)reflected=mix(reflected,vec3(dot(reflected,lum))*vec3(.93,.983,1.1),.62*cloud);
  return reflected*(1.-cloud*.24)+litColor*nightGain;
 }
 float warmth=sat((.57-sun.y)/.38),level=sat(sun.y/.63444);
 float sunAmount=mix(.886,.11,cloud);
 float lit=mix(1.,.67+.85*sat(dot(n,sun)),sunAmount);
 float fac=1.;
 if(role==2.){
  vec3 tint2=mix(vec3(1.+.148*warmth,1.085-.121*warmth,1.083-.328*warmth),vec3(1.),cloud);
  base=mix(vec3(dot(base,lum)),base,mix(1.343,1.03,cloud));
  base=max((base-.18)*mix(1.216,1.,cloud)+.18,vec3(.0))*tint2;
  fac=mix(3.72,1.74,cloud)*(.61+.39*level);
 }else if(role==3.)fac=mix(2.41,1.09,cloud)*(.67+.33*level);
 else if(role==4.)fac=mix(3.67,1.60,cloud)*(.61+.39*level)*lit;
 else if(role==5.)fac=mix(2.86,1.54,cloud)*(.55+.45*level)*lit;
 else if(role==6.)fac=mix(2.77,1.68,cloud)*(.49+.51*level)*lit;
 else if(role==7.)fac=mix(2.13,1.57,cloud)*(.66+.34*level)*lit;
 else if(role==8.)fac=mix(2.95,1.91,cloud)*(.64+.36*level);
 else fac=mix(1.796,1.415,cloud)*(.56+.44*level)*lit;
 return base*fac*relative;
}
vec3 skySpec(vec3 r){
 float a=pow(max(0.,dot(r,normalize(vec3(-.15,.31,-.88)))),6.);
 float b=pow(max(0.,dot(r,normalize(vec3(.07,.22,.89)))),9.);
 return vec3(.51,.477,.42)*(.38+.44*max(0.,r.y))+vec3(.86,.9,.94)*(a*1.33+b*.86);
}
void main(){
 if(capture>.5&&dot(plane,vec4(wp,1.))<.002)discard;
 if(cut>.5&&wp.y>1.26)discard;
 vec3 view=normalize(cameraPosition-wp);
 vec3 n=normalize(wn);if(dot(n,view)<0.)n=-n;
 vec3 base=mix(mixBase,pow(texture2D(albedo,uv0).rgb,vec3(2.2))*tint,mixWeight);
 if(role>.5){
  vec3 outdoor=grade(outside(base,n,-view));
  // The distant canopy and parked cars sit behind a layer of atmospheric haze.
  if(role==2.&&dusk<.5)outdoor=mix(outdoor,vec3(.469,.484,.542),mix(.29,.17,cloud));
  gl_FragColor=vec4(outdoor,1.);return;
 }
 float level=sat(sun.y/.63441);
 float daylight=(.63+.37*level)*mix(1.-.15*shade,.67,cloud);
 float fall=.86+.37*n.y+.18*max(0.,-n.z);
 vec3 backup=vec3(1.035,.936,.842)*fall;
 float front=1.-smoothstep(.2,6.6,wp.z),rear=smoothstep(5.4,8.8,wp.z);
 float openings=.42+.57*front+.33*rear;
 float roomLift=1.-.24*step(3.64,wp.x)*(1.-rear);
 bool twilight=dusk>.5&&dusk<1.;
 vec3 diffuseTint=twilight?mix(vec3(1.03,.928,.84),vec3(.85,.90,1.),cloud):vec3(.65,.81,1.21);
 vec3 skyFill=diffuseTint*nightFill*(1.-.24*cloud);
 vec3 roomTone=dusk>.5?vec3(.864,.757,.629)*roomLift:vec3(1.);
 if(circuit<.5)roomTone=openings*(twilight?skyFill:vec3(.884,.91,.96));
 backup*=roomTone;
 vec3 irr=backup,spill=vec3(.0);
 if(uv1.x>0.){
  float wc=wp.x>7.12&&wp.z>3.1?selection.x:wp.x>3.43&&wp.x<5.91&&wp.z>5.4?selection.y:0.;
  vec3 lookup=mix(texture2D(bounceA,uv1).rgb,texture2D(bounceB,uv1).rgb,wc);
  if(kind==15.&&abs(n.x)>.999){
   // The tall wood strips have their own 7 x 141 diffuse charts. Smooth along
   // the length of each board without sampling the adjacent shadow joint.
   const float texel=1./3072.;
   float row=clamp((wp.y-.006)/2.458,0.,1.)*140.;
   vec3 smoothStrip=lookup*.16;
   for(int j=-4;j<=4;j++){
    float dy=clamp(row+float(j)*3.5,.28,139.72)-row;
    vec2 coord=uv1+vec2(0.,dy*texel);
    float w=(5.-abs(float(j)))*.0336;
    smoothStrip+=texture2D(bounceA,coord).rgb*w;
   }
   lookup=smoothStrip;
  }
  if(dusk<.5&&wp.x>8.02&&wp.z>3.63&&wp.z<7.42&&dot(doorPose,vec4(1.))>.001){
   float diff=dot((texture2D(vanityLight,uv1)*255.-128.)/232.,doorPose);
   lookup=clamp(lookup+diff*vec3(1.02,1.,.956),.0,1.);
  }
  irr=.878*lookup*lookup*5.;
  if(twilight&&circuit<.5)irr*=skyFill;
  else if(dusk>.5){
   vec3 skyBounce=mix(texture2D(spillA,uv1).rgb,texture2D(spillB,uv1).rgb,wc);
   spill=(4.39*skyBounce*skyBounce+.028)*skyFill;
  }
  irr+=backup*.096+.032*roomTone;
  if(rough>.8)irr=mix(irr,backup,.22);
 }
 if(kind==14.){
  // Continuous vertex visibility handles rolled seams independently of the box UV.
  float ao=max(.31,1.205-.67*softShade.x-.34*softShade.y);
  float curve=.98+.21*n.y-.12*n.z-.09*n.x;
  vec3 softI=vec3(1.107,1.01,.88)*curve*ao*roomTone;
  if(dusk>.5&&circuit>.5)spill+=vec3(.58,.61,.66)*skyFill*openings;
  float retained=uv1.x>0.?.19:.08;
  irr=mix(softI,clamp(irr,softI*.68,softI*1.52),retained);
 }
 float south=1.-smoothstep(.2,6.6,wp.z);
 float north=smoothstep(5.4,8.8,wp.z);
 if(drawState.x+drawState.y>.01){
  // Account for reduced sky bounce separately from directional shadow mapping.
  // For unclipped objects (bedding, downlights) use a smooth room estimate.
  float hall=(1.-smoothstep(3.24,4.31,wp.x))*smoothstep(1.28,1.62,wp.z)*(1.-smoothstep(3.6,8.,wp.z));
  float bed=smoothstep(6.29,6.86,wp.x)*smoothstep(.65,1.05,wp.z)*(1.-smoothstep(3.36,5.93,wp.z));
  float gain=1.-.63*bed*drawState.y-.62*hall*drawState.x;
  if(bakedDraw>.5&&uv1.x>0.){
   vec4 factor=texture2D(fabricLight,uv1)*1.5;
   float k=drawState.x<.1?1.:(drawState.x>.9?factor.y:factor.x);
   float m=drawState.y<.1?1.:(drawState.y>.9?factor.w:factor.z);
   gain=mix(gain,clamp(k+m-1.,.12,1.39),kind==14.?.25:.92);
  }
  if(dusk>.5&&circuit>.5)spill*=gain;
  else irr*=gain;
 }
 irr*=bounceScale*vec3(1.012,.982,.973);
 if(dusk>.5)irr+=spill*bounceScale;
 else {
  irr*=mix(1.,daylight,.47+.45*south+.24*north);
  irr*=mix(vec3(1.,1.,1.),vec3(.954,.986,1.035),cloud);
 }
 if(kind==13.)base=mix(vec3(.714,.684,.624),base,.159);
 if(kind==10.)base*=.95+.10*hash(floor(uv0*1400.));
 if(kind==6.||kind==7.){
   float grid=kind==6.?.8:.4;
   vec2 cell=fract((wp.xz-vec2(.12,.33))/grid);
   vec2 edge=min(cell,1.-cell)*grid;
   vec2 footprint=max(fwidth(wp.xz)*.65,vec2(.00035));
   vec2 seam=1.-smoothstep(vec2(.00085)-footprint,vec2(.00085)+footprint,edge);
   seam*=min(vec2(1.),.00175/footprint);
   base*=1.-.205*max(seam.x,seam.y);
 }
 float cosine=max(0.,dot(n,sun));
 vec3 sunlight=vec3(1.,.86-.104*(1.-sun.y),.71-.18*(1.-sun.y))*2.99*pow(sat(sun.y/.53),.55);
 float vis=rayVisibility(n,cosine);
 vec3 refl=reflect(-view,n),probe=skySpec(refl)*daylight;
 if(dusk>.5)probe=skySpec(refl)*skyFill+vec3(.30,.184,.108)*(.51+.35*refl.y)*circuit;
 float fresnel=pow(1.-sat(dot(n,view)),5.);
 vec3 f0=mix(vec3(.035),clamp(base,0.,1.),metal);
 vec3 spec=probe*(f0+(1.-f0)*fresnel)*(1.-rough*.84);
 spec+=sunlight*vis*cosine*pow(sat(dot(sun,refl)),mix(123.,9.,rough))*(.07+.28*metal);
 vec3 linear=base*(irr*(1.-metal*.90)+vis*cosine*sunlight+emit)+spec;
 if(kind==3.)linear=vec3(.828,.886,.92)*daylight*(.88+.12*sat(wp.y*.65));
 if(kind==3.&&dusk>.5)linear=vec3(.63,.73,.88)*nightGlaze+irr*.28;
 if(kind==2.)linear=vec3(.011,.012,.014)*roomTone+.05*base*irr+probe*.032;
 if(kind==8.)linear+=vec3(.012,.01,.008)*roomTone*smoothstep(.0,.24,wp.y);
 if(kind==9.)linear*=.92+.08*smoothstep(.31,.82,fract((wp.x+wp.z)*95.));
 if(kind==11.){
   float v=noise(vec2((wp.x+wp.z)*186.,wp.y*206.));
   vec3 glassLight=dusk>.5?vec3(.22,.21,.18)*irr+vec3(nightGlaze):vec3(.906,.842,.732)*mix(.55,1.,circuit);
   linear=glassLight*(.715+v*.62)+.61*spec;
 }
 if(cut>.5)linear=mix(linear,base*(.61+max(.0,n.y)*.83)*roomTone,dusk>.5?.26:.51);
 vec3 result=grade(linear);
 float alpha=1.;
 if(kind==5.){result=mix(vec3(.68,.78,.807),grade(probe),.63);alpha=.026+fresnel*.17;}
 if(kind==5.&&dusk>.5)result=grade(.31*probe+.041*irr);
 if(kind==12.){result=vec3(.139,.112,.097)+grade(probe)*.21;alpha=.405+.37*fresnel;}
 if(kind==1.)result=grade(probe)*.95+.034;
 if(capture<.5&&mirrorType>.5&&((kind==1.&&mirrorType<1.5)||(kind==2.&&mirrorType>1.5))){
   vec4 q=mp*vec4(wp,1.);vec2 st=.5*(q.xy/q.w)+.5;
   if(q.w>0.&&all(lessThan(abs(st-.5),vec2(.5)))){
     vec3 pixel=texture2D(refSurface,st).rgb;
     result=kind==1.?pixel*.968+vec3(.016):vec3(.015,.014,.016)+pixel*.103;
   }
 }
 if(dusk<.5&&capture<.5&&kind==2.&&refl.z<-.2){
   // Broad off-axis daylight reflected by the TV. The opening subtends a
   // smaller solid angle at the far end. Closing the fabric masks that aperture.
   vec2 q=wp.xy+refl.xy*(wp.z-1.51)/(-refl.z);
   float opening=smoothstep(.22,1.29,q.x)*(1.-smoothstep(3.13,4.25,q.x));
   float height=smoothstep(-.58,.72,q.y)*(1.-smoothstep(2.10,3.35,q.y));
   float sunSide=smoothstep(.62,.935,-refl.z)*height*(.48+.52*opening);
   float amount=sat(.43*sunSide*daylight*(1.-.85*drawState.x));
   result=mix(result,vec3(.925,.896,.832),amount);
 }
 if(capture<.5&&canFloor>.5&&kind==6.&&n.y>.98){
   vec4 q=fp*vec4(wp,1.);
   vec2 st=.5*(q.xy/q.w)+.5;
   if(q.w>0.&&all(lessThan(abs(st-.5),vec2(.5))))result=mix(result,texture2D(refTile,st).rgb,.106+.307*fresnel);
 }
 gl_FragColor=vec4(result,alpha);
}
