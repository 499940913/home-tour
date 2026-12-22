// Metric references stay in CAD coordinates. Reframing a lens never changes a span.
let measuringRoom=8,measureCode='',measureWide=false,measureDetail=false;
function openDimensionAt(room,code='',detail=false){
 measuringRoom=room;measureCode=code;measureWide=false;measureDetail=detail;openPanel('dimensions')
}
function openDimensions(){
 if(tab==='dimensions')return closePanel();
 openDimensionAt(state.room)
}
function dimensionLink(root){
 const item=row(root,'量尺寸','ruler',openDimensions,two(state.room)+' '+nameOf(state.room));
 item.dataset.action='dimensions'
}
function dimensionCamera(id){
 const now=id===state.room,photo=now&&state.mode==='photo',archive=photo&&!!pastKey&&!compare;
 const live=now&&['live','pano'].includes(state.mode);
 const lens=photo&&!archive&&lastRender?.framing;
 const p=live?livePose():lens?lens.view:stationPose(state,id);
 const aspect=live?sceneAspect():lens?lens.aspect:1.5;
 const fov=Math.round(horizontalAngle(p,aspect)*10)/10;
 const focal=18/Math.tan(fov*.5*rad);
 return {p,fov,photo,live,archive,focal,aspect}
}
function measureRows(id){
 return DB.dimensions.places[id].rows.filter(code=>{
  const cond=DB.dimensions.rows[code].when;
  return !cond||(cond.startsWith('!')?!state[cond.slice(1)]:!!state[cond])
 })
}
function measureCoord(id){
 const s=rooms[id-1];return [s[1],s[2],s[3]].map(n=>Math.round(1000*n))
}
function measureExport(){
 const table=[['编号','视点','基准 X mm','基准 Y mm','眼高 mm','基准朝向 °','基准俯仰 °','正片水平视角 °','等效焦距 mm','主卫','公卫','项目','模型 mm','类别','起点 X mm','起点 Y mm','终点 X mm','终点 Y mm','模型依据','备注']];
 for(let i=1;i<=rooms.length;i++)for(const k of measureRows(i)){
  const a=DB.dimensions.rows[k];
  table.push([two(i),nameOf(i),...measureCoord(i),rooms[i-1][4],rooms[i-1][5],rooms[i-1][9],DB.dimensions.places[i].focal,'内置','内置',a.label,a.mm,a.vertical?'离地':'平面投影',...a.line,a.src.join('、'),a.remark])
 }
 const csv=table.map(values=>values.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 saveData(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),'全屋视点尺寸 · 主卫内置 · 公卫内置.csv')
}
// Focus on the room, preserving the original plan orientation. Include the
// lens and both end points even when a station looks into a neighbouring room.
const measureBounds={
 L:[0,1330,3800,5170],B:[0,0,6620,1960],G:[3550,1250,6630,5020],
 R:[6370,0,9920,4510],M:[7870,3560,9920,7260],P:[3550,5700,5800,8220],
 K:[1590,7880,4220,10350],D:[0,5630,3830,8800],E:[0,4950,2750,10350],
 H:[3430,4550,8290,6230],T:[5590,5630,8350,8240]
};
function measureLayer(id,code,lens,wide,detail=false){
 const a=DB.dimensions.rows[code],[x,y,u,v]=a.line;
 const [l,t,r,b]=measureBounds[code[0]];
 const {p,fov}=lens,cx=Math.round(p.x*1000),cy=Math.round(p.z*1000);
 let left=wide?0:Math.min(l,x,u,cx),right=wide?9920:Math.max(r,x,u,cx);
 let top=wide?0:Math.min(t,y,v,cy),end=wide?10350:Math.max(b,y,v,cy);
 // Keep the original scale and orientation. A close-up follows the measured
 // segment, leaving room for the head and tail ticks even for short gaps.
 if(detail){
  const span=Math.max(250,Math.abs(v-y)*1.55,Math.abs(x-u)*1.14);
  left=(x+u)/2-span*.70;right=(x+u)/2+span*.70;
  top=(y+v)/2-span*.50;end=(y+v)/2+span*.50
 }
 const scale=Math.max((right-left)/310,(end-top)/220);
 const border=scale*14,box=[left-border,top-border,right-left+2*border,end-top+2*border];
 const orient=fov*rad/2,depth=50*scale,dr=Math.cos(orient)*depth,dx=Math.sin(orient)*depth;
 const blue='#176455',accent='#b4481c';
 const cam='<g transform="translate('+cx+' '+cy+') rotate('+p.yaw+')" fill="'+blue+'">'+
  '<path d="M0 0L'+(-dx)+' '+(-dr)+'A'+depth+' '+depth+' 0 0 1 '+dx+' '+(-dr)+'Z" opacity=".19"/>'+
  '<path d="M0 0L'+(-dx)+' '+(-dr)+'M0 0L'+dx+' '+(-dr)+'" stroke="'+blue+'" stroke-width="'+scale+'" opacity=".66"/>'+
  '<path d="M0 -11 7 6 0 4 -7 6Z" transform="scale('+scale+')" stroke="white" stroke-width="1.5" stroke-linejoin="round"/></g>';
 const spot=(x,y,d)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(d*scale)+'" stroke="white" stroke-width="'+(scale*1.2)+'" fill="'+accent+'"/>';
 const line='<path d="M'+x+' '+y+'L'+u+' '+v+'"';
 const angle=Math.atan2(v-y,u-x),cross=(x,y,s)=>'<path d="M0 -7V7" transform="translate('+x+' '+y+') rotate('+(angle/rad)+') scale('+scale+')" stroke="'+s+'" stroke-width="'+(s==='white'?4:2)+'"/>';
 let span='';
 if(a.vertical)span=spot(x,y,6)+'<circle cx="'+x+'" cy="'+y+'" r="'+2*scale+'" fill="white"/>';
 else for(const c of ['white',accent])span+=line+' stroke="'+c+'" stroke-width="'+((c==='white'?4.5:2.4)*scale)+'"/>'+cross(x,y,c)+cross(u,v,c);
 const horiz=Math.abs(x-u)>=Math.abs(y-v);
 const lx=clamp((x+u)/2+(horiz||a.vertical?0:((x>(left+right)/2?-1:1)*39*scale)),box[0]+scale*35,box[0]+box[2]-scale*35);
 const ly=clamp((y+v)/2+(horiz||a.vertical?((y>top+21*scale?-1:1)*19*scale):0),box[1]+11*scale,box[1]+box[3]-11*scale);
 // Name the two faces at high magnification when surrounding furniture
 // no longer fits inside the crop. Positive Y is down on the plan.
 const faces={
  L5:['边几','沙发'],L7:['座面前缘','靠背外缘'],L14:['窗侧','室内侧'],L16:['电视墙','墙垛端'],
  B2:['外窗','客厅侧'],B4:['机门侧','背板侧'],B5:['窗侧','水池侧'],B6:['台面前沿','后墙侧'],B7:['柜后','移门外面'],B9:['阳台侧','内窗侧'],B10:['外窗','台面边缘'],
  L20:['沙发靠背','墙面'],B13:['封窗玻璃','台面边缘'],G13:['墙面','床品'],
  G5:['墙面','床架'],G6:['桌边','床尾'],G8:['窗侧','桌边'],G12:['床头侧','墙面侧'],
  R4:['墙面','床尾'],R5:['飘窗','床架'],R6:['床架','主卫隔墙'],R9:['窗侧','室内侧'],
  R11:['床品','主卫隔墙'],R13:['墙面','床尾被面'],R14:['飘窗','床品'],
  K2:['餐岛','水槽台面'],K3:['餐岛','灶台前沿'],K4:['台面前沿','后墙'],K5:['吊柜门','后墙'],K6:['台面前沿','吊柜门'],K10:['台面前沿','侧窗'],
  D4:['台面前沿','椅背'],D5:['凳边','公卫墙'],E2:['冰箱前沿','餐岛'],E5:['靠墙侧','台面前沿'],E6:['靠墙侧','台面前沿'],E7:['茶台','餐岛'],E8:['茶台角','餐岛角'],E9:['靠墙侧','包板外沿'],
  D9:['餐桌端','灶台端'],E11:['餐边侧板','茶台侧板'],E12:['餐边侧','茶台侧'],E13:['过道端','餐边端'],E14:['茶台端','入户端'],
  T2:['左柜身','右柜身'],T3:['左门板','右门板'],T5:['桌边','窗侧'],H2:['次卧墙','公卫墙'],H3:['次卧侧','公卫墙'],H4:['次卧侧','公卫侧'],
  M7:['墙面侧','台板边缘'],P7:['台板边缘','墙面侧'],P8:['前盆壁','后盆壁']
 }[code];
 if(detail&&faces){
  for(const [i,name]of faces.entries()){
   const ax=(i?u:x)-(horiz?0:50*scale),ay=(i?v:y)+(horiz?28*scale:0);
   span+='<g transform="translate('+ax+' '+ay+') scale('+scale+')">'+srect(-31,-10,62,20,'rx="4" fill="white" fill-opacity=".93"')+stext(0,0,name,'font-size="12" font-weight="600" fill="#433c34"')+'</g>'
  }
 }
 const badge='<g transform="translate('+lx+' '+ly+') scale('+scale+')">'+srect(-32,-10,64,20,'rx="4" fill="'+accent+'"')+stext(0,0,(a.vertical?'H ':'')+a.mm,'font-size="13" font-weight="650" fill="white"')+'</g>';
 return {box:box.join(' '),ink:(detail?'':cam)+span+badge}
}
function fillDimensions(root){
 const id=measuringRoom,keys=measureRows(id);
 let lens=dimensionCamera(id);
 if(!keys.includes(measureCode))measureCode=keys[0];
 const same=id===state.room,manual=lens.live&&moved;
 const fixed={...state,...originals,room:id,push:state.push,slide:state.slide,openbook:state.openbook};
 const head=el('div','measureHead'),pick=el('select');
 pick.setAttribute('aria-label','切换尺寸图视点');
 for(const [label,ids] of routeGroups){
  const group=el('optgroup');group.label=label;
  for(const k of ids)group.append(new Option(two(k)+'  '+nameOf(k),String(k),false,k===id));
  pick.append(group)
 }
 pick.onchange=()=>{
  const next=Number(pick.value);
  if(next!==state.room&&['pano','live','photo'].includes(state.mode)){
   goRoom(next,true);openDimensionAt(next)
  }else{measuringRoom=next;measureCode='';measureDetail=false;populate(false)}
  $('measureRoom').focus({preventScroll:true})
 };
 pick.id='measureRoom';
 const board=el('div','measureBoard'),scale=btn('全户型','full','全户型','measureScale',()=>{measureDetail=false;measureWide=!measureWide;paint()});
 const outcome=el('div','measureResult');outcome.setAttribute('aria-live','polite');
 const heading=el('div','measureControls');heading.append(pick,scale);
 if(same&&canPickMeasure()){
  const go=btn('在画面上量两点','ruler','量两点','measureTest',pickMeasure);
  go.id='tapMeasure';heading.append(go)
 }
 head.append(heading,board,outcome);root.append(head);
 const base=blueprint(fixed,{lite:true});
 board.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" role="img" preserveAspectRatio="xMidYMid meet">'+base+'<g class="measureInk"></g></svg>';
 const svg=board.firstElementChild;
 const detail=btn('放大尺寸线','plus','放大','measureDetail',()=>{measureDetail=!measureDetail;measureWide=false;paint()});
 detail.id='measureDetail';board.append(detail);
 const list=el('div','measureList'),map=new Map();
 function paint(){
  const record=DB.dimensions.rows[measureCode],layer=measureLayer(id,measureCode,lens,measureWide,measureDetail);
  const short=record.mm<=1350&&!record.vertical;
  detail.hidden=!short;
  if(short){
   caption(detail.id,measureDetail?'返回房间图':'放大尺寸线',measureDetail?'minus':'plus',measureDetail?'还原':'放大');
   select(detail,measureDetail)
  }
  svg.setAttribute('viewBox',layer.box);
  svg.setAttribute('aria-label',two(id)+' '+nameOf(id)+'，'+record.label+' '+record.mm+' 毫米');
  svg.lastElementChild.innerHTML=layer.ink;
  outcome.replaceChildren(el('span','',record.label),el('b','',record.mm.toLocaleString('zh-CN')+' mm'));
  if(record.remark)outcome.append(el('small','',record.remark));
  caption('measureScale',measureWide?'局部图':'全户型',measureWide?'unfull':'full',measureWide?'局部图':'全户型');
  for(const [k,b]of map)select(b,k===measureCode);
 }
 scale.id='measureScale';
 const camInfo=el('div','measureCamera');
 const p=lens.p,original=DB.dimensions.places[id];
 const here=lens.live?(manual?'行走位置':'当前镜头'):lens.photo&&!lens.archive?'整幅取景':'固定镜头';
 camInfo.append(el('span','measureArrow',here+' '+lens.fov+'°'),el('span','','眼高 '+Math.round(p.h*1000)+' mm'));
 const cutButton=btn('查看模型剖面','ruler','看剖面','cutLink',()=>openCut(original.area));
 cutButton.id='openCut';
 if(same&&!canPickMeasure()&&state.mode==='photo')note(root,'这张图片没有对应的测量镜头，可查看下方平面标注。');
 if(same&&canPickMeasure()){
  const compareGate=btn('固定机位的视角对照',null,'比视角','cutLink',openLensCompare);
  compareGate.id='openLens';camInfo.append(compareGate)
 }
 camInfo.append(cutButton);if(small())heading.after(camInfo);else root.append(camInfo);
 // Update the lens on rotation without replacing the board, resetting scroll
 // or closing the native selector.
 board.reframe=()=>{
  lens=dimensionCamera(id);
  camInfo.firstElementChild.textContent=here+' '+lens.fov+'°';
  paint()
 };
 if(lens.archive)note(root,'旧版实景图没有可核的摄影参数。标尺只对应当前设计模型。','aside-note warn');
 if(same&&lens.photo&&compare)note(root,'测量线对应新版模型。旧图按原构图保留。');
 if(same&&poseChanged(state))note(root,'按当前窗型量取，两卫台盆固定在门内。门扇、座椅、帘布和家电按初始位置标注。');
 for(const k of keys){
  const a=DB.dimensions.rows[k],hint=a.mm.toLocaleString('zh-CN')+' mm';
  const b=btn(a.label+' '+hint,null,a.label,'measureItem',()=>{
   if(measureCode!==k)measureDetail=false;
   measureCode=k;paint();
   const space=head.getBoundingClientRect().bottom+6,bounds=b.getBoundingClientRect();
   if(getComputedStyle(head).position==='sticky'){
    if(bounds.top<space)root.scrollTop+=bounds.top-space
   }else root.scrollTop=0;
  });
  b.dataset.measure=k;
  b.append(el('b','',hint));list.append(b);map.set(k,b)
 }
 root.append(list);paint();
 const nearDetail={3:'bath',40:'bath',10:'hood',17:'hood',9:'dining',39:'dining',24:'dining',7:'laundry',18:'laundry',38:'laundry',16:'power',26:'power',37:'power',43:'power'}[id];
 if(nearDetail)cornerLink(root,nearDetail);
 const d=details(root,'镜头与尺寸怎么读',[
  '橙线表示平面距离，H 表示离地高度。绿色箭头是机位，扇形表示水平取景角，未计算前方遮挡。',
  '固定透视图用 3∶2 画幅，水平 '+rooms[id-1][9]+'°，相当于全画幅 '+original.focal+' mm 镜头。全景可以环视一周，屏幕只显示其中一段。移动或缩放会改变画面里的比例。',
  '此处机位按图左上角计，向右 '+Math.round(p.x*1000)+' mm，向下 '+Math.round(p.z*1000)+' mm。各视点采用同一套模型，门扇避让时机位会临时移动。',
  '家具取模型外沿。平面依据装修图截图，约 10 mm 对应 1 像素。窗高、层高和设备位置仍要复尺。'
 ]);
 if(lens.photo&&!lens.archive&&lastRender?.node){
  const node=lastRender.node,w=node.naturalWidth||node.width,h=node.naturalHeight||node.height;
  if(w&&h)note(d,'此张图像 '+w+' × '+h+' 像素。显示尺寸随设备变化。')
 }
 if(!same)row(root,'前往 '+two(id)+' '+nameOf(id),'cursor',()=>goRoom(id,true));
 else if(['pano','live','photo'].includes(state.mode))row(root,'恢复固定视点','center',()=>{closePanel();goRoom(id,true)});
 row(root,'保存全屋尺寸表','save',measureExport,'当前方案');
 row(root,'户型与视点','map',()=>openPanel('plan'),'对照 CAD');
 row(root,'开合与避让','settings',()=>{designTab='checks';openPanel('design')});
}


// Compare two gates of the same central projection. No new station, no second
// room state and no horizontal scaling. The whole reference stays at 3:2.
async function lensOriginal(s,active){
 const file=available(s,'V');
 if(file)return picture(file,describe(s));
 const view=stationPose(s);
 if(s.mode==='photo'){
  if(lastRender&&!lastRender.framing&&lastRender.how!=='past')return lastRender.node;
  const image=await makePhoto(s,'',active,{view,aspect:1.5,safe:true},'world');
  return image?.node
 }
 // In interactive viewing, the matching model or sphere is already prepared.
 // Restore the user's orientation and viewport before the next browser paint.
 const r=currentEngine(),c=el('canvas');
 c.width=1512;c.height=1008;
 try{
  if(activeView==='sphere')r.renderPano(view,c.width,c.height);
  else r.renderWorld(s,view,c.width,c.height,false);
  c.getContext('2d',{alpha:false}).drawImage(r.dom,0,0)
 }finally{drawFrame()}
 return c
}
async function openLensCompare(){
 if(!ready||$('lensReader')||!canPickMeasure())return toast('请等当前视点载入');
 stopMoving();stopPlay(false);
 const s={...state},id=s.room,batch=epoch,dlg=el('dialog','cutReader lensReader');
 const active=()=>dlg.open&&epoch===batch;
 const full=rooms[id-1][9],focal=18/Math.tan(full*rad/2);
 const bar=el('div','cutBar'),wrap=el('div','lensWrap'),title=el('b','','固定机位 · '+two(id)+' '+nameOf(id));
 dlg.id='lensReader';dlg.setAttribute('aria-label','固定机位的视角对照');
 const close=btn('关闭视角对照','close','关闭','',()=>dlg.close());
 bar.append(title,close);
 const status=el('div','lensInfo','正在读取当前方案…');status.setAttribute('role','status');
 wrap.append(status);dlg.append(bar,wrap);
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});
 dlg.onclick=e=>{
  if(e.target!==dlg)return;
  const r=dlg.getBoundingClientRect();
  if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)dlg.close()
 };
 showMeasureDetail(dlg);
 try{
  const src=await lensOriginal(s,active);
  if(!active()||!src)return dlg.close();
  const w=src.naturalWidth||src.width,h=src.naturalHeight||src.height;
  if(Math.abs(w/h-1.5)>.002)throw Error('当前图像与正片画幅不同');
  const grid=el('div','lensGrid'),top=el('div','lensChoice');
  const tile=()=>{
   const col=el('div','lensTile'),port=el('div','lensPort'),picture=el('canvas'),legend=el('div','lensCaption');
   picture.width=w;picture.height=h;
   picture.getContext('2d',{alpha:false}).drawImage(src,0,0,w,h);
   port.append(picture);col.append(port,legend);grid.append(col);
   return {port,picture,legend}
  };
  const a=tile(),b=tile(),rect=el('span','lensBoundary');
  const ref=el('span','lensMeasure');a.port.append(rect);
  const readout=el('div','lensInfo');readout.setAttribute('aria-live','polite');
  const cap=(t,where,f,d)=>{
   const msg=where+'　'+(+f.toFixed(1))+' mm · '+(+d.toFixed(1))+'°';
   t.legend.textContent=msg;t.picture.setAttribute('aria-label',nameOf(id)+'，'+msg)
  };
  cap(a,'整幅',focal,full);
  const choices=segment(top,'对照焦距',[[35,'35 mm'],[50,'50 mm']],35,paint);
  top.prepend(el('span','','全画幅等效焦距'));top.append(ref);
  function paint(mm){
   const factor=mm/focal,field=2*Math.atan(18/mm)/rad,extent=f=>(72/f).toFixed(2);
   Array.from(choices.children).forEach((item,i)=>select(item,mm===[35,50][i]));
   b.picture.style.transform='scale('+factor+')';
   rect.style.inset=((1-1/factor)*50)+'%';
   cap(b,'框内',mm,field);
   ref.textContent='中心放大 '+factor.toFixed(2)+' 倍';
   readout.replaceChildren(el('span','','白框内是同机位居中放大的范围。假设镜头正前方 2 米处无遮挡，整幅能拍到 '+extent(focal)+' 米宽，框内是 '+extent(mm)+' 米。'),el('span','lensExtra','房间净宽请按模型标注核对。'))
  }
  paint(35);wrap.replaceChildren(top,grid,readout)
 }catch(e){status.textContent='无法读取本机位的正片，请关闭后重试。'}
}
