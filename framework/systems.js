// The plan, room callouts and CSV share the same device records and option predicates.
const MEP=DB.utilities;
if(MEP.source!==DB.mesh.sha256||DB.symbols.source!==DB.mesh.sha256)throw Error('点位与剖面未登记到当前模型');
const byCode=new Map(MEP.nodes.map(x=>[x.id,x]));
const serviceShort={power:'插座',light:'灯控',data:'网络',water:'给水',drain:'排水',air:'空调'};
const kindLabel={ap:'AP',socket:'电',sensor:'感',control:'控',panel:'箱',net:'网',sleeve:'管',light:'灯',switch:'开',hot:'热',cold:'冷',source:'进',heat:'源',floor:'漏',sewage:'污',waste:'排',riser:'接',airout:'送',return:'回',reserve:'预',unit:'机',terminal:'管',condensate:'凝',access:'检'};
const svc={layer:'power',code:'',x:4960,y:5175,k:1,paths:true,focus:false,open:false,last:null,group:'',cluster:[],size:0,layout:null};
function activeNode(n,s=state){return n&&(!n.var||visibleGroup(n.var,s))}
function rowsFor(layer=svc.layer,s=state){return MEP.nodes.filter(n=>(!layer||layer===n.layer)&&activeNode(n,s))}
function edgesFor(layer=svc.layer,s=state){
 return MEP.edges.filter(e=>e.layer===layer&&activeNode(byCode.get(e.a),s)&&activeNode(byCode.get(e.b),s))
}
function serviceTone(item){return item.kind==='hot'||item.kind==='heat'?'#bf4e39':item.kind==='condensate'?'#3372ac':MEP.layers[item.layer][1]}
function serviceListOpen(){return state.mode==='mep'&&tab==='points'}
function toggleServiceList(){tab==='points'?closePanel():openPanel('points')}
function hideServiceList(){closePanel()}
function leaveSystems(){svc.open=false;svc.last=null;document.body.classList.remove('mep-open')}
function selectServiceVariant(){
 if(!svc.code||activeNode(byCode.get(svc.code)))return;
 let q=svc.code,t=/^M[IO]/.test(q)?'M'+(q[1]==='O'?'I':'O')+q.slice(2):'';
 const n=byCode.get(t);svc.code=activeNode(n)?t:'';
 svc.cluster=[];
 if(svc.code&&svc.k>1.5){svc.x=n.x;svc.y=n.y}
}
function serviceLabel(n){return n.h==null?'现场复核':n.h+' mm'}
function serviceIdentity(n){return MEP.areas[n.room][0]+' · '+n.zone}
function serviceDetail(n,root,full=false){
 const top=el('div','svcTitle');
 const smallTag=el('span','svcTag',n.id);smallTag.style.background=serviceTone(n);
 top.append(smallTag,el('strong','',n.name));
 if(!full)top.append(btn('取消选择','close','','svcDismiss',()=>{svc.code='';svc.cluster=[];redrawServices()}));
 const plate=albumButton(n);
 top.insertBefore(plate,top.querySelector('.svcDismiss'));
 root.append(top,el('div','svcWhere',serviceIdentity(n)));
 const values=el('div','svcMetrics');
 for(let [l,v]of [['中心高度',serviceLabel(n)],['定位依据',n.check],['图面 X / Y',n.x+' / '+n.y]]){
  let group=el('div');group.append(el('small','',l),el('b','',v));values.append(group)
 }
 root.append(values);
 note(root,n.about||'结合家具、电器型号和接线位置复核。');
 if(!full&&small()){
  let c=el('div','miniRow');row(c,'全部信息','info',()=>openPanel('info'));row(c,n.h==null?'看附近':'投影定位','cursor',()=>viewService(n));root.append(c);return
 }
 cabinetInfo(root,n);
 if(n.room==='E')entryLink(root,n.id);
 if(DB.corners){
  const pick=/^K0[4-8]$/.test(n.id)?'hood':n.room==='K'||n.id==='D05'?'power':n.room==='D'?'dining':n.room==='B'?'laundry':n.room==='M'?'bath':'';
  if(pick)row(root,({hood:'核对烟机与吊柜',power:'看入口和餐岛点位',dining:'看餐厅侧墙',laundry:'看柜门与检修距离',bath:'看壁龛与浴缸收边'})[pick],'focus',()=>openCorners(pick)).dataset.action='corners';
 }
 if(n.layer==='light')lightingLink(root,n.id);
 let peers=[];
 for(let e of edgesFor(n.layer)){
  if(e.a!==n.id&&e.b!==n.id)continue;
  let dst=byCode.get(e.a===n.id?e.b:e.a);
  if(!peers.includes(dst))peers.push(dst)
 }
 if(peers.length){
  let g=el('div','related');
  for(let a of peers){
   let b=btn(a.id+' '+a.name,null,a.id+' '+a.name,'',()=>{closePanel();selectNode(a.id,true)});
   b.style.color=serviceTone(a);g.append(b)
  }
  let h=el('div','svcKey','关联点位');root.append(h,g)
 }
 row(root,(n.h==null?'查看附近 · ':'全景定位 · ')+two(serviceCamera(n))+' '+nameOf(serviceCamera(n)),'cursor',()=>viewService(n));
 if(n.layer==='water'||n.layer==='drain'||n.layer==='air')
  note(root,'线条表示连接关系。管井、原孔、坡度、管径与标高须现场复核。');
 else note(root,'高度从完成地面起算。走线与控制关系供方案讨论，不含配电规格。')
}
function serviceInfo(root){
 row(root,'水电图册','book',()=>openAlbum(svc.code),'47 页');
 let n=byCode.get(svc.code);if(n&&activeNode(n))serviceDetail(n,root,true);
 if(!detailFor(n?.id))row(root,'柜体与面板详图','map',()=>openCabinet(),'8 张');
 rule(root,'点位与走向');
 note(root,'按已选方案显示 '+rowsFor(null).length+' 个点位或接口。两卫洗漱台均在门内。点地图上的圆点或从清单按房间选取。');
 note(root,'实心点为当前选择，带数字的圆点合并了相邻位置。蓝色代表冷水，红色代表热水。排水虚线只表示接驳方向。');
 details(root,'尺寸与图例',['X 向图右，Y 向图下，单位 mm。模型定位引用构件中心，预留为拟定中心高度。设备底部、盆底落水高度不等同于粗装墙口高度。','回路、线径、防护、等电位、防水、排水坡度、热源、燃气与原孔仍需现场专业复核。仅用于点位沟通。'],true);
 let a=el('div','miniRow');row(a,'导出表格','save',exportServices);row(a,'保存图层','save',saveServiceSvg);root.append(a)
}
function selectNode(k,focus=false,group=null){
 let n=byCode.get(k);if(!activeNode(n))return;
 svc.layer=n.layer;svc.code=n.id;svc.cluster=group||[];svc.open=true;
 if(state.mode==='mep'&&rooms[serviceCamera(n)-1]){
  state.room=serviceCamera(n);resetPose();paintChrome()
 }
 if(focus){svc.k=Math.min(4.5,Math.max(svc.k,small()?2.65:1.8));svc.x=n.x;svc.y=n.y}
 if(tab==='points')closePanel();redrawServices()
}
function changeLayer(k){
 if(!MEP.layers[k])return;
 Object.assign(svc,{layer:k,code:'',cluster:[],k:1,x:4960,y:5175,group:''});
 if(tab==='points')populate(false);redrawServices()
}
function homeSystems(){
 Object.assign(svc,{x:4960,y:5175,k:1,code:'',cluster:[]});redrawServices()
}
function fitSystems(){
 if(state.mode!=='mep'||!$('utilityMap'))return;
 let map=$('utilityMap'),w=map.clientWidth,h=map.clientHeight;if(!w||!h)return;
 let f=Math.min((w-38)/9920,(h-38)/10350)*svc.k;
 svc.size=Math.max(.003,f);
 svc.layout={w,h};drawServiceMap()
}
function zoomSystems(f,dot){
 if(!$('utilityMap'))return;
 let old=svc.k;svc.k=clamp(svc.k*f,1,9);
 if(svc.k===1){svc.x=4960;svc.y=5175}
 else if(dot&&svc.size){
  let r=$('utilityMap').getBoundingClientRect(),w=(1-old/svc.k)/svc.size;
  svc.x=clamp(svc.x+(dot.clientX-r.x-r.width/2)*w,0,9920);svc.y=clamp(svc.y+(dot.clientY-r.y-r.height/2)*w,0,10350)
 }
 fitSystems()
}
function connectionPath(e,f=1,selected=false){
 const k=serviceTone(e),stroke=selected?2.85:1.65,dashed=['drain','data'].includes(e.layer)||['condensate','control'].includes(e.kind);
 return '<path d="M'+e.path.map(p=>p.join(',')).join('L')+'" fill="none" stroke="'+k+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(stroke/f)+'" '+(dashed?'stroke-dasharray="'+6/f+' '+4/f+'"':'')+'/>'
}
function serviceDots(rows,f,selected){
 const clusters=[];
 const minSeparation=(small()?30:25)/f;
 for(let n of rows){
  const item=clusters.find(c=>Math.hypot(c.x-n.x,c.y-n.y)<minSeparation);
  if(item){item.rows.push(n);continue}
  clusters.push({x:n.x,y:n.y,rows:[n]})
 }
 let svg='';
 for(let c of clusters){
  let focus=c.rows.find(n=>n.id===selected),n=focus||c.rows[0],k=serviceTone(n);
  let multi=c.rows.length>1,l=multi?c.rows.length:kindLabel[n.kind]||'·',r=(small()?12:10.5)+(focus?2:0);
  let tx=focus?n.x:c.x,ty=focus?n.y:c.y;
  const codes=c.rows.map(a=>a.id),label=c.rows.map(a=>a.id+' '+a.name).join('、');
  svg+='<g class="svcMark" role="button" aria-label="'+esc(label)+'" tabindex="0" data-codes="'+codes.join(',')+'" transform="translate('+tx+' '+ty+') scale('+1/f+')"><title>'+esc(label)+'</title>'+
    '<circle r="'+(r+4)+'" fill="transparent"/>'+(focus?'<circle r="'+(r+4.5)+'" fill="'+k+'" opacity=".23"/>':'')+
    '<circle r="'+r+'" fill="'+(focus?k:'#fffefa')+'" stroke="'+k+'" stroke-width="1.85"/>'+
    stext(0,.35,l,'font-weight="650" font-size="'+(multi?12:n.kind==='ap'?10:10.8)+'" fill="'+(focus?'#fff':k)+'"')+
    (multi?'<circle cx="'+(r-2)+'" cy="'+(-r+2)+'" r="3.3" fill="'+k+'" stroke="white" stroke-width="1"/>':'')+'</g>'
 }
 return svg
}
function serviceGraph(rows,f,drawPins=true,whole=false){
 const active=whole?'':svc.code,links=edgesFor(),near=links.filter(e=>e.a===active||e.b===active);
 let str=blueprint(state,{lite:true});
 if(whole||svc.paths){
  const all=active?near:links;
  str+='<g opacity="'+(active?.98:.48)+'">'+all.map(e=>connectionPath(e,f,!!active)).join('')+'</g>';
  if(active)for(let t of new Set(near.map(e=>e.a===active?e.b:e.a))){
   if(rows.some(p=>p.id===t))continue;
   let p=byCode.get(t);
   str+='<circle r="'+7/f+'" fill="#fff" stroke="'+serviceTone(p)+'" stroke-width="'+2/f+'" cx="'+p.x+'" cy="'+p.y+'"/>'
  }
 }
 if(drawPins)str+=serviceDots(rows,f,active);
 return str
}
function drawServiceMap(){
 if(state.mode!=='mep'||!svc.layout||!$('utilityArt'))return;
 const {w,h}=svc.layout,f=svc.size,box=[svc.x-.5*w/f,svc.y-.5*h/f,w/f,h/f];
 let svg=$('utilityArt');svg.setAttribute('viewBox',box.join(' '));
 const sig=[state.room,svc.layer,svc.code,svc.paths,sectionID(state),svc.size.toFixed(7),JSON.stringify(Object.keys(originals).map(t=>state[t]))].join('/');
 if(svc.last!==sig){
  const q=stationPose(state),x=Math.round(q.x*1000),y=Math.round(q.z*1000);
  const pin='<g pointer-events="none" aria-label="当前视点 '+two(state.room)+'" transform="translate('+x+' '+y+') scale('+1/f+')"><circle r="12" stroke="white" stroke-width="1.8" fill="#2c564f"/><text fill="#fff" font-size="11" text-anchor="middle" y="4">'+two(state.room)+'</text></g>';
  svg.innerHTML=serviceGraph(rowsFor(),f)+(svc.code?'':pin);svc.last=sig
 }
 $('svcScale').textContent=Math.round(svc.k*100)+'%';$('svcLess').disabled=svc.k<=1;$('svcPlus').disabled=svc.k>=9
}
function chooseCluster(codes){
 if(!codes?.length)return;
 if(codes.length===1){selectNode(codes[0]);return}
 const selection=byCode.get(codes[0]);svc.cluster=codes;
 svc.code=codes.includes(svc.code)?svc.code:selection.id;
 let things=codes.map(k=>byCode.get(k));
 svc.x=things.reduce((t,v)=>t+v.x,0)/things.length;svc.y=things.reduce((t,v)=>t+v.y,0)/things.length;svc.k=Math.min(7,Math.max(1.4,svc.k*1.85));
 redrawServices();if(small())openPanel('points')
}
function paintLayers(root){
 root.replaceChildren();
 for(let [id,label]of Object.entries(serviceShort)){
  let n=select(btn(MEP.layers[id][0],null,label,'',()=>changeLayer(id)),svc.layer===id);n.dataset.system=id;
  const dot=el('i','');dot.style.background=MEP.layers[id][1];n.prepend(dot);root.append(n)
 }
}
function serviceRows(root,list,cluster=false){
 for(let p of list){
  let b=btn(p.id+' '+p.name,null,p.name,'serviceItem',()=>{selectNode(p.id,!cluster,cluster?list.map(n=>n.id):null)});
  b.dataset.point=p.id;let tag=el('i','',p.id);tag.style.color=serviceTone(p);b.prepend(tag);b.append(el('small','',p.h==null?'待核':p.h+' mm'));select(b,svc.code===p.id);root.append(b)
 }
}
function fillServiceList(root){
 const layers=el('div','serviceTabs');paintLayers(layers);root.append(layers);
 let nodes=rowsFor(),near=svc.cluster.map(k=>byCode.get(k)).filter(n=>activeNode(n)&&n.layer===svc.layer);
 if(near.length>1){rule(root,'相邻点位');serviceRows(root,near,true)}
 const filter=el('input','serviceFilter');filter.type='search';filter.placeholder='搜索设备、房间或编号';filter.setAttribute('aria-label',filter.placeholder);
 const items=el('div','serviceResults');
 const apply=()=>{
  const text=filter.value.trim().toLowerCase();items.replaceChildren();let count=0;
  for(let [id,[room]]of Object.entries(MEP.areas)){
   let rr=(text?rowsFor(null):nodes).filter(n=>n.room===id&&(!text||[room,n.id,n.name,n.zone,MEP.layers[n.layer][0]].join(' ').toLowerCase().includes(text)));
   if(!rr.length)continue;
   count+=rr.length;rule(items,room);serviceRows(items,rr)
  }
  if(!count)note(items,'没有匹配的点位，请更换关键词。')
 };
 filter.oninput=apply;
 root.append(filter,items);apply()
}
function paintServiceDetail(){
 const root=$('utilityCard'),n=byCode.get(svc.code);
 root.replaceChildren();
 if(activeNode(n)){
  serviceDetail(n,root);
  if(svc.cluster.length>1&&!small()){
   let c=el('div','svcCluster');rule(c,'相邻位置');serviceRows(c,svc.cluster.map(k=>byCode.get(k)).filter(k=>activeNode(k)),true);root.append(c)
  }
 }else{
  const info=MEP.layers[svc.layer],rows=rowsFor(),count=rows.length;
  let t=el('div','svcTitle');t.append(el('strong','',info[0]),el('span','svcCount',count+' 处'));root.append(t);
  note(root,info[3]);if(!small())note(root,'地图上的数字代表聚在一起的点位。点击可展开，点选单项只看对应的连线。');
  if(small()){
   row(root,'展开点位清单','grid',()=>openPanel('points'));return
  }
  row(root,'柜体与面板详图','map',()=>openCabinet(),'8 张');
  for(let [id,[room]]of Object.entries(MEP.areas)){
   const list=rows.filter(n=>n.room===id);
   if(!list.length)continue;
   rule(root,room);serviceRows(root,list)
  }
 }
 root.scrollTop=0
}
function redrawServices(){
 if(!$('utilityArt')||state.mode!=='mep')return;
 selectServiceVariant();paintLayers($('utilityTabs'));paintServiceDetail();
 $('svcPath').setAttribute('aria-pressed',String(svc.paths));$('svcPath').lastElementChild.textContent=svc.paths?'隐藏连线':'显示连线';
 $('utilityTabs').querySelector('.on')?.scrollIntoView({inline:'nearest',block:'nearest'});
 body.classList.toggle('mep-open',!!svc.code);
 fitSystems()
}

function mapInputs(map){
 const held=new Map();let old,down,moved=0,code=null;
 const mid=()=>{let [p,q]=held.values();if(!q)return p;return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.hypot(p.x-q.x,p.y-q.y)}};
 map.onwheel=e=>{e.preventDefault();zoomSystems(Math.exp(-clamp(e.deltaY,-120,120)*.0023),e)};
 map.onpointerdown=e=>{
  if(e.button!==0)return;down=true;held.set(e.pointerId,{x:e.clientX,y:e.clientY});old=mid();moved=held.size>1?999:0;
  code=e.target.closest('[data-codes]')?.dataset.codes;map.setPointerCapture(e.pointerId)
 };
 map.onpointermove=e=>{
  if(!down||!held.has(e.pointerId))return;
  held.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const cur=mid(),x=cur.x-old.x,y=cur.y-old.y;moved+=Math.hypot(x,y);
  if(cur.d&&old.d)zoomSystems(cur.d/old.d,{clientX:cur.x,clientY:cur.y});
  if(moved>5){
   svc.x=clamp(svc.x-x/svc.size,0,9920);svc.y=clamp(svc.y-y/svc.size,0,10350);drawServiceMap()
  }
  old=cur
 };
 map.onpointerup=e=>{
  if(!held.has(e.pointerId))return;
  held.delete(e.pointerId);old=mid();
  if(held.size)return;
  down=false;
  if(moved<6){
   if(code)chooseCluster(code.split(','));
   else if(svc.code){svc.code='';svc.cluster=[];redrawServices()}
  }
 };
 map.onlostpointercapture=map.onpointercancel=e=>{held.delete(e.pointerId);old=mid();if(!held.size)down=false};
 map.onkeydown=e=>{
  const k=e.target.closest('[data-codes]');
  if(k&&[' ','Enter'].includes(e.key)){e.preventDefault();chooseCluster(k.dataset.codes.split(','))}
  if(['+','-','='].includes(e.key))zoomSystems(e.key==='-'?.76:1.32)
 };
 map.addEventListener('click',e=>{if(e.detail===0){const k=e.target.closest('[data-codes]');if(k)chooseCluster(k.dataset.codes.split(','))}})
}
function renderSystems(){
 const root=$('services');
 if(!$('utilityMap')){
  root.innerHTML='<div id="utilitySurface"><div class="utilityHeader"><nav id="utilityTabs" class="serviceTabs" aria-label="系统图层"></nav><button id="svcAlbum" aria-label="打开水电图册">'+icon('book')+'<span>图册</span></button><button id="svcPath">'+icon('layer')+'<span>隐藏连线</span></button></div><div class="utilityGrid"><div id="utilityMapHost"><div id="utilityMap" aria-label="缩放或拖动平面图" tabindex="0"><svg id="utilityArt" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="当前方案的点位与意向连线"></svg></div><div class="svcTools"><button id="svcLess"></button><button id="svcScale" title="复位"></button><button id="svcPlus"></button></div><div class="svcTagline">方案预留 · 非施工定位</div></div><aside id="utilityCard" aria-label="点位详情"></aside></div></div>';
  $('svcAlbum').onclick=()=>openAlbum(svc.code);
  $('svcPath').onclick=()=>{svc.paths=!svc.paths;redrawServices()};
  caption('svcLess','缩小平面','minus').onclick=()=>zoomSystems(1/1.35);
  caption('svcPlus','放大平面','plus').onclick=()=>zoomSystems(1.35);
  $('svcScale').onclick=homeSystems;
  mapInputs($('utilityMap'));
  new ResizeObserver(()=>{if(state.mode==='mep')fitSystems()}).observe($('utilityMap'))
 }
 redrawServices()
}
function exportServices(){
 const data=[['编号','区域','系统','设备或接口','部位','X mm','Y mm','中心高度 mm','定位依据','关联','视点','复核要求']];
 for(let n of rowsFor(null)){
  const peers=MEP.edges.filter(e=>(e.a===n.id||e.b===n.id)&&activeNode(byCode.get(e.a))&&activeNode(byCode.get(e.b))).map(e=>e.a===n.id?e.b:e.a);
  data.push([n.id,MEP.areas[n.room][0],MEP.layers[n.layer][0],n.name,n.zone,n.x,n.y,n.h??'待核',n.check,peers.join(' / '),two(serviceCamera(n)),n.about])
 }
 const name='水电预留 · 主卫内置 公卫内置';
 saveData(new Blob(['\ufeff'+data.map(line=>line.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),name+'.csv')
}
function saveServiceSvg(){
 const all=rowsFor(),tone=MEP.layers[svc.layer][1],title=MEP.layers[svc.layer][0],h=Math.max(12000,all.length*265+1900);
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-550 -950 15350 '+h+'" width="2350" height="'+Math.round(h*2350/15350)+'" font-family="PingFang SC, Microsoft YaHei, sans-serif">'+srect(-550,-950,15350,h,'fill="white"');
 const text=(x,y,name,size,color='#2c2823')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'">'+esc(name)+'</text>';
 svg+=text(0,-434,title+'   /   主卫内置  公卫内置',260);
 svg+=text(0,-128,'X 向图右，Y 向图下。模型与预留示意，现场复核后再深化。',145);
 svg+=serviceGraph(all,.077,false,true);
 let occupied=[];
 for(let [i,n]of all.entries()){
  let px=n.x,py=n.y,ink=serviceTone(n);
  let found=false;
  for(let step=0;step<10&&!found;step++)for(let j=0;j<16&&!found;j++){
   const a=j*Math.PI/8,x=n.x+Math.cos(a)*step*182,y=n.y+Math.sin(a)*step*182;
   if(x<0||x>9900||y<0||y>10350||occupied.some(p=>Math.hypot(x-p[0],y-p[1])<267))continue;
   px=x;py=y;found=true
  }
  occupied.push([px,py]);
  svg+='<path d="M'+n.x+','+n.y+'L'+px+','+py+'" stroke="'+ink+'" stroke-width="16"/><circle cx="'+n.x+'" cy="'+n.y+'" r="26" fill="'+ink+'"/><circle cx="'+px+'" cy="'+py+'" r="131" fill="white" stroke="'+ink+'" stroke-width="12"/>'+stext(px,py,two(i+1),'fill="'+ink+'" font-size="132" font-weight="600"');
  const y=i*265+66;
  svg+=text(10440,y,two(i+1)+'   '+n.id,145,ink)+text(11210,y,n.name,142)+text(13520,y,serviceLabel(n),139)
 }
 svg+=text(10440,-320,'图号  编号                 设备 / 接口                                  中心高',148,tone)+'</svg>';
 saveData(new Blob([svg],{type:'image/svg+xml'}),title+' · '+sectionID(state)+' · 意向图.svg')
}

// This is a schematic projection into the same 360° camera. A concealed point
// stays a concealed reservation, never a simulated socket on a cabinet door.
let activeReserve=null;
if(DB.sight&&DB.sight.source!==DB.mesh.sha256)throw Error('点位投影与全屋模型版本不符');
function serviceCamera(n){return DB.sight?.points[n.id]?.[0]||n.view}
function viewService(n){
 if(!activeNode(n))return;
 svc.layer=n.layer;svc.code=n.id;
 goRoom(serviceCamera(n),true,n)
}
function clearReserve(){
 activeReserve=null;$('reservePin').hidden=true;$('reserveTools').hidden=true
}
function serviceTarget(n){return vs3(n.x/1000,n.h/1000,n.y/1000)}
function aimReserve(){
 const n=activeReserve;
 if(!n||n.h==null)return;
 const d=serviceTarget(n).sub(vs3(pose.x,pose.h,pose.z));
 pose.yaw=(Math.atan2(d.x,-d.z)/rad+360)%360;
 pose.pitch=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z))/rad,-86,86);
 pose.vfov=tall()?80:65;
 alternate=false
}
function paintReserve(){
 const n=activeReserve,bar=$('reserveTools'),pin=$('reservePin'),k=n.h==null;
 const concealed=!k&&((DB.sight?.points[n.id]?.[1]||0)>.085||n.mount?.mode==='service'||/柜内|背后|检修板后|检修区|屏幕后|干仓|湿仓|镜柜/.test(n.zone));
 const shade=serviceTone(n);pin.style.setProperty('--p',shade);
 bar.replaceChildren();bar.hidden=false;
 const back=btn('回到水电图','back','水电图','',()=>setMode('mep'));
 const info=el('div','pinName');
 info.append(el('b','',n.id+'  '+n.name),el('small','',k?n.zone+' · 高度待核':(concealed?'隐蔽投影':'方案投影')+' · '+n.zone+' · '+serviceLabel(n)));
 bar.append(back,info,btn('打开 '+n.id+' 图册','book','','square reserveBook',()=>openAlbum(n.id)));
 if(!k)bar.append(btn('对准预留点','center','','square',()=>{aimReserve();queueFrame()}));
 bar.append(btn('关闭点位','close','','square',()=>{clearReserve();paintChrome();rebuildHotspots();queueFrame()}));
 pin.replaceChildren(el('i'));pin.classList.toggle('inside',concealed)
}
function positionReserve(){
 const pin=$('reservePin'),n=activeReserve;
 if(!n||n.h==null||state.mode!=='pano'){pin.hidden=true;return}
 const p=serviceTarget(n).project(engine.camera),w=$('space').clientWidth,h=$('space').clientHeight;
 const x=(p.x+1)*.5*w,y=(1-p.y)*.5*h;
 pin.hidden=p.z<0||p.z>1||x<11||y<11||x>w-11||y>h-11;
 if(!pin.hidden)pin.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)'
}
