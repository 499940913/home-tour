// Low-height outlines, CAD mm. Separate rehearsal so no door, camera or
// comparison state in the visit changes as the user reviews a route.
const cleanCases=[['storage','阳台高柜'],['balcony','阳台中央'],['living','电视柜前'],['sofa','沙发窗侧'],['hall','卧室过道'],['guest','次卧床边'],['master','主卧床边'],['m_dress','衣帽间'],['entrance','入户门内'],['kitchen','厨房灶前'],['k_sink','水槽前']];
let targetClean='sofa',pullClean=false,cleanProgress=1;
function fillCourses(root){
 const line=el('div','walk-choice'),dest=el('select'),name=el('label','','清扫位置');
 name.htmlFor=dest.id='botPlace';dest.dataset.action='botPlace';
 for(const [key,title]of cleanCases)dest.append(new Option(title,key));
 dest.value=targetClean;line.append(name,dest);
 let enlarge=btn(expandedPlan?'缩小路线':'放大路线',expandedPlan?'unfull':'full','', '',()=>{expandedPlan=!expandedPlan;size()});
 line.append(enlarge);root.append(line);
 function size(){
  $('sheet').classList.toggle('enlarged',expandedPlan);
  const t=expandedPlan?'缩小路线':'放大路线';
  enlarge.innerHTML=icon(expandedPlan?'unfull':'full');enlarge.setAttribute('aria-label',t);enlarge.title=t
 }
 size();
 const floor=el('div','plan-stage course');root.append(floor);
 const c=el('div','knob route-knob'),l=el('label','','试走进度'),v=el('output'),s=el('input');
 l.htmlFor=s.id='botSlider';v.htmlFor=l.htmlFor;
 s.type='range';s.min=0;s.max=1000;s.step=1;s.value=Math.round(cleanProgress*1000);
 s.setAttribute('aria-label','试走进度');s.dataset.action='botSlider';
 c.append(l,v,s);root.append(c);
 const seg=segment(root,'座椅位置',[[false,'收拢座椅'],[true,'拉开座椅']],pullClean,k=>{pullClean=k;draw()});
 const status=note(root,'');
 let route,traveler,trace;
 const scrub=()=>{
  cleanProgress=+s.value/1000;
  const length=trace.getTotalLength(),traveled=length*cleanProgress,loc=trace.getPointAtLength(traveled);
  traveler.setAttribute('transform','translate('+loc.x+' '+loc.y+')');
  trace.setAttribute('stroke-dasharray',traveled+' '+(length+5));
  s.style.setProperty('--value',(cleanProgress*100)+'%');
  const t=cleanProgress===0?'基站':cleanProgress===1?'已到达':(traveled/1000).toFixed(1)+' m';
  v.textContent=t+' / '+(route.length/1000).toFixed(1)+' m';
  s.setAttribute('aria-valuetext',v.textContent)
 };
 function draw(){
  const configuration={...state,...originals,slide:state.slide,push:state.push,openbook:state.openbook,bench:pullClean?470:0};
  const key=sectionID(state)+Number(state.slide)+Number(pullClean);
  route=DB.courses.states[key][targetClean];
  const series=[...DB.courses.start.guide,...route.path],end=series.at(-1),trail=series.map((xy,i)=>(i?'L':'M')+xy.join(' ')).join('');
  let svg=blueprint(configuration,{lite:true});
  svg+=srect(1050,2175,1640,2460,'fill="#c7956b" fill-opacity=".32" rx="80"')+stext(1860,3865,'地毯','fill="#80512e" font-size="320" font-weight="500"');
  svg+='<path d="'+trail+'" stroke="#166656" stroke-opacity=".14" stroke-width="348" fill="none" stroke-linejoin="round" stroke-linecap="round"/>';
  svg+='<path d="'+trail+'" stroke="#307064" stroke-width="36" stroke-dasharray="70 55" fill="none"/>';
  svg+='<path class="progress" d="'+trail+'" stroke="#106255" stroke-width="65" stroke-linejoin="round" stroke-linecap="round" fill="none"/>';
  svg+='<circle cx="5900" cy="1074" r="155" fill="#9a5634"/>'+stext(5520,579,'基站','font-size="306" font-weight="600" fill="#783921" stroke="#fffbf5" stroke-width="58" paint-order="stroke"');
  svg+='<circle cx="'+end[0]+'" cy="'+end[1]+'" r="245" fill="none" stroke="#0a5a4b" stroke-width="32"/>';
  svg+='<g class="bot"><circle r="174" fill="#19695b" stroke="white" stroke-width="33"/><circle r="54" fill="#fffefa"/></g>';
  floor.innerHTML='<svg role="img" aria-label="阳台基站至'+dest.selectedOptions[0].textContent+'的路线" class="plan-svg" xmlns="http://www.w3.org/2000/svg" viewBox="-240 -175 10400 10830">'+svg+'</svg>';
  traveler=floor.querySelector('.bot');trace=floor.querySelector('.progress');
  status.textContent='机身直径 348 mm，高 94 mm。'+(targetClean==='sofa'?'沙发全封脚，路线到靠窗一侧，避开地毯。':targetClean==='living'?'电视矮柜封脚到地，只清扫柜前硬地。':'离站后避开地毯、收拢的帘布与两卫湿区。');
  Array.from(seg.children).forEach((b,i)=>select(b,!!i===pullClean));
  scrub()
 }
 s.addEventListener('input',scrub);s.addEventListener('change',scrub);
 dest.onchange=()=>{targetClean=dest.value;draw()};draw();
 const place='两卫内置，主卫'+(state.slide?'侧移':'平开')+'门。';
 details(root,'路线条件',[place+'按卧室门打开、入户门和柜门关闭时试走。这里只模拟座椅收放，不改动看房中的开合位置。','浅绿色带为机身宽度，线段为中心轨迹。按模型底部 10 mm 网格寻路，再逐段核对构件。能到达指定位置不代表能覆盖整块地面。','导向脚内距 364 mm，机身两侧名义各余 8 mm。实际回充、转向和越障取决于基站及机型。']);
 checkDock(root);
 row(root,'查看阳台家政区','cursor',()=>goRoom(18,true));
 row(root,'户型与视点','map',()=>openPanel('plan'))
}


// Exact dock geometry comes from the swept hulls, independently of the tour.
// Offset here is a parallel translation of the approach line, not navigation AI.
function checkDock(root){
 const d=DB.courses.start;
 const part=details(root,'回充余量 · 放大检查',null);
 const [x,y]=d.guide[0],r=d.diameter/2;
 const mark=el('div','dockFigure'),knob=el('div','knob route-knob'),l=el('label','','横向偏移'),v=el('output'),s=el('input');
 l.htmlFor=s.id='dockBias';s.setAttribute('aria-label','回充中心线横向偏移');
 s.type='range';s.min=-18;s.max=18;s.step=1;s.value=0;
 const controls=el('div','centering'),line=el('span');
 line.setAttribute('role','status');
 controls.append(line,btn('回到基站中线','center','居中','',()=>{s.value=0;render()}));
 knob.append(l,v,s);part.append(mark,controls,knob);
 note(part,'左图为停靠位置，右图放大靠得最近的支脚。支脚起点在机身圆心后方 27 mm，圆弧到支脚的最近距离略大于把两侧当直墙时的 8 mm。');
 note(part,'只试算整段平移。横偏 11 mm 时机身会碰支脚，先用选定机型试回充，再封侧板。');
 function render(){
  const [bias,gap]=d.offsets[(+s.value)+18],side=bias<=0?0:1;
  const ink=gap<=0?'#ab462a':'#196556',fill=gap<=0?'#e0b39f':'#add1c4';
  const focus=side===0?896:1252;
  const core='<path d="'+pathsOf([...d.feet,d.back])+'" fill="#534d46"/><circle cx="'+x+'" cy="'+(y+bias)+'" r="'+r+'" fill="'+fill+'" fill-opacity=".75" stroke="'+ink+'" stroke-width=".95"/>';
  const target='<rect x="5901" y="'+(focus-32)+'" width="70" height="64" rx="6" stroke="'+ink+'" fill="none" stroke-width="3"/>';
  mark.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 470" role="img" aria-label="直线回充轨迹与靠近的导向脚">'+
   '<svg x="0" y="0" width="590" height="470" viewBox="5610 838 730 472">'+core+
   '<path d="M5620 1074H6110" stroke="#68665e" stroke-width="2" stroke-dasharray="13 11"/>'+
   '<path d="M5620 '+(y+bias)+'H5900" stroke="'+ink+'" stroke-width="3.6"/><circle cx="5900" cy="'+(y+bias)+'" r="9" fill="'+ink+'"/>'+target+'</svg>'+
   '<svg x="604" y="42" width="391" height="386" viewBox="5901 '+(focus-32)+' 70 64"><rect x="5901" y="'+(focus-32)+'" width="70" height="64" fill="#fffefa"/>'+core+
   '<rect x="5901.3" y="'+(focus-31.7)+'" width="69.4" height="63.4" stroke="'+ink+'" stroke-width=".6" fill="none"/></svg></svg>';
  v.textContent=bias===0?'居中':(bias<0?'向图上 ':'向图下 ')+Math.abs(bias)+' mm';
  line.style.color=ink;line.textContent=(gap>0?'最近余量 ':'与支脚重叠 ')+Math.abs(gap).toFixed(1)+' mm';
  s.setAttribute('aria-valuetext',v.textContent+'，'+line.textContent)
 }
 s.oninput=render;render()
}

