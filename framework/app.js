const body=document.body;
const keepAssets=new Set([...Object.values(DB.thumbs),...Object.values(DB.archiveThumbs),DB.cad,DB.court,DB.textures.South]);
const narrow=matchMedia('(max-width:1099px),(max-height:560px) and (max-width:1366px),(pointer:coarse) and (hover:none) and (max-width:1366px)');
const upright=matchMedia('(orientation:portrait)');
const reduceMotion=matchMedia('(prefers-reduced-motion:reduce)');
const small=()=>narrow.matches, tall=()=>small()&&upright.matches;
let lastScene=null,engine,epoch=0,activeView='',ready=false,pose=camPose(8),moved=false,alternate=false,boxes=[],busy=0,drawTicket=0,polish=0,toastTimer;
let stripOn=!small(),timelineOn=false,markers=false,clean=false,compare=false,sideBySide=true,pastKey='',referenceKey='',whichRef='auto',tab='',timer,draggingTime=false;
let bird={x:4.95,z:5.12,h:.6,r:13.7,yaw:-19,pitch:-62,vfov:54};
let alignHistory=true,zoom=1,panX=0,panY=0,queued=false,savedLeft=null,lastRender=null,lastReady=0;
const historyMap={Rest:8,DayRest:8,Back:39,Cook:39,Detail:37,Work:5,Link:38,Double:6,Axis:24,DayAxis:24,Nest:1,Dress:4,Bath:40,Smooth:40};
const historyTitle={Rest:'客厅',DayRest:'客厅日景',Back:'回看餐厅',Cook:'客餐厨',Detail:'岛桌',Work:'次卧窗桌',Link:'阳台内窗',Double:'次卧床头',Axis:'入户长景',DayAxis:'入户日景',Nest:'主卧',Dress:'衣帽间',Bath:'主卫',Smooth:'主卫备选'};
function historicInfo(k){
 const p=k.split('-'),t=p.pop(),style=p.pop(),prev=p.length>0;
 return {key:k,t,style:style==='Slide'?'K':style,kind:prev?'前版':'原版',room:historyMap[t],title:historyTitle[t],subtitle:(style==='Slide'?'推拉窗':finish[style])+' · '+(prev?'前版':'原版')}
}
const histories=Object.keys(DB.past||{}).map(historicInfo).sort((a,b)=>a.room-b.room||a.key.localeCompare(b.key));
function matchingRef(s){
 const g=histories.filter(h=>h.room===s.room);
 const rank=h=>(h.style===s.style?8:0)+(h.kind==='原版'?3:0)+(s.push&&h.key.includes('Slide')?12:0)+(s.t!==720&&h.t.startsWith('Day')?1:0);
 return g.sort((a,b)=>rank(b)-rank(a))[0]?.key||''
}
function baseline(s){
 if(savedLeft)return {...savedLeft,room:s.room,mode:'photo'};
 let base={...init,mode:'photo',room:s.room,style:s.style};
 if(currentID(base,'V')!==currentID(s,'V')||poseChanged(s))return base;
 if([5,6,7,18,25,38].includes(s.room))base.push=!s.push;
 else if([2,15,21,22].includes(s.room))base.slide=!s.slide;
 else base.style=s.style==='W'?'K':'W';
 return base
}
function leftReference(s){
 if(whichRef==='lighting'&&!nightHour(s))return {key:'',s:{...s,lights:!lightOn(s)}};
 if(whichRef==='daynight'||whichRef==='lighting')return {key:'',s:{...s,t:nightHour(s)?rememberDay:rememberEvening,lights:nightHour(s)?rememberDayLights:true}};
 if(whichRef==='raw'&&!proof){
  const id=printID(s);
  if(DB.lensPhotos?.[id]?.raw||DB.frames[id])return {key:'',s,source:'raw'}
 }
 if(['sphere','world'].includes(whichRef))return {key:'',s,source:whichRef};
 let key=whichRef==='history'&&DB.past[referenceKey]&&historicInfo(referenceKey).room===s.room?referenceKey:whichRef==='auto'?matchingRef(s):'';
 const other=baseline(s);
 if(!key&&!proof&&!savedLeft&&!stillFiles[physicalID(other,'V')]){
  Object.assign(other,s,originals,{style:s.style==='K'?'W':'K'})
 }
 return key?{key,s:null}:{key:'',s:other}
}
let inspectDoor=false;
function cabinetAngle(s){
 const [yaw,pitch,hfov]=DB.doorLens[s.room];
 return {...stationPose(s),yaw,pitch,vfov:Math.atan(Math.tan(hfov*rad/2)/1.5)*2/rad}
}
function setDoorAngle(low){
 stopMoving();closePanel();clearReserve();stopPlay(false);pastKey='';
 if(!DB.doorLens[state.room])state.room=10;
 if(state.mode==='mep'){leaveSystems();state.mode='pano'}
 if(state.mode==='bird')state.mode='pano';
 resetPose();inspectDoor=low;
 if(low){pose=cabinetAngle(state)}
 if(small())stripOn=false;
 if(state.mode==='live')boxes=boundsFor(state);
 refresh();syncFilm(true)
}
let viewZoom=1;
function resetPose(){
 viewZoom=1;
 inspectDoor=false;
 pose=stationPose(state);moved=false;alternate=false;
 Object.assign(bird,{x:4.95,z:5.12,h:.6,r:13.7,yaw:-19,pitch:-62,vfov:54});
 resetCrop()
}
function sceneAspect(){
 const space=$('space');
 return (space.clientWidth||innerWidth)/(space.clientHeight||innerHeight)
}
function horizontalAngle(p,a){return 2*Math.atan(Math.tan(p.vfov*rad/2)*a)/rad}
// Hold a 108° diagonal across portrait and landscape. Limit the long edge
// to 110° on zoom-out, and keep explicit cabinet close-ups on their own lens.
const halfDiagonal=Math.tan(54*rad);
function minViewZoom(a){
 return halfDiagonal*Math.max(1,a)/(Math.hypot(1,a)*Math.tan(55*rad))
}
function framedPose(p,a){
 const halfHeight=inspectDoor
  ?Math.tan(p.vfov*rad/2)*Math.min(1.22,1.5/a)
  :halfDiagonal/(Math.hypot(1,a)*Math.max(viewZoom,minViewZoom(a)));
 return {...p,vfov:2*Math.atan(halfHeight)/rad}
}
function livePose(a=sceneAspect()){
 if(state.mode!=='bird')return deviceDock||activeReserve?pose:framedPose(pose,a);
 let b=bird,adj=clamp(innerHeight/innerWidth*1.14,1,3),c=b.r*adj*Math.cos(b.pitch*rad);
 return {x:b.x-c*Math.sin(b.yaw*rad),h:b.h-b.r*adj*Math.sin(b.pitch*rad),z:b.z+c*Math.cos(b.yaw*rad),yaw:b.yaw,pitch:b.pitch,vfov:b.vfov}
}
function toast(txt,duration=2400){
 clearTimeout(toastTimer);let t=$('toast');t.textContent=txt;t.hidden=false;
 toastTimer=setTimeout(()=>t.hidden=true,duration)
}
// A static comparison is already in independent images or 2D canvases.
// A lost 3D context must never interrupt that comparison or the service plan.
function outsideGPU(){return state.mode==='mep'||(ready&&state.mode==='photo'&&activeView==='photo')}
function graphicsPause(){return Object.assign(Error('图形功能恢复后会回到当前视点。'),{recoverable:true})}
function graphicsLost(){
 if(outsideGPU())return;
 ++epoch;clearTimeout(polish);stopMoving();stopPlay(false);
 onFailure(graphicsPause())
}
function graphicsRestored(){
 if(!outsideGPU())queueFrame(true)
}
function flatPhoto(){
 // Leave a comparison which may itself require a GPU. Only this exact state is eligible.
 pastKey='';proof=true;extraPlan='';compare=false;inspectDoor=false;resetCrop();setMode('photo')
}
function onFailure(err){
 ready=false;activeView='';clearTimeout(busy);$('waiting').hidden=true;
 const still=available(state,'V');
 if(err.graphicsUnavailable&&!lastScene&&state.mode==='pano'&&still){
  flatPhoto();toast('当前浏览器未启用三维显示，已打开同视点透视图。',5000);return
 }
 const exactPrint=typeof finishedLibrary!=='undefined'&&finishedLibrary&&stillFiles[physicalID(state,'V')];
 const reason=err.graphicsUnavailable&&!still?'此组合的三维视图需要 WebGL 2。可查看'+(exactPrint?'同一时刻的实景成片或':'')+'水电图，或启用图形加速后重试。':err.message||String(err);
 let p=$('problem');p.hidden=false;p.replaceChildren();
 p.append(el('b','',err.recoverable?'画面暂时中断':'画面加载失败'),el('p','',reason),btn('重试','home','重试','',refresh));
 if(exactPrint)p.append(btn('查看实景渲染图','photo','看实景图','',()=>showStudio()));
 if(still)p.append(btn('查看透视核对图','ruler','看透视图','',flatPhoto));
 if(err.graphicsUnavailable&&!still)p.append(btn('查看水电点位','map','看水电图','',()=>setMode('mep')));
 p.append(btn('选择视点','map','换视点','',()=>openPanel('plan')));
 if(!err.recoverable&&!err.graphicsUnavailable)console.error(err)
}
function setBusy(v){
 clearTimeout(busy);$('waiting').hidden=true;
 if(!v)return;
 $('problem').hidden=true;
 $('waitText').textContent='载入'+nameOf(state.room);
 busy=setTimeout(()=>{$('waiting').hidden=false},340)
}
function checkedView(s){
 const pair=(s.mode==='photo'&&compare&&lastRender?.framing?.safe)?lastRender.framing.view:null;
 return pair||stationPose(s)
}
function lookingAside(s){
 return ['pano','live','photo'].includes(s.mode)&&!(s.mode==='photo'?pastKey&&!compare:moved)&&checkedView(s).away
}
function method(id,label){
 const avoid=lookingAside(state)&&!['past','missing','print'].includes(id);
 if(avoid)label='镜头避让';
 if(deviceDock)$('sheetTitle').classList.toggle('avoiding',!!avoid);
 let n=caption('method','查看图像来源与精度',null,label);n.dataset.method=id;
 body.dataset.method=id;
 if(small()&&state.mode!=='mep')$('subTitle').textContent=modeName[state.mode]+' · '+(avoid?'镜头避让':id==='print'?'成片':id==='missing'?'待选':id==='cycles'?'精渲':id==='past'?'历史':'实时')
}
function currentEngine(){
 if(!engine)try{engine=new TourEngine()}catch(e){
  if(!/webgl/i.test(e.message||''))throw e;
  throw Object.assign(Error('浏览器暂时无法启动 WebGL 2。可先看同视点透视图，或启用图形加速后重试。'),{graphicsUnavailable:true})
 }
 if(engine.renderer.getContext().isContextLost())throw graphicsPause();
 return engine
}
function pixelSize(){
 const vw=$('space').clientWidth||innerWidth,vh=$('space').clientHeight||innerHeight;
 let scale=Math.min(window.devicePixelRatio||1,2.25,Math.sqrt((small()?2150000:4520000)/(vw*vh)),4096/Math.max(vw,vh));
 return [Math.max(1,Math.round(vw*scale)),Math.max(1,Math.round(vh*scale))]
}
function drawFrame(fast=false){
 if(!ready||!engine||state.mode==='photo'||state.mode==='mep')return;
 try{
  let [w,h]=pixelSize(),p=livePose(w/h);
  if(activeView==='sphere')engine.renderPano(p,w,h);
  else engine.renderWorld(state,p,w,h,fast);
  placeHotspots();positionReserve()
 }catch(e){onFailure(e)}
}
function queueFrame(restart=false,fast=true){
 if(restart){refresh();return}
 if(!drawTicket)drawTicket=requestAnimationFrame(()=>{drawTicket=0;drawFrame(fast)});
 if(fast&&activeView==='world'){clearTimeout(polish);polish=setTimeout(()=>drawFrame(false),155)}
}
function picture(key,label=''){
 let img=new Image();img.alt=label;img.decoding='async';img.draggable=false;img.src=openAsset(key);
 return img.decode().then(()=>img).catch(()=>{throw Error('图像未能解码，请重试')}).finally(()=>closeAsset(key))
}
function resetCrop(){zoom=1;panX=panY=0;placePhotos()}
function placePhotos(){
 if(state.mode!=='photo')return;
 const stage=$('compareArea');
 stage.classList.toggle('zoom',zoom>1);
 stage.classList.toggle('stack',compare&&tall()&&!sideBySide);
 for(const area of $$(':scope > .pane',stage)){
  if(area.hidden)continue;
  const wrap=area.firstElementChild,media=wrap.firstElementChild;if(!media)continue;
  const w=area.clientWidth,h=area.clientHeight,nw=media.naturalWidth||media.width,nh=media.naturalHeight||media.height;
  if(!w||!h||!nw||!nh)continue;
  const scale=Math.min(w/nw,h/nh),px=nw*scale,py=nh*scale;
  let dx=Math.max(0,(px*zoom-w)/2),dy=Math.max(0,(py*zoom-h)/2);
  Object.assign(wrap.style,{width:px+'px',height:py+'px',left:(w-px)/2+'px',top:(h-py)/2+'px',transform:'translate('+clamp(panX*px*zoom,-dx,dx)+'px,'+clamp(panY*py*zoom,-dy,dy)+'px) scale('+zoom+')'})
 }
}
function photoText(s){
 let t=commonStyle(s);
 if(s.drape)t+=' · 客厅帘'+(s.drape===100?'合拢':'半合');
 if(s.bayDrape)t+=' · 飘窗帘'+(s.bayDrape===100?'合拢':'半合');
 if([1,2,3,12,13,15,20,21,22,23,28,34,35,40].includes(s.room))t+=' · '+([12,13,20,23,35].includes(s.room)?'公卫内置':'主卫内置');
 if([5,6,7,18,25,30,38].includes(s.room))t+=' · '+(s.push?'推拉':'上折')+([5,6].includes(s.room)?' / '+(s.openbook?'开放格':'玻璃门'):'');
 if([13,23].includes(s.room)&&s.publicGlass)t+=' · 内折 '+Math.round(s.publicGlass*hinges.publicGlass[2])+'°';
 if(s.room===19)t+=' · '+(s.tool?(s.tool>0?'靠窗扇 ':'靠帘扇 ')+Math.abs(s.tool)+' mm':'工具柜合拢');
 if([10,17].includes(s.room))for(let [a,n] of [[s.dishAngle,'洗碗机'],[s.ovenAngle,'蒸烤箱']])if(a)t+=' · '+n+' '+a+'°';
 if([11,16,24,42].includes(s.room)){
  if(s.iceDoor)t+=' · 双门 '+s.iceDoor+'°';
  if(s.iceDraw)t+=' · '+(s.iceDraw>0?'上抽 ':'下抽 ')+Math.abs(s.iceDraw)+' mm'
 }
 if(s.room===18)t+=' · '+(s.rack?'晾架 '+Math.abs(s.rack)+' mm':'晾架收起');
 if([11,24,42,43].includes(s.room)&&s.entryLeaf)t+=' · 入户门 '+Math.round(s.entryLeaf*90)+'°';
 if([5,6,12].includes(s.room)&&s.guestLeaf)t+=' · 次卧门 '+Math.round(90*(1-s.guestLeaf))+'°';
 if([12,13,20,23].includes(s.room)&&s.bathLeaf)t+=' · 公卫门 '+Math.round(90*(1-s.bathLeaf))+'°';
 if(s.room===6&&s.slideA)t+=' · '+(s.slideA>0?'靠门':'靠墙')+'扇';
 if([2,3,15,21,22,40].includes(s.room)){
  let open=s.slide?Math.round(100*(1-s.slider/789)):Math.round((1-s.mainSwing)*90);
  t+=' · '+(s.slide?'移门 '+open+'%':'平开 '+open+'°')
 }
 return t
}
// Historical pictures do not contain a reliable lens / pose record. Match the apparent
// framing using only rotation + lens on the corresponding fixed station. Never rescale
// furnishings or alter a historical image to make the projects look closer.
function historyLens(s,key,img){
 const old=historicInfo(key),spec=DB.framing[old.t];
 if(old.room!==s.room||!spec)throw Error('找不到对应机位');
 const [yaw,pitch,hfov]=spec,aspect=img.naturalWidth/img.naturalHeight;
 const view={...stationPose(s),yaw,pitch,vfov:Math.atan(Math.tan(hfov*rad/2)/aspect)*2/rad};
 return {view,aspect}
}
async function makePhoto(s,key,active,framing=null,source=''){
 if(key){
  let info=historicInfo(key),node=await picture(DB.past[key],info.subtitle+' '+info.title);
  return {node,how:'past',label:info.kind+' · '+info.title,detail:info.subtitle.split(' · ')[0]+' · 相近视角',file:DB.past[key]}
 }
 if(source==='raw'){
  const id=printID(s),file=DB.lensPhotos?.[id]?.raw||DB.frames[id];
  return {node:await picture(file,'透视原片'),how:'cycles',label:'透视原片',detail:photoText(s),file}
 }
 if(!source&&!proof&&finishedLibrary)return finishedPhoto(s);
 if(!source&&extraPlan&&DB.lensPhotos[printID(s)]?.raw){
  const f=DB.lensPhotos[printID(s)];
  return {node:await picture(f.raw,f.caption),how:'cycles',label:f.caption,detail:photoText(s),file:f.raw,uncalibrated:true}
 }
 const low=inspectDoor&&DB.doorLens[s.room]&&!framing;
 if(low)framing={view:cabinetAngle(s),aspect:1.5,low:true};
 const cropLabel=framing?.safe?' · 同步避让':low?' · 转角俯看':framing?' · 相近构图':'';
 let twin=!source&&framing&&!framing.safe&&(low?DB.details:DB.retakes)[physicalID(s,'V')];
 if(twin)return {node:await picture(twin,describe(s)+cropLabel),how:'cycles',label:'精渲'+cropLabel,detail:photoText(s),file:twin,framing};
 // The default still must be a perspective file. A different lens is never
 // fabricated by sampling the spherical image. With an unpaired legacy
 // lens, show the calibrated still and name its actual framing.
 const useStandard=framing&&!framing.safe&&!low;
 let url=!source&&(!framing||useStandard)&&available(s,'V');
 if(url)return {node:await picture(url,describe(s)),how:'cycles',label:useStandard?'精渲 · 标准视角':'精渲',detail:photoText(s),file:url};
 // Keep a full-resolution comparison at the export width across rotations.
 // Stand-alone phone previews can still use a smaller WebGL drawing buffer.
 const paired=compare&&['lighting','daynight'].includes(whichRef)&&!timer&&!draggingTime;
 let r=currentEngine(),node=el('canvas'),aspect=framing?.aspect||1.5,long=paired?2048:small()?1512:2100;
 node.setAttribute('aria-label',describe(s));node.width=Math.round(long*Math.min(aspect,1));node.height=Math.round(long/Math.max(aspect,1));
 let view=framing?.view||stationPose(s);
 let pano=!framing?.safe&&source==='sphere'&&!timer&&!draggingTime&&available(s,'P');
 if(pano){
  if(!await r.preparePanorama(s,pano,active)||!active())return;
  r.renderPano(view,node.width,node.height)
 }else{
  if(!await r.prepare(s,active)||!active())return;
  r.renderWorld(s,view,node.width,node.height,!!timer||draggingTime)
 }
 node.getContext('2d',{alpha:false}).drawImage(r.dom,0,0);
 return {node,how:pano?'sphere':'world',label:(pano?'全景投影':'实时预览')+cropLabel,detail:photoText(s),file:'',framing}
}
function putPhoto(pane,photo,title){
 let box=$(pane),wrap=box.firstElementChild,tag=box.lastElementChild;
 wrap.replaceChildren(photo.node);
 tag.replaceChildren(el('b','',photo.how==='past'?photo.label:title+' · '+photo.label),el('span','',photo.detail));
 box.dataset.method=photo.how;box.dataset.file=photo.file||''
}
async function renderPhotos(s,active){
 let b=null,a=null,ref=compare?leftReference(s):null;
 // Coalesce same-frame station, material and lighting changes before requesting a JPEG.
 await new Promise(resolve=>requestAnimationFrame(resolve));
 if(!active())return;
 // Each active render is copied out of WebGL before applying a different configuration.
 let common=null;
 if(proof&&ref?.s&&!ref.source){
  // When comparing two furniture positions, choose ONE optical centre clear of both.
  const left=stationPose(ref.s),right=stationPose(s);
  if(left.x!==right.x||left.z!==right.z){
   const view=(left.offMM||0)>(right.offMM||0)?left:right;
   common={view,aspect:1.5,safe:true}
  }
 }
 // For an A/B comparison of light, keep the renderer and exposure conventions
 // the same on both sides. A missing baked partner falls back to two live views.
 const lightPair=ref?.s&&!ref.source&&['lighting','daynight'].includes(whichRef);
 const pairedSource=proof&&lightPair&&(inspectDoor||!available(s,'V')||!available(ref.s,'V'))?'world':'';
 if(ref)b=await makePhoto(ref.s,ref.key,active,common,ref.source||pairedSource);
 if(!active())return;
 const lens=proof&&alignHistory&&ref?.key&&b?historyLens(s,ref.key,b.node):common;
 a=await makePhoto(s,compare?'':pastKey,active,lens,pairedSource);
 if(!active()||!a||ref&&!b)return;
 if(b){
  if(ref.source&&a.how==='world'&&b.how==='world')b.detail='当前组合两侧均由同一模型实时绘制';
  putPhoto('before',b,ref.source==='sphere'?(b.how==='sphere'?'对照':'全景机位'):ref.source==='world'?'三维模型':'对照')
 }else $('before').firstElementChild.replaceChildren();
 putPhoto('after',a,'当前');
 lastRender=a;
 const missing=a.how==='missing'||b?.how==='missing';
 $('printHelp').hidden=!missing;
 method(a.how,a.how==='print'?'精渲成片':a.how==='missing'?'暂无成片':a.how==='past'?'历史原图':a.how==='cycles'?'透视精渲':'实时预览');
 placePhotos()
}
async function refresh(){
 $('modelTape')?.close();
 if(tab==='dimensions')closePanel();
 if(state.mode!=='photo'){proof=false;extraPlan=''}
 if(extraPlan&&!DB.lensPhotos?.[printID(state)])extraPlan='';
 $('printHelp').hidden=true;
 const id=++epoch,active=()=>epoch===id,s={...state};lastRender=null;ready=false;
 // Never show another room, a historical still or the previous camera behind a new label.
 // During a continuous gesture the prior frame stays in place until its successor is ready.
 if(!moved&&['pano','live'].includes(s.mode)){
  const frame=stationPose(s);
  if(frame.x!==pose.x||frame.z!==pose.z){
   if(deviceDock?.id===13&&s.room===23&&!activeReserve){
    // Retain any manual pan relative to the opening, including when returning to the original eye.
    pose.yaw=(pose.yaw+guestJambBearing(frame)-guestJambBearing(pose)+360)%360
   }
   pose.x=frame.x;pose.z=frame.z;
   if(activeReserve)aimReserve()
  }
 }
 const view=[s.mode,s.room,s.style,modelCase(s),s.drape,s.bayDrape,proof,extraPlan,inspectDoor,s.dishAngle,s.ovenAngle,pastKey,s.mode==='photo'&&compare,s.mode==='photo'&&compare?[whichRef,leftReference(s).key,alignHistory]:''].join('|');
 body.classList.toggle('pendingScene',!!lastScene&&lastScene!==view);
 clearTimeout(polish);
 endPeek();$('tags').replaceChildren();tourGuide=null;
 setBusy(true);paintChrome();
 try{
  if(s.mode==='mep'){activeView='mep';selectServiceVariant();renderSystems();method('plan','点位说明')}
  else if(s.mode==='photo'){activeView='photo';await renderPhotos(s,active)}
  else{
   let p=s.mode==='pano'?available(s,'P'):'',r=currentEngine();
   if(p){
    if(!await r.preparePanorama(s,p,active)||!active())return;
    activeView='sphere';method('cycles','全景精渲')
   }else{
    if(!await r.prepare(s,active)||!active())return;
    activeView='world';method('world',s.mode==='bird'?'模型剖视':'实时渲染')
   }
   if(!active())return;
   ready=true;rebuildHotspots();drawFrame(!!timer||draggingTime);
   if(!ready)return;
   body.classList.add('ready')
  }
  if(!active())return;
  ready=true;lastReady=id;lastScene=view;body.classList.remove('pendingScene');body.dataset.frame=id;setBusy(false);
  scheduleFilm();
  for(let key of onDisk.keys())if(!railAssets.has(key)&&!keepAssets.has(key)&&key!==engine?.panKey&&key!==lastRender?.file&&key!==$('before').dataset.file)dropAsset(key)
 }catch(e){if(active())onFailure(e)}
}

function setStyle(v){
 if(!finish[v])return;
 if(state.mode==='mep')setMode('pano');
 state.style=v;pastKey='';lastRender=null;refresh()
}
function setMode(m){
 stopPlay(false);closePanel();stopMoving();
 const from=state.mode;
 if(!modeName[m])return;
 clearReserve();
 if(from==='mep')leaveSystems();
 syncStation(from,m);
 if(m==='pano'&&from!=='pano')viewZoom=1;
 state.mode=m;
 if(m!=='photo'){pastKey=extraPlan='';proof=false};
 if(m==='photo'&&from!=='photo')resetCrop();
 if(from==='photo'&&inspectDoor&&['pano','live'].includes(m)){
  pose=cabinetAngle(state)
 }
 if(m==='live')boxes=boundsFor(state);
 if(m==='photo'&&from!=='photo'&&inspectDoor){
  const retake='xdetail'+physicalID(state,'V').split('-')[1];
  if(DB.lensPhotos?.[[state.style,retake,clockCode(state),'V'+two(state.room)].join('-')])extraPlan=retake
 }
 if(m==='mep'){
  const n=byCode.get(svc.code);
  if(!n||serviceCamera(n)!==state.room)Object.assign(svc,{k:1,x:4960,y:5175,code:'',cluster:[],last:null})
 }

 refresh();syncFilm(true)
}
function goRoom(i,exit=false,reserve=null){
 if(!rooms[i-1])return;
 clearReserve();
 stopPlay(false);stopMoving();closePanel();pastKey='';
 if(exit&&state.mode==='mep'){leaveSystems();state.mode='pano'}
 if(state.mode==='bird')state.mode='pano';
 if(whichRef==='history'&&referenceKey&&historicInfo(referenceKey).room!==i)whichRef='auto';
 state.room=i;extraPlan="";resetPose();
 if(reserve){
  activeReserve=reserve;stripOn=false;timelineOn=false;
  aimReserve()
 }
 if(small()&&state.mode!=='mep')stripOn=false;
 if(state.mode==='live')boxes=boundsFor(state);
 refresh();syncFilm(true)
}
function advance(dir){
 let seq=filmOrder;
 if(pastKey&&!compare&&state.mode==='photo'){
  let i=histories.findIndex(h=>h.key===pastKey);
  showHistory(histories[(i+dir+histories.length)%histories.length].key,false);return
 }
 goRoom(seq[(seq.indexOf(state.room)+dir+seq.length)%seq.length])
}
function patchDesign(obj,whileSliding=false){
 extraPlan="";
 pastKey='';
 Object.assign(state,obj,{master:false,public:false});
 boxes=boundsFor(state);
 if(moved&&blocked(pose.x,pose.z,boxes)){resetPose();toast('开启范围内有人，已退回视点')}
 if(tab==='design'&&!whileSliding)populate(true);
 if(whileSliding&&$('resetDesign'))$('resetDesign').disabled=!Object.keys(originals).some(k=>state[k]!==originals[k]);
 selectServiceVariant();
 if(activeReserve&&!activeNode(activeReserve)){
  const n=byCode.get(svc.code);
  if(activeNode(n))return goRoom(serviceCamera(n),true,n);
  clearReserve()
 }
 if(whileSliding){
  if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}
 }else refresh()
}
function compareToggle(on){
 compare=on;
 if(on)sideBySide=true;
 if(on){
  if(pastKey){referenceKey=pastKey;pastKey='';whichRef='history'}
  if(small()){stripOn=false;timelineOn=false;stopPlay(false)}
 }
 resetCrop();refresh()
}
function showHistory(k,paired){
 const info=historicInfo(k);
 if(!DB.past[k])return;
 stopPlay(false);closePanel();const changed=state.room!==info.room;state.mode='photo';state.room=info.room;
 if(paired){whichRef='history';referenceKey=k;pastKey='';compare=true}
 else{pastKey=k;compare=false}
 timelineOn=false;
 proof=false;extraPlan='';if(changed)resetPose();else resetCrop();refresh();syncFilm(true)
}
function showStrip(on){
 stripOn=on;
 if(small()&&on&&timelineOn){timelineOn=false;stopPlay(true)}
 syncLayout();syncFilm(true)
}
function cleanToggle(v){
 endPeek();
 clean=v;$('return').hidden=!v;body.classList.toggle('clean',clean);
 syncLayout();if(state.mode==='mep')fitSystems()
}
function syncLayout(){
 const mep=state.mode==='mep',photo=state.mode==='photo',split=compare&&photo,archived=photo&&!!pastKey;
 const time=timelineOn&&!mep&&!archived,rail=stripOn&&!mep;
 body.dataset.mode=state.mode;body.dataset.compare=String(split);
 body.classList.toggle('show-strip',rail);body.classList.toggle('show-time',time);body.classList.toggle('historic',archived);
 $('services').hidden=!mep;$('stills').hidden=!photo;
 printTools();$('stillTools').hidden=!photo;$('before').hidden=!split;
 $('compare').setAttribute('aria-checked',String(split));
 $('compareText').textContent=split?'关闭比对':'开启比对';
 $('orient').hidden=!split||!tall();
 caption('orient',sideBySide?'改为上下比对':'改为左右比对',sideBySide?'horizontal':'vertical',sideBySide?'上下':'左右');
 caption('archives',split?'更换对照图':archived?'退出历史图':'查看原版实景渲染图',archived?'back':'layer',split?'选对照':archived?'回到新图':'历史图');
 $('strip').hidden=!rail;
 $('timeline').hidden=!time;$('dayOpen').hidden=mep||archived;$('houseLight').hidden=mep||archived;
 $('dayOpen').setAttribute('aria-expanded',String(time));$('spots').setAttribute('aria-expanded',String(rail));
 select($('spots'),mep?serviceListOpen():rail);select($('dayOpen'),time);
 $('lens').hidden=mep;$('pin').hidden=photo||mep;
 $('method').hidden=false;
 $('moment').hidden=!time;
 if(ready&&(state.mode==='photo'||state.mode==='mep'))requestAnimationFrame(()=>photo?placePhotos():fitSystems());
 if(!mep&&!photo&&ready)requestAnimationFrame(placeHotspots)
}
let rememberDay=720,rememberEvening=1200,rememberDayLights=true;
function assignClock(t){
 if(!nightHour(state))rememberDayLights=lightOn(state);
 state.t=t;state.lights=nightHour(state)||rememberDayLights;
}
function toggleHouseLight(){
 if(pastKey||state.mode==='mep'||nightHour(state))return;
 stopPlay(false);draggingTime=false;state.lights=!lightOn(state);rememberDayLights=state.lights;
 refresh()
}
function paintClock(){
 let a=sunOf(state);
 const night=nightHour(state),on=lightOn(state),evening=state.t>960;
 if(!draggingTime&&!timer){
  if(night)rememberEvening=state.t;
  else rememberDay=state.t
 }
 const target=night?rememberDay:rememberEvening;
 const jump=night?(target===1020?'黄昏':'白天'):'夜晚',w=state.cloud?'阴天':night?'晴夜':evening?'黄昏':'晴天',shaded=Math.round(a.shade*100);
 caption('weather','切换至'+(state.cloud?(night?'晴夜':'晴天'):'阴天'),state.cloud?'cloud':night?'moon':evening?'sunset':'sun',w);
 caption('jumpHour','切换到'+jump+' '+clock(target),night?(target===1020?'sunset':'sun'):'moon',jump);
 const control=$('houseLight');
 caption('houseLight',night?'晚间已开灯':'全屋照明',on?'bulb':'unlit',night?'已开灯':small()?(on?'已开灯':'已关灯'):(on?'灯光 · 开':'灯光 · 关'));
 control.disabled=night;
 if(night){control.removeAttribute('role');control.removeAttribute('aria-checked')}
 else {control.setAttribute('role','switch');control.setAttribute('aria-checked',String(on))}
 control.title=night?'18 点和 20 点固定开灯':on?'关闭室内灯光，保留窗外光线':'打开室内灯光';
 caption('play',timer?'暂停演示':'播放昼夜变化',timer?'pause':'play');
 caption('readout','选择时刻，当前 '+a.clock,null,a.clock);
 $('time').value=nearestSlot(state.t);$('time').setAttribute('aria-valuetext',a.clock);
 $('time').style.setProperty('--value',(nearestSlot(state.t)*100/(daySteps.length-1))+'%');
 const msg=evening?(night?(state.cloud?'阴天夜景':'夜景'):'黄昏')+'推演':state.cloud?'阴天 · 漫射光':shaded===100?'南向立面全遮挡':shaded?'南向立面遮挡约 '+shaded+'%':'南向立面未见遮挡';
 $('moment').textContent=(evening?'大寒':'大寒模拟')+'  ·  '+a.clock+'  ·  '+msg+'  ·  '+lightLabel(state);
 $('timeline').classList.toggle('night',night)
}
function paintChrome(){
 const s=state,mep=s.mode==='mep';
 document.title=two(s.room)+' '+nameOf(s.room)+' · '+modeName[s.mode]+' · '+finish[s.style];
 $('number').textContent=mep?'图':two(s.room);$('roomTitle').textContent=mep?'水电与空调':nameOf(s.room);
 const how=ready&&body.dataset.method,src=how==='print'?'成片':how==='missing'?'待选':how==='cycles'?'精渲':how==='past'?'历史':how==='world'?'实时':'';
 $('subTitle').textContent=mep?'全屋点位':modeName[s.mode]+(small()?src?' · '+src:'':'  /  45 视点');
 for(let b of $('modes').children)select(b,b.dataset.mode===s.mode);
 for(let b of $('palette').children)select(b,b.dataset.style===s.style);
 let sty=caption('pickStyle','全屋配色',null,finish[s.style]);sty.prepend(el('i','swatch '+s.style));sty.insertAdjacentHTML('beforeend',icon('up',14));
 $('palette').hidden=mep;$('pickStyle').hidden=mep;
 caption('plan','户型与视点','map',small()?'户型':'户型与视点');
 caption('spots',mep?'点位清单':'场景与视点',mep?'layer':'grid',mep?'点位清单':'场景');
 caption('dayOpen','时间与日照，当前 '+clock(s.t),nightHour(s)?'moon':s.t===1020?'sunset':'sun',small()?(timelineOn?'收起':s.t===720?'时间':clock(s.t)):clock(s.t));
 $('design').classList.toggle('changed',Object.keys(originals).some(k=>s[k]!==originals[k]));
 caption('pin',markers?'取消常显视点':'常显视点标记',markers?'noMarker':'marker');select($('pin'),markers);
 caption('save',mep?'导出点位表':'保存画面','save');
 caption('more','更多选项','more','更多');
 paintQuick();paintClock();syncLayout();syncFilm()
}
// Keep the photograph metadata intact. Labels describe what is visible in the live option.
function viewSubject(room,side=false,s=state){
 const directions={
  1:['床与飘窗','主卫隔墙'],
  2:['隔断与坐泡缸','镜柜与台盆'],
  3:['坐泡缸与内院窗','淋浴花洒'],
  5:['书桌与阳台内窗','床侧与窗边柜'],
  6:['床头与上柜','回看书桌'],
  7:['内窗与家政柜','封窗外景'],
  13:['淋浴房与台盆','坐便器'],
  20:['公卫门与内置台盆','套间门'],
  21:['床侧隔墙','飘窗'],
  22:['台盆与门扇','坐泡缸'],
  23:['洗漱与坐便器','淋浴区'],
  25:['内窗与窗下柜','看家政区'],
  45:['吊顶、单侧墙垛与封窗','电视墙']
 };
 return directions[room]?.[+side]||rooms[room-1][side?8:6]
}
function paintQuick(){
 const box=$('quick');box.replaceChildren();box.hidden=true;
 if(activeReserve){paintReserve();return}
 if(state.mode==='bird'){
  box.append(btn('用当前模型核对 CAD','map','模型对图','dark',openSurvey));
  box.classList.add('shortcut');box.hidden=false;return
 }
 if(!['live','pano'].includes(state.mode)||moved)return;
 let target=viewSubject(state.room,!alternate);
 if(DB.doorLens[state.room]&&(inspectDoor||state.dishAngle||state.ovenAngle)){
  const action=inspectDoor?'看操作台':'俯看转角';
  box.append(btn(action,'swap',action,'dark',()=>setDoorAngle(!inspectDoor)))
 }else if(target)box.append(btn('转向'+target,'swap',target,'dark',turnAround));
 let n=state.room;
 if([1,28,32].includes(n))box.append(btn('检查飘窗与窗帘','pano',n===32?'回看主卧':'看飘窗','dark',()=>goRoom(n===32?1:32)));
 if(n===32&&state.bayDrape)box.append(btn('打开飘窗竖帘','swap','拉开窗帘','dark',()=>patchDesign({bayDrape:0})));
 if([5,6,7,25,38].includes(n))box.append(btn('切换次卧窗扇','layer',state.push?'推拉窗':'上折窗','dark',()=>patchDesign({push:!state.push})));
 if([2,22].includes(n)&&!state.slide){
  const shut=state.mainSwing>.5,action=shut?'打开主卫门':'合门看台盆';
  box.append(btn(action,'swap',action,'dark',()=>patchDesign({mainSwing:+!shut})))
 }
 if(n===13||n===23)box.append(btn('公卫斜角淋浴门','swap',state.publicGlass?'合上淋浴门':'内折淋浴门','dark',()=>patchDesign({publicGlass:state.publicGlass?0:1})));
 if(n===40)box.append(btn('主卫淋浴移门','swap',state.screen0?'合上淋浴门':'打开淋浴门','dark',()=>patchDesign({screen0:state.screen0?0:659})));
 if(n===10||n===17){
  const any=state.dishAngle||state.ovenAngle,text=any?'合上电器门':n===10?'试开洗碗机':'试开蒸烤箱';
  box.append(btn(text,'swap',text,'dark',()=>patchDesign({dishAngle:!any&&n===10?90:0,ovenAngle:!any&&n===17?90:0})))
 }
 if(n===16||n===11){
  const text=state.iceDoor||state.iceDraw?'合上冰箱':'打开冰箱';
  box.append(btn(text,'swap',text,'dark',()=>patchDesign({iceDraw:0,iceDoor:state.iceDoor||state.iceDraw?0:90})))
 }
 if(n===18)box.append(btn('操作晾架','swap',state.rack?'收起晾架':'拉出晾架','dark',()=>patchDesign({rack:state.rack?0:-420})));
 if(n===19)box.append(btn('阳台工具柜移门','swap',state.tool?'合上工具柜':'打开工具柜','dark',()=>patchDesign({tool:state.tool?0:-510})));
 if(n===6)box.append(btn('次卧床头上柜移门','swap',state.slideA?'合上床头上柜':'打开床头上柜','dark',()=>patchDesign({slideA:state.slideA?0:685})));
 box.classList.toggle('shortcut',box.childElementCount>1);
 box.hidden=!box.childElementCount
}
function turnAround(){
 if(moved){recenter();return}
 inspectDoor=false;
 const r=rooms[state.room-1],a=camPose(state.room);alternate=!alternate;
 pose.yaw=alternate?r[7]:a.yaw;pose.pitch=alternate?-4:a.pitch;paintQuick();queueFrame()
}
function stopPlay(reload=true){
 if(!timer)return;
 clearTimeout(timer);timer=null;paintClock();
 if(reload)refresh()
}
function playSun(){
 if(timer){stopPlay();return}
 let step=state.t===1200?-1:nearestSlot(state.t);
 const tick=async()=>{
  assignClock(daySteps[++step]);
  if(state.t===1200){timer=null;await refresh();return}
  timer=-1;let promise=refresh(),id=epoch;
  await promise;
  if(timer&&epoch===id&&ready)timer=setTimeout(tick,570);
  else if(timer===-1)stopPlay(false)
 };
 tick()
}
function showTime(on){
 if(state.mode==='mep')return;
 timelineOn=on;
 if(on){
  if(small())stripOn=false;
  if(pastKey){pastKey='';refresh()}
 }else stopPlay();
 paintChrome();placePhotos()
}
function setClock(v,hold=false){
 stopPlay(false);draggingTime=hold;
 assignClock(daySteps[nearestSlot(v)]);
 paintClock();
 if(!hold)refresh();
 else if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;refresh()})}
}
function resetAll(){
 rememberDay=720;rememberEvening=1200;rememberDayLights=true;
 clearReserve();Object.assign(svc,{layer:'power',k:1,x:4960,y:5175,code:'',paths:true,group:'',cluster:[]});
 stopPlay(false);stopMoving();closePanel();leaveSystems();cleanToggle(false);
 Object.assign(state,init);pastKey=referenceKey='';savedLeft=null;whichRef='auto';alignHistory=true;stripOn=!small();timelineOn=compare=markers=draggingTime=false;sideBySide=true;proof=false;extraPlan="";
 resetPose();refresh();syncFilm(true)
}
