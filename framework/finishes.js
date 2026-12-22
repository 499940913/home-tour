// The developed stills and native perspective exposures share a camera.
// Technical masks are always drawn on the original model projections.
const finishBook=DB.finishes;
const finishStops=[['720','正午开灯'],['720u','正午关灯'],['1020u','黄昏关灯'],['1020','黄昏开灯'],['1080','18:00'],['1200','20:00']];
const finishTag={K:'胡桃木与烟咖',W:'浅木与雾灰',C:'米白与暖砂'};
let finishUI={id:43,mode:'720',single:'',part:-1};
function finishLink(root){
 if(!finishBook)return;
 const act=row(root,'全屋选材对照','layer',()=>{
  const near={9:43,11:16,41:43,42:43,10:17,14:8,26:43,44:8,45:8,28:1,6:5,7:18,19:18,21:22};
  const room=near[state.room]||state.room;
  finishUI={id:finishBook.rows.some(o=>o.room===room)?room:43,mode:clockCode(state),single:'',part:-1};
  openPanel('materials')
 },'11 处 · 三套配色');
 act.dataset.action='materialCompare';return act
}
function boardsrc(t,v,h){
 const key=[v,t.plan,h,'V'+two(t.room)].join('-');
 return DB.frames[key]
}
const bathShots={
 pubShut:['公卫合门','极窄黑框与柔雾玻璃','门扇向公卫内平开，15 mm 黑框围合整片柔雾玻璃。过道墙脚的踢脚线在门边收口。'],
 pubOpen:['公卫开门','从过道看公卫入口','洗漱台留在门内。入口玻璃与淋浴房的透明内折门分开设置。'],
 mainLeaf:['主卫平开','主卫内置盆 · 平开门','从卧室侧看整片柔雾玻璃和极窄黑框。向内打开后会限制盆柜抽屉的行程，可在设计选项里试开。'],
 mainSlide:['主卫侧移','主卫内置盆 · 侧移门','沿主卧一侧滑行。图中为关门状态，玻璃、轨道固定点和锁边留待现场复核。'],
};
function openBathShots(){
 const master=[2,15,21,22,40].includes(state.room);
 const pose=master?(state.slide?'mainSlide':'mainLeaf'):'pubShut';
 finishUI={id:master?22:20,mode:clockCode(state),single:state.style,part:-1,pose};
 openPanel('materials')
}
function bathShotsNav(root,update,u){
 const nav=el('nav','finishDoorNav');nav.setAttribute('aria-label','对照两卫入口');
 const toggle=(pose,label)=>{
  const b=btn(label,null,label,'',()=>{
   if(pose)u.id=DB.doorStudies[pose].room;
   u.pose=pose;u.part=-1;
   update(false,'portrait'+pose)
  });
  b.dataset.action='portrait'+pose;
  nav.append(select(b,(u.pose||'')===pose))
 };
 toggle('',u.id===20?'公卫横图':'主卫横图');
 for(const [k,row] of Object.entries(bathShots))toggle(k,row[0]);
 root.append(nav)
}
function actualBoardSources(t){
 let modes=finishStops.filter(([h])=>Object.keys(finish).every(v=>boardsrc(t,v,h)));
 if([43,16].includes(t.room)&&entryProof)modes.push(['cab','柜面'],['core','柜内']);
 return modes
}
function placeSample(e,r,v){
 const slot=r.index[v],c=finishBook,px=slot%c.nx/(c.nx-1)*100,py=Math.floor(slot/c.nx)/(c.ny-1)*100;
 const swatch=el('i','swatchCard');
 Object.assign(swatch.style,{backgroundImage:'url("'+asset(c.asset)+'")',backgroundSize:c.nx*100+'% '+c.ny*100+'%',backgroundPosition:px+'% '+py+'%'});
 e.append(swatch)
}
function markGrain(target,meta,mask){
 const overlay=document.createElement('canvas');overlay.width=meta.nx;overlay.height=meta.ny;
 overlay.setAttribute('aria-hidden','true');overlay.className='grainOverlay';
 const c=overlay.getContext('2d');c.fillStyle='#67ffdbac';
 for(const r of mask.rects)c.fillRect(...r);
 target.append(overlay)
}
function fillMaterials(root){
 const c=finishBook,u=finishUI,t=c.rows.find(q=>q.room===u.id);
 const pose=u.pose&&DB.doorStudies?.[u.pose],door=pose&&bathShots[u.pose];
 const opts=pose?finishStops.filter(([h])=>pose.frames[h]):actualBoardSources(t);
 if(!opts.some(([h])=>h===u.mode))u.mode=opts[0]?.[0]||'720';
 const isWall=u.mode==='cab'||u.mode==='core',detail=u.single,zoom=u.part;
 const wood=(!isWall&&!pose&&opts.length)?DB.woodViews?.rows?.[t.room]:null;
 const printed=v=>pose?pose.prints?.[u.mode]?.[v]:DB.beauty?.[[v,t.plan,u.mode,'V'+two(t.room)].join('-')];
 const ready=!isWall&&opts.length&&Object.keys(finish).every(printed);
 const viewed=ready&&!u.original&&!(wood&&u.grain);
 const board=el('div','fbook'),top=el('nav','frooms'),gallery=el('div','fgallery');
 root.append(board);board.dataset.time=u.mode;if(pose)board.dataset.pose=u.pose;
 function update(keep=false,id=''){
  populate(keep);
  if(id)root.querySelector('[data-action="'+id+'"]')?.focus({preventScroll:true})
 }
 top.setAttribute('aria-label','按区域对比');
 for(let o of c.rows){
  const p=btn(o.tab,null,o.tab,'',()=>{
   u.id=o.room;u.pose='';u.part=-1;update(false,'froom'+o.room);
  });
  p.dataset.action='froom'+o.room;
  top.append(select(p,t.room===o.room))
 }
 board.append(top);
 requestAnimationFrame(()=>{
  if(!top.isConnected)return;
  const a=top.querySelector('.on'),x=a.getBoundingClientRect().left-top.getBoundingClientRect().left-(top.clientWidth-a.offsetWidth)*.5;
  top.scrollLeft+=x
 });
 if(DB.doorStudies&&[20,22].includes(u.id))bathShotsNav(board,update,u);
 const meta=el('div','fintro'),title=el('div','');
 title.append(el('h3','',door?door[1]:t.title));
 const status=el('div','',pose?(two(pose.view)+'　/　独立竖幅 · '+(u.id===20?'公卫内置':'主卫内置')):two(t.room)+'　/　初始布局 · '+(isWall?'入户正立面':opts.length?'独立透视图':'材质样板'));
 title.append(status);meta.append(title);board.append(meta);
 if(opts.length>1){
  const selectMode=el('select','fperiod');selectMode.setAttribute('aria-label','选材对照的同一机位与时段');
  for(const [k,label] of opts)selectMode.append(new Option((k==='1080'||k==='1200')?label+' 开灯':label,k,false,u.mode===k));
  selectMode.onchange=()=>{u.mode=selectMode.value;update(false)};meta.append(selectMode)
 }else if(opts.length)meta.append(el('small','fmode',opts[0][1]));
 board.dataset.source=viewed?'film':isWall?'elevation':'perspective';
 if(wood||ready){
  const bar=el('div','grainBar');
  if(ready){
   const group=el('div','filmFlip');
   group.setAttribute('role','group');group.setAttribute('aria-label','照片版本');
   for(const [tag,label] of [['film','实景精修'],['perspective','透视原片']]){
    const b=btn(label,null,label,'',()=>{
     u.original=tag==='perspective';
     if(!u.original)u.grain=false;
     update(true,'flip'+tag)
    });
    b.dataset.action='flip'+tag;
    group.append(select(b,tag===board.dataset.source))
   }
   bar.append(group)
  }
  if(wood){
  const query=btn('标出画面中的木纹',null,u.grain?'收起标记':'标出木纹','woodToggle',()=>{u.grain=!u.grain;update(true,'markGrain')});
  query.dataset.action='markGrain';bar.append(select(query,u.grain));
  if(u.grain)bar.append(el('span','','青色标出木纹。百分比按画面面积计算，含家具与玻璃后内衬，不含镜像。'));
  }
  board.append(bar)
 }
 if(detail){
  const tool=el('div','fdet');
  segment(tool,'放大对比',Object.entries(finish),detail,v=>{u.single=v;update(true)});
  tool.append(btn('三版并列','layer','三版并列','joinSave',()=>{u.single='';update(true)}));
  board.append(tool);gallery.classList.add('justOne')
 }
 board.append(gallery);
 for(let [v,name]of Object.entries(finish)){
  if(detail&&detail!==v)continue;
  const column=el('section','fslice'),caption=el('div','fhead');
  const heading=el('h4','',name);heading.prepend(el('i','swatch '+v));
  caption.append(heading,el('small','',finishTag[v]));
  column.append(caption);gallery.append(column);
  const assetId=!opts.length?null:pose?pose.frames[u.mode][v]:isWall?entryProof.images[v+'-'+(u.mode==='cab'?'face':'core')]:boardsrc(t,v,u.mode);
  if(assetId){
   const source=viewed?(pose?asset(printed(v)):printed(v)):asset(assetId);
   const large=btn((detail?'收回':'放大')+' · '+name+' · '+(door?door[0]:t.tab),null,'','fphoto',()=>{
    u.single=detail?'':v;update(false)
   });
   large.dataset.action='enlarge'+v;
   const im=new Image();im.alt=name+' · '+(door?door[0]:t.tab);im.alt+=' · '+(viewed?'精修':isWall?'正立面':'透视原片');im.src=source;im.decoding='async';large.append(im);
   if(wood&&u.grain){
    const zone=wood.regions[wood.byStyle[v]];
    markGrain(large,DB.woodViews,zone);
    const pct=zone.pct>0&&zone.pct<.05?'＜0.1':zone.pct.toFixed(1);
    const txt=zone.pct?'木纹约 '+pct+'%':'未见木纹';
    large.append(el('span','grainTag',txt));large.setAttribute('aria-label',large.getAttribute('aria-label')+' · '+txt)
   }
   large.insertAdjacentHTML('beforeend',icon(detail?'layer':'focus',18));column.append(large)
  }
  if(!pose){
  const mini=el('div','fchips');
  for(let [j,s]of t.cards.entries()){
   const title=c.materials[s.index[v]].title;
   const b=btn(s.label+' · '+title,null,'','',()=>{
    u.part=u.part===j?-1:j;update(true,'chip'+v+j)
   });
   b.dataset.action='chip'+v+j;
   placeSample(b,s,v);b.append(el('b','',s.label),el('small','',title));mini.append(select(b,j===zoom));
  }
  column.append(mini);
  if(zoom!==-1){
   const n=t.cards[zoom],big=btn('收起'+n.label+'样板',null,'','fbigChip',()=>{u.part=-1;update(true)});
   placeSample(big,n,v);
   big.append(el('span','',n.label+' · '+c.materials[n.index[v]].title));
   column.append(big)
  }
  }
  const use=btn('使用'+name+'配色',state.style===v?'tick':null,state.style===v?'当前配色':'使用此配色','fapply',()=>{closePanel();setStyle(v)});
  use.dataset.action='apply'+v;column.append(select(use,state.style===v))
 }
 board.append(el('p','fdescription',door?door[2]:t.note));
 if(door)note(board,'竖幅按上方所选方案单独出图。点画面可放大，选用配色只改变颜色，当前户型与门扇开合保持不变。');
 else if(!opts.length)note(board,'三版同机位精渲还在生成，可以先点色样查看材料细节。');
 else note(board,'点画面可以放大切换，点色样可看三版细节。色样从模型对应部件取材，在统一光照下出图。选用配色会保留当前视点、时间和开合。实际颜色请在家中日光和灯光下对板。');
 if(isWall)note(board,'立面单独按正午开灯渲染。看柜内时隐藏正面和抽面，层板与设备位置不动。');
 const foot=el('div','fextra');
 if(door&&u.id===20){
  const {P5,P6,P7,P8}=DB.dimensions.rows;
  note(board,'公卫台板长 '+P5.mm+' mm，进深 '+P7.mm+' mm。盆腔内宽 '+P6.mm+' mm，内深 '+P8.mm+' mm。');
  row(foot,'看门内台盆','cursor',()=>goRoom(13,true),'13 · 公卫').dataset.action='guestBasin';
  row(foot,'核对台板尺寸','ruler',()=>openDimensionAt(13,'P5',true),P5.mm+' × '+P7.mm+' mm').dataset.action='guestSpan';
 }
 if(door)row(foot,'返回两卫入口对照','map',()=>{designTab='options';openPanel('design')});
 row(foot,'回到配色选择','back',()=>openPanel('styles'));
 if([16,43].includes(u.id))row(foot,'柜内分区与开合','map',()=>openEntryWall(u.id===16?'E04':'E06'));
 board.append(foot)
}

