// One selection and one viewport for panoramas, finished stills and walk mode.
const stillFiles={...DB.beauty,...DB.variations};
const finishedLibrary=!!Object.keys(stillFiles).length;
let proof=false,extraPlan='';
function printMeta(id){
 const [style,plan,slot,v]=id.split('-');
 const lens=DB.lensPhotos?.[id];
 return {id,style,plan,room:Number(v.slice(1)),cloud:slot.includes('c'),t:parseInt(slot),lights:!slot.endsWith('u'),lens}
}
function configurationForPrint(f){
 const [bits,motion]=f.plan.replace(/^x(detail|retake)/,'').split('~');
 const patch={...originals,room:f.room,style:f.style,t:f.t,lights:f.lights,cloud:f.cloud,
              push:bits[2]==='1',slide:bits[3]==='1'||bits==='xmainSlide',openbook:bits[4]==='1'};
 if(bits==='xpubShut')patch.bathLeaf=1;
 if(bits==='xmainLeaf')patch.mainSwing=1;
 if(bits==='xmainSlide')patch.slider=1;
 if(motion==='together')patch.dishAngle=patch.ovenAngle=90;
 else if(motion){
  const step=DB.poses[motion]||DB.drapes.poses[motion];
  if(step)patch[step.control]=step.at
 }
 return patch
}
function printID(s){
 return extraPlan?[s.style,extraPlan,clockCode(s),'V'+two(s.room)].join('-'):physicalID(s,'V')
}
function choosePrint(id,start=false){
 if(!stillFiles[id]&&!DB.lensPhotos?.[id])return false;
 const f=printMeta(id);
 if(!start){stopPlay(false);stopMoving();closePanel();clearReserve()}
 Object.assign(state,configurationForPrint(f),{mode:'photo'});
 extraPlan=f.lens?f.plan:'';
 proof=false;pastKey=referenceKey='';whichRef='auto';compare=false;
 if(nightHour(state))rememberEvening=f.t;
 else{rememberDay=f.t;rememberDayLights=f.lights}
 resetPose();
 if(!start){refresh();syncFilm(true)}
 return true
}
function readStart(){
 let id=location.hash.slice(1);
 if(id&&choosePrint(id,true))return;
 if(decodeURIComponent(location.pathname).endsWith('/85-全屋实景图册.html'))state.mode='photo'
}
function showStudio(atRoom){
 stopPlay(false);stopMoving();closePanel();
 proof=false;extraPlan=pastKey='';
 if(Number.isInteger(atRoom)&&rooms[atRoom-1]&&state.room!==atRoom){state.room=atRoom;resetPose()}
 setMode('photo')
}
function defaultPrint(){
 stopPlay(false);closePanel();Object.assign(state,originals);
 extraPlan=pastKey='';proof=false;resetPose();refresh()
}
function setupPrints(){
 const views=btn('成片与其他构图','grid','构图','',()=>openPanel('prints'));
 views.id='photoViews';$('stillTools').append(views);
 const check=btn('透视核对','layer','核对','',()=>{
  if(pastKey)pastKey='';
  proof=!proof;resetCrop();refresh()
 });
 check.id='proofToggle';$('stillTools').append(check);
 const measure=btn('量尺寸','ruler','量尺寸','',openDimensions);
 measure.id='mobileRuler';$('modes').append(measure)
}
function printTools(){
 if(!$('proofToggle'))return;
 const b=caption('proofToggle',proof?'回到实景成片':'透视核对','layer',proof?'成片':'核对');
 b.hidden=!!pastKey;select(b,proof);
 $('photoViews').hidden=!!pastKey;
 $('mobileRuler').hidden=state.mode==='mep';
 $('stills').setAttribute('aria-label',proof?'透视核对':'实景渲染图')
}
function fillPrints(root){
 const s=state;
 rule(root,two(s.room)+' '+nameOf(s.room)+' · '+finish[s.style]);
 row(root,'常规布置','photo',defaultPrint,clock(s.t)+' · '+lightLabel(s));
 relatedPrint(root);
 printBoard(root);
 const selected=printID(s);
 const groups=[['开合与布置',DB.variations],['其他构图',DB.lensPhotos]];
 for(const [title,map]of groups){
  const list=Object.keys(map||{}).filter(k=>k.startsWith(s.style+'-')&&k.endsWith('-V'+two(s.room)));
  if(!list.length)continue;
  rule(root,title);
  for(const id of list){
   const f=printMeta(id),title=f.lens?.caption||DB.variantLabels?.[f.plan]||f.plan;
   const button=row(root,title,id===selected?'tick':'photo',()=>choosePrint(id),clock(f.t)+' '+(f.cloud?'阴':'晴')+' · '+lightLabel(f));
   button.dataset.shot=id
  }
 }
 if(lastRender?.how==='print')row(root,'保存成片原图','save',()=>downloadResource(lastRender.file,describe(s)),lastRender.node.naturalWidth+' px');
 row(root,'户型与视点','map',()=>openPanel('plan'),rooms.length+' 个机位');
 row(root,'历史实景图','layer',()=>openPanel('past'),histories.length+' 张')
}
async function finishedPhoto(s){
 const id=printID(s),lens=DB.lensPhotos?.[id],file=lens?.url||stillFiles[id];
 if(!file){
  const node=el('div','noPrint','这个组合暂无成片');
  return {node,how:'missing',label:'暂无成片',detail:photoText(s),file:''}
 }
 const node=new Image();node.draggable=false;node.decoding='async';node.alt=describe(s);node.src=file;
 try{await node.decode()}catch(e){throw Error('成片读取失败，请检查图片文件 '+id)}
 return {node,how:'print',label:lens?.caption||'精渲成片',detail:photoText(s),file,shot:id,uncalibrated:!!lens}
}
// Keep the actual panorama bearing. A free walk or a turn away from a
// fixed lens needs the nearest compatible station in this part of the plan.
function nearestStation(p,s,target,walked){
 const here=zone(p.x,p.z,s);
 const angle=q=>Math.abs(((q.yaw-p.yaw)%360+540)%360-180);
 const current=stationPose(s);
 if(!walked&&(target!=='photo'||angle(current)<38))return s.room;
 const dist=q=>Math.hypot(q.x-p.x,q.z-p.z);
 const candidates=[];
 for(let i=1;i<=rooms.length;i++){
  const q=stationPose(s,i),d=dist(q),area=zone(q.x,q.z,s);
  const open=[8,9,10,11].includes(area)&&[8,9,10,11].includes(here);
  if(i!==s.room&&area!==here&&!open)continue;
  if(!walked&&d>2.4)continue;
  const shot={...s,room:i},match=target!=='photo'||!!stillFiles[physicalID(shot,'V')];
  const score=d+(target==='photo'?angle(q)/75+Math.abs(q.pitch-p.pitch)/180:angle(q)/900)+(area===here?0:.12)+(match?0:2.6);
  candidates.push({i,score})
 }
 return candidates.sort((a,b)=>a.score-b.score)[0]?.i||s.room
}
function syncStation(from,to){
 if(from==='photo'&&extraPlan.startsWith('xmain')&&to!=='photo'){
  state.room=15;resetPose();pose.yaw=109;return
 }
 if(from==='photo'&&extraPlan.startsWith('xpub')&&to!=='photo')pose.yaw=193;
 if(from==='photo'&&extraPlan.startsWith('xdetail')&&DB.doorLens[state.room])pose=cabinetAngle(state);
 const walking=from==='live'&&moved;
 if(!(walking&&to!=='live'||to==='photo'&&['live','pano'].includes(from)))return;
 const i=nearestStation(pose,state,to,walking);
 if(!walking&&i===state.room)return;
 const old=pose;
 state.room=i;resetPose();
 if(to!=='photo')Object.assign(pose,{yaw:old.yaw,pitch:old.pitch,vfov:old.vfov});
 if(whichRef==='history')whichRef='auto';
 if(to==='photo')toast('就近机位 · '+two(i)+' '+nameOf(i))
}

// Companion views and per-hour selections reuse the current room, finish and light.
function relatedPrint(root){
 const s=state;
 const roomsNear={4:[36,'靠窗看侧柜'],36:[4,'衣帽间正面'],18:[38,'看转角收口'],38:[18,'看家政柜正面'],21:[22,'看主卫门内'],22:[21,'看主卧床侧'],20:[13,'看公卫台盆'],13:[20,'看公卫走廊'],2:[22,'看门内台盆']};
 const twin=roomsNear[s.room];
 if(twin&&stillFiles[physicalID({...s,room:twin[0]},'V')])row(root,twin[1],'swap',()=>goRoom(twin[0]),two(twin[0])+' · 同一时刻');
 const shot=printID(s),base=physicalID(s,'V');
 if([10,17].includes(s.room)&&base){
  const low=base.replace('-000~','-xdetail000~');
  if(DB.lensPhotos?.[low])row(root,shot===low?'回到台面视角':'俯看机门','swap',()=>choosePrint(shot===low?base:low))
 }
}
function printBoard(root){
 const current={...state},base={...current,...originals},tone=current.style;
 const bar=el('div','printBoardBar'),grid=el('div','printBoard');
 root.append(bar,grid);
 function card(s,caption,side){
  const id=physicalID(s,'V');
  if(!stillFiles[id])return;
  const b=btn(caption,null,caption,'printChoice',()=>{
   if(side){
    savedLeft={...s};whichRef='fixed';proof=false;extraPlan='';pastKey='';closePanel();compareToggle(true)
   }else choosePrint(id)
  });
  const k=(clockCode(s)==='720'?DB.thumbs:DB.hourThumbs)?.[id];
  if(k){
   const pic=new Image();pic.loading='lazy';pic.decoding='async';pic.alt='';
   pic.src=asset(k);b.prepend(pic)
  }
  select(b,id===printID(current));grid.append(b)
 }
 function open(kind){
  bar.replaceChildren();grid.replaceChildren();
  segment(bar,'常规布置对照',[['now','当前'],['colors','配色对照'],['times','逐时对照']],kind,open);
  grid.hidden=kind==='now';
  if(grid.hidden)return;
  grid.classList.toggle('colors',kind==='colors');
  if(kind==='colors'){
   for(const style of Object.keys(finish))card({...base,style},finish[style],false);
   return
  }
  for(const t of daySteps){
   for(const lights of [false,true]){
    if(!lights&&nightHour({t})){
     grid.append(el('span','nightLabel',clock(t)+' · 仅开灯'));continue
    }
    card({...base,t,lights},clock(t)+' '+(lights?'开灯':'关灯'),false)
   }
  }
 }
 open('now')
}
