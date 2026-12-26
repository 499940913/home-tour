const pressed=new Set(),stick={x:0,y:0};
let footFrame=0,footTime=0,lastStall=0,flashTimer,modeTimer,tapStamp=0,freezeZoom=0;
function swatchStyle(v){
 let b=btn(finish[v],null,finish[v],'',()=>setStyle(v));
 b.prepend(el('i','swatch '+v));b.dataset.style=v;return b
}
function stepDir(key){return pressed.has(key)?1:0}
function shiftYaw(a){pose.yaw=(pose.yaw+a+360)%360;alternate=false}
function stopMoving(){
 pressed.clear();stick.x=stick.y=0;$('nub').style.transform='';cancelAnimationFrame(footFrame);footFrame=0;footTime=0
}
function safeOrigin(s=state){
 let p=stationPose(s),target=zone(p.x,p.z,s);
 if(s.room===20)target=12;
 if(!blocked(p.x,p.z,boxes)&&target===zone(p.x,p.z,s))return p;
 for(let i=1;i<=70;i++)for(let j=0;j<36;j++){
  let d=i*.025,phi=(p.yaw+180-j*10)*rad,x=p.x+d*Math.sin(phi),z=p.z-d*Math.cos(phi);
  if(zone(x,z,s)===target&&!blocked(x,z,boxes))return {...p,x,z}
 }
 return null
}
function possible(x,z){
 if(blocked(x,z,boxes))return false;
 // The CAD has no surveyed floor outside the apartment's notched footprint.
 if(z>10.11||z>8.035&&x>3.95||x>9.62||x>8.04&&z>7.105||z>7.98&&x>4.035)return false;
 return true
}
function walk(dt){
 if(state.mode!=='live'||!ready||tab)return;
 if(!moved){
  let start=safeOrigin();if(!start){toast('这个视点空间较窄，请选择相邻的行走视点');stopMoving();return}
  pose.x=start.x;pose.z=start.z;pose.h=1.51;moved=true;paintQuick();if(tourPeek)rebuildHotspots()
 }
 let f=stepDir('KeyW')+stepDir('ArrowUp')-stepDir('KeyS')-stepDir('ArrowDown')-stick.y;
 let r=stepDir('KeyD')-stepDir('KeyA')+stick.x;
 let turn=stepDir('ArrowRight')-stepDir('ArrowLeft');shiftYaw(turn*dt*80);
 let mag=Math.max(1,Math.hypot(f,r)),speed=(pressed.has('ShiftLeft')?1.65:1.08)*dt/mag;
 let ca=Math.cos(pose.yaw*rad),sa=Math.sin(pose.yaw*rad),u=(f*sa+r*ca)*speed,v=(-f*ca+r*sa)*speed;
 let n=Math.max(1,Math.ceil(Math.hypot(u,v)/.032));
 for(let j=0;j<n;j++){
  if(possible(pose.x+u/n,pose.z))pose.x+=u/n;
  if(possible(pose.x,pose.z+v/n))pose.z+=v/n
 }
 let room=zone(pose.x,pose.z);
 if(state.room!==room){
  state.room=room;paintChrome();syncFilm(true);rebuildHotspots()
 }
 queueFrame()
}
function stepFrame(now){
 footFrame=0;
 if(tab||state.mode!=='live'||(!pressed.size&&!stick.x&&!stick.y)){footTime=0;return}
 const dt=footTime?clamp((now-footTime)/1000,0,.1):.025;footTime=now;
 walk(dt);footFrame=requestAnimationFrame(stepFrame)
}
function startMoving(){clearTimeout(tourDelay);if(!footFrame)footFrame=requestAnimationFrame(stepFrame)}
const links={
 8:[31,27,14,45,9,5,12,42,18],14:[29,7,31,9,43],9:[8,41,39,26,10,43,12,11],10:[17,33,16,9,26,11],11:[16,24,10,41,42,9],
 7:[18,19,31,25,5,8,6],5:[38,6,25,18,12,8],6:[5,38,25],1:[32,28,15,21,22,4],2:[22,15,40,3,34],3:[40,2,34,22],
 12:[20,13,8,9,15,5],13:[20,23,35,12],4:[15,1,36],15:[1,21,2,22,4,12]
};
// The manual pin is independent of the five-second tap preview.
const tourDuration=5000;
let tourDelay=0,tourExpiry=0,tourPeek=false,tourGuide=null;
function tourAvailable(){
 if(!ready||tab||clean||activeReserve||deviceDock||touchRuler()||document.querySelector('dialog[open]'))return false;
 if(state.mode==='photo')return !compare&&!pastKey&&zoom===1&&lastRender&&lastRender.how!=='missing';
 return ['pano','live','bird'].includes(state.mode)
}
function endPeek(){
 clearTimeout(tourDelay);clearTimeout(tourExpiry);
 if(!tourPeek)return;
 tourPeek=false;
 if(!markers){$('tags').replaceChildren();tourGuide=null}
 else{rebuildHotspots();placeHotspots()}
}
function renewPeek(){
 if(!tourPeek)return;
 clearTimeout(tourExpiry);
 tourExpiry=setTimeout(endPeek,tourDuration)
}
function queuePeek(){
 clearTimeout(tourDelay);
 if(!tourAvailable())return;
 if(tourPeek)renewPeek();
 const ticket=epoch;
 // Leave the space under the second tap clear for zoom or recenter.
 tourDelay=setTimeout(()=>{
  if(ticket!==epoch||!tourAvailable())return;
  if(tourPeek){renewPeek();return}
  tourPeek=true;renewPeek();rebuildHotspots();placeHotspots()
 },325)
}
function setupTour(){
 const root=$('tags');
 // One overlay for the WebGL canvas and the independent still viewer.
 $('home').append(root);
 root.setAttribute('role','navigation');root.setAttribute('aria-label','场景视点');
 root.addEventListener('pointerdown',renewPeek);
 root.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))clearTimeout(tourExpiry)});
 root.addEventListener('focusout',renewPeek);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)endPeek()});
}
function toggleMarkers(){
 endPeek();
 if(activeReserve){clearReserve();markers=true}else markers=!markers;
 paintChrome();rebuildHotspots();placeHotspots()
}
function chooseStation(id){
 if(!tourAvailable())return;
 endPeek();goRoom(id,true)
}
function startLocalPart(id){
 designTab='parts';
 openPanel('design');
 const group=partContexts.find(r=>r[1]===id);
 if(group)enterDock(...group)
}
function makeGuide(ref,ids){
 const pane=el('div','tourPad'),tools=el('div','tourTools');
 const mode=state.mode;
 const plan=btn('展开户型，选择全部 '+rooms.length+' 个视点','map','全部视点','',()=>openPanel('plan'));
 tools.append(plan);
 if(mode==='live'||mode==='photo'){
  const text=mode==='live'&&moved?'就近全景':'同位全景';
  tools.append(btn(text,'pano',text,'',()=>setMode('pano')))
 }
 if(mode==='live'||mode==='pano'){
  const here=partContexts.filter(([group,id])=>group.includes(ref)||partStops[id].some(([n])=>n===ref))
       .sort((a,b)=>Number(b[1]===ref)-Number(a[1]===ref));
  for(const [,id,title] of here.slice(0,2)){
   const b=btn(title+' · 边看边调','settings',title,'',()=>startLocalPart(id));
   b.dataset.part=id;tools.append(b)
  }
 }
 pane.append(tools);
 // On smaller screens the plan opens in its existing full-size sheet.
 if(mode!=='bird'&&!small()&&innerHeight>=680&&!extraPlan){
  const map=el('div','tourMap');
  map.innerHTML=planSvg(state,{points:true});
  for(const point of $$('.mapSpot',map)){
   const id=+point.dataset.point;
   point.onclick=()=>chooseStation(id);
   point.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();point.onclick()}};
  }
  pane.append(map)
 }
 const nearby=el('div','tourNear');
 for(const id of ids.filter(i=>i!==ref).slice(0,2)){
  const b=btn('前往 '+two(id)+' '+nameOf(id),null,nameOf(id),'',()=>chooseStation(id));
  b.prepend(el('i','',two(id)));b.dataset.station=id;nearby.append(b)
 }
 nearby.hidden=true;pane.append(nearby);
 return {pane,tools,nearby,map:pane.querySelector('.tourMap'),here:pane.querySelector('.mapSpot.active')}
}
function rebuildHotspots(){
 const root=$('tags');
 root.replaceChildren();tourGuide=null;
 const mode=state.mode;
 if(activeReserve||(!tourPeek&&!markers)||mode==='mep'||mode==='photo'&&!tourPeek)return;
 const ref=moved&&mode==='live'?zone(pose.x,pose.z):state.room;
 const seed=links[ref]?ref:zone(rooms[ref-1][1],rooms[ref-1][2]);
 const nearby=[...new Set([seed,...(links[seed]||mainViews),...partStopsFor(ref)])].filter(i=>i!==ref);
 if(tourPeek){
  tourGuide=makeGuide(ref,nearby);
  root.append(tourGuide.pane)
 }
 if(mode==='photo')return;
 const ids=mode==='bird'?[ref,...mainViews.filter(i=>i!==ref)]:nearby;
 for(const id of ids){
  const q=stationPose(state,id);
  const b=btn((mode==='bird'?'进入全景 ':'前往 ')+two(id)+' '+nameOf(id),null,nameOf(id),'hot',()=>chooseStation(id));
  b.dataset.station=id;
  if(mode==='bird'&&id===ref)b.classList.add('here');
  b.prepend(el('i','',two(id)));
  b._at=vs3(q.x,mode==='bird'?1:.83,q.z);b.hidden=true;root.append(b)
 }
 if(tourPeek&&mode!=='bird')addControls(root,ref)
}
// Movable anchors are centres of the corresponding groups in the evaluated
// model, in CAD millimetres. Use the same transforms as the renderer.
const tourAnchors={"bathLeaf":[5298,6440,1085],"bayDrape":[9071,748,1621],"bench":[2361,7170,230],"chillBottom":[842,8556,1300],"dishDoor":[3312,9215,484],"drape":[974,352,1356],"entryLeaf":[1200,10188,1085],"guestLeaf":[3929,4385,1085],"mainSwing":[8580,4486,1114],"ovenDoor":[2228,9480,544],"publicGlass":[4897,7344,1054],"rack":[6068,548,1799],"sashL":[4342,1650,1520],"screen0":[9259,5398,1050],"slideA":[5257,4252,2162],"slider":[8028,5642,1114],"suiteLeaf":[6222,5038,1085],"toolWindow":[666,704,936],"upper":[4760,1252,2232]};
function addControls(root,ref){
 const add=(group,key,amount,first,second)=>{
  if(!visibleGroup(group,state))return;
  const original=originals[key],changed=state[key]!==original;
  const text=changed?second:first;
  const b=btn(text,'swap',text,'hot operate',()=>{
   if(!tourAvailable())return;
   endPeek();stopPlay(false);patchDesign({[key]:changed?original:amount})
  });
  b.dataset.operate=key;
  let [x,z,h]=tourAnchors[group];
  if((group==='bayDrape'||group==='drape')&&state[key]){
   const boxes=DB.drapes.envelopes[group][state[key]];
   const [x0,z0,x1,z1]=boxes[group==='bayDrape'?1:0];
   x=(x0+x1)/2;z=(z0+z1)/2
  }
  b._at=vs3(x/1000,h/1000,z/1000).applyMatrix4(matrixFor(group,state));
  b.hidden=true;root.append(b)
 };
 const inRoom=(...ids)=>ids.includes(ref);
 if(inRoom(1,21,28,32))add('bayDrape','bayDrape',100,'合上飘窗帘','拉开飘窗帘');
 if(inRoom(8,14,27,29,45,44,31,7,30))add('drape','drape',100,'合上竖帘','拉开竖帘');
 if(inRoom(5,6,7,25,30,38)){
  if(state.push)add('sashL','travel',803,'推开内窗','合上内窗');
  else add('upper','upper',0,'合上折窗','展开折窗')
 }
 if(inRoom(5,6))add('slideA','slideA',685,'移开柜门','合上柜门');
 if(inRoom(7,18,25,38))add('rack','rack',-420,'拉出晾架','收起晾架');
 if(inRoom(19,30,31))add('toolWindow','tool',510,'移开柜门','合上柜门');
 if(inRoom(10,17,33)){
  add('dishDoor','dishAngle',90,'打开洗碗机','合上洗碗机');
  add('ovenDoor','ovenAngle',90,'打开蒸烤箱','合上蒸烤箱')
 }
 if(inRoom(11,16,24,42))add('chillBottom','iceDoor',90,'打开冰箱','合上冰箱');
 if(inRoom(9,26,37,39,41,43))add('bench','bench',470,'拉出座椅','收回座椅');
 if(inRoom(11,16,24,42))add('entryLeaf','entryLeaf',1,'开入户门','关入户门');
 if(inRoom(5,6,12,20))add('guestLeaf','guestLeaf',1,'关次卧门','开次卧门');
 if(inRoom(4,12,15,20))add('suiteLeaf','suiteLeaf',1,'关套间门','开套间门');
 if(inRoom(2,15,21,22,40)){
  if(state.slide)add('slider','slider',789,'关主卫门','开主卫门');
  else add('mainSwing','mainSwing',1,'关主卫门','开主卫门')
 }
 if(inRoom(2,3,22,34,40))add('screen0','screen0',0,'合上淋浴门','打开淋浴门');
 if(inRoom(12,13,20,23,35))add('bathLeaf','bathLeaf',1,'关公卫门','开公卫门');
 if(inRoom(13,23,35))add('publicGlass','publicGlass',1,'内折淋浴门','合上淋浴门')
}

function partStopsFor(ref){
 return partContexts.filter(([group,id])=>group.includes(ref)).flatMap(([,id])=>partStops[id].map(stop=>stop[0]))
}
// The plan's wall polygons have real door and window openings. Do not offer
// phantom destinations through a solid wall, even in a panorama without a mesh.
function acrossWall(a,b){
 const x=1000*a.x,y=1000*a.z,dx=1000*b.x-x,dy=1000*b.z-y;
 for(const ring of DB.symbols.walls[sectionID(state)]){
  let [u,v]=ring[ring.length-1];
  for(const [r,s] of ring){
   const w=r-u,h=s-v,d=dx*h-dy*w;
   if(d){
    const t=((u-x)*h-(v-y)*w)/d,l=((u-x)*dy-(v-y)*dx)/d;
    if(t>0&&t<1&&l>=0&&l<=1)return true
   }
   u=r;v=s
  }
 }
 return false
}
function placeHotspots(){
 if((!markers&&!tourPeek)||clean||activeReserve||!ready||state.mode==='mep')return;
 const root=$('tags'),width=root.clientWidth,height=root.clientHeight;
 if(!width||!height||!root.childElementCount)return;
 const top=Math.max($('top').getBoundingClientRect().bottom,$('quick').getBoundingClientRect().bottom,$('stillTools').getBoundingClientRect().bottom)+10;
 const bottom=$('bottom').getBoundingClientRect().top-10;
 const obstacles=['modes','lens','joystick','prevStill','nextStill'].map(id=>$(id).getBoundingClientRect()).filter(r=>r.width);
 let mapVisible=false;
 if(tourGuide){
  const {pane,map,here,tools,nearby}=tourGuide;
  pane.style.top=top+'px';
  if(map){
   map.hidden=small()||bottom-top<tools.offsetHeight+306;
   mapVisible=!map.hidden;
   if(here&&mapVisible&&['live','pano'].includes(state.mode)){
    here.setAttribute('transform','translate('+1000*pose.x+' '+1000*pose.z+')');
    here.querySelector('path').setAttribute('transform','rotate('+pose.yaw+')')
   }
  }
  nearby.hidden=true;
  obstacles.push(pane.getBoundingClientRect())
 }
 let shown=0;
 for(const b of root.querySelectorAll('.hot')){
  const birdView=state.mode==='bird';
  if(!engine||!birdView&&(acrossWall(pose,b._at)||Math.hypot(pose.x-b._at.x,pose.z-b._at.z)<.25)){b.hidden=true;continue}
  const p=b._at.clone().project(engine.camera);
  const x=Math.round((p.x+1)*width*.5),y=Math.round((1-p.y)*height*.5);
  if(p.z<0||p.z>1||x<0||x>width||y<top||y>bottom){b.hidden=true;continue}
  b.hidden=false;
  // If labels crowd together, keep the number at its actual projection.
  b.classList.remove('numberOnly');
  let w=b.offsetWidth/2+4,h=b.offsetHeight/2+3;
  const blocked=()=>x<w+3||x>width-w-3||y<top+h||y>bottom-h||obstacles.some(r=>x+w>r.left&&x-w<r.right&&y+h>r.top&&y-h<r.bottom);
  if(b.dataset.station&&w>26&&blocked()){
   b.classList.add('numberOnly');
   w=b.offsetWidth/2+4;h=b.offsetHeight/2+3
  }
  b.hidden=blocked();
  if(!b.hidden){
   obstacles.push({left:x-w,right:x+w,top:y-h,bottom:y+h});if(b.dataset.station)shown++;
   b.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
  }
 }
 if(tourGuide&&!shown&&!mapVisible&&bottom-top>106){
  const row=tourGuide.nearby;
  row.hidden=false;
  const r=row.getBoundingClientRect();
  for(const b of root.querySelectorAll('.operate:not([hidden])')){
   const q=b.getBoundingClientRect();
   if(q.left<r.right+4&&q.top<r.bottom+4&&q.right>r.left&&q.bottom>r.top)b.hidden=true
  }
 }
}


function recenter(){
 endPeek();
 const low=inspectDoor;
 stopMoving();resetPose();
 if(activeReserve)aimReserve();
 if(state.mode==='photo'){if(low)refresh();return}
 if(state.mode==='mep'){homeSystems();return}
 paintChrome();rebuildHotspots();queueFrame()
}
function alterZoom(f,dot){
 clearTimeout(tourDelay);if(state.mode==="photo")endPeek();
 if(state.mode==='photo'){
  let before=zoom;zoom=clamp(zoom*f,1,5);
  if(zoom<=1){resetCrop();return}
  if(dot){
   let pane=dot.target.closest('.pane')||$('after'),wrap=pane.firstElementChild,r=pane.getBoundingClientRect();
   panX+=(dot.clientX-r.left-r.width/2)*(1/zoom-1/before)/(wrap.clientWidth||1);
   panY+=(dot.clientY-r.top-r.height/2)*(1/zoom-1/before)/(wrap.clientHeight||1)
  }
  trimPan();placePhotos()
 }else if(state.mode==='mep')zoomSystems(f,dot);
 else if(state.mode==='bird'){bird.r=clamp(bird.r/f,3.45,25);queueFrame()}
 else if(deviceDock||activeReserve||inspectDoor){pose.vfov=clamp(pose.vfov/f,25,109);queueFrame()}
 else{viewZoom=clamp(viewZoom*f,minViewZoom(sceneAspect()),3.25);queueFrame()}
}
function trimPan(p=$('after')){
 let w=p.firstElementChild.clientWidth*zoom,h=p.firstElementChild.clientHeight*zoom;
 if(!w||!h)return;
 let x=Math.max(0,(w-p.clientWidth)/w/2),y=Math.max(0,(h-p.clientHeight)/h/2);
 panX=clamp(panX,-x,x);panY=clamp(panY,-y,y)
}
function movePhoto(dx,dy,p){
 if(!p)return;
 panX+=dx/Math.max(1,p.firstElementChild.clientWidth*zoom);panY+=dy/Math.max(1,p.firstElementChild.clientHeight*zoom);trimPan(p);placePhotos()
}
function moveBird(dx,dy){
 const a=bird.yaw*rad,l=bird.r/Math.min(innerWidth,innerHeight);
 bird.x=clamp(bird.x-l*(dx*Math.cos(a)-dy*Math.sin(a)),-2,12);
 bird.z=clamp(bird.z-l*(dy*Math.cos(a)+dx*Math.sin(a)),-2,12);queueFrame()
}
function gestures(node){
 const multi=new Map();let start=null,last=null,distance=0,tapped=0;
 const get=()=>{let [a,b]=multi.values();return !a?null:!b?a:{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}};
 node.addEventListener('pointerdown',ev=>{
  if(node.id==='backdrop'&&!deviceDock)return;
  clearTimeout(tourDelay);
  if(ev.target.closest('button,#joystick')||ev.button!==0&&state.mode!=='bird')return;
  node.setPointerCapture(ev.pointerId);multi.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});last=get();
  if(multi.size===1){distance=0;start={...last,pane:ev.target.closest('.pane'),target:ev.target,btn:ev.button,time:performance.now(),epoch}}
  else distance=999;
  node.classList.add('drag')
 });
 node.addEventListener('pointermove',ev=>{
  if(!multi.has(ev.pointerId)||!start)return;
  multi.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  let p=get(),dx=p.x-last.x,dy=p.y-last.y;
  distance+=Math.hypot(dx,dy);
  if(multi.size>1){
   if(p.d&&last.d)alterZoom(p.d/last.d,{clientX:p.x,clientY:p.y,target:start.target});
   if(state.mode==='bird')moveBird(dx,dy);else if(state.mode==='photo')movePhoto(dx,dy,start.pane)
  }else if(state.mode==='photo'&&zoom>1)movePhoto(dx,dy,start.pane);
  else if(state.mode==='bird'){
   if(start.btn===2||ev.shiftKey)moveBird(dx,dy);
   else{bird.yaw+=dx*.32;bird.pitch=clamp(bird.pitch-dy*.32,-89,-18);queueFrame()}
  }else if(['pano','live'].includes(state.mode)){
   const frac=livePose().vfov/Math.max(innerHeight,380);
   shiftYaw(-dx*frac*1.32);pose.pitch=clamp(pose.pitch+dy*frac*1.32,-86,86);
   queueFrame()
  }
  last=p
 });
 const release=ev=>{
  if(!multi.has(ev.pointerId))return;
  multi.delete(ev.pointerId);last=get();if(multi.size)return;
  node.classList.remove('drag');
  if(start&&ev.type==='pointerup'){
   let when=performance.now(),dt=when-start.time;
   if(start.epoch===epoch&&start.btn===0&&distance<8&&dt<400&&Math.hypot(ev.clientX-start.x,ev.clientY-start.y)<8){
    if(clean){cleanToggle(false);tapped=null}
    else if(tapped&&tapped.epoch===epoch&&when-tapped.time<325&&Math.hypot(start.x-tapped.x,start.y-tapped.y)<26){
     if(state.mode==='photo')alterZoom(zoom>1?1/zoom:2.25,{clientX:start.x,clientY:start.y,target:start.target});
     else recenter();
     tapped=null
    }else{
     tapped={x:start.x,y:start.y,time:when,epoch};
     if(node.id!=='backdrop')queuePeek()
    }
   }else if(state.mode==='photo'&&zoom===1&&distance<950&&dt<700&&Math.abs(ev.clientX-start.x)>60&&Math.abs(ev.clientY-start.y)<70)advance(ev.clientX<start.x?1:-1)
  }
  start=null
 };
 for(let type of ['pointerup','lostpointercapture','pointercancel'])node.addEventListener(type,release);
 node.addEventListener('wheel',ev=>{if(node.id==='backdrop'&&!deviceDock)return;ev.preventDefault();alterZoom(Math.exp(-clamp(ev.deltaY,-120,120)*.0019),ev)},{passive:false});
 node.addEventListener('contextmenu',ev=>ev.preventDefault());node.addEventListener('dblclick',ev=>ev.preventDefault())
}

function downloadResource(k,title){
 if(!k)return;
 if(k.startsWith('stills/'))return saveAs(k,title+'.jpg');
 if(DB.localAssets?.[k]==='js'){
  return gpuAsset(k).then(url=>{
   try{saveAs(url,title+'.jpg')}finally{closeAsset(k)}
  },e=>toast(e.message))
 }
 if(DB.localAssets)return saveAs(asset(k),title+'.'+DB.localAssets[k]);
 let ext=DB.offline?$('A'+k).dataset.mime.split('/')[1]:k.split('.').pop();
 saveAs(asset(k),title+'.'+(ext==='jpeg'?'jpg':ext))
}
// Export an unzoomed lighting comparison from the two source frames. Screen
// dimensions and overlay positions should not determine its printed resolution.
function lightSheet(){
 const panes=[$('before'),$('after')],views=[leftReference(state).s,state];
 const images=panes.map(p=>p.firstElementChild.firstElementChild);
 if(images.some(im=>!im)||views.some(v=>!v))return;
 const sizes=images.map(im=>[im.naturalWidth||im.width,im.naturalHeight||im.height]);
 if(sizes.some(([w,h])=>!(w>0&&h>0)))return;
 const ratio=sizes[0][1]/sizes[0][0];
 if(Math.abs(ratio-sizes[1][1]/sizes[1][0])>.002)return;
 const stack=$('compareArea').classList.contains('stack');
 const width=Math.min(2048,...sizes.map(s=>s[0])),height=Math.round(width*ratio);
 const gap=Math.ceil(width/165),strip=Math.ceil(width*.07),block=height+strip;
 const out=el('canvas');
 out.width=stack?width:width*2+gap;out.height=stack?block*2+gap:block;
 const ctx=out.getContext('2d');if(!ctx)return;
 ctx.fillStyle='#1c1b19';ctx.fillRect(0,0,out.width,out.height);
 ctx.imageSmoothingQuality='high';ctx.textBaseline='middle';
 views.forEach((s,i)=>{
  const x=stack?0:i*(width+gap),y=stack?i*(block+gap):0,baseline=y+height+strip/2;
  ctx.drawImage(images[i],x,y,width,height);
  ctx.fillStyle=lightOn(s)?'#f8d49e':'#f2f0ea';ctx.textAlign='left';
  ctx.font='600 '+Math.round(width*.028)+'px system-ui';
  ctx.fillText(clock(s.t)+'  '+lightLabel(s),x+width*.023,baseline,width*.24);
  const when=timeLabel(s)+(s.t>960?'推演':'');
  const kind=panes[i].dataset.method==='cycles'?'精渲':'实时';
  const detail=photoText(s).slice(commonStyle(s).length);
  const caption=two(s.room)+' '+nameOf(s.room)+' · '+finish[s.style]+' · '+when+detail+' · '+kind;
  ctx.fillStyle='#ece8df';ctx.textAlign='right';ctx.font='500 '+Math.round(width*.021)+'px system-ui';
  ctx.fillText(caption,x+width*.977,baseline,width*.68)
 });
 return out
}
function saveView(){
 if(state.mode==='photo'&&!$('printHelp').hidden)return toast('请先选择有成片的组合');
 if(!ready){toast('请等画面加载完成');return}
 const file=two(state.room)+' '+describe(state)+(inspectDoor?' 俯看转角':'')+([10,17].includes(state.room)?' 洗碗机'+state.dishAngle+'度 蒸烤箱'+state.ovenAngle+'度':'');
 if(state.mode==='mep'){exportServices();return}
 if(state.mode==='photo'&&lastRender?.file&&!compare){
  let h=pastKey?historicInfo(pastKey):null;
  return downloadResource(lastRender.file,h?h.title+' '+h.subtitle:file)
 }
 let src=state.mode==='photo'?lastRender?.node:engine?.dom;
 const comparison=state.mode==='photo'&&compare;
 const lighting=comparison&&(whichRef==='lighting'||whichRef==='daynight');
 const sheet=lighting&&zoom===1&&lightSheet();
 if(sheet)src=sheet;
 else if(comparison){
  let root=$('compareArea'),x=root.getBoundingClientRect(),f=Math.min(3.6,4200/Math.max(x.width,x.height));
  src=el('canvas');src.width=x.width*f;src.height=x.height*f;
  let ctx=src.getContext('2d');ctx.fillStyle='#1c1b19';ctx.fillRect(0,0,src.width,src.height);
  ctx.scale(f,f);
  for(let box of [$('before'),$('after')]){
   let wrap=box.firstElementChild,r=wrap.getBoundingClientRect(),b=box.getBoundingClientRect(),l=b.left-x.left,t=b.top-x.top;
   ctx.save();ctx.beginPath();ctx.rect(l,t,b.width,b.height);ctx.clip();
   ctx.drawImage(wrap.firstElementChild,r.x-x.x,r.y-x.y,r.width,r.height);
   let size=clamp(b.width/29,10,18);ctx.font='550 '+size+'px system-ui';
   ctx.fillStyle='#191813d9';ctx.fillRect(l,t+b.height-2.4*size,b.width,2.4*size);
   ctx.fillStyle='#fff';ctx.fillText([...box.lastElementChild.children].map(e=>e.textContent).join('  '),l+size,t+b.height-.8*size,b.width-size*2);
   ctx.restore()
  }
 }
 if(!src||!src.toBlob){toast('未能导出，请重新切换视点');return}
 const peer=lighting?leftReference(state).s:null;
 const suffix=peer?' 对照 '+clock(peer.t)+' '+lightLabel(peer):comparison?' 比对':'';
 const filename=file+' '+modeName[state.mode]+suffix+'.jpg';
 try{src.toBlob(blob=>blob?saveData(blob,filename):toast('导出未完成'),'image/jpeg',.965)}
 catch(e){
  if(e.name!=='SecurityError'||!comparison)throw e;
  const a=$('after').dataset.file,b=$('before').dataset.file;
  if(a&&b){
   downloadResource(a,file+' 当前');downloadResource(b,file+' 对照');
   toast('本地浏览器限制合成导出，已分别请求保存两张原图')
  }else toast('浏览器不允许合成这组本地文件，可单独保存成片')
 }
}
async function fullscreen(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
  else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
  else throw Error('Fullscreen unavailable')
 }catch(e){cleanToggle(true);toast('浏览器不支持全屏，已隐藏界面')}
}
function keyboard(ev){
 if(touchRuler()){if(ev.key==='Escape')$('modelTape').close();return}
 if($('cornerReader')?.open)return;
 if($('cutReader')?.open||$('lensReader')?.open){
  if(ev.key==='Escape'){ev.preventDefault();closeMeasureDetail()}
  return
 }
 if($('bookReader')?.open)return;
 const k=ev.key;
 if(tab){
  if(k==='Escape'){ev.preventDefault();closePanel()}
  if(k==='Tab'&&tab!=='dimensions'){
   let a=$$('button:not(:disabled),a,[tabindex="0"],input,select', $('sheet')).filter(n=>n.offsetWidth&&n.offsetHeight),first=a[0],last=a.at(-1);
   if((ev.shiftKey&&document.activeElement===first)||(!ev.shiftKey&&document.activeElement===last)){ev.preventDefault();(ev.shiftKey?last:first).focus()}
  }
  return
 }
 if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
 if(k==='Escape'){if(tourPeek){endPeek();return}if(clean)cleanToggle(false);else if(timer)stopPlay();else if(state.mode==='mep'&&serviceListOpen())hideServiceList();else recenter();return}
 if(ev.target.matches('input,select,textarea,[contenteditable=true]'))return;
 if(state.mode==='mep')return;
 if(state.mode==='live'&&['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(ev.code)){
  pressed.add(ev.code);startMoving();ev.preventDefault();return
 }
 if(['+','=','-'].includes(k)){alterZoom(k==='-'?1/1.16:1.16);return}
 if(k==='0'||ev.code==='KeyR'){recenter();return}
 if(k==='f'||k==='F'){fullscreen();return}
 if(k==='h'||k==='H'){cleanToggle(!clean);return}
 if(ev.code==='KeyM'){openPanel('plan');return}
 if(ev.code==='KeyV'&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){openDimensions();return}
 if(k==='PageUp'||k==='PageDown'){ev.preventDefault();advance(k==='PageUp'?-1:1);return}
 if(k.startsWith('Arrow')){
  ev.preventDefault();
  if(state.mode==='photo'){
   if(k==='ArrowLeft'||k==='ArrowRight')advance(k==='ArrowLeft'?-1:1);
   else alterZoom(k==='ArrowUp'?1.12:1/1.12)
  }else{
   let a=state.mode==='bird'?bird:pose;
   if(k==='ArrowLeft'||k==='ArrowRight')a.yaw+=k==='ArrowLeft'?-5:5;
   else a.pitch=clamp(a.pitch+(k==='ArrowUp'?4:-4),-86,state.mode==='bird'?-18:86);
   queueFrame()
  }
 }
}
function flashMode(b){
 for(let a of $('modes').children)a.classList.remove('flash');
 clearTimeout(flashTimer);clearTimeout(modeTimer);if(!small())return;
 b.classList.add('flash');
 flashTimer=setTimeout(()=>b.classList.remove('flash'),940);

}
function attachSwitches(){
 setupTour();
 for(let [key,label]of Object.entries(modeName)){
  const b=btn(label,key,label,'',()=>{
   if(key!==state.mode)setMode(key);
   else {closePanel();$('modelTape')?.close();if(key==='photo'&&(pastKey||proof)){proof=false;pastKey='';resetCrop();refresh()}}
   flashMode(b)
  });
  b.dataset.mode=key;$('modes').append(b)
 }
 setupPrints();
 const help=el('div','dark');help.id='printHelp';help.hidden=true;
 help.append(btn('还原常规布置','photo','常规布置','',defaultPrint),btn('查看可用构图','grid','可用构图','',()=>openPanel('prints')));
 $('stills').append(help);
 for(let k of Object.keys(finish))$('palette').append(swatchStyle(k));
 $('title').onclick=$('plan').onclick=()=>openPanel('plan');
 $('pickStyle').onclick=()=>openPanel('styles');
 $('sheetClose').onclick=closePanel;
 $('backdrop').onclick=()=>{if(!deviceDock)closePanel()};
 $('allParts').innerHTML=icon('back',15)+'全部';$('allParts').onclick=exitDock;
 $('compare').onclick=()=>compareToggle(!compare);
 $('orient').onclick=()=>{sideBySide=!sideBySide;resetCrop();syncLayout();placePhotos()};
 $('archives').onclick=()=>{if(pastKey){pastKey='';resetCrop();refresh()}else openPanel('past')};
 $('spots').onclick=()=>state.mode==='mep'?toggleServiceList():showStrip(!stripOn);
 $('design').onclick=()=>openPanel('design');
 $('dayOpen').onclick=()=>showTime(!timelineOn);
 $('more').onclick=()=>openPanel('more');
 $('method').onclick=()=>openPanel('info');
 $('weather').onclick=()=>{stopPlay(false);state.cloud=!state.cloud;refresh()};
 $('jumpHour').onclick=()=>setClock(nightHour(state)?rememberDay:rememberEvening);
 $('houseLight').onclick=toggleHouseLight;
 $('play').onclick=playSun;
 $('readout').onclick=()=>openPanel('solar');
 $('time').oninput=e=>setClock(daySteps[+e.currentTarget.value],true);
 $('time').onchange=e=>setClock(daySteps[+e.currentTarget.value]);
 $('time').onblur=()=>{if(draggingTime)setClock(daySteps[+$('time').value])};
 $('solarInfo').onclick=()=>openPanel('solar');
 $('pin').onclick=toggleMarkers;$('save').onclick=saveView;
 $('clean').onclick=()=>cleanToggle(true);$('return').onclick=()=>cleanToggle(false);
 $('full').onclick=fullscreen;
 $('zoomIn').onclick=()=>alterZoom(1.22);
 $('zoomOut').onclick=()=>alterZoom(1/1.22);
 $('recenter').onclick=recenter;
 $('measureLens').onclick=openDimensions;
 $('prevStill').onclick=()=>advance(-1);$('nextStill').onclick=()=>advance(1);
 for(let [id,dir]of [['railPrev',-1],['railNext',1]])$(id).onclick=()=>{
  const rail=$('film');
  if(dir<0&&rail.scrollLeft<2)rail.scrollLeft=rail.scrollWidth;
  else if(dir>0&&rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-2)rail.scrollLeft=0;
  else rail.scrollBy({left:dir*rail.clientWidth*.77,behavior:reduceMotion.matches?'auto':'smooth'})
 };
 $('film').addEventListener('wheel',e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();$('film').scrollLeft+=e.deltaY}},{passive:false});
 for(let [id,label,glyph,txt]of [
  ['railPrev','上一组场景','back'],['railNext','下一组场景','next'],['prevStill','上一张','back'],['nextStill','下一张','next'],
  ['full','全屏','full'],['recenter','视角复位','center'],['measureLens','量尺寸','ruler'],['zoomIn','放大','plus'],['zoomOut','缩小','minus'],['sheetClose','关闭','close'],
  ['design','设计选项','settings','设计'],['solarInfo','日照依据','info'],['clean','隐藏界面','focus'],['return','恢复界面','grid','显示界面']
 ])caption(id,label,glyph,txt);
 const stickZone=$('joystick');
 const steer=e=>{
  const r=stickZone.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.32),y=(e.clientY-r.top-r.height/2)/(r.height*.32),f=Math.max(1,Math.hypot(x,y));
  stick.x=x/f;stick.y=y/f;
  $('nub').style.transform='translate('+stick.x*r.width*.29+'px,'+stick.y*r.height*.29+'px)';startMoving()
 };
 stickZone.onpointerdown=e=>{stickZone.setPointerCapture(e.pointerId);steer(e)};
 stickZone.onpointermove=e=>{if(stickZone.hasPointerCapture(e.pointerId))steer(e)};
 stickZone.onlostpointercapture=stickZone.onpointercancel=stickZone.onpointerup=stopMoving;
 gestures($('space'));gestures($('compareArea'));gestures($('backdrop'));
 addEventListener('keydown',keyboard);addEventListener('keyup',e=>pressed.delete(e.code));
 addEventListener('blur',stopMoving);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMoving();stopPlay(false)}else if(ready&&!touchRuler()&&tab!=='dimensions')refresh()});
 document.addEventListener('fullscreenchange',()=>caption('full',document.fullscreenElement?'退出全屏':'全屏',document.fullscreenElement?'unfull':'full'));
 let resizeID=0,old=tall(),oldSmall=small();
 addEventListener('resize',()=>{
  cancelAnimationFrame(resizeID);resizeID=requestAnimationFrame(()=>{
   if(deviceDock)fitDeviceDock();
   if(old!==tall()){
    old=tall();
    resetCrop()
   }
   if(oldSmall!==small()){oldSmall=small();stripOn=!oldSmall}
   paintChrome();placePhotos();
   if(tab==='dimensions')document.querySelector('.measureBoard')?.reframe();
   if(state.mode==='mep')fitSystems();else queueFrame()
  })
 })
}
function bootstrap(){
 attachSwitches();readStart();resetPose();
 body.classList.remove('starting');
 $('problem').hidden=true;
 refresh();
}
bootstrap();
