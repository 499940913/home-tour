attribute vec2 aux,clothLight;
varying vec2 softShade;
varying vec3 wp,wn;
varying vec2 uv0,uv1;
void main(){
 vec4 v=modelMatrix*vec4(position,1.);
 wp=v.xyz;
 wn=mat3(modelMatrix)*normal;
 uv0=uv;uv1=aux;
 softShade=clothLight;
 gl_Position=projectionMatrix*viewMatrix*v;
}
