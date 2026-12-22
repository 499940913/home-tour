// Read the same vector plates and canonical point IDs used by the printed book.
const atlas={page:1,code:'',k:1,x:0,y:0,holds:new Map(),ready:false,menu:false};
const bookSections=DB.album.items,plateAt=i=>bookSections[i-1],pointSheets=(code,kind)=> (DB.album.points[code]||[]).filter(i=>!kind||plateAt(i).category===kind);
const coverFor=code=>pointSheets(code,'透视定位')[0]||pointSheets(code,'点位表')[0]||1;
const optionNames={pubIn:'公卫内置',mainIn:'主卫内置'};
function albumButton(n){
 const b=btn('查看 '+n.id+' 的图册','book','图册','plateEntry',()=>openAlbum(n.id));
 b.dataset.code=n.id;return b
}
function openAlbum(code='',page=0){
 if(!atlas.ready)buildAlbum();
 if(!DB.standaloneBook){stopPlay(false);stopMoving()}
 atlas.origin=document.activeElement;
 const d=$('bookReader');
 if(!d.open)d.showModal();
 $('bookFind').value='';
 bookMenu(false);bookList();showPlate(page||coverFor(code),code);
 $('bookClose').focus({preventScroll:true})
}
function bookMenu(show){
 atlas.menu=show;
 $('bookReader').classList.toggle('showBookMenu',show);
 $('bookToggle').setAttribute('aria-expanded',String(show));
 if(show)bookReveal()
}
function bookReveal(){
 const active=$('bookList').querySelector('[aria-current="page"]');
 if(active&&active.getClientRects().length)active.scrollIntoView({block:'nearest'})
}
function bookList(){
 const host=$('bookList'),s=$('bookFind').value.trim().toLowerCase(),match=value=>s.split(/\s+/).every(w=>value.toLowerCase().includes(w));
 host.replaceChildren();
 if(s){
  const hits=MEP.nodes.filter(n=>match([n.id,n.name,serviceIdentity(n),MEP.layers[n.layer][0],optionNames[n.var]||''].join(' '))).sort((a,b)=>Number(!activeNode(a))-Number(!activeNode(b)));
  if(hits.length){
   host.append(el('h3','',hits.length+' 个点位'));
   for(const n of hits){
    const b=btn(n.id+' '+n.name,null,'','bookHit',()=>showPlate(coverFor(n.id),n.id));
    b.dataset.hit=n.id;b.style.setProperty('--tone',serviceTone(n));
    const desc=el('span','',n.name);
    desc.append(el('small','',MEP.areas[n.room][0]+(n.var?' · '+optionNames[n.var]:'')));
    b.append(el('b','',n.id),desc);host.append(b)
   }
  }
 }
 let heading='';
 for(const p of bookSections){
  if(s&&!match([p.page,two(p.page),p.title,p.section,p.category,...p.ids].join(' ')))continue;
  if(heading!==p.category){heading=p.category;host.append(el('h3','',heading))}
  const b=btn('第 '+p.page+' 页，'+p.title,null,'','plateLink',()=>showPlate(p.page));
  b.dataset.sheet=p.page;b.append(el('b','',two(p.page)),el('span','',p.title));
  if(atlas.page===p.page)b.setAttribute('aria-current','page');
  host.append(b)
 }
 if(!host.childElementCount)host.append(el('p','', '没有找到这个点位或图页。试试房间名、设备名或编号。'));
 host.scrollTop=0
}
function placePlate(){
 const v=$('plateFrame'),w=v.clientWidth,h=v.clientHeight,fit=Math.min((w-8)/(420*96/25.4),(h-8)/(297*96/25.4));
 if(fit<=0)return;
 const zoom=atlas.k*fit,dx=Math.max((420*96/25.4*zoom-w)/2+4,0),dy=Math.max((297*96/25.4*zoom-h)/2+4,0);
 atlas.x=clamp(atlas.x,-dx,dx);atlas.y=clamp(atlas.y,-dy,dy);
 $('bookPaper').style.transform='translate3d('+atlas.x+'px,'+atlas.y+'px,0) translate(-50%,-50%) scale('+zoom+')';
 $('bookFit').textContent=atlas.k===1?'适屏':Math.round(100*atlas.k)+'%';
 $('bookPlus').disabled=atlas.k>=10;$('bookMinus').disabled=atlas.k<=1;
 v.classList.toggle('zoomed',atlas.k>1)
}
function bookScale(k,clientX,clientY){
 const r=$('plateFrame').getBoundingClientRect(),x=clientX==null?0:clientX-r.left-r.width/2,y=clientY==null?0:clientY-r.top-r.height/2;
 k=clamp(k,1,10);
 atlas.x=x+(atlas.x-x)*k/atlas.k;atlas.y=y+(atlas.y-y)*k/atlas.k;atlas.k=k;
 if(k===1)atlas.x=atlas.y=0;
 placePlate()
}
function bookLocate(n,panorama){
 $('bookReader').close();$('cornerReader')?.close();closePanel();
 if(state.mode!=='mep')setMode('mep');
 selectNode(n.id,true);
 if(panorama)viewService(n)
}
function framePlateCode(id){
 const nodes=$$('[data-node="'+id+'"]',atlas.root);
 const row=nodes.find(x=>x.localName==='tr'),map=nodes.find(x=>x.localName==='text');
 const target=(plateAt(atlas.page).category==='点位表'?row:map)||row||map||nodes[0];
 if(!target)return;
 const r=$('plateFrame').getBoundingClientRect(),b=target.getBoundingClientRect();
 const x=b.x+b.width/2-r.x-r.width/2,y=b.y+b.height/2-r.y-r.height/2;
 const k=Math.min(6,Math.max(atlas.k,Math.min(innerWidth<600?3.3:1.8,atlas.k*r.width*.93/b.width)));
 Object.assign(atlas,{x:(atlas.x-x)*k/atlas.k,y:(atlas.y-y)*k/atlas.k,k});placePlate()
}
function choosePlateCode(id){
 const n=byCode.get(id);
 if(!n)return;
 atlas.code=id;highlightPlate();if(innerWidth<800||innerHeight<500||atlas.k>1)framePlateCode(id);
 $('bookCodes').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function highlightPlate(){
 const p=plateAt(atlas.page),n=byCode.get(atlas.code),row=$('bookDetails');
 for(const marker of $$('[data-node]',atlas.root))marker.classList.toggle('picked',marker.dataset.node===atlas.code);
 for(const b of $$('.bookCode',$('bookCodes')))select(b,b.dataset.point===atlas.code);
 row.replaceChildren();
 if(!n){
  row.append(el('span','hintBook',p.ids.length?(DB.standaloneBook?'点编号或图中标签，切换这处的透视图、定位表和系统图。':'点图中编号或标签，可在户型图和全景中查看位置。'):'按目录选图页，或搜索设备、房间及编号。'));
  return
 }
 const label=el('div','bookIdentity');
 const selected=btn('放大图中 '+n.id,null,n.id,'bookHere',()=>framePlateCode(n.id));selected.style.background=serviceTone(n);
 const inPlan=atlas.root.querySelector('.outside text[data-node="'+n.id+'"]');
 const what=el('div','',n.name);
 if(inPlan)selected.setAttribute('aria-label','放大画面外的平面标记 '+n.id);
 what.append(el('small','',(inPlan?'画外点见平面 · ':'')+serviceIdentity(n)+' · '+serviceLabel(n)));
 label.append(selected,what);row.append(label);
 const links=el('div','bookActions');
 for(const i of pointSheets(n.id)){
  const t=plateAt(i).category;
  if(!['点位表','透视定位','详图','系统图'].includes(t))continue;
  const b=btn(t+' · 第 '+i+' 页',null,(t==='透视定位'?'透视图':t)+' '+two(i),'bookJump',()=>showPlate(i,n.id));
  b.dataset.turn=i;select(b,i===p.page);links.append(b)
 }
 if(DB.standaloneBook){
  links.append(btn('居中显示 '+n.id,null,'放大位置','bookJump',()=>framePlateCode(n.id)));
  row.append(links);return
 }
 const change=activeNode(n)?'':'切至'+optionNames[n.var]+'并';
 const map=btn(change+'平面定位','map',change+'平面定位','goPoint',()=>bookLocate(n,false));
 const pano=btn(change+(n.h==null?'查看附近':'全景定位'),'pano',change+(n.h==null?'查看附近':'全景定位'),'goPano',()=>bookLocate(n,true));
 links.append(map,pano);row.append(links)
}
function plateWires(root){
 for(const img of $$('[data-frame]',root)){
  const key=img.dataset.frame;
  if(!DB.frames[key])throw Error('图页缺少底图 '+key);
  img.src=asset(DB.frames[key]);img.draggable=false
 }
 function action(m,f,label){
  m.setAttribute('role','button');m.setAttribute('tabindex','0');m.setAttribute('aria-label',label);
  m.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();f()}};
  m.onclick=e=>{e.stopPropagation();f()}
 }
 for(const a of $$('a[data-turn]',root))action(a,()=>showPlate(+a.dataset.turn),'翻至第 '+a.dataset.turn+' 页');
 for(const a of $$('a[data-rule]',root)){
  const rule=a.dataset.rule;
  if(!/^\d{4}\/art_\d+_\d+\.html$/.test(rule))continue;
  a.href='https://www.mohurd.gov.cn/gongkai/zc/wjk/art/'+rule;
  a.target='_blank';a.rel='noreferrer noopener'
 }
 for(const m of $$('text,td,span,b,i,strong,em',root)){
  const key=m.textContent.trim(),n=byCode.get(key);
  if(!n||!plateAt(atlas.page).ids.includes(key))continue;
  const click=()=>choosePlateCode(key),row=m.closest('tr')||m;
  if(row.dataset.node||m.closest('a'))continue;
  row.dataset.node=key;action(row,click,key+' '+n.name);
  if(m.localName==='text'&&m.previousElementSibling?.localName==='rect'){
   const box=m.previousElementSibling;box.dataset.node=key;box.onclick=click
  }
 }
}
async function showPlate(num,code=''){
 const p=plateAt(num);if(!p)return;
 atlas.page=num;atlas.code=p.ids.includes(code)?code:'';
 atlas.holds.clear();bookMenu(false);
 const shadow=atlas.root;
 if(!p.html&&DB.parts){
  shadow.textContent='正在载入第 '+num+' 页…';
  $('bookHeading').textContent=p.title;$('bookPage').textContent=two(num)+' / '+bookSections.length;
  $('bookCodes').replaceChildren();$('bookDetails').replaceChildren();
  try{await loadSection('plate'+num)}
  catch(e){
   if(atlas.page===num)shadow.replaceChildren(btn('重新载入',null,'重新载入本页','',()=>showPlate(num,code)));
   return
  }
  if(atlas.page!==num||atlas.code!==(p.ids.includes(code)?code:'')||!$('bookReader').open)return
 }
 shadow.innerHTML='<style>'+DB.album.css+
 ':host{display:block;line-height:1.53;text-align:left}.page{margin:0} [data-node],a[data-turn],a[data-rule]{cursor:pointer}'+
 '[data-node]:focus-visible,a:focus-visible{outline:3px solid #965324;outline-offset:3px}tr[data-node]:hover td,tr.picked td{background:#ffe6c8!important}'+
 'rect.picked{fill:#974124;stroke:#ffad58;stroke-width:.16em}text.picked{fill:#fff4c8;text-decoration:underline;text-decoration-thickness:0.09em}'+
 'span.picked,b.picked,i.picked,strong.picked{box-shadow:0 0 0 3px #e4a56b}a:hover{text-decoration:underline}</style>'+p.html;
 plateWires(shadow);
 $('bookHeading').textContent=p.title;$('bookPage').textContent=two(num)+' / '+bookSections.length;
 $('bookPrev').disabled=num===1;$('bookNext').disabled=num===bookSections.length;
 $('bookCategory').textContent=p.category+(p.frames.length?' · 正午底图':'');
 const bar=$('bookCodes');bar.replaceChildren();bar.hidden=!p.ids.length;
 for(const id of p.ids){
  const n=byCode.get(id),b=btn(id+' '+n.name,null,id,'bookCode',()=>choosePlateCode(id));
  b.style.setProperty('--tone',serviceTone(n));b.dataset.point=id;bar.append(b)
 }
 for(const b of $$('[data-sheet]',$('bookList'))){
  if(+b.dataset.sheet===num)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 highlightPlate();bookReveal();bookScale(1);
 $('bookCodes').querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'});
 if(code&&(innerWidth<600||innerHeight<500))framePlateCode(code);
 if($('bookDirectory').contains(document.activeElement)&&!$('bookDirectory').offsetWidth)$('bookToggle').focus()
}
function plateGestures(v){
 const pts=atlas.holds;
 let drag=false,dist=0,lastTap=null;
 const pinch=()=>{const [a,b]=[...pts.values()];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}};
 function pan(dx,dy){atlas.x+=dx;atlas.y+=dy;placePlate()}
 v.onwheel=e=>{e.stopPropagation();e.preventDefault();bookScale(atlas.k*Math.exp(-.0017*clamp(e.deltaY,-300,300)),e.clientX,e.clientY)};
 v.onpointerdown=e=>{
  if(e.button!==0)return;
  if(!pts.size)drag=false;
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===2){drag=true;dist=pinch().d}
 };
 v.onpointermove=e=>{
  const id=e.pointerId,a=pts.get(id);
  if(!a)return;
  if(!e.buttons&&e.pointerType==='mouse'){pts.delete(id);return}
  const b={x:e.clientX,y:e.clientY},dx=b.x-a.x,dy=b.y-a.y;
  if(!drag&&Math.hypot(dx,dy)<5)return;
  if(!v.hasPointerCapture(id))try{v.setPointerCapture(id)}catch{}
  drag=true;
  if(pts.size===2){
   const old=pinch();pts.set(id,b);const next=pinch();
   bookScale(atlas.k*next.d/Math.max(1,dist),old.x,old.y);
   pan(next.x-old.x,next.y-old.y);dist=next.d
  }else if(pts.size===1){pts.set(id,b);pan(dx,dy)}
 };
 v.onpointerup=e=>{
  pts.delete(e.pointerId);
  if(drag||e.composedPath().some(c=>c.dataset?.node||c.localName==='a')){lastTap=null;return}
  const t=performance.now();
  if(lastTap&&t-lastTap.t<330&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<25){
   bookScale(atlas.k>1?1:2.5,e.clientX,e.clientY);lastTap=null
  }else lastTap={t,x:e.clientX,y:e.clientY}
 };
 v.onpointercancel=e=>pts.delete(e.pointerId);
 v.addEventListener('click',e=>{if(drag&&e.detail){e.preventDefault();e.stopImmediatePropagation()}},true);
 const resizer=new ResizeObserver(()=>{if($('bookReader').open)placePlate()});resizer.observe(v)
}
function buildAlbum(){
 const d=el('dialog');d.id='bookReader';d.setAttribute('aria-label','水电图册');
 d.innerHTML='<div id="bookTop"><button id="bookToggle" aria-controls="bookDirectory"></button><span id="bookTitle">水电图册</span><div id="bookLabel" aria-live="polite"><span id="bookCategory"></span><strong id="bookHeading"></strong></div><div class="bookTurn"><button id="bookPrev"></button><span id="bookPage"></span><button id="bookNext"></button></div><button id="bookClose"></button></div>'+
 '<button id="bookShade" aria-label="收起目录" tabindex="-1"></button><nav id="bookDirectory" aria-label="水电图册目录"><label>'+icon('search')+'<input type="search" placeholder="查房间、设备或编号" aria-label="查房间、设备或编号" id="bookFind"></label><div id="bookList"></div></nav>'+
 '<div id="bookDesk"><div id="plateFrame" aria-label="图页，双击放大，拖动查看"><div id="bookPaper"></div></div><div id="bookScale"><button id="bookMinus"></button><button id="bookFit"></button><button id="bookPlus"></button></div></div>'+
 '<div id="bookFoot"><div id="bookCodes" aria-label="本页编号"></div><div id="bookDetails" aria-live="polite"></div></div>';
 document.body.append(d);atlas.root=$('bookPaper').attachShadow({mode:'open'});
 for(const [id,text,g,fn]of [
  ['Toggle','目录','grid',()=>bookMenu(!atlas.menu)],['Prev','上一页','back',()=>showPlate(atlas.page-1)],['Next','下一页','next',()=>showPlate(atlas.page+1)],['Close','关闭图册','close',()=>d.close()],
  ['Minus','缩小','minus',()=>bookScale(atlas.k/1.35)],['Plus','放大','plus',()=>bookScale(atlas.k*1.35)],['Fit','适合窗口',null,()=>bookScale(1)]]){
  const key='book'+id;if(g)caption(key,text,g,id==='Toggle'?text:'');else $(key).setAttribute('aria-label',text);
  $(key).onclick=fn
 }
 $('bookShade').onclick=()=>bookMenu(false);
 $('bookFind').oninput=bookList;
 d.onkeydown=e=>{
  if(e.key==='Escape'&&atlas.menu){e.preventDefault();bookMenu(false);$('bookToggle').focus();return}
  if(e.target===$('bookFind')||e.metaKey||e.ctrlKey||e.altKey)return;
  const action={ArrowLeft:'Prev',ArrowRight:'Next',PageDown:'Next',PageUp:'Prev','=':'Plus','+':'Plus','-':'Minus','0':'Fit'}[e.key];
  if(action){e.preventDefault();$('book'+action).click()}
 };
 d.onclose=()=>{atlas.holds.clear();if(atlas.origin?.isConnected)atlas.origin.focus?.({preventScroll:true})};
 plateGestures($('plateFrame'));atlas.ready=true
}
