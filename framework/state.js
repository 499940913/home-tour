'use strict';
// The CAD uses the top left corner as zero. Millimetres in diagrams, metres in cameras.
const T = THREE, rad=Math.PI/180, clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), two=i=>String(i).padStart(2,'0');
const $=id=>document.getElementById(id), $$=(q,r=document)=>[...r.querySelectorAll(q)], el=(type,cls='',txt='')=>{let o=document.createElement(type);o.className=cls;o.textContent=txt;return o};
const vs3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const trans=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z),rotX=a=>new T.Matrix4().makeRotationX(a*rad),rotY=a=>new T.Matrix4().makeRotationY(a*rad);
const modeName={pano:'全景漫游',photo:'实景渲染图',live:'3D 漫游',bird:'鸟瞰',mep:'水电图'},finish={K:'胡桃木',W:'浅木白',C:'日光米白'};
const rooms=DB.rooms, nameOf=i=>rooms[i-1][0], sunOf=s=>s.t<=960?DB.sun[(s.t-480)/10]:DB.evening.find(moment=>moment.t===s.t), clock=t=>two(Math.trunc(t/60))+':'+two(t%60);
const originals=Object.freeze({master:false,public:false,push:false,slide:false,openbook:false,entryLeaf:0,guestLeaf:0,suiteLeaf:0,bathLeaf:0,publicGlass:0,mainSwing:0,slider:0,screen0:659,slideA:0,tool:0,bench:0,upper:82,travel:0,rack:0,header:2470,dishAngle:0,ovenAngle:0,iceDoor:0,iceDraw:0,drape:0,bayDrape:0});
const init=Object.freeze({room:8,mode:'pano',style:'K',t:720,cloud:false,lights:true,...originals});
const state={...init};
function modelCase(s){return [0,0,+s.push,...(s.slide||s.openbook?[+s.slide]:[]),...(s.openbook?[1]:[])].join('')}
const daySteps=Object.freeze([480,540,600,660,720,780,840,900,960,1020,1080,1200]);
const nearestSlot=t=>daySteps.reduce((i,x,j)=>Math.abs(t-x)<Math.abs(t-daySteps[i])?j:i,0);
const nightHour=s=>s.t>=1080;
// 18:00 and 20:00 have a single, illuminated representation everywhere.
const lightOn=s=>nightHour(s)||s.lights!==false;
const lightLabel=s=>lightOn(s)?'开灯':'关灯';
const timeLabel=s=>s.t>960?(s.t===1020?'黄昏':'夜间')+(s.cloud?' · 阴天':''):s.cloud?'阴天':'晴天';
function clockCode(s){return String(s.t)+(s.cloud?'c':'')+(lightOn(s)?'':'u')}
function currentID(s,k){return [s.style,modelCase(s),clockCode(s),k+two(s.room)].join('-')}
function thumbID(s){
 const t=currentID(s,'V');
 return s.drape||s.bayDrape?t+'~'+s.drape/50+s.bayDrape/50:t
}
function changedParts(s){
 return ['drape','bayDrape','dishAngle','ovenAngle','iceDoor','iceDraw','rack','header','entryLeaf','guestLeaf','suiteLeaf','bathLeaf','publicGlass','screen0','slideA','tool','bench',s.slide?'slider':'mainSwing',s.push?'travel':'upper'].filter(key=>s[key]!==originals[key])
}
function poseChanged(s){return !!changedParts(s).length}
function physicalID(s,k){
 let parts=changedParts(s);
 if(!parts.length)return currentID(s,k);
 if(parts.length===2&&s.dishAngle===90&&s.ovenAngle===90&&modelCase(s)==='000'&&DB.poses?.together?.views.includes(s.room))return [s.style,'000~together',clockCode(s),k+two(s.room)].join('-');
 if(parts.length===1)for(let [key,p] of Object.entries({...DB.poses,...DB.drapes?.poses})){
  if(p.control===parts[0]&&p.at===s[p.control]&&p.cas===modelCase(s)&&p.views.includes(s.room))return [s.style,p.cas+'~'+key,clockCode(s),k+two(s.room)].join('-')
 }
 return ''
}
function available(s,k){return DB.frames[physicalID(s,k)]||''}
function visibleGroup(g,s){
 switch(g){
  case 'mainIn':
  case 'pubIn':case 'bathLeaf':return true;
  case 'mainSwing':return !s.slide;
  case 'slider':case 'sliderRail':return s.slide;
  case 'upper':case 'lower':return !s.push;
  case 'sashL':case 'sashR':case 'sashTrack':return s.push;
  case 'openSlot':return s.openbook;
  case 'closedSlot':return !s.openbook;
  case 'context':case 'ceil':case 'hvac':return s.mode!=='bird';
  default:return true;
 }
}
// Blender and CAD hinge axes exported with this specific evaluated mesh.
const hinges=DB.hardware.hinges;
if(DB.hardware.source!==DB.mesh.sha256)throw Error('门窗与模型版本不符');
function matrixFor(g,s){
 const dev=DB.hardware.devices[g];
 if(dev){
  const [key,axis,p,q,sign]=dev,angle=s[key],d=Math.max(0,sign*angle),a=p/1000,b=q/1000;
  if(axis==='travel')return trans(d/1000,0,0);
  if(axis==='plan')return trans(a,0,b).multiply(rotY(-sign*angle)).multiply(trans(-a,0,-b));
  if(axis==='xz')return trans(0,b,a).multiply(rotX(-d)).multiply(trans(0,-b,-a));
  return trans(a,b,0).multiply(new T.Matrix4().makeRotationZ(d*rad)).multiply(trans(-a,-b,0))
 }
 if(hinges[g]&&s[g]){
  const [ax,az,phi]=hinges[g],x=ax*.001,z=az*.001;
  return trans(x,0,z).multiply(rotY(-phi*s[g])).multiply(trans(-x,0,-z))
 }
 switch(g){
 case 'publicReturn':{
  let [x,z]=DB.hardware.joint.map(mm=>mm*.001);
  return matrixFor('publicGlass',s).multiply(trans(x,0,z)).multiply(rotY(2*hinges.publicGlass[2]*s.publicGlass)).multiply(trans(-x,0,-z))
 }
 case 'header':return trans(0,2.74,0).multiply(new T.Matrix4().makeScale(1,(2740-s.header)/270,1)).multiply(trans(0,-2.74,0));
 case 'slider':return trans(0,0,-s.slider*.001);
 case 'screen0':return trans((s.screen0-659)*.001,0,0);
 case 'bench':case 'chair':return trans(s.bench*(g==='bench'?.001:-.001),0,0);
 case 'slideA':case 'sashL':return trans(Math.max(0,g==='slideA'?s.slideA:s.travel)*.001,0,0);
 case 'slideB':case 'sashR':return trans(Math.min(0,g==='slideB'?s.slideA:s.travel)*.001,0,0);
 case 'toolWindow':return trans(0,0,Math.max(0,s.tool)*.001);
 case 'toolDrape':return trans(0,0,Math.min(0,s.tool)*.001);
 case 'rack':return trans(s.rack*.001,0,0);
 case 'upper':case 'lower':{
  const pose=angle=>trans(0,g==='upper'?2.285:2.285-1.53*Math.cos(angle*rad)-.048*Math.sin(angle*rad),1.63).multiply(rotX(g==='upper'?angle:-angle));
  return pose(s.upper).multiply(pose(82).invert())}
 default:return new T.Matrix4();
 }
}
function boundsFor(s){
 const map=new Map(),boxes=[],drawn=new Set();
 for(let k of ['drape','bayDrape'])if(s[k]){
  for(let [x,y,u,v,n] of DB.drapes.envelopes[k][s[k]]){
   boxes.push([x/1000,y/1000,u/1000,v/1000,n,'fixed',null]);drawn.add(n)
  }
 }
 for(const [g,x,y,u,v,h,z,n] of DB.mesh.barriers){
  if(drawn.has(n))continue;
  if(!visibleGroup(g,s))continue;
  if(!map.has(g))map.set(g,matrixFor(g,s));
  const m=map.get(g);
  // Use per-object projected footprints for angled leaves. The bounding box of
  // a diagonal shower door would otherwise block most of the shower or the WC.
  if(n.includes('Reed')&&hinges[g])continue;
  // The cooker doors fold into the walking path. A 2D box at elevation zero would miss them.
  if(DB.hardware.devices[g]){
   const points=[];
   for(const xx of[x,u])for(const yy of[y,v])for(const height of[h,z])
    points.push(vs3(xx*.001,height*.001,yy*.001).applyMatrix4(m));
   const ax=points.map(a=>a.x),az=points.map(a=>a.z);
   boxes.push([Math.min(...ax),Math.min(...az),Math.max(...ax),Math.max(...az),n,g,null]);continue
  }
  const p=DB.hardware.contact[n];
  const pts=(p||[[x,y],[u,v]]).map(([xx,yy])=>vs3(xx*.001,0,yy*.001).applyMatrix4(m));
  const xx=pts.map(v=>v.x),zz=pts.map(v=>v.z);
  boxes.push([Math.min(...xx),Math.min(...zz),Math.max(...xx),Math.max(...zz),n,g,p?pts:null])
 }
 return boxes
}
function hitsHull(x,z,pts,pad){
 let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  let a=pts[j],b=pts[i],dx=b.x-a.x,dz=b.z-a.z;
  if((a.z>z)!==(b.z>z)&&x<dx*(z-a.z)/dz+a.x)inside=!inside;
  let t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
  if((x-a.x-t*dx)**2+(z-a.z-t*dz)**2<pad*pad)return true
 }
 return inside
}
function blocked(x,z,boxes,pad=.135){
 if(x<.23||z<.22||x>9.69||z>10.137||x>4.04&&z>8.15||x>8.16&&z>7.16)return '户型边界';
 for(let [a,b,c,d,n,g,p]of boxes){
  if(x<=a-pad||x>=c+pad||z<=b-pad||z>=d+pad)continue;
  if(p&&!hitsHull(x,z,p,pad))continue;
  return n
 }
 return ''
}
function zone(x,z,s=state){
 if(x<6.41&&z<1.52)return 7;
 if(x>3.73&&x<6.4&&z<4.85)return 5;
 if(x>8.12&&z>3.85)return z>5.416?3:2;
 if(x>5.76)return z>5.8?4:z>4.22?15:1;
 return z<1.59?7:x>3.73?(z<6.03?12:13):z<5.26?8:z<8.1?9:x<1.755?11:10
}
function camPose(id){
 const [,x,z,h,yaw,pitch,,,,hfov]=rooms[id-1];
 return {x,z,h,yaw,pitch,vfov:Math.atan(Math.tan(hfov*rad/2)/1.5)*2/rad}
}
function pointCamera(camera,pose,aspect){
 const p=pose,theta=p.yaw*rad,phi=p.pitch*rad;
 camera.aspect=aspect;camera.fov=p.vfov;
 camera.near=.028;camera.far=1400;camera.updateProjectionMatrix();
 camera.position.set(p.x,p.h,p.z);camera.quaternion.setFromEuler(new T.Euler(phi,-theta,0,'YXZ'));camera.updateMatrixWorld();
}
const commonStyle=(s)=>finish[s.style]+' · '+timeLabel(s)+' '+clock(s.t)+' · '+lightLabel(s);
function describe(s){return nameOf(s.room)+' · '+commonStyle(s)+' · 两卫内置 · '+(s.push?'推拉窗':'上折窗')}
function cleanName(k){return k.replace(/[/\\:*?"<>|]/g,'-')}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Packed file assets are decoded on demand. No file: XHR, no remote URLs.
const onDisk=new Map(),assetRefs=new Map(),orphaned=new Set();
// A local page cannot fetch binary meshes or upload local images as WebGL textures.
// Load one content-addressed classic script per requested GPU asset.
// The plain JPEG/WebP files remain usable in <img> and as downloads.
const localReads=new Map();
function acceptLocal(key,mime,b64){
 const pending=localReads.get(key);
 if(!pending)return;
 const parts=[];
 for(let i=0;i<b64.length;i+=32768){
  const data=atob(b64.slice(i,i+32768)),chunk=new Uint8Array(data.length);
  for(let j=0;j<data.length;j++)chunk[j]=data.charCodeAt(j);
  parts.push(chunk)
 }
 const url=URL.createObjectURL(new Blob(parts,{type:mime}));
 onDisk.set(key,url);pending.resolve(url)
}
async function gpuAsset(key){
 if(!DB.localAssets)return openAsset(key);
 if(!/^[a-f0-9]{24}$/.test(key))throw Error('资源编号无效');
 assetRefs.set(key,(assetRefs.get(key)||0)+1);
 try{
  if(onDisk.has(key))return onDisk.get(key);
  if(!localReads.has(key)){
   let resolve,reject;
   const promise=new Promise((ok,fail)=>{resolve=ok;reject=fail});
   localReads.set(key,{promise,resolve,reject});
   const script=el('script');
   script.onload=script.onerror=()=>{
    script.remove();localReads.delete(key);
    if(!onDisk.has(key))reject(Error('未能载入本地资源 '+key))
   };
   script.src='viewer/'+key+'.js';document.head.append(script)
  }
  return await localReads.get(key).promise
 }catch(e){closeAsset(key);throw e}
}

function openAsset(key){
 const url=asset(key);
 if(DB.offline)assetRefs.set(key,1+(assetRefs.get(key)||0));
 return url
}
function closeAsset(key){
 if(!DB.offline)return;
 let n=(assetRefs.get(key)||1)-1;
 if(n){assetRefs.set(key,n);return}
 assetRefs.delete(key);
 if(orphaned.has(key))dropAsset(key)
}
function asset(key){
 if(!key)throw Error('资源清单中没有这个文件');
 if(!DB.offline)return key;
 if(DB.localAssets){
  if(!DB.localAssets[key])throw Error('未找到本地资源 '+key);
  return 'viewer/'+key+'.'+DB.localAssets[key]
 }
 if(!onDisk.has(key)){
  let node=$('A'+key);
  if(!node)throw Error('离线包缺少资源 '+key);
  let parts=[],s=node.textContent;
  for(let i=0;i<s.length;i+=32768){
   let tmp=atob(s.slice(i,i+32768)),a=new Uint8Array(tmp.length);
   for(let k=0;k<a.length;k++)a[k]=tmp.charCodeAt(k);parts.push(a)
  }
  onDisk.set(key,URL.createObjectURL(new Blob(parts,{type:node.dataset.mime})));
 }
 return onDisk.get(key)
}
function dropAsset(key){
 if(!DB.offline||!onDisk.has(key))return;
 if(assetRefs.has(key)){orphaned.add(key);return}
 orphaned.delete(key);URL.revokeObjectURL(onDisk.get(key));onDisk.delete(key)
}
async function inflate(key){
 let raw;
 try{
  let r=await fetch(await gpuAsset(key));if(!r.ok)throw Error('无法打开模型');
  raw=await r.arrayBuffer()
 }finally{closeAsset(key);dropAsset(key)}
 if(!('DecompressionStream' in window))throw Error('当前浏览器不支持解压模型，请升级浏览器');
 return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
}
function saveAs(url,name){let a=document.createElement('a');a.download=cleanName(name);a.href=url;a.style.display='none';document.body.append(a);a.click();a.remove()}
function saveData(blob,name){let url=URL.createObjectURL(blob);saveAs(url,name);setTimeout(()=>URL.revokeObjectURL(url),10000)}


// Small descriptors stay on the home page. Request the selected plate or
// sunlight geometry only after the reader actually opens that view.
const sectionsLoading=new Map();
function receiveSection(name,data){
 if(!sectionsLoading.has(name))return;
 if(name==='sunplan')Object.assign(DB,data);
 else if(name.startsWith('plate'))DB.album.items[Number(name.slice(5))-1].html=data;
 sectionsLoading.get(name).resolve()
}
function loadSection(name){
 if(sectionsLoading.has(name))return sectionsLoading.get(name).promise;
 const id=DB.parts?.[name];
 if(!id||!/^[0-9a-f]{24}$/.test(id))return Promise.reject(Error('资料暂不可用'));
 let resolve,reject;
 const promise=new Promise((ok,bad)=>{resolve=ok;reject=bad});
 sectionsLoading.set(name,{promise,resolve});
 const src=el('script');
 src.src='viewer/'+id+'.js';
 src.onerror=src.onload=()=>{
  sectionsLoading.delete(name);src.remove();
  reject(Error('加载失败，点按重试'))
 };
 document.head.append(src);
 return promise
}
function closeMeasureDetail(){
 for(const key of ['cutReader','lensReader']){
  const d=$(key);
  if(d){d.close();d.remove()}
 }
 $('sheet').classList.remove('showMeasureDetail');
 $('sheetBody').inert=false
}
function showMeasureDetail(d){
 const sheet=$('sheet');
 sheet.append(d);sheet.classList.add('showMeasureDetail');
 $('sheetBody').inert=true;
 d.addEventListener('close',()=>{
  if(!sheet.querySelector('.cutReader[open]')){
   sheet.classList.remove('showMeasureDetail');$('sheetBody').inert=false
  }
 },{once:true});
 d.show()
}
