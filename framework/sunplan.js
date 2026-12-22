// Direct sunshine on real, upward-facing surfaces, sampled below a 1.2 m cut.
// Geometry codes here use the same four switches and a reserved zero digit as state.js.
// Keep sun study settings separate until Apply, including on touch screens.
function sunFields(opt,time){
 if(time>960||time<480)return [];
 const bits=[0,0,+opt.push,+opt.slide,+opt.openbook].join('');
 const grid=DB.sunmap,bundle=DB.sunplus,combo=(opt.drape||0)+'-'+(opt.bayDrape||0);
 const series=combo==='0-0'?grid.cases[bits]:bundle.vectors[bundle.config[combo][bits]];
 const ref=series[(time-480)/10];
 return opt.cloud?[]:grid.shapes[ref]||bundle.shapes[ref]
}
function spansPath(a){
 let d='',step=DB.sunmap.step;
 for(let i=0;i<a.length;i+=3)d+='M'+step*a[i+1]+' '+step*a[i]+'h'+step*a[i+2]+'v'+step+'h-'+step*a[i+2]+'Z';
 return d
}
function fillSunplan(root){
 if(!DB.sunmap){
  const status=note(root,'正在载入日光落点…');
  loadSection('sunplan').then(()=>{if(tab==='sunplan'&&status.isConnected)populate(false)})
   .catch(()=>{if(status.isConnected)status.replaceWith(btn('重新载入','sun','重新载入日光落点','linkrow',()=>populate(false)))});
  return
 }
 const opt={...state,...originals,push:state.push,slide:state.slide,openbook:state.openbook,drape:state.drape,bayDrape:state.bayDrape};
 const flag=changedParts(state).some(k=>k!=='drape'&&k!=='bayDrape');
 const pane=el('div','insolation');
 root.append(pane);
 const map=el('div','plan-stage sunCast'),sub=el('div','sunChoice');
 pane.append(map,sub);
 let svg=blueprint(opt,{lite:true});
 svg+='<path id="sunAreas" fill="#f2aa32" fill-opacity=".84" shape-rendering="crispEdges"/>';
 svg+='<path id="sunEdge" d="M0 64H9920" fill="none" stroke="#eda326" stroke-width="125"/><path id="sunCut" d="" fill="none" stroke="#89979e" stroke-width="125"/>';
 svg+='<g transform="translate(7590 9250)"><circle r="610" fill="#fbfaf7" stroke="#b7b4ad" stroke-width="13"/><g id="solarArrow"><path d="M0 -497 L139 106 0 28 -139 106Z" fill="#ba7318"/></g>';
 svg+=stext(0,-834,'南','font-size="306" fill="#756b62"')+stext(0,839,'北','font-size="306" fill="#756b62"')+stext(840,0,'西','font-size="286" fill="#756b62"')+stext(-840,0,'东','font-size="286" fill="#756b62"')+'</g>';
 map.innerHTML='<svg class="plan-svg" viewBox="-145 -138 10210 10626" role="img" aria-label="阳光穿窗后落在地面和家具上的区域">'+svg+'</svg>';
 const c=el('div','knob'),l=el('label','','大寒日'),v=el('output'),s=el('input');
 l.htmlFor=s.id='castTime';v.htmlFor=l.htmlFor;
 s.type='range';s.min=480;s.max=960;s.step=60;s.value=Math.min(960,opt.t);s.setAttribute('aria-label','日光落点时间');
 c.append(l,v,s);sub.append(c);
 let jump=el('div','timesteps');sub.append(jump);
 for(let t of [480,720,840,960]){
  let b=btn(clock(t),null,clock(t),'',()=>{s.value=t;paint()});jump.append(b)
 }
 const weather=segment(sub,'日照天气',[[false,'晴天'],[true,'阴天']],opt.cloud,w=>{opt.cloud=w;paint()});
 const desc=note(sub,'');desc.setAttribute('aria-live','polite');
 function apply(i){
  closePanel();state.cloud=opt.cloud;
  if(state.mode==='mep'){leaveSystems();state.mode='pano'}
  if(state.drape!==opt.drape||state.bayDrape!==opt.bayDrape){
   state.drape=opt.drape;state.bayDrape=opt.bayDrape;
   boxes=boundsFor(state);
   if(moved&&blocked(pose.x,pose.z,boxes))resetPose()
  }
  if(i){assignClock(opt.t);goRoom(i,true);showTime(true)}
  else{showTime(true);setClock(opt.t)}
 }
 const foot=btn('回到房间查看此时光线','sun','查看此时光线','cta',()=>apply(0));sub.append(foot);
 const scene=DB.sunspots?sunAreaChoice(root,opt,n=>{s.value=n;paint()},apply):null;
 const paint=()=>{
  opt.t=+s.value;
  const t=sunOf(opt),spots=sunFields(opt,opt.t);
  scene?.();
  v.textContent=t.clock;s.setAttribute('aria-valuetext',t.clock);s.style.setProperty('--value',(opt.t-480)/4.8+'%');
  $('sunAreas').setAttribute('d',spansPath(spots));
  $('sunCut').setAttribute('d','M'+9920*(1-t.shade)+' 64H9920');
  $('sunEdge').setAttribute('stroke',opt.cloud?'#89979e':'#eda326');
  $('solarArrow').setAttribute('transform','rotate('+(t.az-180)+')');
  $('solarArrow').setAttribute('opacity',opt.cloud?.36:1);
  Array.from(jump.children).forEach(b=>select(b,b.title===t.clock));
  Array.from(weather.children).forEach((b,i)=>select(b,!!i===opt.cloud));
  desc.textContent=opt.cloud?'阴天按漫射光预览，图上不显示直射区。':(spots.length?'金色为地面和家具的直射区域，箭头指向太阳。':t.shade>=1?'南侧立面已进入阴影，室内仍有天光。':'采样范围内无明显直射，室内仍有天光。')+'太阳高度约 '+t.alt.toFixed(1)+'°。'
 };
 s.oninput=s.onchange=paint;paint();
 if(flag)note(root,'图上按日常收纳位置试算。回到房间会保留你刚调过的门窗、柜门和座椅位置，局部光影会有差异。','aside-note warn');
 details(root,'读图方法',['照当前主卫门型、次卧窗型与上柜、客厅和飘窗竖帘的状态计算。图上为南侧，黄色顶线按小程序户位立面的明暗边界估读。','从 1.2 m 高处向下取样，间距 40 mm。由地面、床、沙发等朝上的表面向太阳中心追踪，扣去墙、窗框、帘布与家具遮挡。橙色范围随时间改变。','不含玻璃透光率、漫反射和照度计算。小程序详情的 4.6 小时是户位数据，不能据此推断室内各处的直射时长。']);
 row(root,'日照依据与窗外照片','sun',()=>openPanel('solar'))
}

// Detailed direct-beam tests, in view coordinates on the screen and plan coordinates elsewhere.
function areaReading(o,key,minute=o.t){
 const db=DB.sunspots,z=db.zones[key],index=db.order.indexOf(key),j=db.times.indexOf(minute);
 const flags=[0,0,+!!o.push,+!!o.slide,+!!o.openbook].join('');
 const token=[o.drape||0,o.bayDrape||0,flags].join('-'),series=db.cases[token];
 const mask=o.cloud||j===-1?[]:db.masks[db.vectors[series][4*j+index]];
 let count=0;
 for(let i=2;i<mask.length;i+=3)count+=mask[i];
 const qty=count+'/'+z.count,rate=count/z.count;
 return {mask,qty,rate,count}
}
function sunAreaChoice(root,opt,seek,apply){
 const zones=[
  ['seat','沙发','靠窗座面',8,'drape'],
  ['desk','书桌','次卧桌面',5,'drape'],
  ['pillow','枕面','主卧靠窗枕面',1,'bayDrape'],
  ['tv','电视','屏幕正面',29,'drape']
 ];
 const d=DB.sunspots;
 let focus=zones.findIndex(q=>q[3]===state.room);if(focus<0)focus=0;
 const box=el('details','sunDetails'),title=el('summary','','查座位、桌面和屏幕的直晒');
 title.dataset.action='sunSpots';box.append(title);root.append(box);
 const body=el('div','sunDetailBody'),choose=el('div','spotTabs');
 body.append(choose);box.append(body);
 for(const [i,[key,n,label]] of zones.entries()){
  const b=btn(label+'直晒',null,n,'',()=>{focus=i;draw()});
  b.dataset.key=key;choose.append(b)
 }
 const cut=el('div','spotIntro'),seg=el('div','spotControl'),chart=el('div','spotHours'),tag=el('p','spotTag'),cap=el('div','spotCaption'),face=el('div','spotFace'),copy=el('div','spotCopy');
 const go=btn('看这里的实际视点','cursor','', 'linkrow',()=>apply(zones[focus][3]));
 go.dataset.action='checkSunInRoom';
 body.append(cut,seg,chart,tag,cap,go);
 cap.append(face,copy);
 const mode=document.createElement('label');mode.textContent='客厅帘';
 const letters=[['0','收起'],['50','半合'],['100','合拢']];
 seg.append(mode);
 const set=segment(seg,'试帘布开合',letters,'0',v=>{opt[zones[focus][4]]=Number(v);seek(opt.t)});
 const info=el('p','spotLegend');body.append(info);
 function cells(a){
  let p='';
  for(let k=0;k<a.length;k+=3)p+='M'+a[k]+' '+a[k+1]+'h'+a[k+2]+'v1h-'+a[k+2]+'z';
  return p
 }
 const span=n=>n>0&&n<.01?'不足 1%':Math.round(100*n)+'%';
 const hours=d.times.map(t=>{
  const b=btn(clock(t),null,'','',()=>seek(t)),bar=el('i'),mark=el('b');
  bar.append(mark);b.append(bar,el('small','',String(t/60).padStart(2,'0')));
  chart.append(b);b.dataset.hour=t;
  return {b,t,mark}
 });
 function draw(){
  const [key,n,label,i,rail]=zones[focus],z=d.zones[key],a=areaReading(opt,key);
  [...choose.children].forEach((b,j)=>select(b,focus===j));
  [...set.children].forEach((b,j)=>select(b,opt[rail]===50*j));
  mode.textContent=rail==='drape'?'客厅帘':'主卧帘';
  cut.textContent=clock(opt.t)+'　'+label+' · '+(opt.cloud?'阴天':span(a.rate)+' 直晒');
  go.replaceChildren();go.insertAdjacentHTML('beforeend',icon('cursor',16));
  go.append(el('span','','带着当前时间和帘位去看 '+two(i)));
  go.setAttribute('aria-label','查看 '+two(i)+' '+label+' 所在空间');go.title=go.getAttribute('aria-label');
  face.innerHTML='<svg role="img" aria-label="灰色为取样面，橙色为直射点" viewBox="0 0 '+(key==='tv'?z.rows+' '+z.cols:z.cols+' '+z.rows)+'" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges"><path fill="#d6d0c7" d="'+cells(z.cells)+'"/><path fill="#c97c1c" d="'+cells(a.mask)+'"/></svg>';
  copy.replaceChildren(el('strong','',opt.cloud?'漫射天光':a.qty+' 点'),el('span','',opt.cloud?'阴天推演不计直晒。':key==='tv'?'从坐位正看屏幕。亮窗反射需要另外核实。':key==='seat'?'俯看座垫前段，图上为南。已扣掉被靠垫遮住的区域。':'俯看取样范围，图上为南。橙色位置收到太阳直射。'));
  for(const {mark,t,b}of hours){
   const hour=areaReading(opt,key,t);
   mark.style.height=(hour.count?Math.max(3,100*hour.rate):0)+'%';
   b.title=clock(t)+(opt.cloud?' · 阴天':' · '+hour.qty+' 点');
   b.setAttribute('aria-label',b.title);select(b,t===opt.t)
  }
  tag.textContent='点时刻查看。每列表示整点直晒点的比例。';
  info.textContent=(opt.drape!==state.drape||opt.bayDrape!==state.bayDrape?'已试调帘位，关闭面板会放弃试调。':'')+'按不透光帘布、约 20 mm 间距试算。局部取样不代表全屋日照时长或照度。';
 }
 return draw
}
