const vtx=/*VERTEX*/,frag=/*FRAGMENT*/;
const realKinds={mirror:1,screen:2,fogglass:3,glass:5,Bright800:6,WetGrip:7,chalk:8,Flute:9,FrostEdge:9,Clay:10,Mocha:10,Chiselled:11,SmokePane:12,Veil:13,SalonOak:15};
const outsideKind={sky:1,photo:2,greens:3,trees:4,land:5,facade:6,window:7,haze:8,depth:9};
// Approximate the indirect reflectance retained by the Cycles surface shaders
// at interactive resolution. All views use the same correction per material.
const lightReturn=Object.freeze({honed:.61,Splash:.666,Quartz:.633,CloudInk:.65,linen:.797,chalk:.895,Bright800:.85,bath:.929,white:.88,ivory:.928,ebony:3.7,graphite:1.34,SalonOak:1.13,throw:.83,Carbon:.87,Veil:.724,oat:.685,GraphiteMetal:.89,Malt:.875,MistStone:.829});
const gpuSmall=()=>window.matchMedia('(pointer:coarse) and (hover:none)').matches||Math.min(innerWidth,innerHeight)<600;
const u=value=>({value});
async function readTexture(url,category){
 const pic=await gpuAsset(url),tex=await new Promise((ok,bad)=>{new T.TextureLoader().load(pic,ok,undefined,()=>bad(Error('纹理读取失败 '+url)))}).finally(()=>closeAsset(url));
 tex.colorSpace=T.NoColorSpace;
 tex.wrapS=T.RepeatWrapping;tex.wrapT=category==='tile'?T.RepeatWrapping:T.ClampToEdgeWrapping;
 if(category==='light'){tex.wrapS=T.ClampToEdgeWrapping;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter}
 if(category==='tile')tex.anisotropy=2;
 if(category==='sphere')tex.minFilter=T.LinearMipmapLinearFilter;
 return tex
}
class TourEngine{
 constructor(){
  this.dom=$('world');let old=this.dom;
  this.renderer=new T.WebGLRenderer({canvas:old,alpha:false,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
  this.renderer.setPixelRatio(1);this.renderer.setClearColor(0xedeae4);
  if(!this.renderer.capabilities.isWebGL2)throw Error('需开启 WebGL 2');
  this.camera=new T.PerspectiveCamera(62,1,.025,1400);
  this.dom.addEventListener('webglcontextlost',ev=>{
   ev.preventDefault();
   if(typeof graphicsLost==='function')graphicsLost();else onFailure(Error('图形上下文已中断'))
  });
  this.dom.addEventListener('webglcontextrestored',()=>{
   this.sunKey='';
   if(typeof graphicsRestored==='function')graphicsRestored();else queueFrame(true)
  });
  this.panoScene=new T.Scene();this.panoShader=new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   uniforms:{map:u(null),turn:u(0)},
   vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
   fragmentShader:`varying vec3 dir;
uniform sampler2D map;
uniform float turn;
void main(){
 vec3 n=normalize(dir);
 vec2 q=vec2(.5+atan(n.x,-n.z)*.15915494309-turn,.5+asin(clamp(n.y,-1.,1.))*.31830988618);
 vec2 dx=dFdx(q),dy=dFdy(q);
 // Use the short derivative across the equirectangular seam.
 dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 vec3 color=textureGrad(map,q,dx,dy).rgb;
 vec2 size=vec2(textureSize(map,0));
 float footprint=max(length(dx*size),length(dy*size));
 // Restore a little local contrast only when interpolating enlarged texels.
 float amount=.32*(1.-smoothstep(.6,1.,footprint));
 if(amount>0.){
  vec2 x=vec2(1./size.x,0.),y=vec2(0.,1./size.y);
  vec3 mean=.25*(textureGrad(map,q+x,dx,dy).rgb+textureGrad(map,q-x,dx,dy).rgb
                +textureGrad(map,q+y,dx,dy).rgb+textureGrad(map,q-y,dx,dy).rgb);
  color+=clamp((color-mean)*amount,vec3(-.024),vec3(.024));
 }
 gl_FragColor=vec4(color,1.);
}`
  });
  this.panoScene.add(new T.Mesh(new T.SphereGeometry(9,64,40),this.panoShader));
  this.panoScene.children[0].frustumCulled=false;
  this.panKey=null;this.panTexture=null;
  this.encodedModels=new Map();this.maps=new Map();this.lightUse=0;
  this.sunKey='';this.roomKey='';this.lastPose='';this.coarse=gpuSmall();
  this.shadowRes=Math.min(this.renderer.capabilities.maxTextureSize,this.coarse?1536:2048);
  this.matValues={albedo:null,bounceA:null,bounceB:null};
 }
 size(w,h){
  if(this.dom.width!==w||this.dom.height!==h)this.renderer.setSize(w,h,false);
 }
 async preparePanorama(s,key,active){
  if(this.panKey!==key){
   const tex=await readTexture(key,'sphere');
   if(!active()){tex.dispose();return false}
   if(this.panTexture)this.panTexture.dispose();
   if(this.panKey)dropAsset(this.panKey);
   this.panKey=key;this.panTexture=tex;
   this.panoShader.uniforms.map.value=tex;
  }
  this.panoShader.uniforms.turn.value=rooms[s.room-1][4]/360;
  return true
 }
 renderPano(pose,w,h){
  this.size(w,h);pointCamera(this.camera,pose,w/h);
  this.renderer.setRenderTarget(null);this.renderer.render(this.panoScene,this.camera)
 }
 async load(){
  if(!this.loading)this.loading=this.build().catch(err=>{this.loading=null;throw err});
  return this.loading
 }
 async build(){
  const def=DB.mesh,render=this.renderer;
  this.tex={};let white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
  white.needsUpdate=true;this.tex.empty=white;
  const [buf,cover,draw,field,shadows]=await Promise.all([inflate(DB.geo),DB.fabric?inflate(DB.fabric.url):null,inflate(DB.drapes.url),DB.response?inflate(DB.response.url):null,DB.pleats?inflate(DB.pleats.url):null,...Object.entries(DB.textures).map(async([id,url])=>{
   this.tex[id]=await readTexture(url,id==='South'?'photo':'tile');dropAsset(url)
  })]);
  const nf=DB.night,nightBuf=await inflate(nf.url);
  if(nf.source!==def.sha256||nightBuf.byteLength!==nf.offset+4*nf.w*nf.h)throw Error('窗外灯光与模型不符');
  const city=new T.DataTexture(new Uint8Array(nightBuf,nf.offset,nf.w*nf.h*4),nf.w,nf.h,T.RGBAFormat);
  city.minFilter=T.LinearMipmapLinearFilter;city.magFilter=T.LinearFilter;city.generateMipmaps=true;city.needsUpdate=true;dropAsset(nf.url);
  let ratio=white;
  if(field){
   const {width,height,url}=DB.response;
   if(!(field.byteLength===width*height*4&&DB.response.scale===170))throw Error('竖帘光照图尺寸不符');
   ratio=new T.DataTexture(new Uint8Array(field),width,height,T.RGBAFormat);
   ratio.minFilter=ratio.magFilter=T.LinearFilter;ratio.needsUpdate=true;dropAsset(url)
  }
  let wall=white;
  if(DB.mainleaf){
   const {width,height,url,scale,bias}=DB.mainleaf,delta=await inflate(url);
   if(!(delta.byteLength===width*height*4&&scale===232&&bias===128))throw Error('门扇光照图尺寸不符');
   wall=new T.DataTexture(new Uint8Array(delta),width,height,T.RGBAFormat);
   wall.minFilter=wall.magFilter=T.LinearFilter;wall.needsUpdate=true;dropAsset(url)
  }
  const n=this.shadowRes,depth=new T.DepthTexture(n,n,T.UnsignedIntType);
  depth.minFilter=depth.magFilter=T.NearestFilter;
  this.shadowRT=new T.WebGLRenderTarget(n,n,{depthTexture:depth,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true});
  this.sunCam=new T.OrthographicCamera(-7.8,7.8,7.8,-7.8,.6,38);
  this.shadowMat=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});
  this.refRT=new T.WebGLRenderTarget(512,512);this.floorRT=new T.WebGLRenderTarget(512,512);
  this.refCamera=new T.PerspectiveCamera(62,1,.025,1400);
  this.U={vanityLight:u(wall),doorPose:u(new T.Vector4()),fabricLight:u(ratio),drawState:u(new T.Vector2()),bakedDraw:u(+!!field),bounceA:u(white),bounceB:u(white),spillA:u(white),spillB:u(white),depthTex:u(depth),sun:u(vs3(0,.65,-.76)),smat:u(new T.Matrix4()),
   dusk:u(0),circuit:u(1),cityField:u(city),nightBase:u(vs3()),nightSky:u(vs3()),nightWest:u(vs3()),nightView:u(vs3()),nightHorizon:u(vs3()),nightGain:u(1),nightFill:u(0),nightGlaze:u(0),
   selection:u(new T.Vector2()),shade:u(0),cloud:u(0),cut:u(0),shadowSize:u(n),
   exposure:u(.46),mp:u(new T.Matrix4()),fp:u(new T.Matrix4()),plane:u(new T.Vector4()),
   refSurface:u(null),refTile:u(null),capture:u(0),canFloor:u(0),mirrorType:u(0)};
  this.scene=new T.Scene();this.groups=[];this.scene.background=new T.Color(0xf1eee7);let off=0,fo=0;
  for(const [g,m,np,ni] of def.entries){
   const attr=new Float32Array(buf,off,np*10);off+=np*40;
   const idx=new Uint32Array(buf,off,ni);off+=ni*4;
   const panes=nf.cells[m];
   if(panes){
    if(panes.n*6!==ni||panes.n*4!==np)throw Error('立面窗格编号不符');
    const shades=new Uint8Array(nightBuf,panes.offset,panes.n*3);
    // These facade-only quads have no texture or light map of their own.
    for(let j=0;j<ni;j++){
     const pos=idx[j]*10,cell=Math.floor(j/6)*3;
     attr[pos+6]=shades[cell]/255;attr[pos+7]=shades[cell+1]/255;attr[pos+9]=shades[cell+2]/255
    }
   }
   const geo=new T.BufferGeometry(),it=new T.InterleavedBuffer(attr,10);
   for(const [name,size,at] of [['position',3,0],['normal',3,3],['uv',2,6],['aux',2,8]])geo.setAttribute(name,new T.InterleavedBufferAttribute(it,size,at));
   let fabric=cover&&DB.fabric.slots[g+'/'+m];
   if(fabric){
    if(fabric!==np)throw Error('布面辅助光照与模型不符');
    geo.setAttribute('clothLight',new T.BufferAttribute(new Uint8Array(cover,fo,np*2),2,true));fo+=np*2
   }
   geo.setIndex(new T.BufferAttribute(idx,1));geo.computeBoundingSphere();
   let values=def.mats[m],kind=fabric?14:realKinds[m]||0,transparent=kind===5||kind===12;
   const mat=new T.ShaderMaterial({vertexShader:vtx,fragmentShader:frag,side:T.DoubleSide,transparent,depthWrite:!transparent,
    uniforms:{...this.U,albedo:u(this.tex.empty),tint:u(vs3(1,1,1)),rough:u(.5),metal:u(0),emit:u(0),mixBase:u(vs3()),mixWeight:u(1),bounceScale:u(1),kind:u(kind),panelWindow:u(+!!panes),role:u(outsideKind[values.outdoor]||0),relative:u(values.relative??1)}});
   mat.forceSinglePass=true;mat.defaultAttributeValues={clothLight:[0,0]};
   let ob=new T.Mesh(geo,mat);ob.matrixAutoUpdate=false;ob.name=g+' · '+m;ob.userData={g,m,solid:g!=='context'&&!transparent&&m!=='fogglass'&&m!=='Chiselled'};
   if(transparent)ob.renderOrder=m==='glass'?2:3;
   this.scene.add(ob);this.groups.push(ob);
  }
  if(off!==buf.byteLength||cover&&cover.byteLength!==fo)throw Error('几何文件长度不符');
  this.caps=def.cap.map(([g,x,z,w,h])=>{
   const ob=new T.Mesh(new T.BoxGeometry(w/1000,.006,h/1000),new T.MeshBasicMaterial({color:0x594f44}));
   ob.position.set((x+w/2)/1000,1.258,(z+h/2)/1000);ob.name='剖面 '+g;ob.userData={g};this.scene.add(ob);return ob
  });
  if(draw.byteLength!==DB.drapes.size)throw Error('帘布开合数据与几何文件不符');
  // Vertex deltas from evaluated Blender geometry, indexed into the original
  // buffer. No duplicate layers. Restore from the immutable base every time.
  this.drawGroups=DB.drapes.groups.map(({key,g,m,n,at,patch})=>{
   let ob=this.groups.find(o=>o.userData.g===g&&o.userData.m===m),geom=ob.geometry;
   let attr=geom.attributes.position.data,idx=new Uint32Array(draw,at,n),base=new Float32Array(n*8);
   for(let i=0;i<n;i++)base.set(attr.array.subarray(idx[i]*10,idx[i]*10+8),i*8);
   let cloth=shadows&&m==='flax'?geom.attributes.clothLight:null;
   let soft=cloth?DB.pleats.parts[key].map(at=>new Uint8Array(shadows,at,n*2)):null;
   let rest=cloth?cloth.array.slice():null;
   return {key,geom,attr,idx,base,last:0,n,tex:m==='flax'?DB.drapes.weave:1,cloth,soft,rest,
           patches:patch.map(p=>new Int16Array(draw,p,6*n))}
  });
  dropAsset(DB.drapes.url);if(shadows)dropAsset(DB.pleats.url);
  this.ready=true;return this;
 }
 drawFabric(s){
  for(let group of this.drawGroups){
   let {key,geom,attr,idx,base,n,patches,tex,cloth,soft,rest}=group,v=s[key]||0;
   if(group.last===v)continue;
   let increment=patches[DB.drapes.options.indexOf(v)],a=attr.array;
   if(v&&!increment)throw Error('不支持的竖帘开合位置');
   if(cloth){
    const data=v?soft[DB.drapes.options.indexOf(v)]:rest;
    for(let i=0;i<n;i++){
     let dst=idx[i]*2,src=v?i*2:dst;
     cloth.array[dst]=data[src];cloth.array[dst+1]=data[src+1]
    }
    cloth.needsUpdate=true
   }
   for(let i=0;i<n;i++){
    const off=idx[i]*10,h=i*8;
    for(let j=0;j<3;j++){
     a[off+j]=base[h+j]+(v?increment[6*i+j]/20000:0);
     // Positions are offsets; deformed normals are absolute unit vectors.
     a[off+3+j]=v?increment[6*i+j+3]/32765:base[h+3+j]
    }
    a[off+6]=base[h+6]*(v?tex:1);a[off+7]=base[h+7]*(v?tex:1)
   }
   attr.needsUpdate=true;geom.computeBoundingSphere();group.last=v
  }
 }
 async getLight(id){
  let t=this.maps.get(id);
  if(!t){
   let url=DB.light[id]||DB.circuits[id];if(!url)throw Error('缺少当前配色的光照贴图 '+id);
   t={p:readTexture(url,'light').then(x=>{dropAsset(url);t.tex=x;return x}).catch(e=>{this.maps.delete(id);throw e})};
   this.maps.set(id,t)
  }
  t.use=++this.lightUse;return t.p
 }
 async prepare(s,active=()=>true){
  await this.load();if(!active())return false;
  const channel=!lightOn(s)?'A':s.t>960?'L':'';
  let a=s.style+'00'+channel,b=a;
  const keys=channel==='L'?[a,b,a.slice(0,-1)+'A',b.slice(0,-1)+'A']:[a,b];
  const [lightA,lightB,spillA,spillB]=await Promise.all(keys.map(id=>this.getLight(id)));
  if(!active())return false;
  this.U.bounceA.value=lightA;this.U.bounceB.value=lightB;
  this.U.spillA.value=spillA||lightA;this.U.spillB.value=spillB||lightB;
  for(let [id,t]of this.maps)if(t.tex&&!keys.includes(id)&&(this.coarse||this.maps.size>4)){t.tex.dispose();this.maps.delete(id)}
  this.lightCombo=a+'-'+b;this.apply(s);return true
 }
 apply(s){
  let u=this.U;
  const t=s.mainSwing*2,l=s.slider/789;
  if(!DB.mainleaf)u.doorPose.value.set(0,0,0,0);
  else if(s.slide)u.doorPose.value.set(0,0,1-l,l);
  else u.doorPose.value.set(1-Math.abs(1-t),Math.max(0,t-1),0,0);
  u.drawState.value.set((s.drape||0)/100,(s.bayDrape||0)/100);
  u.cut.value=+(s.mode==='bird');u.selection.value.set(0,0);
  let sol=sunOf(s);u.sun.value.fromArray(sol.dir);u.cloud.value=+s.cloud;u.shade.value=sol.shade??1;
  const stage=s.t>960?DB.night.stages[s.t]:null,on=lightOn(s);
  u.dusk.value=stage?(s.t===1020?.75:s.t===1080?1:2):0;u.circuit.value=+on;
  if(stage){
   for(const attr of ['base','sky','west','horizon','view'])u['night'+attr[0].toUpperCase()+attr.slice(1)].value.fromArray(stage[attr]);
   u.nightGain.value=stage.gain;u.nightFill.value=stage.fill;u.nightGlaze.value=stage.glaze
  }
  let config=JSON.stringify(Object.keys(originals).map(k=>s[k]))+'|'+(s.mode==='bird');
  const paletteKey=s.style+u.dusk.value+(on?'L':'A');
  if(paletteKey!==this.usedStyle){
   const def=DB.mesh;
   for(const ob of this.groups){
    const {m,g}=ob.userData,values=def.mats[def.palette[s.style][m]||m],par=ob.material.uniforms;
    par.bounceScale.value=lightReturn[def.palette[s.style][m]||m]??1;
    par.albedo.value=this.tex[values.tex]||this.tex.empty;par.tint.value.fromArray(values.tint);
    par.mixBase.value.fromArray(values.blendBase||[0,0,0]);par.mixWeight.value=values.pattern??1;
    par.rough.value=values.rough;par.metal.value=values.metal;par.emit.value=(!on&&g!=='context'&&(m==='light'||m==='lamp'))?0:values.emit
   }
   this.usedStyle=paletteKey;
  }
  if(config!==this.lastPose){
   this.drawFabric(s);
   const matrices=new Map();
   for(const ob of this.groups){
    const {g}=ob.userData;ob.visible=visibleGroup(g,s);if(!ob.visible)continue;
    if(!matrices.has(g))matrices.set(g,matrixFor(g,s));ob.matrix.copy(matrices.get(g));ob.matrixWorldNeedsUpdate=true
   }
   for(const c of this.caps)c.visible=s.mode==='bird'&&visibleGroup(c.userData.g,s);
   this.boxes=boundsFor(s);
   this.lastPose=config;
  }
  let stamp=config+'|'+clockCode(s);
  if(stamp!==this.sunKey){
   if(!stage&&!s.cloud&&sol.shade<1&&s.mode!=='bird')this.sunPass();
   this.sunKey=stamp;
  }
 }
 sunPass(){
  const u=this.U,c=this.sunCam,renderer=this.renderer,scene=this.scene;
  const center=vs3(4.96,1.28,5.175);
  c.position.copy(center).addScaledVector(u.sun.value,18);c.lookAt(center);c.updateMatrixWorld();
  u.smat.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
  let skipped=[];
  for(let ob of this.groups)if(ob.visible&&!ob.userData.solid){skipped.push(ob);ob.visible=false}
  scene.overrideMaterial=this.shadowMat;
  renderer.setRenderTarget(this.shadowRT);renderer.render(scene,c);renderer.setRenderTarget(null);
  scene.overrideMaterial=null;for(let ob of skipped)ob.visible=true
 }
 reflect(n,w,type,scale){
  let u=this.U,c=this.camera,rc=this.refCamera,r=this.renderer;
  const target=type===3?this.floorRT:this.refRT,dx=Math.max(128,Math.round(scale*Math.min(1,c.aspect))),dy=Math.max(128,Math.round(scale*Math.min(1,1/c.aspect)));
  target.setSize(dx,dy);
  u.plane.value.set(n.x,n.y,n.z,w);
  rc.copy(c);rc.position.copy(c.position).addScaledVector(n,-2*(n.dot(c.position)+w));
  const fwd=c.getWorldDirection(vs3()).reflect(n),up=vs3(0,1,0).applyQuaternion(c.quaternion).reflect(n);
  rc.up.copy(up);rc.lookAt(rc.position.clone().add(fwd));rc.updateMatrixWorld();
  (type===3?u.fp:u.mp).value.multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse);
  u.capture.value=1;
  r.setRenderTarget(target);r.render(this.scene,rc);r.setRenderTarget(null);u.capture.value=0;
 }
 reflected(s,fast){
  const u=this.U,r=this.renderer,c=this.camera,e=c.position,dir=c.getWorldDirection(vs3());
  u.mirrorType.value=0;u.canFloor.value=0;u.refSurface.value=null;u.refTile.value=null;
  if(s.mode==='bird')return;
  let n,w,t=1;
  if(e.x>7.54&&e.z>3.985&&e.z<7.08){n=vs3(0,0,1);w=-3.985}
  else if(e.x<5.72&&e.x>3.68&&e.z>5.75&&e.z<7.815){n=vs3(0,0,-1);w=7.815}
  else if(e.x>.402&&e.x<3.78&&e.z<7.33){n=vs3(1,0,0);w=-.4;t=2}
  if(n&&dir.dot(n)<.49&&(!fast||t===1)){
   this.reflect(n,w,t,(this.coarse||fast)?480:960);
   u.mirrorType.value=t;
  }
  if(!fast&&dir.y<.46){
   this.reflect(vs3(0,1,0),0,3,this.coarse?432:690);u.canFloor.value=1
  }
  u.refSurface.value=this.refRT.texture;u.refTile.value=this.floorRT.texture
 }
 renderWorld(s,pose,w,h,fast=false){
  this.size(w,h);this.apply(s);pointCamera(this.camera,pose,w/h);
  this.reflected(s,fast);
  this.renderer.setRenderTarget(null);this.renderer.render(this.scene,this.camera)
 }
}
