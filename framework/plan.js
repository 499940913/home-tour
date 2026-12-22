const routeGroups=[
 ['客餐厨与入户',[8,14,27,29,45,39,9,26,37,41,43,17,10,33,11,16,24,42,44]],
 ['阳台与次卧',[7,30,31,18,19,25,38,5,6]],
 ['主卧与衣帽间',[1,28,32,4,36,15]],
 ['过道与双卫',[12,20,13,23,35,21,22,2,40,3,34]]
];
const mainViews=[8,14,9,10,11,7,5,6,1,4,12,13,15,2,3];
const filmOrder=[8,42,43,17,41,44,45,16,7,31,18,19,5,6,25,38,30,14,27,29,39,9,26,37,11,24,10,33,12,20,13,23,35,15,1,32,28,21,22,2,3,40,34,4,36];
let planLayer=0,planScale=1,planTab='views',expandedPlan=false;
const srect=(a,b,x,z,opt='')=>'<rect x="'+a+'" y="'+b+'" width="'+x+'" height="'+z+'" '+opt+'/>';
const stext=(x,y,str,opts='')=>'<text x="'+x+'" y="'+y+'" dominant-baseline="central" text-anchor="middle" '+opts+'>'+esc(str)+'</text>';
const pathsOf=seq=>seq.map(loop=>'M'+loop.map(pt=>pt.join(',')).join('L')+'Z').join('');
const sectionID=s=>'00';
function blueprint(s,opt={}){
 const db=DB.symbols,scale=opt.cad?1:0,lite=!!opt.lite,showOutline=scale===1;
 const path=db.walls[sectionID(s)],orig=opt.raw;
 let out='',sx=9920/974,sy=10350/1016;
 if(showOutline||orig)out+='<image x="'+(-131*sx)+'" y="'+(-133*sy)+'" width="'+(1288*sx)+'" height="'+(1284*sy)+'" preserveAspectRatio="none" href="'+asset(DB.cad)+'"/>';
 if(orig)return out;
 const ink=showOutline?'#ffb866':(lite?'#787668':'#4f4d45');
 if(!showOutline)out+='<path fill="'+(lite?'#fbfaf8':'#fffefa')+'" d="M0 0H9920V7230H8280V8170H4170V10350H0Z"/>';
 const tones={piece:['#ebe5da','#aca79a'],top:['#e2dfd6','#c4bbaf'],seat:['#fcfaf5','#bdb5aa'],pillow:['#f0ebe4','#c8c0b2'],appliance:['#e9e5dc','#a39c91'],tray:['#e7e3da','#b9b0a3'],front:['#afa89b','#8b8174'],bedding:['#f2eee6','#c3b6a6'],leaf:['#9c866a','#8b745a'],partition:['#adcad1','#67969b'],privacy:['#d2e1da','#65928f'],bowl:['#fdfdf9','#a5a297'],drain:['#9d9a91','#747365'],ring:['#655f58','#4e4a45'],drape:['#dbcebd','#b8a58d']};
 const order=['piece','top','appliance','tray','front','seat','bedding','pillow','bowl','ring','partition','drain','privacy','leaf','rack','drape','finish','screen','overhead'];
 let symbols='';
 for(let layer of order)for(let [g,kind,coords,n] of db.parts){
  if(layer!==kind||!visibleGroup(g,s))continue;
  const dev=DB.hardware.devices[g];
  let m=matrixFor(g,dev&&s[dev[0]]==null?{...s,[dev[0]]:0}:s),a=coords.map(([x,y])=>{let p=vs3(x/1000,0,y/1000).applyMatrix4(m);return [Math.round(p.x*1000),Math.round(p.z*1000)]});
  const clr=tones[kind]||tones.piece;
  // A drawer is seen in plan only past the refrigeration envelope.
  if(kind==='tray'&&(!s.iceDraw||(s.iceDraw<0)!==(g==='iceLower')))continue;
  if(kind==='finish'||kind==='screen'||kind==='overhead'){
   const shade=showOutline?'#75d5fb':kind==='finish'?'#966b41':kind==='screen'?'#483f37':'#8a714e';
   const over=kind==='overhead';
   symbols+='<path d="'+pathsOf([a])+'" fill="'+(over||showOutline?'none':shade)+'" stroke="'+shade+'" stroke-width="'+(over?10:6)+'" '+(over?'stroke-dasharray="45 25"':'')+'/>';
   continue
  }
  const edge=showOutline?(kind==='leaf'?'#ffaf54':'#75d5fb'):clr[1];
  symbols+='<path d="'+pathsOf([a])+'" fill="'+(showOutline?'none':kind==='bedding'&&n.startsWith('Linen throw')?'#e2d8cb':clr[0])+'" stroke="'+edge+'" stroke-width="'+(kind==='leaf'||kind==='partition'?34:showOutline?22:17)+'" stroke-linejoin="round"/>';
 }
 out+='<g opacity="'+(lite?.66:showOutline?.88:1)+'">'+symbols+'</g>';
 out+='<path d="'+pathsOf(path)+'" fill="'+ink+'" fill-rule="evenodd" fill-opacity="'+(showOutline?.25:lite?.62:1)+'" stroke="'+ink+'" stroke-linejoin="round" stroke-width="'+(showOutline?29:7)+'"/>';
 let windows='',arc='';
 for(let [{axis,range,center,name}]of db.openings.map(o=>[o])){
  if(!name.includes('窗'))continue;
  const [a,b]=range,axisX=axis==='x',x=axisX?a:center,y=axisX?center:a,inner=name==='次卧内窗';
  let col=showOutline?'#7effd1':lite?'#729b9c':'#478682',w=b-a;
  windows+='<g transform="translate('+x+' '+y+') rotate('+(axisX?0:90)+')">';
  if(!inner||!s.push)windows+=srect(0,-51,w,102,'fill="'+(showOutline?'none':'#d8e9e9')+'" stroke="'+col+'" stroke-width="25"');
  if(inner&&!s.push&&s.upper>2){
   const depth=Math.round(center-DB.foldpass.range[Math.round(s.upper*4)][1]);
   windows+=srect(52,-depth,w-104,depth,'fill="none" stroke="'+col+'" stroke-width="20" stroke-dasharray="64 48"');
  }
  windows+='</g>';
 }
 if(!showOutline)for(let k of ['drape','bayDrape'])if(s[k])for(let [x,y,x1,y1]of DB.drapes.envelopes[k][s[k]]){
  const center=(y+y1)/2;
  windows+=srect(x,center-42,x1-x,84,'fill="#b48962" fill-opacity=".85"');
 }
 // The return leaves fold into the shower. Trace the joint on the wet side.
 let sweepD='';
 for(const [g,kind,p] of db.parts){
  if(!hinges[g] || !visibleGroup(g,s) || (kind!=='leaf' && g!=='publicGlass')) continue;
  const [x,y]=hinges[g], [a,b]=g==='publicGlass'?DB.hardware.joint:
   p.reduce((v,z)=>Math.hypot(z[0]-x,z[1]-y)>Math.hypot(v[0]-x,v[1]-y)?z:v);
  for(let i=0;i<=16;i++){
   const pt=vs3(a/1000,0,b/1000).applyMatrix4(matrixFor(g,{[g]:i/16}));
   sweepD+=(i?'L':'M')+Math.round(pt.x*1000)+' '+Math.round(pt.z*1000)
  }
 }
 arc='<path d="'+sweepD+'" fill="none" stroke-width="22" stroke="'+(showOutline?'#ffca78':'#aa9d8d')+'" stroke-dasharray="73 42"/>';
 out+=windows+arc;
 if(showOutline){
  out+='<path d="M8060 4300H9680M8060 4460H9680" stroke="#ff7373" fill="none" stroke-dasharray="64 44" stroke-width="32"/>';
  out+='<g fill="none" stroke-width="31" stroke="#ff9890"><circle cx="5316" cy="6090" r="199"/><circle cx="1690" cy="10204" r="191"/></g>';
 }
 return out
}
function mapSymbols(s){
 let list=[],out='',used=[];
 const by=[s.room,...mainViews.filter(k=>k!==s.room)];
 for(let k of by){
  let r=rooms[k-1],active=k===s.room;
  const lens=active&&s.mode==='photo'?checkedView(s):stationPose(s,k);
  let x=lens.x*1000,z=lens.z*1000,a=r[4];
  if(active&&s.mode==='live'&&moved){x=pose.x*1000;z=pose.z*1000}
  if(used.some(([u,v])=>Math.hypot(x-u,z-v)<832))continue;
  if(active&&['live','pano'].includes(s.mode))a=pose.yaw;
  let fill=active?'#8b5032':'#fffefa',ink=active?'#fff':'#302d28';
  let dot='<g role="button" tabindex="0" aria-label="'+two(k)+' '+esc(r[0])+'" data-point="'+k+'" class="mapSpot'+(active?' active':'')+'" transform="translate('+x+' '+z+')">';
  if(active)dot+='<path d="M0 0 L-650 -1350 Q0 -1670 650 -1350 Z" fill="#af6236" opacity=".22" transform="rotate('+a+')"/>';
  dot+='<circle r="480" fill="transparent"/><circle r="'+(active?371:320)+'" fill="'+fill+'" stroke="'+(active?'#fff':'#4e4941')+'" stroke-width="'+(active?47:29)+'"/>'+stext(0,-2,two(k),'font-size="342" font-weight="620" fill="'+ink+'"')+'</g>';
  used.push([x,z]);list.unshift(dot)
 }
 out+=list.join('');
 out+='<g transform="translate(9030 8650)" fill="#514b42"><path d="M0 318L-134 -95 0 -34 134 -95Z"/>'+stext(0,640,'北','font-size="277" font-weight="550"')+'</g>';
 return out
}
function planSvg(s,opt={}){
 const frame=opt.raw?'-1334 -1355 13118 13082':opt.cad?'-180 -175 10290 10710':'-240 -175 10400 10830';
 return '<svg class="plan-svg" role="group" aria-label="'+(opt.raw?'用户提供的 CAD 截图':opt.cad?'剖切轮廓与 CAD 叠图':'房间与视点')+'" xmlns="http://www.w3.org/2000/svg" viewBox="'+frame+'">'+blueprint(s,opt)+(opt.points?mapSymbols(s):'')+'</svg>'
}
function fillPlan(root){
 root.replaceChildren();
 $('sheet').classList.toggle('enlarged',expandedPlan);
 segment(root,'平面图层',[[0,'户型与视点'],[1,'叠图核对'],[2,'CAD 原图']],planLayer,t=>{planLayer=t;fillPlan(root)});
 dimensionLink(root);
 const floor=el('div','plan-stage'+(planLayer?' cadOn':''));
 floor.innerHTML=planSvg(state,{points:planLayer===0,cad:planLayer===1,raw:planLayer===2});
 root.append(floor);
 for(let g of $$('.mapSpot',floor)){
  g.onclick=()=>goRoom(+g.dataset.point,true);
  g.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();g.onclick()}}
 }
 let options=el('div','plan-focus'),label=el('span','',planLayer===0?'图上为阳台侧 · 图下为入户侧':planLayer===1?'橙色为模型墙体 · 红虚线为尺寸链':'用户提供的平面截图');
 options.append(label,btn(expandedPlan?'缩小平面':'展开平面',expandedPlan?'unfull':'full',expandedPlan?'缩小':'放大','',()=>{expandedPlan=!expandedPlan;fillPlan(root)}));root.append(options);
 if(planLayer){
  row(root,'用当前模型核对 CAD','layer',openSurvey,'全屏叠图');
  note(root,'主卫背墙按原图白线 Y3750–3870 试排。原图尺寸链与白线有出入，现场需复尺。两卫台盆均在门内。','aside-note warn');
  if(planLayer===2)root.append(btn('保存 CAD 原图','save','保存 CAD 截图','linkrow',()=>saveAs(asset(DB.cad),'CAD-平面截图.png')));
  const pad=el('details','note-details');pad.open=true;
  pad.append(el('summary','','门窗与连通口 · 13 处'));
  for(let op of DB.symbols.openings){
   let row=el('div','detail-row');row.append(el('b','',op.name),el('span','',op.width+' mm'));pad.append(row);
   note(pad,op.note+' '+op.axis.toUpperCase()+' '+op.range.join('–')+'。')
  }
  root.append(pad);
  let d=el('details','note-details');d.append(el('summary','','核对口径与待复尺项'));
  note(d,'CAD 截图从左上角起算，X 向图右，Y 向图下。外框按四组尺寸总长 9920 × 10350 毫米建立。图上侧按南向模拟，图右按西向，真北偏角待确认。');
  note(d,'对照截图中的两端读数，开口端点差约 0–21 毫米，细线本身就占约 1–2 像素。入口开向、墙垛、窗高、主卫背墙与管井需复尺。');
  note(d,'原合同图的避难空间须保留功能。封窗、改变轻墙、厨房敞开和机电点位均属设计比选，须由现场专业人员和物业确认。');
  for(let [title,dist] of DB.audit.dimensions){let r=el('div','detail-row');r.append(el('b','',title),el('span','',dist+' mm'));d.append(r)}
  root.append(d);
  root.append(btn('回到户型视点','map','回到户型与视点','cta',()=>{planLayer=0;fillPlan(root);root.scrollTop=0}));
 }else{
  row(root,'扫拖路线','map',()=>openPanel('courses'),'11 处');
  for(let [label,ids]of routeGroups){
   rule(root,label);let list=el('div','roomsList');
   for(let i of ids){
    const b=select(btn(two(i)+' '+nameOf(i),null,nameOf(i),'pointBtn',()=>goRoom(i,true)),state.room===i);
    b.prepend(el('i','',two(i)));b.dataset.room=i;list.append(b)
   }
   root.append(list)
  }
 }
}

