let fromElement=null,designTab='options',historyFilter='match',styleToast=0;
const panelTitles={prints:'成片与构图',materials:'全屋选材对照',lighting:'全屋灯具定位',entry:'入户与餐边柜',dimensions:'量尺寸',design:'设计选项',past:'实景渲染图',plan:'户型与视点',courses:'扫拖路线',more:'画面工具',info:'画面来源',solar:'大寒日照',sunplan:'日光落点',styles:'全屋配色',points:'点位清单',joinery:'柜体与面板'};
let deviceDock=null;
function fitDeviceDock(){
 if(!deviceDock)return;
 const box=$('sheet');
 body.style.setProperty('--partH',box.offsetHeight+'px');
 body.style.setProperty('--partW',box.offsetWidth+'px');
 queueFrame(false,false)
}
const fitDockObserver=new ResizeObserver(fitDeviceDock);
function dockMode(unit=null){
 if(!unit&&!deviceDock)return;
 deviceDock=unit;
 if(unit)fitDockObserver.observe($('sheet'));
 else{
  fitDockObserver.disconnect();
  body.style.removeProperty('--partH');body.style.removeProperty('--partW');
  queueFrame(false,false)
 }
 body.classList.toggle('adjusting',!!unit);
 if(!unit)$('sheetTitle').classList.remove('avoiding');
 const backToCheck=!!unit?.issue;
 $('allParts').innerHTML=icon('back',15)+(backToCheck?'复核':'全部');
 $('allParts').setAttribute('aria-label',backToCheck?'返回设计复核':'返回全部开合选项');
 $('allParts').hidden=!unit;
 $('sheet').toggleAttribute('data-adjusting',!!unit);
 if(unit)$('sheet').setAttribute('aria-description','拖动画面环视，双指缩放。'+(backToCheck?'选择复核回到刚才的条目。':'选择全部可返回其他开合选项。'));
 else $('sheet').removeAttribute('aria-description')
}
// Each stop is an existing camera. Only yaw, pitch and aperture are changed for close inspection.
const partContexts=[
 [[5,6,7,25,30,38],5,'次卧内窗'],
 [[6,5],6,'次卧床头上柜'],
 [[2,3,15,21,22,40,34],22,'主卫'],
 [[12,13,20,23,35],13,'公卫'],
 [[18,19,31],18,'家政区'],
 [[10,17,33],10,'厨房转角'],
 [[16,11,24,42],16,'入户嵌入冰箱'],
 [[9,10,16,17,26,37,39,41,43],9,'餐桌'],
 [[11,24,4],11,'入户与卧室'],
 [[1,28,32,21],1,'主卧飘窗帘'],
 [[8,44,45,27,14,29,7,30,31],45,'客厅窗前']
];
const partStops={
 5:[[5,'次卧看内窗',12,4,74],[25,'窗扇与晾架',108,12,81],[38,'正看窗下柜',199,6,95]],
 6:[[6,'床头上柜',173,19,70]],
 22:[[15,'主卫门外',89,-11,78],[22,'门扇与抽屉',328,-33,79],[40,'主卫淋浴门',163,-9,93]],
 13:[[20,'公卫入口',192,-6,98],[13,'公卫淋浴门',159,-12,90],[23,'公卫门内',352,-10,102]],
 18:[[18,'洗烘与晾架',91,4,75],[19,'工具柜',266,-7,61]],
 10:[[10,'水槽侧'],[17,'操作台侧']],
 16:[[16,'嵌入冰箱',295,-12,74],[42,'冰箱侧面',303,-14,94]],
 9:[[9,'餐桌正面',162,-27,68],[39,'餐椅背面',178,-22,60],[43,'看餐边通道',209,-26,64]],
 11:[[42,'入户门',184,-10,85],[6,'次卧门',210,-9,71],[12,'套间门',90,-12,74]],
 1:[[1,'主卧看飘窗',23,-7,69],[32,'飘窗近看',353,-3,87],[21,'床尾看飘窗',20,-3,78]],
 45:[[8,'客厅看阳台',1,-4,72],[45,'沙发看阳台',338,0,70],[44,'餐桌看阳台',2,0,57],[30,'阳台回看',174,0,93]]
};
// During an inward swing the eye has to move out of the leaf. Keep the original jamb centre in view.
function guestJambBearing(eye){
 const [x1,y,x2]=DB.dimensions.rows.P1.line;
 return Math.atan2((x1+x2)/2000-eye.x,eye.z-y/1000)/rad
}
function setPartStop(pick,refocus=false){
 const unit=deviceDock,stops=partStops[unit.id],stop=stops[pick];
 if(!stop)return;
 const [room,label,yaw,pitch,fov]=stop;
 const turn=state.room!==room||moved||!!activeReserve;
 clearReserve();stopMoving();pastKey='';
 state.room=room;resetPose();
 if(state.mode==='live')boxes=boundsFor(state);
 if(unit.id===10)tiltAppliance(true,false);
 else{
  pose.yaw=room===23?(360+guestJambBearing(pose))%360:yaw;pose.pitch=pitch;
  pose.vfov=Math.max(fov,tall()?82:0)
 }
 unit.pick=pick;
 if(turn){refresh();syncFilm(true)}else queueFrame(false,false);
 populate(false);fitDeviceDock();
 if(refocus)$('partView')?.focus({preventScroll:true})
}
function dockHeading(unit){
 const title=$('sheetTitle'),rows=partStops[unit.id];
 title.textContent='';title.classList.toggle('avoiding',!!lookingAside(state));
 if(rows.length===1){title.textContent=unit.title+' · '+two(state.room);return}
 const control=el('label','part-view'),pick=el('select');
 pick.id='partView';pick.setAttribute('aria-label',unit.title+' · 切换视点');
 for(const [i,[room,name]] of rows.entries()){
  const o=el('option','',two(room)+' · '+name);o.value=i;pick.append(o)
 }
 pick.value=unit.pick;pick.onchange=()=>setPartStop(+pick.value,true);
 control.append(el('span','',pick.selectedOptions[0].textContent),pick);
 title.append(control)
}
function enterDock(group,id,title){
 const stops=partStops[id];
 let pick=stops.findIndex(r=>r[0]===state.room);
 if(pick<0)pick=0;
 dockMode({id,title,pick});
 setPartStop(pick);$('allParts').focus({preventScroll:true})
}
function tiltAppliance(low,repaint=true){
 if(!deviceDock){setDoorAngle(low);return}
 // The eye stays at the selected viewpoint. Only turn to the oven and dishwasher.
 if(!DB.doorLens[state.room])return;
 resetPose();inspectDoor=low;
 if(low){
  pose=cabinetAngle(state);
  if(tall())pose.vfov=Math.max(pose.vfov,86)
 }
 if(repaint)populate(true);
 queueFrame(false,false)
}
function exitDock(){
 if(!deviceDock)return;
 const {id,issue}=deviceDock;
 if(issue){
  designTab='checks';dockMode();populate(false);
  const trigger=$('sheetBody').querySelector('[data-issue="'+issue+'"]');
  if(trigger){
   trigger.closest('details').open=true;
   trigger.scrollIntoView({block:'center'});trigger.focus({preventScroll:true})
  }
  return
 }
 dockMode();populate(false);
 const trigger=$('sheetBody').querySelector('[data-dock="'+id+'"]');
 if(trigger){trigger.scrollIntoView({block:'center'});trigger.focus({preventScroll:true})}
}
function openPanel(id){
 endPeek();
 closeMeasureDetail();
 $('modelTape')?.close();
 dockMode();
 if(!tab)fromElement=document.activeElement;
 if(timer)stopPlay(true);
 stopMoving();tab=id;body.dataset.sheet=id;
 const measuring=id==='dimensions';
 $('home').inert=!measuring;$('backdrop').hidden=measuring;
 $('sheet').setAttribute('aria-modal',String(!measuring));$('sheet').hidden=false;
 $('sheet').dataset.panel=id;
 $('sheet').classList.toggle('compact',['styles','more','solar','info','joinery'].includes(id));
 $('sheet').classList.remove('enlarged');
 if(id==='plan')planLayer=0;
 if(id==='courses'){pullClean=state.bench>105;cleanProgress=1}
 if(id==='past')historyFilter=compare?'match':'all';
 populate(false);$('sheetClose').focus({preventScroll:true})
}
function closePanel(){
 if(!tab)return;
 closeMeasureDetail();
 dockMode();tab='';body.dataset.sheet='';$('home').inert=false;$('sheet').hidden=true;$('backdrop').hidden=true;
 if(fromElement?.isConnected)fromElement.focus({preventScroll:true});
 fromElement=null
}
function populate(keep){
 const root=$('sheetBody'),top=root.scrollTop,focus=keep?document.activeElement?.dataset?.action:'';
 $('sheetTitle').textContent=tab==='past'&&compare?'选择对照图':panelTitles[tab];
 root.replaceChildren();
 ({prints:fillPrints,plan:fillPlan,dimensions:fillDimensions,courses:fillCourses,design:fillDesign,more:fillMore,past:fillPast,solar:fillSolar,sunplan:fillSunplan,info:fillInfo,styles:fillStyles,materials:fillMaterials,points:fillServiceList,joinery:fillJoinery,entry:fillEntryWall,lighting:fillLighting})[tab](root);
 if(focus)root.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});root.scrollTop=keep?top:0
}
function row(root,label,ico,fn,hint=''){
 const item=btn(label,ico,label,'linkrow',fn);
 if(hint)item.append(el('small','',hint));else item.insertAdjacentHTML('beforeend',icon('next',14));
 root.append(item);return item
}
function details(root,title,text,open=false){
 let d=el('details','note-details');d.append(el('summary','',title));d.open=open;
 if(text)for(let t of Array.isArray(text)?text:[text])note(d,t);root.append(d);return d
}
function metric(root,data){
 const strip=el('div','metric');
 for(let [key,value]of data){
  const p=el('div');p.append(el('small','',key),el('b','',value));strip.append(p)
 }
 root.append(strip)
}
function field(root,key,label,off,on){
 const value=!!state[key],a=btn(label,null,label,'option',()=>patchDesign({[key]:!state[key]}));
 a.append(el('small','',value?on:off),el('i','toggle'));
 a.dataset.action=key;a.setAttribute('role','switch');a.setAttribute('aria-checked',String(value));root.append(a);return a
}
function knob(root,key,label,min,max,step,format,map=v=>v){
 let c=el('div','knob'),l=el('label'),v=el('output'),s=el('input'),read=x=>format(map(+x));
 l.textContent=label;l.htmlFor='control-'+key;v.htmlFor=l.htmlFor;
 s.type='range';s.id=l.htmlFor;s.dataset.action=key;s.min=min;s.max=max;s.step=step;s.value=map(state[key]);
 s.setAttribute('aria-label',label);
 const feedback=()=>{v.textContent=read(s.value);s.setAttribute('aria-valuetext',v.textContent);s.style.setProperty('--value',((s.value-min)/(max-min)*100)+'%')};
 feedback();s.oninput=()=>{feedback();patchDesign({[key]:map(+s.value)},true)};
 s.onchange=()=>patchDesign({[key]:map(+s.value)},true);
 c.append(l,v,s);root.append(c);return s
}
function controlHeading(root,title,id,sub='查看'){
 let a=el('div','controlTitle');a.append(el('span','',title));
 a.append(btn(sub+' '+nameOf(id),'cursor',sub+' '+two(id),'',()=>goRoom(id,true)));
 root.append(a);return a
}
function resetChoices(root){
 const r=btn('恢复初始设计','home','恢复初始设计','cta',()=>{patchDesign(originals);toast('已恢复初始方案，保留当前视点和配色')});
 r.id='resetDesign';r.disabled=!Object.keys(originals).some(k=>state[k]!==originals[k]);root.append(r)
}
function curtainChoice(root,key,label){
 segment(root,label,[[0,'收至两侧'],[50,'半合'],[100,'合拢']],state[key],amount=>patchDesign({[key]:amount}))
}
function fillDesign(root){
 if(!deviceDock)segment(root,'设计选项', [['options','方案'],['parts','开合'],['checks','复核']],designTab,t=>{designTab=t;populate(false)});
 if(designTab==='options'){
  entryLink(root);lightingLink(root);cornerLink(root);
  rule(root,'两卫入口');
  note(root,'两处洗漱台均在门内。主卧床边保留完整隔墙。');
  field(root,'slide','主卫门','内平开','侧移');
  let r=el('div','miniRow');row(r,'看主卫入口','cursor',()=>goRoom(15,true));row(r,'看公卫入口','cursor',()=>goRoom(20,true));root.append(r);
  if(DB.doorStudies)row(root,'两卫入口对照','focus',openBathShots,'竖幅 · 4 个角度与状态').dataset.action='bathShots';
  const spans=DB.dimensions.rows;
  note(root,'床架到主卫隔墙约 '+spans.R6.mm+' mm，床品垂下处约 '+spans.R11.mm+' mm。');
  if(!state.slide){
   note(root,'内置台盆建议配侧移门。平开门开足时，外墙侧抽屉拉出约 131 mm、另一列约 144 mm 就会碰到门扇。');
   if(state.mode!=='mep')row(root,'换成侧移门并查看','cursor',()=>{
    patchDesign({slide:true,slider:0});goRoom(22,true)
   });
   if(state.mode!=='mep')row(root,state.mainSwing>.5?'开门看使用空间':'合门看台盆','swap',()=>{
    const close=state.mainSwing<=.5;patchDesign({mainSwing:+close});goRoom(22,true)
   })
  }
  else note(root,'侧移门沿主卧一侧滑行，玻璃与锁边、上轨固定点待复核。');
  controlHeading(root,'次卧与阳台',5);
  segment(root,'次卧内窗',[[false,'上折窗'],[true,'推拉窗']],state.push,t=>patchDesign({push:t}));
  field(root,'openbook','次卧窗桌右上柜','烟灰玻璃门','开放格');
  note(root,state.push?'两扇错轨，推拉不占书桌。窗口朝阳台，窗墙与床位保持不动。':'上折窗向阳台侧收，中缝采用偏轴合页，默认展至 82°。传动件、防夹与净高需窗厂复核。');
  note(root,'阳台侧的窗下柜固定为平板封闭门，次卧内的吊柜可单独切换。');
  r=el('div','miniRow');row(r,'看窗下柜','cursor',()=>goRoom(38,true));row(r,'看洗烘区','cursor',()=>goRoom(18,true));root.append(r);
  if(state.mode!=='mep'){
   rule(root,'全屋配色');styleSegment(root);finishLink(root);
   row(root,'查看分区用色','layer',()=>openPanel('styles'))
  }
  resetChoices(root)
 }else if(designTab==='parts'){
  if(!deviceDock)note(root,'可转动或平移构件，切换视点会保留开合位置。复位可恢复同机位预渲染。');
  const order=[
   [...partContexts[0],()=>{
    const showRack=deviceDock&&state.room===25;
    let showSpacing;
    if(state.push)knob(root,'travel','水平推拉',-803,803,1,x=>!x?'合拢':(x>0?'左扇右移 ':'右扇左移 ')+Math.abs(x)+' mm');
    else {
     let slider=knob(root,'upper','向阳台上折',0,82,1,x=>x===0?'关闭':x+'°');
     let info=el('p','aside-note');info.id='foldHeight';slider.setAttribute('aria-describedby',info.id);root.append(info);
     const update=()=>{
      let a=+slider.value,measure=DB.foldpass.range[4*a];
      info.textContent=!a?'已关窗。上折时请让开窗下区域。':'向阳台伸出约 '+Math.round(1630-measure[1])+' mm，窗扇最低点距地约 '+Math.round(measure[2])+' mm。'+(a<82?'半开时请让开窗下区域。':'开启时留意头顶。');
      if(a&&state.rack<0){
       info.textContent+=' '+(state.rack===-420?'与全伸晾架的侧视间距约 '+Math.round(DB.foldpass.joint[a*4][3])+' mm，':'')+'开窗前先收衣。'
      }
      info.classList.toggle('warn',a>0&&a<82||a&&state.rack<0)
     };
     showSpacing=sashPicker(root,slider,update)
    }
    if(showRack){
     const k=knob(root,'rack','同时试开晾架',0,420,1,x=>x?Math.abs(x)+' mm':'收起',x=>-x);
     if(showSpacing)for(let ev of ['input','change'])k.addEventListener(ev,showSpacing);
     root.insertBefore(k.parentElement,$('foldHeight')||null);
     if(state.push)note(root,'推拉窗沿轨道移动，阳台侧不伸出折扇。')
    }
   }],
   [...partContexts[1],()=>{
    knob(root,'slideA','床头上柜',-683,685,1,x=>!x?'合拢':(x>0?'靠门扇 ':'靠墙扇 ')+Math.abs(x)+' mm');
    if(!deviceDock)row(root,'转到床头上柜','cursor',()=>goRoom(6,true))
   }],
   [...partContexts[2],()=>{
    field(root,'slide','主卫门','内平开','侧移');
    const door=state.slide?knob(root,'slider','门扇行程',0,789,1,x=>x===789?'关闭':x===0?'打开':(789-x)+' mm'):
      knob(root,'mainSwing','主卫门开启',0,1,.01,x=>Math.round(90*(1-x))+'°',x=>1-x);
    drawerHint(root,door);
    knob(root,'screen0','淋浴移门',0,659,1,x=>x?x+' mm':'合拢');
   }],
   [...partContexts[3],()=>{
    knob(root,'bathLeaf','公卫门开启',0,1,.01,x=>Math.round(90*(1-x))+'°',x=>1-x);
    knob(root,'publicGlass','淋浴门向内折',0,1,.01,x=>x?Math.round(x*hinges.publicGlass[2])+'°':'合拢');
    note(root,'公卫入口为内平开门，15 mm 黑框配整片均匀柔雾玻璃。');
    note(root,'两扇沿原斜边向淋浴区折叠，打开时给台盆前和坐便器留出空间。进出后合拢使用。')
   }],
   [...partContexts[4],()=>{
    knob(root,'rack','抽出晾架',0,420,1,x=>x?Math.abs(x)+' mm':'收起',x=>-x);
    knob(root,'tool','工具柜下柜',-510,510,1,x=>!x?'合拢':(x>0?'靠窗扇 ':'靠帘扇 ')+Math.abs(x)+' mm');
    note(root,'靠帘侧收吸尘器、充电座和配件，靠窗侧挂清洁长杆。两扇错轨移开，顶柜保持关闭。');
    stackPanel(root);
    if(!deviceDock)row(root,'转到工具柜','cursor',()=>goRoom(19,true))
   }],
   [...partContexts[5],()=>{
    const label=x=>x?x+'°':'合拢',dw=knob(root,'dishAngle','洗碗机开度',0,90,1,label),ov=knob(root,'ovenAngle','蒸烤箱开度',0,90,1,label);
    const pairs=[[0,0],[90,0],[0,90],[90,90]],which=()=>pairs.findIndex(([d,o])=>d===+dw.value&&o===+ov.value);
    const set=segment(root,'厨电试开',[[0,'合上'],[1,'洗碗机'],[2,'蒸烤箱'],[3,'同开']],which(),i=>patchDesign({dishAngle:pairs[i][0],ovenAngle:pairs[i][1]}));
    const apply=()=>[...set.children].forEach((b,i)=>select(b,i===which()));
    for(const range of [dw,ov])for(const ev of ['input','change'])range.addEventListener(ev,apply);
    note(root,'蒸烤箱和锅具抽屉换位，洗碗机仍靠水槽。两扇门最小横向间距约 28 mm，离餐岛最近约 587 mm。选机前要核对实际门轴、把手和开门尺寸。');
    row(root,inspectDoor?'恢复平视':'俯看转角','cursor',()=>tiltAppliance(!inspectDoor));
    if(!deviceDock)row(root,state.room===17?'换到水槽侧视角':'换到操作台视角','cursor',()=>goRoom(state.room===17?10:17,true))
   }],
   [...partContexts[6],()=>{
    knob(root,'iceDoor','上部双门',0,90,1,x=>x?x+'°':'合拢');
    knob(root,'iceDraw','冷冻抽屉',-410,410,5,x=>!x?'合拢':(x>0?'上抽 ':'下抽 ')+Math.abs(x)+' mm');
    const set=segment(root,'冰箱试开',[['upper','开双门'],['shut','合上'],['top','上抽'],['below','下抽']],null,key=>{
     patchDesign({iceDraw:key==='top'?410:key==='below'?-410:0,iceDoor:key==='upper'?90:0})
    });
    const remaining=el('p','aside-note');remaining.id='iceRoom';root.append(remaining);
    const update=()=>{
     const opening=Math.round(+root.querySelector('[data-action=iceDoor]').value),distance=Math.abs(+root.querySelector('[data-action=iceDraw]').value);
     const mm=Math.round(Math.min(DB.coldSpace[opening],858-distance));
     remaining.textContent='到餐岛边缘的水平投影约 '+mm+' mm。'+(mm<600?'取完物品及时合上，给过道留出空间。':'');
     remaining.classList.toggle('warn',mm<600);
     [...set.children].forEach((b,i)=>select(b,[state.iceDoor===90&&!state.iceDraw,!state.iceDoor&&!state.iceDraw,!state.iceDoor&&state.iceDraw===410,!state.iceDoor&&state.iceDraw===-410][i]))};
    for(const id of ['iceDoor','iceDraw']){const s=root.querySelector('[data-action="'+id+'"]');s.setAttribute('aria-describedby',remaining.id);s.addEventListener('input',update);s.addEventListener('change',update)}
    update();note(root,'关门时，门板距餐岛约 858 mm，计入指示灯约 856 mm。双门全开约 531 mm，抽屉拉到底约 448 mm。按实机复核铰链与散热。')
   }],
   [...partContexts[7],()=>{
    const k=knob(root,'bench','拉出座椅',0,470,1,x=>x?x+' mm':'收拢');
    const text=el('p','aside-note');text.id='chairRoom';root.append(text);
    const update=()=>{let d=+k.value;text.textContent='椅背到餐边台面约 '+(815-d)+' mm。'+(d>100?'端菜或进出时请把空椅收回。':'');text.classList.toggle('warn',d>100)};
    k.setAttribute('aria-describedby',text.id);k.addEventListener('input',update);k.addEventListener('change',update);update()
   }],
   [...partContexts[8],()=>{
    knob(root,'entryLeaf','入户门开启',0,1,.01,x=>Math.round(x*90)+'°');
    for(let [g,label]of [['guestLeaf','次卧门开启'],['suiteLeaf','套间门开启']])knob(root,g,label,0,1,.01,x=>Math.round((1-x)*hinges[g][2])+'°',x=>1-x);
    note(root,'入户门按现有图示向内开，门外仅示意公共走廊。次卧门、套间门默认打开。')
   }],
   [...partContexts[9],()=>{
    curtainChoice(root,'bayDrape','主卧飘窗帘');
    note(root,'单轨向两侧收，帘底在飘窗垫上方约 16 mm。试试大寒上午 10:00，观察靠窗枕位。');
    if(!deviceDock)row(root,'看早上枕位','sun',()=>{stopPlay(false);assignClock(600);state.cloud=false;goRoom(1,true);showTime(true)})
   }],
   [...partContexts[10],()=>{
    curtainChoice(root,'drape','客厅竖帘');
    note(root,'暗轨紧靠封窗，两幅竖帘向左右收。帘底离地约 17 mm，清扫时收帘并让扫拖机避开布边。');
    knob(root,'header','模拟梁底净高',2250,2470,10,x=>x+' mm');
    note(root,'默认按 2470 mm 试排，可模拟现场梁底更低时的遮挡。保留墙垛与梁体，真实标高待测。')
   }]
  ];
  order.sort((a,b)=>Number(b[1]===state.room)-Number(a[1]===state.room)||Number(b[0].includes(state.room))-Number(a[0].includes(state.room)));
  if(deviceDock){
   const group=order.find(item=>item[1]===deviceDock.id);
   dockHeading(deviceDock);
   group[3]();return
  }
  for(let [group,id,title,build]of order){
   const heading=controlHeading(root,title,id);
   if(['pano','live'].includes(state.mode)){
    const button=btn(title+' · 边看边调',null,'边看边调','adjust-button',()=>enterDock(group,id,title));
    button.dataset.dock=String(id);heading.append(button)
   }
   build()
  }
  resetChoices(root)
 }else fillChecks(root)
}
function styleSegment(root){
 const set=segment(root,'材质与配色',Object.entries(finish),state.style,v=>{setStyle(v);if(tab)populate(true)});
 for(let [i,b]of [...set.children].entries())b.prepend(el('i','swatch '+Object.keys(finish)[i]))
}
function fillStyles(root){
 finishLink(root);
 const list=el('div','finish-list');root.append(list);
 const story={K:'意式黑白咖。浅灰咖大柜门，深石墨厨房，胡桃木只在挂衣区、杯格、桌面和床头窄边等处点缀。',W:'浅木配暖白。浅木桌面搭配雾灰金属和灰绿织物，整排柜门用砂白。',C:'米白配浅砂。奶白柜门连着暖砂软包，床头收浅橡木窄边，陶色点缀留给画芯。'};
 for(let [v,t]of Object.entries(finish)){
  let b=btn(t,null,'','mat-choice',()=>{setStyle(v);closePanel()});
  const sample=new Image();sample.alt='';sample.src=asset(DB.compareColor[v]||entryProof?.images[v+'-face']);
  const text=el('span'),heading=el('b','',t);heading.prepend(el('i','swatch '+v));
  if(v===state.style)heading.insertAdjacentHTML('beforeend',icon('tick',17));
  text.append(heading,el('small','',story[v]));b.append(sample,text);
  list.append(select(b,v===state.style));
 }
 note(root,'同一机位 · 正午 · 43 餐厨与入户。配色切换时保留墙、门窗、家具和开合状态。');
 row(root,'看餐厨与入户','cursor',()=>goRoom(43,true));
 row(root,'看厨房吊柜','cursor',()=>goRoom(17,true))
}

// Jump from the issue directly to its controls, keeping the user's chosen design and hour intact.
function inspectPart(issue,id,room,title){
 const pick=partStops[id].findIndex(row=>row[0]===room);
 if(pick<0)return;
 const change=!['pano','live'].includes(state.mode);
 if(state.mode==='mep')leaveSystems();
 if(change)state.mode='pano';
 $('modes').classList.remove('retracted');
 stripOn=false;timelineOn=false;
 if(whichRef==='history'&&referenceKey&&historicInfo(referenceKey).room!==room)whichRef='auto';
 designTab='parts';dockMode({id,pick,title,issue});
 const here=state.room===room&&!moved&&!activeReserve;
 setPartStop(pick);
 syncLayout();if(change&&here)refresh();
 $('allParts').focus({preventScroll:true})
}
function fillChecks(root){
 dimensionLink(root);cornerLink(root);
 const issues=[
  ['主卧飘窗',32,'只留两侧竖帘，取消横向布帘、重复杆和多余支墩。飘窗垫上的帘底单独收短，窗边抱枕避开回折。'],
  ['客厅与阳台',45,'按装修图仅留电视侧 L 形墙端，开口 2730 mm。沙发侧齐平，取消装饰门套、布帘横幅和重复墙垛。原合同的灰段与现图约差 160 mm，不能据此认定可拆。'],
  ['客厅用灯与家具',8,'电视板上下内藏反射灯带，矮柜落地。沙发长 2,640 mm，座垫前缘至落地柜约 2,105 mm。薄框画只印一处小色块，裸墙做 60 mm 踢脚线。'],
  ['客餐厅吊顶',44,'封闭双眼皮边吊，阴线朝下。主灯沿 3,370 mm 净宽居中，画灯仅在挂画侧。长风口向餐厅，底面分开回风与检修。设备高度和排水待核。'],
  ['玄关、嵌入冰箱与餐边柜',43,'换鞋凳内嵌，其余 4,475 mm 柜段沿同一面收齐。茶台、冰箱、咖啡台和食品柜连成一排。点「入户与餐边柜」查看层板、电位和开合。'],
  ['转角厨电',10,'蒸烤箱沿灶墙向外移 540 mm，锅具抽屉换到转角侧。两扇门下翻全程横向相隔至少 28 mm。同时放平后，蒸烤箱门距餐岛约 587 mm。'],
  ['厨房吊柜',17,'灶墙柜深 330 mm，台面高 880 mm，柜底与平嵌烟机下沿高 1,620 mm，锅架到机底约 688 mm。备餐插座移到餐岛固定侧面。'],
  ['阳台两端',18,'洗烘叠放、家政盆、下方扫拖基站和抽拉晾架分开。另一端用移门工具柜避开窗帘。柜后玻璃按固定扇试排，开启与检修待查。洗烘机门优先选轴在家政盆侧的款式。窗侧试排至约 116° 会碰玻璃。'],
  ['扫拖基站',18,'按直径 348 mm、高 94 mm 的无凸顶机身试排。停靠导向脚内距 364 mm，两侧名义余量各 8 mm，上方约 64 mm。帘底仅约 17 mm，线路绕开帘布和落地家具。选定设备后按原厂基站留空，不把导向脚当作柜板。'],
  ['次卧床头',6,'床头靠图下，床尾朝阳台内窗。床头上方不挂灯具、不摆散件。柜底到床垫约 1035 mm，床脚 45 mm 窄缝设可拆封口，从左侧上下床。'],
  ['次卧窗扇与晾架',5,'折轴向室内偏 24 mm，合拢时中缝约 4 mm。按 0.25° 间隔检查 329 个位置，上下框没有相交。窗扇转到约 63° 时最靠近拉出的晾架，侧视间距约 112 mm。衣物会再占空间，常晾长衣可选推拉窗。'],
  ['主卫与主卧',22,'主卫门内设台盆。平开门开足后挡住两列抽屉，可试用侧移门。'],
  ['公卫淋浴门',13,'原斜角门向外开会挡住内置洗漱台，改为沿斜边向内折。台盆与马桶前保留通路。门扇合起后再淋浴，五金和应急解锁待定。'],
  ['公卫过道',20,'两道踢脚线之间净宽约 1,044 mm。门向内开至 90° 后，模型框边净距约 668 mm。洗漱台在门内，沿窗墙布置。实际尺寸需核对门套与五金。'],
  ['主卫淋浴入口',40,'浴缸右墙预留 600 × 344 × 96 mm 壁龛，两瓶洗护用品均收进墙面，入口净距约 648 mm。按隔墙预留试排，核对管线和防水。'],
  ['就餐与通道',9,'餐边台面到椅背距离随座椅变化，收拢时约 815 mm，全拉出时约 345 mm。需要多人端菜时，先收回空椅。'],
  ['湿区与隐私',3,'主卫日式坐泡缸采用圆角矩形缸口，内沿圆滑，外台面避让管井旁的 L 形墙端。两卫外窗通片磨砂，保留漫射采光。浴缸、水封、坡度、防水和门槛构造待核。']
 ];
 const demo={
  32:[1,32,'拉飘窗帘'],45:[45,45,'拉客厅帘'],44:[45,44,'试梁底高度'],
  43:[16,16,'试开冰箱'],10:[10,17,'看厨电开合'],18:[18,19,'试开工具柜'],6:[6,6,'移床头柜门'],
  5:[5,25,'看窗和晾架'],22:[22,22,'试开主卫门'],13:[13,13,'试折淋浴门'],20:[13,20,'试开公卫门'],
  40:[22,40,'试淋浴移门'],9:[9,43,'拉出餐椅']
 };
 note(root,'展开条目可看对应视点。试开时能直接拖动，配色、方案和时间随当前选择。尺寸为读图或模型试排值。');
 for(let [title,i,text]of issues){
  const d=details(root,title,text,i===state.room),cleaning=title==='扫拖基站';
  const action=demo[i];
  if(!action){row(d,'到 '+two(i)+' · '+nameOf(i),'cursor',()=>goRoom(i,true));continue}
  const r=el('div','miniRow review-steps');d.append(r);
  row(r,two(i)+' '+nameOf(i),'cursor',()=>goRoom(i,true));
  if(cleaning){row(r,'扫拖路线','map',()=>openPanel('courses'));continue}
  const [id,room,label]=action;
  const b=row(r,label,'settings',()=>inspectPart(String(i),id,room,title));
  b.setAttribute('aria-label',label+(['pano','live'].includes(state.mode)?'':' · 转到全景'));
  b.dataset.issue=String(i)
 }
 row(root,'试走扫拖路线','map',()=>openPanel('courses'),'11 处');
 row(root,'查看门窗与 CAD 叠图','map',()=>{openPanel('plan');planLayer=1;populate(false)});
 details(root,'清洁与检修','按收藏《懒人必学！赶紧码住！》梳理了封闭收纳、扫拖通道、调味品抽存、工具柜和电器检修。玻璃门仍需擦拭，可切到开放格。主卧帘底距坐垫约 16 mm，衣帽间只用百叶。外窗清洁、防护和避难功能应按交付条件复核。')
}
function fillPast(root){
 let side=leftReference(state);
 if(compare){
  rule(root,'同机位比对');
  segment(root,'左侧配色',Object.entries(finish),whichRef==='fixed'?savedLeft?.style:null,v=>{
   savedLeft={...state,style:v};whichRef='fixed';closePanel();resetCrop();refresh()
  });
  if(!nightHour(state))row(root,'同一时刻比开关灯','bulb',()=>{whichRef='lighting';closePanel();resetCrop();refresh()},clock(state.t));
  row(root,'对照白天与夜晚','moon',()=>{whichRef='daynight';closePanel();resetCrop();refresh()},'对照 '+clock(nightHour(state)?rememberDay:rememberEvening));
  let tag=savedLeft?photoText({...savedLeft,room:state.room}):photoText(baseline(state));
  row(root,'锁定当前配色、方案和时间','compare',()=>{savedLeft={...state};whichRef='fixed';closePanel();refresh();toast('已锁定对照图。调整配色、设计或日照即可比较')});
  if(savedLeft)row(root,'用已锁定的方案','tick',()=>{whichRef='fixed';closePanel();refresh()},tag);
  row(root,'用初始方案或另一配色','swap',()=>{whichRef='base';savedLeft=null;closePanel();refresh()});
  note(root,'锁定的方案随当前视点一起切换。默认左边为对照，右边为当前画面。手机竖屏可切换为上下排列。');
  rule(root,'核对画面');
  const id=printID(state);
  if(!proof&&(DB.lensPhotos?.[id]?.raw||DB.frames[id]))row(root,'对照透视原片','photo',()=>{whichRef='raw';closePanel();resetCrop();refresh()},'同一构图');
  segment(root,'与透视图核对',[['sphere','全景取景'],['world','三维模型']],whichRef,v=>{
   whichRef=v;closePanel();resetCrop();refresh()
  });
  note(root,available(state,'V')&&available(state,'P')?'按相同位置和镜头比较。两边可同步放大，查看柜门、墙角和窗框。':'当前组合没有独立的成对精渲图，实时取景使用同一份模型。');
  rule(root,'历史实景图');
  if(proof)segment(root,'当前方案取景',[['near','贴近原图'],['fixed','标准视角']],alignHistory?'near':'fixed',v=>{
   alignHistory=v==='near';resetCrop();if(side.key){closePanel();refresh()}else populate(true)
  });
  note(root,'历史图保留原构图。比对时右侧显示当前方案，双击可同步放大。')
 }else{
  row(root,'当前方案 · '+nameOf(state.room),'photo',()=>{pastKey='';closePanel();resetCrop();refresh()},'返回');
  note(root,'保留过往两批共 '+histories.length+' 张实景图。点选后在主页查看，开启比对可对照当前设计。')
 }
 segment(root,'历史图筛选',[['match','当前视点附近'],['first','原版'],['second','前版'],['all','全部']],historyFilter,v=>{historyFilter=v;populate(true)});
 let items=histories.filter(h=>historyFilter==='match'?h.room===state.room:historyFilter==='first'?h.kind==='原版':historyFilter==='second'?h.kind==='前版':true);
 if(!items.length){note(root,'这个视点没有对应历史图。选择全部可切到其他房间，也可锁定当前方案作同机位对照。');return}
 if(!compare)note(root,'历史图按场景匹配，视角和陈设会有差异。点选其他房间时也会切到对应视点。');
 let list=el('div','compareList');
 for(let h of items){
  const active=compare?h.key===side.key:h.key===pastKey;
  let b=select(btn(h.subtitle+' '+h.title,null,h.title,'pastItem',()=>showHistory(h.key,compare)),active);
  let img=new Image();img.alt='';img.loading='lazy';img.src=asset(DB.archiveThumbs[h.key]);b.prepend(img);
  b.lastElementChild.append(el('small','',h.subtitle));list.append(b)
 }
 root.append(list)
}
function fillSolar(root){
 const sol=sunOf(state);
 const slots=el('div','hourSlots');slots.setAttribute('role','group');slots.setAttribute('aria-label','选择时刻');
 root.append(slots);
 for(const t of daySteps){
  const text=clock(t),label=t===1020?'黄昏 · 可开关灯':t>=1080?'夜晚 · 固定开灯':'白天';
  const b=select(btn(text+' '+label,null,text,'',()=>{closePanel();showTime(true);setClock(t)}),state.t===t);
  b.dataset.minute=t;
  if(t>=1020)b.append(el('small','',t===1020?'黄昏':'开灯'));
  slots.append(b)
 }
 note(root,'08:00 至 17:00 可以开灯或关灯。18:00 和 20:00 固定开灯。');
 if(!nightHour(state)){
  row(root,lightOn(state)?'关灯看环境光':'开启室内照明',lightOn(state)?'unlit':'bulb',()=>{closePanel();showTime(true);toggleHouseLight()});
  const both=row(root,'同机位比对开灯与关灯','compare',()=>{
   pastKey='';compare=true;whichRef='lighting';timelineOn=!small();stripOn=false;resetCrop();setMode('photo')
  },clock(state.t));
  both.dataset.action='compareLight'
 }
 lightingLink(root);
 rule(root,'日照依据');
 note(root,'小鸡选房 · 杭州阅仕府 · 16 号楼 11 层 03 户');
 metric(root,[['大寒 · 北京时间',sol.clock],['小程序标注时长','4.6 小时'],['太阳方位角',sol.az.toFixed(1)+'°'],['太阳高度角',sol.alt.toFixed(1)+'°']]);
 row(root,'查看室内日光落点','sun',()=>openPanel('sunplan'),'08:00 – 16:00');
 const pic=el('div');
 let segs='',w=320/48;
 for(let i=0;i<48;i++){
  let x=14+i*w;segs+=srect(x,13,w+.16,18,'fill="#bfc9cb"')+srect(x,13,w+.16,18*(1-DB.sun[i].shade),'fill="#dca45e"')
 }
 let x=14+(Math.min(state.t,960)-480)/10*w;
 if(state.t>960)note(root,'小程序的立面动画到 16:00 为止。以下图表只覆盖白天，之后的光线与夜景均为推演。','aside-note warn');
 pic.innerHTML='<svg class="diagram" viewBox="0 0 348 56" role="img" aria-label="大寒日南向立面遮挡，黄色为未遮挡">'+segs+(state.t<=960?'<path d="M'+x+' 6v30" stroke="#242219" stroke-width="2"/>':'')+[8,10,12,14,16].map((v,i)=>stext(14+80*i,47,two(v),'font-size="12" fill="#62574c"')).join('')+'</svg>';root.append(pic);
 note(root,'黄段表示小程序中仍亮着的南向立面。从 13:10 左右起，阴影由西侧移入，13:50 左右覆盖该户立面。阴天按漫射光预览。');
 note(root,'4.6 小时来自户位详情。上图按动画每 10 分钟读一次明暗边界，两个口径分开保留，不能据此推算某个房间能晒多久。','aside-note warn');
 note(root,'设备指示灯和楼道照明独立。');
 note(root,'17 点太阳高度约 3.9°，西南侧保留暖色余晖。沿用 16 点的遮挡趋势，不额外加入室内直射光。晚间的邻楼亮窗为示意。');
 details(root,'模拟方法与误差',['采用杭州参考位置约 30.27°N、120.15°E，1 月 20 日，UTC+8。按 NOAA 的太阳位置近似公式计算。户型图上方按南侧，真北偏角待测。','外部遮挡依据小程序分时动画，室内按相同窗洞、家具和朝向计算。玻璃参数、周边楼距、天气与相机曝光未实测。亮度用于比较，不能当照度或日照鉴定。']);
 let d=details(root,'两侧窗外的现场参考','阳台、主卧朝绿带与远楼，厨房、双卫与衣帽间朝内院楼间。照片原为阴天，晴天光色和不同视点的透视按场景近似还原。');
 for(let [k,text]of [[DB.textures.South,'阳台与主卧方向'],[DB.court,'内院过道方向']]){
  let img=new Image();img.loading='lazy';img.src=asset(k);img.alt=text;d.append(img);note(d,text)
 }
}
function fillInfo(root){
 if(state.mode==='mep'){serviceInfo(root);return}
 let s=state;
 note(root,'视点 '+two(s.room)+' · '+nameOf(s.room)+' · '+viewSubject(s.room,false,s));
 const p=checkedView(s);
 if(lookingAside(s)&&p.away)note(root,'此刻镜头平移约 '+p.offMM+' mm，避让'+p.away+'。透视图、全景与 3D 共用这个位置。'+(s.room===31?'拉开竖帘后回到 31 号原位。':'门扇完全打开或合拢后恢复原位。'),'aside-note warn');
 const lens=dimensionCamera(s.room);
 if(body.dataset.method!=='past'&&s.mode!=='bird')metric(root,[['视点眼高',Math.round(lens.p.h*1000)+' mm'],[s.mode==='photo'?'原幅水平视角':'当前水平视角',lens.fov+'°']]);
 dimensionLink(root);
 const q=lastRender?.file||engine?.panKey;
 if(!lastRender&&s.mode==='photo'){note(root,'正在读取画面…');return}
 if(body.dataset.method==='print'){
  const im=lastRender.node,shot=lastRender.shot;
  const hash=DB.printSpecs.hashes[shot]||DB.lensPhotos[shot]?.hash?.slice(0,12);
  metric(root,[['成片编号',shot],['文件摘要',hash||'—']]);
  metric(root,[['显示文件',im.naturalWidth+' × '+im.naturalHeight],['构图',lastRender.label]]);
  row(root,'保存成片原图','save',()=>downloadResource(lastRender.file,describe(s)));
  row(root,'其他构图与开合','grid',()=>openPanel('prints'))
 }else if(body.dataset.method==='missing'){
  row(root,'查看可用成片','photo',()=>openPanel('prints'))
 }else if(body.dataset.method==='cycles'){
  const photo=s.mode==='photo'&&lastRender?.file;
  note(root,(photo?'透视相机独立出图。':'360° 全景相机独立出图。')+'两台相机共用同一份 Blender 模型和机位。'+(DB.offline&&(photo||DB.localAssets?.[q]!=='js')?'离线版使用压缩图片。':'这里保留 Cycles 渲染原图。'));
  if(photo){
   const im=lastRender.node;
   metric(root,[['显示文件',im.naturalWidth+' × '+im.naturalHeight],['镜头',lastRender.framing?.low?'俯看':lastRender.framing?'相近构图':'标准透视']]);
   row(root,'保存当前透视图','save',()=>downloadResource(photo,describe(s)+' 透视图'),DB.offline?'离线图':'原图');
  }
  if(activeView==='sphere'&&engine?.panTexture?.image){
   const im=engine.panTexture.image;
   metric(root,[['全景展开图',im.width+' × '+im.height]])
  }
  if(activeView==='sphere'&&q)row(root,'保存 360° 展开图','save',()=>downloadResource(q,describe(s)+' 全景'))
 }else if(body.dataset.method==='past')note(root,'这是之前保留的实景图，仅用于方案对照。历史图片保留原有构图和设计。');
 else note(root,'当前画面实时绘制。墙、门窗、柜体、软装和材质分区均从同一份 Blender 场景导出。直接光随太阳位置变化，间接光和部分反射为近似。');
 note(root,'模型版本 '+DB.mesh.blend.slice(0,12)+' · 共 '+rooms.length+' 个视点。全景可转头，透视图按对应视点取景。');
 if(!moved&&['pano','live','photo'].includes(s.mode)&&body.dataset.method!=='past'&&!activeReserve){
  row(root,'同机位核对全景与透视图','compare',()=>{
   whichRef='sphere';compare=true;pastKey='';draggingTime=false;stripOn=false;timelineOn=false;
   resetCrop();setMode('photo')
  },available(s,'P')&&available(s,'V')?'已配对':'实时')
 }
 row(root,'查看设计复核','settings',()=>{designTab='checks';openPanel('design')});
 row(root,'日光落点','sun',()=>openPanel('sunplan'));
 row(root,'日照数据说明','sun',()=>openPanel('solar'));
 row(root,'操作与画面工具','more',()=>openPanel('more'))
}
function fillMore(root){
 const m=state.mode;
 dimensionLink(root);entryLink(root);lightingLink(root);finishLink(root);cornerLink(root);
 if(m==='live')note(root,'拖动画面转身，按 W A S D 或拖动左下方向盘行走。固定镜头可能位于家具上方，开始行走时会移到附近可站立的位置。');
 if(m==='bird')note(root,'单指旋转，双指缩放和平移。鼠标右键拖动平移。点视点可进入房间。');
 if(['pano','live','bird'].includes(m))note(root,'轻点画面显示视点，5 秒后收起。点编号切换视点，点「全部视点」查看户型和完整列表。');
 if(m==='pano')note(root,'拖动环视，滚轮或双指缩放。切到 3D 漫游可自由行走。');
 if(m==='photo')note(root,'轻点单张成片可选「同位全景」。双击放大或还原，双指缩放，放大后拖动平移。开启比对时两侧联动。');
 if(m==='mep')note(root,'按系统分层，选中符号可查看设备、标高和走向。');
 if(m!=='mep'){
  row(root,body.dataset.method==='print'?'精渲成片':body.dataset.method==='missing'?'暂无成片':body.dataset.method==='past'?'历史原图':body.dataset.method==='cycles'?'模型精渲':'实时渲染','info',()=>openPanel('info'),'画面来源');
  if(m==='pano'||m==='live')row(root,'转向'+rooms[state.room-1][alternate?6:8],'swap',()=>{closePanel();turnAround()});
  if(m!=='photo')row(root,markers?'取消常显视点':'常显视点标记','marker',()=>{closePanel();toggleMarkers()});
  row(root,'日照与窗外参考','sun',()=>openPanel('solar'))
 }else{
  row(root,'柜体与面板详图','map',()=>openCabinet(svc.code),'8 张');
  row(root,'点位说明','info',()=>openPanel('info'))
 }
 row(root,'视角复位','center',()=>{closePanel();recenter()});
 row(root,document.fullscreenElement?'退出全屏':'全屏浏览','full',()=>{closePanel();fullscreen()});
 row(root,'隐藏界面','focus',()=>{closePanel();cleanToggle(true)});
 row(root,m==='mep'?'导出点位表':'保存当前画面','save',()=>{closePanel();saveView()});
 row(root,'恢复初始方案与视点','home',resetAll)
}
