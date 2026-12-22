// Fixture marks are emitted by fixturelist.py after checking the physical geometry.
// A supply mark can map to multiple diffusers or an equipment-mounted light.
const lumina=DB.fixtures;
const lightTopics=['基础照明','操作照明','间接与重点'];
const lumTone=['#5a6267','#995420','#6a587e'];
let lumPanel={src:'',cat:-1,scope:'all'};
function lightingLink(root,code=''){
 if(!lumina)return;
 const n=byCode.get(code);
 const tag=n?.kind==='light'?code:n?.kind==='switch'?n.links.find(i=>activeNode(byCode.get(i))):'';
 const b=row(root,'全屋灯具定位','bulb',()=>openLighting(tag),tag||'按房间看');
 b.dataset.action='lightingMap';return b
}
function lumData(s=state){
 return lumina.items.map((n,j)=>({...n,j,id:n.ids.find(k=>activeNode(byCode.get(k),s))})).filter(n=>n.id)
}
function openLighting(code=''){
 const list=lumData();
 const room=Object.entries(MEP.areas).find(([k,v])=>v[2].includes(state.room))?.[0]||'L';
 const id=code||({14:'L09',29:'L10',44:'L06',27:'L07',8:'L06',16:'E10',41:'E10',43:'E10',18:'B09',1:'R07',5:'G09',13:'P07',17:'K11',10:'K11',20:'PI3',22:'MI3'})[state.room];
 const chosen=list.find(n=>n.id===id)||list.find(n=>n.id[0]===room)||list[0];
 lumPanel={src:chosen.source,scope:'all',cat:-1};openPanel('lighting')
}
function lumView(item){
 const source=item.source,id=item.id;
 if(id==='E10'&&source.startsWith('玄关'))return 16;
 if(id==='G08'&&item.category===2)return 6;
 if(id==='K10')return 10;
 if(id==='L05')return 44;
 if(id==='R07'&&source.includes('Bedside'))return 28;
 return byCode.get(id).view
}
function sameTimePair(item,duo){
 entryToPhoto(lumView(item),duo)
}
function physicalType(k){
 const b=k.box,w=b[3]-b[0],h=b[4]-b[1];
 const len=Math.max(w,h),thick=Math.min(w,h);
 if(len>250&&thick<130)return '长 '+len+' mm';
 if(w===h)return '宽 '+w+' mm';
 return w+' × '+h+' mm'
}
function lumDiagram(active,items,plan){
 const full=[-160,-150,10240,10600],c=active.at;
 const [x,y,w,h]=plan==='all'?full:[Math.max(-150,Math.min(c[0]-2150,5790)),Math.max(-150,Math.min(c[1]-2230,5970)),4300,4510];
 // Never separate superimposed upper and lower luminaires artificially.
 const order=items.slice().sort((a,b)=>Number(a===active)-Number(b===active));
 let html=blueprint(state,{lite:true}),click='',sel='';
 const scale=w*.0224;
 for(const n of order){
  const [x1,y1,,x2,y2]=n.box,[mx,my]=n.at,live=n===active,ink=live?'#8d3518':lumTone[n.category];
  const dx=x2-x1,dy=y2-y1;
  const plate=dx<230&&dy<230?'<circle cx="'+mx+'" cy="'+my+'" r="'+Math.max(dx/2,scale*.47)+'" />':srect(x1,y1,dx,dy,'rx="8"');
  const style='fill="'+ink+'" stroke="'+ink+'" stroke-linejoin="round" stroke-width="'+(live?Math.max(42,scale*.25):Math.max(29,scale*.17))+'"';
  const label=esc(n.id+' '+n.name);
  click+='<g data-lum="'+n.j+'" role="button" aria-label="'+label+'" aria-pressed="'+live+'" tabindex="0" class="lumMarker"><title>'+label+'</title><g '+style+'>'+plate+'</g>';
  click+='<circle fill="transparent" cx="'+mx+'" cy="'+my+'" r="'+(scale*1.37)+'"/>';
  if(Math.max(dx,dy)>360)click+=srect(x1-scale*.53,y1-scale*.53,dx+scale*1.06,dy+scale*1.06,'fill="transparent"');
  click+='</g>';
  if(live){
   const atY=my>y+h*.22?my-scale*2.9:my+scale*2.9;
   const atX=clamp(mx,x+scale*2.65,x+w-scale*2.65);
   sel='<g pointer-events="none"><circle cx="'+mx+'" cy="'+my+'" r="'+scale*1.02+'" stroke="#fff" stroke-width="'+scale*.43+'" fill="none"/><circle cx="'+mx+'" cy="'+my+'" r="'+scale*1.02+'" stroke="'+ink+'" stroke-width="'+scale*.23+'" fill="none"/>'+
   '<path d="M'+mx+' '+my+'L'+atX+' '+atY+'" fill="none" stroke="'+ink+'" stroke-width="'+scale*.13+'"/>'+
   srect(atX-scale*2.37,atY-scale*1.08,scale*4.74,scale*2.16,'rx="'+scale*.8+'" fill="'+ink+'"')+stext(atX,atY,n.id,'fill="#fff" font-size="'+scale*1.37+'" font-weight="620"')+'</g>'
  }
 }
 return '<svg viewBox="'+[x,y,w,h].join(' ')+'" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="灯具位置，选择灯具查看位置与照明用途">'+html+click+sel+'</svg>'
}
function fillLighting(root){
 const all=lumData(),ui=lumPanel;
 let shown=all.filter(d=>ui.cat<0||d.category===ui.cat);
 const active=shown.find(k=>k.source===ui.src)||shown[0],n=byCode.get(active.id),room=n.room;
 ui.src=active.source;
 const board=el('div','lumBoard'),copy=el('section','lumCopy');
 root.append(board,copy);
 const choose=(j,menu=false)=>{
  const node=all.find(q=>q.j===Number(j));if(!node)return;
  ui.src=node.source;
  if(ui.cat!==-1&&node.category!==ui.cat)ui.cat=-1;
  populate(true);
  if(menu)root.querySelector('.lumChoose')?.focus({preventScroll:true})
 };
 const items=lightTopics.map((title,i)=>[i,title.replace('照明','')]);
 const filters=segment(board,'灯具用途',[[-1,'全部 '+all.length],...items],ui.cat,v=>{
  ui.cat=Number(v);ui.scope='all';
  if(ui.cat>=0&&ui.cat!==active.category)ui.src=all.find(q=>q.id[0]===room&&q.category===ui.cat)?.source||'';
  populate(true)
 });
 filters.classList.add('lumFilters');
 const art=el('div','lumArt');
 art.innerHTML=lumDiagram(active,shown,ui.scope);
 art.onclick=e=>{const b=e.target.closest('[data-lum]');if(b)choose(b.dataset.lum)};
 art.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target.matches('[data-lum]')){e.preventDefault();let k=e.target.dataset.lum;choose(k);root.querySelector('[data-lum="'+k+'"]')?.focus({preventScroll:true})}};
 board.append(art);
 board.append(btn(ui.scope==='all'?'放大所选区域':'查看全屋','map',ui.scope==='all'?'放大局部':'查看全屋','lumExpand',()=>{ui.scope=ui.scope==='all'?'near':'all';populate(true)}));
 const locate=el('select','lumChoose');locate.setAttribute('aria-label','按房间选择灯具');
 for(const [k,[title]]of Object.entries(MEP.areas)){
  const subset=shown.filter(d=>d.id[0]===k);
  if(!subset.length)continue;
  const group=el('optgroup');group.label=title;
  for(const d of subset)group.append(new Option(d.id+' · '+d.name,d.j,false,d===active));
  locate.append(group)
 }
 locate.onchange=()=>choose(locate.value,true);
 copy.append(locate);
 const tag=el('small','lumRoom',MEP.areas[room][0]+'　/　'+lightTopics[active.category]);
 tag.style.color=lumTone[active.category];copy.append(tag);
 copy.append(el('h3','lumName',active.name));
 const stats=el('dl','joinData');
 const [fx,fy,fz]=active.at;
 for(let [t,v]of [['灯面中心离地',fz+' mm'],['图面 X / Y',fx+' / '+fy],['灯面外廓',physicalType(active)]])stats.append(el('dt','',t),el('dd','',v));
 copy.append(stats);
 let linked=all.filter(d=>d.id===n.id);
 let adjacent=all.filter(d=>d.id!==n.id&&Math.hypot(d.at[0]-fx,d.at[1]-fy)<220);
 if(linked.length+adjacent.length>1){
  const nav=el('nav','lumStack');nav.setAttribute('aria-label','同点位或平面位置接近的灯具');
  for(const sib of [...linked,...adjacent])nav.append(select(btn(sib.name,null,sib.name,'',()=>choose(sib.j)),sib===active));
  copy.append(nav)
 }
 const controls=active.local||MEP.nodes.filter(q=>q.kind==='switch'&&activeNode(q)&&q.links.includes(n.id)).map(q=>q.id+' '+q.name).join('、')||'待定';
 let tip=n.about||'随对应空间的使用需求确认灯型和开关。';
 if(n.id==='L07'||n.id==='L08')tip='两盏对准薄框纸本画，距沙发墙 360 mm，沿墙间距 720 mm。电视侧靠板后线性光反射。';
 if(n.id==='L06')tip='主灯位于 3,370 mm 净宽的中线。平顶配封闭双眼皮边吊，风口沿阳台侧布置。';
 if(n.id==='D03')tip='吊灯居中对应餐桌。图册 D03 标的是顶面出线位置，灯面在下方。';
 if(n.id==='T06'&&active.local)tip='梳妆台灯为桌面设备，照明由自身开关控制。';
 if(n.id==='G08'&&active.local)tip='床头柔光带与顶灯分开控制，按使用需求确认开关形式。';
 copy.append(el('p','joinText',tip),el('p','joinHint joinText','拟用控制　'+controls));
 const ops=el('div','joinActions');
 row(ops,'看实景图','photo',()=>typeof finishedLibrary!=='undefined'&&finishedLibrary?showStudio(lumView(active)):sameTimePair(active,false),two(lumView(active)));
 row(ops,nightHour(state)?'比昼夜':'比开关灯','compare',()=>sameTimePair(active,true));
 copy.append(ops);
 note(copy,clock(state.t)+'　'+(nightHour(state)?'夜间只展示开灯效果。':'比对按当前时间切换全屋灯光。')+'用途筛选只控制图上的标记。');
 row(copy,'水电定位 · '+n.name,'map',()=>entryToMEP(n.id),n.id);
 row(copy,'打开对应图册','book',()=>openAlbum(n.id),n.id);
 note(copy,'本方案共 '+all.length+' 处灯面，合并为 '+new Set(all.map(d=>d.id)).size+' 个照明编号。数字为模型尺寸，灯带按段计。电气图可用一个编号表示同组灯具，施工前按实物确定开孔和接线。')
}
