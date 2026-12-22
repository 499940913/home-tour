// Fronts are orthographic Cycles views. Hit regions use model Y and Z in mm.
// The plan below is an independent *motion check*, not a substitute photograph.
const entryProof=DB.entryWall;
let entryPanel={zone:0,core:false,wood:false,mode:'elev',angle:8,tea:75,dining:0,opening:90,bins:470,zoom:false,service:''};
const entryTopics=[
 {name:'换鞋',subject:'挂衣、换鞋与回家充电',room:16,ids:['E04','E09','E11'],unit:'入户门',max:90,step:1,control:'angle',degree:true,
  text:'门边留 555 mm 宽的坐位，坐垫顶高 475 mm，背板上有三个挂钩和一处充电位。常穿的鞋直接推进凳底 170 mm 高的开口，鞋箱连坐垫向上掀。上柜的两扇移门在柜内错开。',hint:'先收起垂下的长衣再掀坐垫。上柜单扇可侧移 257 mm，适合收围巾、手套等窄件。'},
 {name:'茶台',subject:'随手抽、鞋盘与独立弱电仓',room:16,ids:['E00','E01','E03','E07'],unit:'茶具门',max:90,step:1,control:'tea',degree:true,
  text:'台面高 888 mm，和咖啡台对齐。浅玻柜放茶罐，单片门向上翻。上面的大门向冰箱侧折起。下面靠冰箱一列，上抽放钥匙，下两抽各带一个可取洗鞋盘。',hint:'鞋盘外框 441 × 305 mm。弱电仓的格栅面板向前脱扣后取下，设备与鞋抽分隔。原箱位置、出线与散热仍要现场核对。'},
 {name:'冰箱',subject:'齐平嵌入，插座留在可达处',room:16,ids:['E02','E07'],unit:'冷藏门',max:90,step:1,control:'opening',degree:true,
  text:'两块 18 mm 包板之间留 674 mm 净宽，冰箱面和柜门齐平。模型按双门各开 90° 试排，顶部有百叶和独立顶柜，电源从上柜检修。下面两只冷冻抽屉分别拉出。',hint:'抽屉拉出后到岛桌约 448 mm。这里要用能贴两侧板开门、在 90° 内取出抽屉的机型。按下面的尺寸表核对，不能按效果图直接订货。'},
 {name:'咖啡',subject:'咖啡台、餐具抽与双开门',room:41,ids:['E05','E06','E10'],unit:'餐椅后拉',max:470,step:5,control:'dining',
  text:'2,075 mm 的台面分成两组。咖啡机靠近插座，中间留备餐面。两扇茶色上翻门后放常用杯具，杯柜含门深 330 mm。台下两只浅抽分放餐具和耗材，四扇下门里是餐盘层板。',hint:'把椅子推回再拿抽屉里的餐具。图示按门扇与抽屉分别打开计算，余量未扣除站人的空间。'},
 {name:'食品',subject:'过道端收口与四只拉篮',room:43,ids:['E05','E10'],unit:'单篮拉出',max:470,step:5,control:'bins',
  text:'895 mm 宽的高柜沿同一条柜面线收至过道。下部两列两层，共四只独立拉篮。中层放日常干货和储物罐，高位放低频轻物。',hint:'先把对应门扇打开到 90°，再单独拉出一只篮。轨道离开铰链，按五金实物复核侧缝、轨长与承重。'}
];
function entryLink(root,point=''){
 if(!entryProof)return;
 let item=row(root,'入户与餐边柜','map',()=>openEntryWall(point),'五段立面与开合');
 item.dataset.action='openEntry';return item
}
function openEntryWall(point=''){
 if(!entryProof)return;
 let i=entryTopics.findIndex(p=>p.ids.includes(point));
 entryPanel.zone=i<0?([41,43,26,37,39].includes(state.room)?3:0):i;
 entryPanel.core=false;entryPanel.zoom=false;entryPanel.mode='elev';entryPanel.service=point;openPanel('entry')
}
function entryToMEP(k){
 if(DB.cabinetOnly)return cabinetCardPoint(k);
 closePanel();
 if(state.mode!=='mep')setMode('mep');
 selectNode(k,true);
}
function entryToPhoto(i,duo=false){
 if(DB.cabinetOnly)return cabinetCardScene(i);
 closePanel();stopMoving();stopPlay(false);
 if(state.mode==='mep')leaveSystems();
 state.mode='photo';compare=duo;pastKey='';inspectDoor=false;referenceKey='';
 if(duo){whichRef=nightHour(state)?'daynight':'lighting';timelineOn=!small();stripOn=false}
 if(typeof proof!=='undefined')proof=false;
 resetCrop();goRoom(i,true)
}
function entryZone(k,focus=false){
 entryPanel.zone=k;
 if(focus)entryPanel.mode='measure';
 populate(true)
}
function fillEntryWall(root){
 const p=entryPanel,doc=entryProof,fit=doc.check,item=entryTopics[p.zone],key=state.style+'-'+(p.core?'core':'face');
 const board=el('section','joinBoard'),info=el('section','joinCopy'),bar=el('div','joinTop');
 const title=el('div','joinHead');title.append(el('b','','5,030 mm'),el('span','','含换鞋位 · 齐面柜段 4,475 mm'));
 bar.append(title);
 segment(bar,'入户柜图纸',[['elev','立面'],['inside','看柜内'],['measure','试开合']],p.mode==='measure'?'measure':p.core?'inside':'elev',value=>{
  if(value==='measure')p.mode=value;else{p.mode='elev';p.core=value==='inside'}
  populate(true)
 });
 root.append(board,info);board.append(bar);
 const art=el('div','joinArt');
 if(p.mode==='measure'){
  const toolbar=el('div','joinTest'),report=el('p','joinResult'),label=el('label'),slider=el('input'),meter=el('output');
  slider.id='joinPull';label.htmlFor=slider.id;slider.type='range';slider.min='0';slider.max=item.max;slider.step=item.step;
  slider.value=p[item.control];slider.setAttribute('aria-label',item.unit);
  const change=()=>{
   const v=Number(slider.value);p[item.control]=v;
   meter.textContent=v+(item.degree?'°':' mm');
   slider.setAttribute('aria-valuetext',meter.textContent);
   const scene=entryDrawing(p.zone,v);
   art.innerHTML=scene.html;report.textContent=scene.result;
   report.classList.toggle('conflict',!!scene.clash)
  };
  slider.oninput=change;
  const tap=btn('切换两个端点','swap','','joinEnd',()=>{slider.value=Number(slider.value)>item.max/2?0:item.max;change()});
  label.textContent=item.unit;toolbar.append(label,slider,meter,tap);
  art.classList.add('joinMeasure');
  board.append(art);change();board.append(toolbar,report);
 }else{
  const im=el('img');im.alt=finish[state.style]+(p.core?' · 隐藏门板后的立面':' · 入户柜正立面');
  im.src=asset(doc.images[key]);
  const sheet=el('div','joinStrip');sheet.append(im);art.append(sheet);board.append(art);
  const axis=[...fit.modules].reverse(),[,,z]=doc.centre;
  for(let i=0;i<5;i++){
   const left=(doc.centre[1]+doc.width/2-axis[i])/doc.width;
   const w=(axis[i]-axis[i+1])/doc.width;
   const hit=btn(entryTopics[i].name+'柜，宽 '+(axis[i]-axis[i+1])+' 毫米',null,'','joinHit',()=>entryZone(i));
   hit.dataset.action='entry-hit-'+i;
   Object.assign(hit.style,{left:left*100+'%',width:w*100+'%',top:100*(z+doc.height/2-2552)/doc.height+'%',height:100*2552/doc.height+'%'});
   hit.append(el('span','',String(i+1)));select(hit,i===p.zone);sheet.append(hit)
  }
  if(p.zoom)entryFocus(sheet,art,axis,doc);
 }
 const nav=el('nav','joinNav');nav.setAttribute('aria-label','分段柜宽，单位毫米');
 const axes=[...fit.modules].reverse();
 for(let i=0;i<5;i++){
  const b=btn('选择'+entryTopics[i].name,null,entryTopics[i].name,'',()=>entryZone(i));
  b.dataset.action='entry-tab-'+i;
  b.append(el('small','',String(axes[i]-axes[i+1])));nav.append(select(b,p.zone===i))
 }
 board.append(nav);
 if(p.mode!=='measure'){
  const rail=el('div','joinFinish');
  segment(rail,'整屋配色',Object.entries(finish).map(([v,t])=>[v,t]),state.style,v=>{
    if(state.style===v)return;
    state.style=v;pastKey='';lastRender=null;refresh();populate(true)
  });
  const zoom=btn(p.zoom?'查看完整立面':'放大选中分段并标注电位',p.zoom?'focus':'search',p.zoom?'整面':'放大','joinSave',()=>{
   p.zoom=!p.zoom;root.scrollTop=0;populate(false);
  });
  select(zoom,p.zoom);zoom.dataset.action='wallZoom';
  rail.append(zoom,btn('保存当前立面','save','保存立面','joinSave',()=>downloadResource(doc.images[key],finish[state.style]+(p.core?' 柜内结构':' 正面立面'))));
  board.append(rail);
  if(!p.core&&doc.wood)entryGrain(board,doc,p);
  if(p.core||!p.wood)note(board,p.zoom?'拖动或滚动查看放大立面。圆点为柜内点位正投影，点编号可查定位。顶灯、侧墙开关及柜外点位见关联列表。':p.core?'为看清层板和五金，临时隐藏门板、抽面和冰箱外门，提亮柜内。柜体位置保持不动。':'从入户往过道读图，分段宽度单位为毫米。正投影取自模型正午开灯状态，点立面或下方名称看各段做法。')
 }else note(board,'开合图按模型毫米尺寸计算，突出所选部件。拖动只做局部试验，不会改变漫游里的门和座椅。');
 info.append(el('small','joinNo','0'+(p.zone+1)+' / 05　'+item.name+'　·　'+(axes[p.zone]-axes[p.zone+1])+' mm'),el('h3','joinHeading',item.subject),el('p','joinText',item.text));
 const read=entryHighlights(p.zone,fit),stats=el('dl','joinData');
 for(let [label,value] of read){stats.append(el('dt','',label),el('dd','',value))}
 info.append(stats,el('p','joinText joinHint',item.hint));
 const jump=el('div','joinActions');
 if(!DB.cabinetOnly||DB.images[state.style+item.room])row(jump,'看实景图','photo',()=>!DB.cabinetOnly&&typeof finishedLibrary!=='undefined'&&finishedLibrary?showStudio(item.room):entryToPhoto(item.room),two(item.room));
 row(jump,p.mode==='measure'?'回到立面':'试开合','settings',()=>{p.mode=p.mode==='measure'?'elev':'measure';root.scrollTop=0;populate(false)});
 info.append(jump);
 if(p.zone===2&&fit.cold)entryFitChecker(info,fit.cold);
 else if(fit.bins)entryBinPanel(info,p.zone,fit);
 rule(info,'关联点位');
 for(const id of item.ids){
  const target=byCode.get(id);
  const r=row(info,target.name,'cursor',()=>entryToMEP(id),id);
  r.dataset.action='entry-'+id
 }
 if(p.service&&!item.ids.includes(p.service)&&byCode.has(p.service))row(info,'返回 '+p.service,'map',()=>entryToMEP(p.service));
 note(info,'按模型试排，非下单尺寸。现场复核墙面、门套、五金和设备。')
}
// The rectangles use a 5 mm sampling grid. Values are computed at 2.5 mm.
// This is a read-only overlay over the elevation. It never enters a saved render.
function entryGrain(board,doc,p){
 const data=doc.wood,grain=data.values[state.style],sheet=board.querySelector('.joinStrip');
 const axis=data.bays,x=(doc.centre[1]+doc.width/2-axis[0])/doc.width,y=(doc.centre[2]+doc.height/2-2552)/doc.height;
 const badge=el('div','woodKey');
 const s=el('span','woodPct');
 const rate=value=>Number(value.toFixed(1)).toLocaleString('zh-CN')+'%';
 s.append(el('span','','整面木纹约 '+rate(grain.percent)),el('span','',entryTopics[p.zone].name+'段 '+rate(grain.zones[p.zone])));
 const toggle=btn('在立面上标出木纹位置',null,'标出木纹','woodToggle',()=>{
  p.wood=!p.wood;paint()
 });
 toggle.dataset.action='entryWood';badge.append(s,toggle);board.append(badge);
 const explain=el('p','woodRead','青色标出木纹。按五段柜墙正投影估算，计入冰箱、开口和透过玻璃能看见的内衬。各段按各自的宽度计算。');
 board.append(explain);
 function paint(){
  select(toggle,p.wood);
  toggle.querySelector('span').textContent=p.wood?'收起标记':'标出木纹';
  toggle.setAttribute('aria-label',p.wood?'收起立面木纹标记':'在立面上标出木纹位置');
  toggle.title=toggle.getAttribute('aria-label');
  sheet.querySelector('.woodOverlay')?.remove();explain.hidden=!p.wood;
  if(!p.wood)return;
  const mask=document.createElementNS('http://www.w3.org/2000/svg','svg');
  mask.classList.add('woodOverlay');mask.setAttribute('aria-hidden','true');
  mask.setAttribute('viewBox','0 0 '+data.nx+' '+data.ny);mask.setAttribute('preserveAspectRatio','none');
  Object.assign(mask.style,{left:x*100+'%',top:y*100+'%',width:(axis[0]-axis.at(-1))/doc.width*100+'%',height:2552/doc.height*100+'%'});
  const shape=document.createElementNS(mask.namespaceURI,'path');
  shape.setAttribute('d',grain.rects.map(([i,j,w,h])=>'M'+i+','+j+'h'+w+'v'+h+'h-'+w+'z').join(''));
  mask.append(shape);sheet.querySelector('img').after(mask)
 }
 paint()
}
function entryFocus(sheet,art,axis,doc){
 art.classList.add('joinLoupe');art.tabIndex=0;art.setAttribute('aria-label','可放大查看各段柜体和电位');
 const cx=doc.centre[1]+doc.width/2,top=doc.centre[2]+doc.height/2;
 const at=(cx-(axis[entryPanel.zone]+axis[entryPanel.zone+1])/2)/doc.width;
 // Only project the connection points in the cabinet envelope. Side wall and ceiling marks remain in the list.
 for(const id of ['E00','E01','E02','E03','E04','E05','E06','E07','E10']){
  const q=byCode.get(id);if(!q||q.x>900||q.y>axis[0]||q.y<axis[5]||q.h>2552)continue;
  const dot=btn(q.id+' '+q.name+'，离地 '+q.h+' mm',null,id,'joinPin',()=>entryToMEP(id));
  dot.style.left=(cx-q.y)*100/doc.width+'%';dot.style.top=(top-q.h)*100/doc.height+'%';
  dot.dataset.point=id;
  if(id==='E00')dot.classList.add('pinLeft');
  dot.title=q.name+' · '+q.h+' mm';
  sheet.append(dot)
 }
 const focus=()=>{
  if(!art.isConnected)return;
  art.scrollLeft=Math.round(sheet.offsetWidth*at-art.clientWidth/2);
  art.scrollTop=Math.round((sheet.offsetHeight-art.clientHeight)*(entryPanel.zone===1?.63:.54));
 };
 requestAnimationFrame(focus);
 let pan=null;
 art.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('.joinPin'))return;
  pan=[e.clientX,e.clientY,art.scrollLeft,art.scrollTop,false];
 });
 art.addEventListener('pointermove',e=>{
  if(!pan||!(e.buttons&1))return;
  const dx=e.clientX-pan[0],dy=e.clientY-pan[1];
  if(!pan[4]&&Math.hypot(dx,dy)>4){art.setPointerCapture(e.pointerId);pan[4]=true;art.classList.add('dragging')}
  if(pan[4]){art.scrollLeft=pan[2]-dx;art.scrollTop=pan[3]-dy}
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])art.addEventListener(type,()=>{art.classList.remove('dragging');pan=null});
}
function entryHighlights(i,f){
 const q=v=>v+' mm',d=f.entry,g=f.gaps;
 return [
  [['坐垫进深',q(f.seat[3]-f.seat[0])],['掀盖与入户门最近',q(d.box[0])],['顶柜移门与入户门最近',q(d.bypass[0])]],
  [['台面至杯柜',q(f.diagrams.teaGlass[2]-f.tea[5])],['上翻门与入户门最近',q(d.tea[0])],['弱电面板脱扣行程',q(31)]],
  [['岛桌前净距',q(f.fr.shut)],['双门全开后',q(f.fr.opened)],['冷冻抽屉拉出后',q(f.fr.drawers[0])]],
  [['台面到收椅',q(g[0])],['台面到拉出的椅背',q(g[1])],['抽屉全开到收椅',q(f.dining.cutlery1[0])]],
  [['拉篮宽度',q(f.basket[0][1])],['篮体深度',q(500)],['篮与开启门板最小侧缝',q(Math.min(...f.basket.map(k=>k[0])))]]
 ][i]
}

// Scaled horizontal sections face the cabinets, with entrance at the left.
// The tea side detail is the XZ profile, viewed from the front-door side.
function entryDrawing(section,v){
 const f=entryProof.check,d=f.diagrams;
 const ink='#362d27',taupe='#d9c9b5',brass='#9d5b30',green='#2e615a',red='#b23d29',gray='#837564';
 let paths='',captions='',result='',clash=false;
 const a=section===1,mid=[9590,0,8370,6995,5520][section];
 const u=[.195,.153,.181,.157,.233][section];
 function xy(x,y){
  return a?[154+(x-140)*u,303-(y-750)*u]:[330+(mid-y)*u,19+(x-184)*u]
 }
 const at=(x,y)=>xy(x,y).map(q=>q.toFixed(1)).join(',');
 function motion(pts,pivot,angle=0){
  let [x,y]=pivot,c=Math.cos(angle*rad),s=Math.sin(angle*rad);
  return pts.map(([i,j])=>[x+(i-x)*c-(j-y)*s,y+(i-x)*s+(j-y)*c])
 }
 function poly(p,color=taupe,edge=ink,rest=''){
  paths+='<polygon points="'+p.map(t=>at(...t)).join(' ')+'" fill="'+color+'" stroke="'+edge+'" stroke-width="1.2" '+rest+'/>'
 }
 function rect(x,y,X,Y,color,edge,rest){poly([[x,y],[X,y],[X,Y],[x,Y]],color,edge,rest)}
 function box(b,color,edge,dx=0){rect(b[0]+dx,b[1],b[3]+dx,b[4],color,edge)}
 function line(pts,color=gray,width=1,dash=''){
  paths+='<polyline points="'+pts.map(t=>at(...t)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>'
 }
 function label(x,y,text,color=ink,anchor='middle',size=15){
  captions+='<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" font-weight="580" stroke="#f9f6ef" stroke-width="4.4" paint-order="stroke" stroke-linejoin="round" text-anchor="'+anchor+'">'+esc(text)+'</text>'
 }
 function tag(x,y,t,color=ink){let q=xy(x,y);label(q[0],q[1]+5,t,color)}
 function rotateBox(b,pivot,degrees,color,edge){
  const [x,y,,X,Y]=b;
  poly(motion([[x,y],[X,y],[X,Y],[x,Y]],pivot,degrees),color,edge)
 }
 function guide(pt,pivot,angle){
  line(Array.from({length:49},(_,j)=>motion([pt],pivot,angle*j/48)[0]),'#b89c80',1.25,'4 4')
 }
 const ghost='stroke-dasharray="4 4"';
 const fmt=n=>String(Math.round(n*10)/10);
 function status(n){return n<=0?'相碰':'余 '+fmt(n)+' mm'}
 switch(section){
 case 0:{
  // Plan at the bench. The added latch is diagrammatic at its actual height,
  // excluded from the 3D gap computation at the seat.
  const [x,y,angle]=d.hinge,pivot=[x,y];
  rect(240,8745,892,9540,taupe,gray);box(d.openbox,'#ebe4d7',gray);box(d.bench,'#c9ae91',gray);
  rect(240,10095,690,10211,taupe,gray);
  line([[240,10650],[240,8210]],ink,4);
  guide([d.door[0],d.door[1]],pivot,angle);
  rect(d.door[0],d.door[1],d.door[3],d.door[4],'none',gray,ghost);
  poly(motion(d.outline,pivot,v),green,green);
  tag(467,9815,'换鞋凳');tag(517,9130,'茶台');label(74,170,'入户门',green);label(74,191,v+'°',green);
  label(540,263,'坐凳掀盖后',gray);
  label(540,288,fmt(f.entryGap[v])+' mm',green,'middle',19);
  result='入户门全程试开。凳盖打开至 72° 范围内，门扇与凳盖最近 '+f.entry.box[0]+' mm。图中数值随门角变化。';break}
 case 1:{
  // Correct profile and pivot for upward rotation in model XZ.
  const b=d.teaGlass,[x,,z,X,,Z]=b,axis=[X,Z];
  const side=(b,col,edge)=>rect(b[0],b[2],b[3],b[5],col,edge);
  side(d.tee,ink,ink);side(d.teaBack,taupe,gray);
  rect(247,1940,892,2517,taupe,gray);rect(242,1600,551,1940,'#f4ead9',gray);
  rect(244,1600,551,1618,gray,gray);rect(244,1922,551,1940,gray,gray);
  rect(265,1940,871,2517,'#e8decd',gray);
  line([[240,778],[240,2562]],ink,4);guide([X,z],axis,90);
  rect(x,z,X,Z,'none',gray,ghost);poly(motion([[x,z],[X,z],[X,Z],[x,Z]],axis,v),green,green);
  line([[892,870],[892,2562]],brass,1.1,'4 3');
  label(220,80,'折叠上门');label(193,151,'茶罐',ink,'middle',13);label(222,256,'台面 888',ink);
  label(465,119,'杯柜含门深 330 mm',ink);
  label(465,152,'玻门上翻 '+v+'°',green);label(465,200,'操作净高 712 mm',brass);
  const end=motion([[X,z]],axis,v)[0];
  result='侧视剖面。门底当前离地约 '+Math.round(end[1])+' mm。全开时比台面前沿多伸出 '+(f.entry.tea[2]-f.tea[3])+' mm。';break}
 case 2:{
  rect(240,7850,840,8910,'#e8decd',gray);
  rect(240,8053,852,8727,'#e5eae7',gray);
  for(const {boxes,axis:[ax,ay,sign]}of Object.values(d.fridge)){
   guide([ax,ay-sign*327],[ax,ay],sign*90);
   for(const b of boxes)rotateBox(b,[ax,ay],sign*v,green,green)
  }
  rect(1750,7958,1850,8560,taupe,gray);
  tag(514,8390,'冷藏室');tag(1764,8260,'岛桌');
  const left=1750-f.fr.time[v];
  line([[left,8830],[1750,8830]],brass,1.5);
  for(let i of [left,1750])line([[i,8812],[i,8848]],brass,1.8);
  tag((left+1750)/2,9092,fmt(f.fr.time[v])+' mm',brass);
  label(542,162,'门开 '+v+'°',green);label(542,189,'到岛桌边线',ink);
  result='冷藏门开启后，到对面桌边延长线'+status(f.fr.time[v])+'。外轮廓计入门内收纳与面板。';break}
 case 3:{
  const index=v/5,drawer=f.trials.cutlery1[index],door=Math.min(...[1,2,3,4].map(i=>f.trials['base'+i][index]));
  clash=drawer===0||door===0;
  box(d.coffee,'#e5d6c3',gray);
  for(let i of [0,1]){
   const b=d.cutlery[i];
   rect(b[0],b[1],b[3]+400,b[4],drawer===0?'#f5d7cd':'#eaefe4',drawer===0?red:green,ghost)
  }
  for(const [i,b] of d.lower.entries()){
   const high=i%2,pivot=[b[3],high?b[4]:b[1]],angle=high?90:-90;
   guide([b[3],high?b[1]:b[4]],pivot,angle);
   const color=f.trials['base'+(i+1)][index]===0?red:brass;
   rotateBox(b,pivot,angle,color,color)
  }
  rect(1750,6310,1971,7960,'#ece7de',gray);
  for(const b of d.cushions)box(b,'#fbfaf6',gray,-v);
  for(const b of d.backs)box(b,clash?'#ebc3b8':'#a6beb2',clash?red:green,-v);
  tag(540,7000,'咖啡台　2,075 mm');label(80,193,'抽屉 400',drawer===0?red:green);label(566,193,'柜门 90°',door===0?red:brass);
  label(554,281,'通道 '+(f.gaps[0]-v)+' mm',ink);
  result='抽屉拉到底'+(drawer>0?'后'+status(drawer):'会碰椅背')+'，柜门'+(door>0?'开合时'+status(door):'也会碰椅背')+'。'+(clash?'请先推回餐椅。':'两种开合分别校核。');break}
 case 4:{
  rect(244,5065,870,5960,taupe,gray);
  for(const [i,b] of d.cupboard.entries()){
   const pivot=[b[3],i?b[4]:b[1]];
   guide([b[3],i?b[1]:b[4]],pivot,i?90:-90);
   rotateBox(b,pivot,i?90:-90,brass,brass)
  }
  line([[244,5513],[871,5513]],gray,2);
  box(d.trays[1],'#f3ede3',gray);box(d.trays[0],'#c2d4ca',green,v);
  tag(535,5732,'收起');tag(539+v,5293,'拉篮',green);
  label(119,190,'柜门 90°',brass);label(536,193,'拉出 '+v+' mm',green);
  result='两扇门开启后，靠过道一侧拉篮与门板侧缝 '+f.basket[0][0]+' mm，另一侧为 '+f.basket[1][0]+' mm。';break}
 }
 label(18,29,a?'侧剖面':'俯视图',gray,'start',13);
 return {html:'<svg role="img" aria-label="'+esc(result)+'" viewBox="0 0 660 338" xmlns="http://www.w3.org/2000/svg">'+paths+captions+'</svg>',result,clash}
}

// Compare an actual specification sheet with the reserved cavity.
// Front projection is measured from the cabinet plane, not the refrigerator display.
const entryIceFields=[['w','最大宽',1,2000],['depth','含门深',1,2000],['h','装后总高',1,3000],['l','左侧预留',0,1000],['r','右侧预留',0,1000],['back','背部预留',0,1000],['top','顶部预留',0,1000],['angle','需开角度 °',1,180],['sweep','开启前伸',1,2000]];
let entryFitState={open:false,values:{},example:false,sampleKeys:[]};
function entryFitResult(d,v){
 const ok=(...a)=>a.every(k=>Number.isFinite(v[k]));let out=[];
 const rank=(msg,hint='read')=>out.push({msg,hint});
 const mm=n=>(Math.round(Math.abs(n)*100)/100)+' mm';
 if(ok('w')){
  const gap=d.clear-v.w-(v.l??0)-(v.r??0);
  if(gap<0)rank('宽度至少差 '+mm(gap)+'，侧板位置要复核。','risk');
  else if(!ok('l','r'))rank('左右合计还有 '+mm(gap)+'。补齐两侧要求再核。');
  else rank('扣除两侧要求，宽度多出 '+mm(gap)+'。','fit')
 }
 if(ok('depth')){
  const gap=d.flush-v.depth-(v.back??0);
  if(gap<0)rank('门面至少突出 '+mm(gap)+'，无法与整排齐平。','risk');
  else if(!ok('back'))rank('机背最多能留 '+mm(gap)+'。请查背部要求。');
  else rank('门面齐平时，机背可留 '+mm(d.flush-v.depth)+'，比所需多 '+mm(gap)+'。','fit')
 }
 if(ok('h')){
  const closed=d.grill-v.h,vent=d.cap-v.h-(v.top??0);
  if(closed<=0)rank('机顶到达或超过百叶下缘，不能沿用当前收口。','risk');
  else rank('机顶至百叶下缘 '+mm(closed)+'。');
  if(vent<0)rank('顶柜底板至少低了 '+mm(vent)+'。','risk');
  else if(ok('top'))rank('扣除机顶要求，至顶柜底板还余 '+mm(vent)+'。另核百叶和风路。')
 }
 if(ok('angle')){
  if(v.angle>90)rank('要求开到 '+v.angle+'°，超出模型 90° 范围。先核侧板、回转和抽屉拆出。','risk');
  else rank('在 90° 范围内，仍要按实际铰轴核对开门是否刮侧板。')
 }
 if(ok('sweep')){
  const g=d.front+d.edge-v.sweep;
  if(g<=0)rank('按门面齐平计算，开启时碰到岛桌边线。','risk');
  else rank('按门面齐平计算，开到最远时与岛桌相隔 '+mm(g)+'。未扣站位。')
 }
 return out
}
function entryFitChecker(root,d){
 const data=entryFitState,wrap=el('details','cabSize');
 wrap.open=data.open;wrap.ontoggle=()=>{if(wrap.isConnected)data.open=wrap.open};
 const top=el('summary','','拿冰箱规格试尺寸');
 top.dataset.action='iceSpec';wrap.append(top);root.append(wrap);
 const sub=el('div','cabInset');wrap.append(sub);
 const legend=el('p','','包板净宽 '+d.clear+' mm，后墙到齐柜线 '+d.flush+' mm。百叶收口下缘高 '+d.grill+' mm，顶柜底高 '+d.cap+' mm。');sub.append(legend);
 const diag=el('div','cabEnvelope');
 const entries=el('div','cabInputs'),feedback=el('div','cabResult');
 feedback.setAttribute('aria-live','polite');
 sub.append(diag,el('p','','按厂家安装图填毫米数。未注明的先留空，只有明确允许贴合才填 0。这里仅试尺寸，不改动模型。'),entries);
 const fields=entryIceFields;
 const nodes={};
 const buttons=el('div','cabButtons');
 function reset(v={},example=false){
  data.values={...v};data.example=example;data.sampleKeys=example?Object.keys(v):[];
  for(const [k]of fields)nodes[k].value=v[k]??'';
  sync()
 }
 for(const [k,n,lo,hi]of fields){
  const group=el('label','',n),field=el('input','cabIn');
  field.type='number';field.inputMode='decimal';field.min=lo;field.max=hi;field.step='.1';
  field.placeholder='待核';field.value=data.values[k]??'';field.dataset.key=k;field.setAttribute('aria-label',n+(k==='angle'?'':'，毫米'));
  group.append(field);entries.append(group);nodes[k]=field;
  field.oninput=()=>{data.sampleKeys=data.sampleKeys.filter(n=>n!==k);data.example=data.sampleKeys.length===3;sync()}
 }
 const example=btn('填入容声 BCD-325WD18MP 外形尺寸',null,'试一组商品尺寸','',()=>reset({w:625,depth:655,h:1855},true));
 buttons.append(example,btn('清空冰箱外形和安装参数',null,'清空','',()=>reset()));
 sub.append(buttons,feedback);
 const source=el('p','cabSource');
 source.append('示例只填机身外形，未确认安装要求。');
 const link=el('a','','容声 BCD-325WD18MP 参数');
 link.href='https://mall.hisense.com/items/6067';link.rel='noreferrer noopener';link.target='_blank';source.append(link,'（联网查看）');
 sub.append(source,el('p','','开启前伸量从柜面量至打开的门或抽屉最远点。还需核门把手、插头、进出风和能否取出最内层抽屉。'));
 function sync(){
  let v={},invalid=[];
  for(const [k,n]of fields){
   const f=nodes[k];data.values[k]=f.value;
   const bad=!f.validity.valid;
   if(bad)invalid.push(n);else if(f.value!=='')v[k]=f.valueAsNumber;
   f.setAttribute('aria-invalid',String(bad))
  }
  data.invalid=invalid.slice();select(example,data.example);
  for(const [k]of fields){
   const f=nodes[k],from=data.sampleKeys.includes(k);
   f.dataset.seed=String(from);f.title=from?'来自商品示例':f.value?'本次填写':'待核'
  }
  const result=entryFitResult(d,v);
  feedback.replaceChildren();
  if(data.sampleKeys.length&&!data.example)feedback.append(el('small','','还在套用商品示例的项目有'+fields.filter(([k])=>data.sampleKeys.includes(k)).map(([,t])=>t).join('、')+'。'));
  if(invalid.length)feedback.append(el('p','risk','请检查数字范围与小数位（最多一位）　'+invalid.join('、')));
  for(const line of result)feedback.append(el('p',line.hint,line.msg));
  if(!invalid.length&&!result.length)feedback.append(el('p','read','先填机身宽、深和装好底脚后的总高。'));
  feedback.append(el('small','','尺寸比较只筛查明显冲突，散热和使用条件以选定型号的安装图为准。'));
  // Two horizontal bars in one scale. A blank field never becomes an assumed clearance.
  diag.replaceChildren();
  for(const [n,key,limit,extra]of [['宽','w',d.clear,(v.l??0)+(v.r??0)],['深','depth',d.flush,(v.back??0)]]){
   const filled=Number.isFinite(v[key]),need=filled?v[key]+extra:0,scale=Math.max(need,limit)*1.06;
   const bar=el('div','cabLine'),track=el('i'),shade=el('b'),body=el('i'),mark=el('u');
   bar.append(el('span','',n),track,el('small','',(filled?Math.round(need*10)/10:'—')+' / '+limit));track.append(shade,body,mark);
   mark.style.left=100*limit/scale+'%';body.style.width=100*(v[key]??0)/scale+'%';
   shade.style.width=100*need/scale+'%';bar.classList.toggle('over',need>limit);diag.append(bar)
  }
  diag.append(el('small','','已填数值合计 / 柜内可用　·　mm'))
 }
 sync();entryTrialSave(sub)
}

// Cabinet trials use model interior faces. The object is a bounding box. A
// clearance is charged on the outside and once between each pair of objects.
const entryBins={};
function entryPacking(net,input,shoe=false,appliance=false){
 const [x,y,h]=net,[w,d,a,spacing,head]=input;
 if(!input.every(Number.isFinite)||input.length!==5||Math.min(w,d,a)<=0||spacing<0||head<0)return null;
 const cols=Math.min(appliance?1:Infinity,Math.max(0,Math.floor((x-spacing)/(w+spacing)+1e-9)));
 const rows=Math.min(shoe||appliance?1:Infinity,Math.max(0,Math.floor((y-spacing)/(d+spacing)+1e-9)));
 const deficits=[(shoe?w*2:w)+(shoe?3:2)*spacing-x,d+2*spacing-y,a+head-h].map(v=>Math.max(0,Math.round(v*10)/10));
 const count=deficits.some(Boolean)?0:rows*Math.floor(cols/(shoe?2:1));
 return {cols:count?(shoe?count*2:cols):0,rows:count?rows:0,count,deficits};
}
function entrySpaces(d,index){
 return [
  [['常穿鞋',d.foot],['掀盖箱',d.box]],
  [['下层鞋盘',d.liners[0]],['上层鞋盘',d.liners[1]]],
  null,
  [['咖啡机',d.counter],['餐具盒',d.divider[0]]],
  [['底层拉篮',d.baskets[0]],['上层拉篮',d.baskets[2]]]
 ][index];
}
function entryTrialForm(d,index,i){
 const zones=entrySpaces(d,index),shoe=index<2,coffee=index===3&&i===0,food=index===4;
  const [title,net]=zones[i],shape=shoe?d.slippers[0]:coffee?d.machine:food?[88,88,168]:[260,322,68];
  const preset=shape.concat(10,10),memKey=shoe?'shoe':food?'food':coffee?'coffee':'box';
  const data=entryBins[memKey]??={values:preset.slice(),example:true,edited:new Set()};
 return {title,net,preset,data,shoe,coffee,food,memKey}
}
function entryBinPanel(info,index,fit){
 const d=fit.bins,shoe=index<2;
 const zones=entrySpaces(d,index);
 const saved=entryBins[index]??={open:false,at:0};
 const box=el('details','cabSize cabTry'),body=el('div','cabInset'),tabs=el('div','cabButtons'),content=el('div');
 const label=['拿常穿鞋试摆','试摆鞋子与取出鞋盘','','试摆咖啡机和餐具盒','拿储物罐试摆'][index];
 const summary=el('summary','',label);summary.dataset.action='storageFit';
 box.open=saved.open;box.ontoggle=()=>{if(box.isConnected)saved.open=box.open};
 box.append(summary,body);body.append(tabs,content);info.append(box);
 const buttons=zones.map(([name],i)=>{
  const b=btn(name,null,name,'',()=>{saved.at=i;reset()});tabs.append(b);return b
 });
 function reset(){
  const i=saved.at,coffee=index===3&&i===0,food=index===4;
  buttons.forEach((b,j)=>select(b,j===i));content.replaceChildren();
  const {title,net,preset,data}=entryTrialForm(d,index,i);
  const caption=shoe?'单只鞋含鞋面、鞋底的最大外形。鞋尖朝里，左右成双，只排一层。':coffee?'不遮 E05 插座，深度从后挡水算起，高度到吊柜遮光唇。按单台机身试放。':food?'一只拉篮，罐盖计入总高。圆罐的宽、深都填最大外径。按直排单层计算。':'取两抽中较窄的净宽，高度算到抽帮。单层摆放，含盖测量。';
  const warn=coffee?'上方要留开盖加豆空间，背后要给电线和散热留位。以设备安装图为准。':food?'两列同宽。全拉出后，后部 '+d.covered+' mm 还在柜面以内，先取前排再把后排往前移。另核承重和握持空间。':index===0&&i?'底面按可洗垫的尺寸算。试算只核盖好后的净空，掀盖角度和拿取动作还需试样。':index===1?'盘宽按围边内侧算。净高取抽屉进出时经过的最矮处。收纳前先晾干。':shoe?'按凳下净口试摆。高帮鞋和靴子请实量鞋帮高度。':'量餐具盒时把把手也算进去，分隔盒不能盖住柜侧的五金。';
  const caption2=el('small','tryCaption'),fields=el('div','cabInputs'),response=el('div','cabResult'),drawing=el('div','tryDrawing');
  response.setAttribute('aria-live','polite');
  content.append(el('p','trySize',title+'可用　'+net.join(' × ')+' mm'),el('p','',caption),caption2,fields,drawing,response);
  const units=[shoe?'单鞋宽':'外宽',shoe?'鞋长':'外深',shoe?'鞋高':'总高','平面间隙','上方余量'];
  const inputs=units.map((name,j)=>{
   let l=el('label','',name),f=el('input','cabIn');l.append(f);fields.append(l);
   f.dataset.pos=j;f.type='number';f.inputMode='decimal';f.min=j<3?'10':'0';f.max=j<3?'2500':'500';f.step='.1';f.required=true;
   f.value=data.values[j];f.oninput=()=>{data.values[j]=f.value;data.example=false;data.edited.add(j);sync()};
   return f
  });
  const example=btn('恢复示例尺寸',null,'恢复示例','tryReset',()=>{
   data.values=preset.slice();data.example=true;data.edited.clear();inputs.forEach((f,j)=>f.value=preset[j]);sync()
  });
  fields.append(example);
  content.append(el('small','tryNote',(coffee?'平面四边各留相同间隙。':'平面四边和相邻物件间各扣一次间隙。')+'上方另留余量。默认 10 mm 仅用于演示，可改。'),el('p','',warn));
  function sync(){
   caption2.textContent=(data.example?(shoe?'模型中较大的一双拖鞋':coffee?'模型里的咖啡机':food?'示例储物罐':'示例餐具盒'):data.edited.size===5?'自填外尺寸':'自填 '+data.edited.size+' 项，其余沿用示例')+'　·　mm';
   inputs.forEach((f,j)=>{f.dataset.seed=String(!data.edited.has(j));f.title=data.edited.has(j)?'本次填写':'示例值'});
   const values=inputs.map(f=>{f.setAttribute('aria-invalid',String(!f.validity.valid));return f.validity.valid?f.valueAsNumber:NaN});
   data.valid=values.every(Number.isFinite);
   const check=entryPacking(net,values,shoe,coffee);drawing.replaceChildren();response.replaceChildren();
   if(!check){response.append(el('p','risk','填写五项尺寸。外形限 10–2,500 mm，余量限 0–500 mm，最多一位小数。'));return}
   const [w,deep,h,s,t]=values,[W,D,H]=net;
   let {count,cols,rows,deficits}=check;
   const issues=deficits.flatMap((a,k)=>a>0?[['宽','深','高'][k]+'差 '+a+' mm']:[]);
   const ok=!!count;
   const text=coffee?'单台机身在范围内':shoe?'同尺码一排可摆 '+count+' 双':'单层可摆 '+count+' 个 · '+cols+' 列 × '+rows+' 排';
   response.append(el('p',ok?'fit':'risk',ok?text:(shoe?'一双并排放不下':'放不下')+'，'+issues.join('，')));
   const usedCols=cols||(shoe?2:1),usedRows=rows||1,occupied=usedCols*w+(usedCols-1)*s,front=usedRows*deep+(usedRows-1)*s;
   if(ok){
    const rest=[W-occupied-2*s,D-front-2*s,H-h-t].map(a=>Math.round(a*10)/10);
    response.append(el('small','','扣除所填余量后，宽、深、高分别剩 '+rest.join('、')+' mm。仅核几何，不计承重。'))
   }
   // Common scale for the top and side views. Oversize samples overrun their outlines.
   const ow=Math.max(occupied+2*s,W),od=Math.max(front+2*s,D),oh=Math.max(h+t,H),factor=Math.min(304/(ow+od),136/Math.max(od,oh));
   const x=8+ow*factor/2,left=x-W*factor/2,right=32+ow*factor+od*factor/2,base=17+factor*Math.max(od,oh),center=17+factor*Math.max(od,oh)/2;
   const foot=(x,y,w,h,col,edge='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="1.2" fill="'+col+'" stroke="'+edge+'" stroke-width="1.35"/>';
   const color=ok?'#77948a':'#b45f42',edge='#584f43';
   let svg='<svg viewBox="0 0 344 '+(base+23)+'" role="img" aria-label="俯视与侧视试排，物品用外接矩形表示"><defs><pattern id="tryPattern" patternUnits="userSpaceOnUse" x="'+(x-occupied*factor/2)+'" y="'+(center-front*factor/2)+'" width="'+((w+s)*factor)+'" height="'+((deep+s)*factor)+'">'+foot(0,0,w*factor,deep*factor,color)+'</pattern></defs>';
   svg+=foot(left,center-D*factor/2,W*factor,D*factor,'#fdfbf7',edge);
   svg+=foot(x-occupied*factor/2,center-front*factor/2,occupied*factor,front*factor,'url(#tryPattern)');
   svg+=foot(right-D*factor/2,base-H*factor,D*factor,H*factor,'#fdfbf7',edge);
   for(let z=0;z<usedRows;z++)svg+=foot(right-front*factor/2+z*(deep+s)*factor,base-h*factor,deep*factor,h*factor,color);
   svg+='<g fill="#5c5145" font-size="14" text-anchor="middle"><text x="'+x+'" y="'+(base+18)+'">俯视</text><text x="'+right+'" y="'+(base+18)+'">侧视</text></g></svg>';
   drawing.innerHTML=svg
  }
  sync();
  if(index===1)entryLinerPath(content,fit.bins.test[i]);
 }
 reset();entryTrialSave(body)
}


function entryLinerPath(root,q){
 const outline=el('div','tryLiner'),label=el('label','', '空鞋盘怎么取'),r=el('input'),picture=el('div','tryDrawing'),step=el('output');
 r.type='range';r.min=0;r.max=320;r.value=0;r.id='trayLift';label.htmlFor=r.id;
 step.setAttribute('for',r.id);
 const marks=q.motion,labels=['抽屉拉至 '+q.drawer+' mm','先平抬约 '+marks[1][0]+' mm','外端上倾约 '+marks[2][1]+'°','往外带约 '+marks[3][2]+' mm','保持倾角，抬出空盘'];
 const next=btn('查看下一步取盘动作',null,'下一步','tryReset',()=>{r.value=Number(r.value)>=320?0:80*(1+Math.floor(Number(r.value)/80));show()});
 outline.append(label,el('p','','直接上提时，盘尾还压在上层抽面下 '+q.straightOverlap+' mm。拖动看侧剖，右边是抽屉外侧。'),picture,r,step,next,
  el('small','tryNote','按空盘外廓试算。盘与抽帮两侧各余 '+q.side+' mm，打样时要试拿、试洗，还要考虑包边和加工误差。'));
 root.append(outline);
 function show(){
  const a=Number(r.value)/80,j=Math.min(Math.floor(a),3),f=a-j;
  const [dz,ang,away]=marks[j].map((e,i)=>e+(marks[j+1][i]-e)*f);
  const [x,z]=q.origin,[,length,thick]=q.outside;
  const theta=ang*Math.PI/180,dx=thick*Math.sin(theta)+away;
  function part([x0,z0,x1,z1],color){return '<rect x="'+x0+'" y="'+z0+'" width="'+(x1-x0)+'" height="'+(z1-z0)+'" fill="'+color+'"/>'}
  const shade=q.fixed.map(b=>part(b,'#90826f')).join('')+q.frame.map(b=>part(b,'#60564a')).join('');
  const liner=part([0,0,length,thick],'#167160');
  picture.innerHTML='<svg viewBox="693 0 730 654" role="img" aria-label="空盘为绿色。取盘剖面可拖动"><g transform="translate(0 '+(z+544)+') scale(1 -1)">'+shade+
   '<g transform="translate('+(x+dx)+' '+(z+dz)+') rotate('+ang+')">'+liner+
   '<circle cx="'+length+'" cy="8" r="9" fill="#b88439"/></g></g></svg>';
  const index=Math.ceil(a);step.textContent=(index+1)+' / 5　'+labels[index];r.setAttribute('aria-valuetext',step.textContent);
  next.textContent=index===4&&f===1?'复位':'下一步'
 }
 r.oninput=show;show()
}


// A local, script-free record of the five trials. The same dimensions and
// packing rules are used here and in both viewers. No values are persisted.
function entryTrialSave(root){
 const box=el('div','trySheet');
 const trigger=btn('保存本次所有分区的试摆单','save','保存试摆单','',()=>{
  const html=entryTrialSheet(),src=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=src;a.download='入户柜试摆单 · '+finish[state.style]+'.html';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(src),30000)
 });
 trigger.dataset.action='trialSheet';
 box.append(trigger,el('small','','含五段柜体，示例和自填分开标注。打开保存的网页可打印 A4。'));
 root.append(box)
}
function entryTrialSheet(){
 const f=entryProof.check,b=f.bins,c=f.cold,ice=entryFitState;
 const names=['单只鞋','咖啡机','餐具盒','单个罐'],w=[...f.modules].reverse().slice(1).map((a,i)=>f.modules[5-i]-a);
 const date=new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'});
 const metrics=[],inputs=new Map();
 const size=a=>a.join(' × '),digits=v=>Math.round(v*10)/10;
 let authored=0,mixed=0;
 for(const zone of [0,1,3,4])for(const i of [0,1]){
  const {data,title,shoe,food,coffee,memKey:key,net}=entryTrialForm(b,zone,i);
  const vals=data.values.map(v=>v===''?NaN:Number(v)),[x,y,z,g,t]=vals;
  const bad=data.valid===false||vals.some((v,j)=>!Number.isFinite(v)||v<(j<3?10:0)||v>(j<3?2500:500));
  const result=bad?null:entryPacking(net,vals,shoe,coffee);
  if(!inputs.has(key)){
   const name=names[shoe?0:coffee?1:food?3:2];
   const partial=!data.example&&data.edited.size<5;
   if(partial)mixed++;else if(!data.example)authored++;
   const display=vals.map((a,j)=>String(a)+(partial&&!data.edited.has(j)?'*':''));
   inputs.set(key,`<div><b>${name}</b> <small>${data.example?'示例':partial?'部分自填':'自填'}</small><strong>${bad?'请检查输入':size(display.slice(0,3))}</strong><span>${bad?'未计算':'间隙 '+display[3]+'　上留 '+display[4]}</span></div>`)
  }
  let verdict='待核',res='输入不完整',status='wait';
  if(result){
   const {count,rows,cols,deficits}=result;
   if(count){
    verdict=shoe?count+' 双':coffee?'1 台':count+' 个';
    const left=[net[0]-cols*x-(cols+1)*g,net[1]-rows*y-(rows+1)*g,net[2]-z-t].map(digits);
    res='余 '+left.join(' / ');status='fit'
   }else{
    verdict='放不下';res=deficits.flatMap((d,j)=>d>0?['宽深高'[j]+'差 '+d]:[]).join('，');status='risk'
   }
  }
  metrics.push(`<tr><td>${title}${food?' · 单篮':''}</td><td>${size(net)}</td><td class="${status}">${verdict}</td><td>${res}</td></tr>`)
 }
 const v={},invalid=ice.invalid||[];
 const fields=entryIceFields.map(([key,label,low,high])=>{
  const n=Number(ice.values[key]),bad=invalid.includes(label);
  if(!bad&&ice.values[key]!==''&&n>=low&&n<=high)v[key]=n;
  return `<div><span>${label}</span><b>${v[key]??(bad?'需改':'待核')}${ice.sampleKeys.includes(key)&&!ice.example?'*':''}</b></div>`
 });
 const notes=entryFitResult(c,v).map(row=>`<li class="${row.hint}">${esc(row.msg)}</li>`);
 if(invalid.length)notes.unshift('<li class="risk">请核对数字范围和小数位。</li>');
 const origin=ice.example?'容声 BCD-325WD18MP 外形示例，预留另填':ice.sampleKeys.length?'带 * 为容声示例，其余另填':Object.keys(v).length?'自填规格':'待选机型';
 const missing=entryIceFields.length-Object.keys(v).length;
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>入户柜试摆单 · ${finish[state.style]}</title><style>
 @page{size:A4 portrait;margin:12mm}
 *{box-sizing:border-box}body{font:13px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#352d27;margin:0;background:#eeeae3;font-variant-numeric:tabular-nums}
 main{max-width:806px;padding:36px 42px;margin:2.5vh auto;background:white}
 header,footer,h2,aside,section,article{display:flex;align-items:center;justify-content:space-between}
 h1,h2,p{margin:0}h1{font-size:26px;letter-spacing:.08em;font-weight:640}h2{font-size:16px;margin-top:19px;gap:8px}h2 span{font-weight:400}
 small,span,p,footer{color:#675d53;font-size:12px}p{margin-top:5px}
 header small{text-align:right}aside{align-items:stretch;padding-top:14px}aside div{border:1px solid #a59480;border-left:none;text-align:center;padding:7px 0;background:#f4efe8}aside div:first-child{border-left:1px solid #a59480}
 aside b,strong{display:block;font-size:14px}section{padding:11px 0}section div{border-left:2px solid #a89681;padding-left:9px;width:25%}
 table{border-collapse:collapse;width:100%;font-size:13px}td,th{text-align:left;padding:4px 5px;border-bottom:1px solid #e3dcd2}thead{background:#f4efe8}th{font-size:12px;color:#554230}td:nth-child(3){font-weight:bold}
 article{margin:8px 0;display:grid;grid-template-columns:repeat(3,1fr);column-gap:16px}article div{display:flex;justify-content:space-between;border-bottom:1px solid #dfd6ca;padding:3px}
 ul{columns:2;column-gap:25px;margin:7px 0;padding-left:16px;font-size:12px}li{break-inside:avoid;margin:2px 0}
 section div{overflow-wrap:anywhere}.fit{color:#205246}.risk{color:#a14224}.wait{color:#785e32}
 footer{margin-top:16px;border-top:1px solid #988571;padding-top:7px;gap:20px}
 @media screen and (max-width:610px){main{margin:0;padding:20px 14px}header,h2,footer{display:block}h2 span,header small{display:block;text-align:left}section{display:grid;grid-template-columns:1fr 1fr;gap:9px}section div{width:auto}article{grid-template-columns:repeat(2,1fr)}ul{columns:1}table,th{font-size:11px}th,td{padding:5px 2px}td:nth-child(2){width:32%}aside b,aside span{font-size:11px}aside div{min-width:12.5%}}
 @media print{table,body{font-size:13.5px}small,span,p,footer,ul{font-size:12.5px}body,main{margin:0;background:white}main{padding:0;max-width:none}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}h1{font-size:23px}h2{margin-top:12px}section{padding:9px 0}article{margin:5px 0}ul{margin:5px 0}footer{margin-top:12px}}
 </style><main><header><h1>入户柜试摆单</h1><small>${date}　·　${finish[state.style]}<br>宽 × 深 × 高，尺寸单位 mm</small></header>
 <aside>${entryTopics.map((t,i)=>`<div style="flex:${w[i]}"><b>${t.name}</b><span>${w[i]}</span></div>`).join('')}</aside>
 <p>从入户到过道共 ${f.modules[5]-f.modules[0]}。换鞋位内嵌，茶台至食品柜的 ${f.modules[4]-f.modules[0]} 齐面。上图标的是分段宽度。</p>
 <h2>收纳与台面 <span>自填 ${authored} 组　·　${mixed?'部分自填 '+mixed+' 组　·　':''}示例 ${4-authored-mixed} 组</span></h2>
 <section>${Array.from(inputs.values()).join('')}</section>
 <table><thead><tr><th>位置</th><th>模型净空</th><th>单层</th><th>余量或缺口 · 宽 / 深 / 高</th></tr></thead><tbody>${metrics.join('')}</tbody></table>
 <p>${mixed?'部分自填时，* 表示沿用示例值。':''}物品按外接矩形直排，四周和每两个物品之间各扣一次间隙。鞋尖朝内，双鞋同排。咖啡机只试一台。余量已扣上方预留。示例只演示算法，未测承重。</p>
 <h2>冰箱与齐柜线 <span>${origin}　·　${missing?'待核 '+missing+' 项':'已填 9 项，待试装'}</span></h2>
 <p>包板间净宽 ${c.clear}，齐面深 ${c.flush}，百叶下缘高 ${c.grill}，顶柜底高 ${c.cap}。未填参数不按零处理。</p>
 <article>${fields.join('')}</article>
 ${notes.length?'<ul>'+notes.join('')+'</ul>':'<p>按厂家安装图补数。开门前伸量从齐柜面量到门或抽屉最远边，含把手。</p>'}
 <h2>现场试用 <span>记录人　　　　　　　　日期　　　　　　　</span></h2>
 <p>□ 挂衣后试坐、掀盖、取鞋盘，核弱电检修空间。　□ 冰箱开门取抽，核背部插头、铰轴、风路与散热。</p>
 <p>□ 咖啡机加水、加豆，试取餐具抽，留意餐椅位置。　□ 食品柜开门拉到底，试拿后 ${b.covered} mm 遮挡处的物品。</p>
 <footer><span>仅供复尺与选型，不作下单依据。尺寸更改后请另存。</span><span>模型 ${f.model.slice(0,10)}</span></footer></main></html>`;
}

