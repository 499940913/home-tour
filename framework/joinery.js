// Same measured drawings and IDs as the printable service booklet.
const detailsByRoom=DB.cabinet.tabs;
let selectedCabinet='sink',selectedTerminal='K06';
function detailFor(id){
 return Object.keys(detailsByRoom).find(k=>detailsByRoom[k].ids.includes(id))
}
function openCabinet(id=''){
 selectedCabinet=detailFor(id)||'sink';
 selectedTerminal=detailFor(id)?id:detailsByRoom[selectedCabinet].ids[0];
 openPanel('joinery')
}
function cabinetInfo(root,n){
 const id=detailFor(n?.id);
 if(id)row(root,'查看'+detailsByRoom[id].title,'map',()=>openCabinet(n.id))
}
function fillJoinery(root){
 const card=detailsByRoom[selectedCabinet],info=el('div','joinery-info'),box=el('div','joinery-canvas');
 const choices=(title,options,current,fn)=>{
  const l=el('label','walk-choice',title),s=el('select');
  s.setAttribute('aria-label',title);
  for(const [k,label] of options){
   const o=el('option','',label);o.value=k;o.selected=k===current;s.append(o)
  }
  s.onchange=()=>fn(s.value);l.append(s);return l
 };
 const diagramSelect=choices('详图',Object.entries(detailsByRoom).map(([k,a])=>[k,a.title]),selectedCabinet,k=>{
  selectedCabinet=k;selectedTerminal=detailsByRoom[k].ids[0];populate(false);
  root.querySelector('select')?.focus({preventScroll:true})
 });
 const pickPoint=choices('点位',card.ids.map(k=>[k,k+'　'+byCode.get(k).name]),selectedTerminal,k=>update(k));
 const graph=el('div','joinery-drawing');
 graph.innerHTML=card.svg;
 let svg=graph.querySelector('svg');
 svg.setAttribute('role','img');svg.setAttribute('aria-label',card.title+'。'+card.orientation);
 const markList=new Map();
 for(let t of svg.querySelectorAll('text')){
  const key=t.textContent.split(' ')[0];
  if(!card.ids.includes(key))continue;
  markList.set(key,t);t.dataset.terminal=key
 }
 // Hit test in CSS pixels so the radius stays usable after phone rotation.
 graph.onclick=e=>{
  let hit='',near=22;
  for(let [key,t] of markList){
   let b=t.getBoundingClientRect();
   let dist=Math.hypot(e.clientX-b.x-b.width*.5,e.clientY-b.y-b.height*.5);
   let shape=t.previousElementSibling;
   if(e.target===t||shape?.tagName.toLowerCase()==='rect'&&e.target===shape){hit=key;break}
   if(dist<near){near=dist;hit=key}
  }
  if(hit)update(hit)
 };
 const title=el('div','joinery-orient',card.orientation);
 const detail=el('div','joinery-reading');
 function update(id){
  selectedTerminal=id;let n=byCode.get(id);pickPoint.querySelector('select').value=id;
  for(let [key,t]of markList)t.classList.toggle('chosen',id===key);
  svg.querySelector('.current-plate')?.remove();
  let t=markList.get(id);
  if(t){
   const b=t.getBBox(),ring=document.createElementNS('http://www.w3.org/2000/svg','rect');
   let px=b.height*.25;
   for(const [k,val]of Object.entries({x:b.x-px*1.95,y:b.y-px*1.55,width:b.width+px*3.9,height:b.height+px*3.1,rx:px,fill:'none',stroke:'#242920','vector-effect':'non-scaling-stroke','stroke-width':2,'pointer-events':'none','class':'current-plate'}))ring.setAttribute(k,val);
   svg.append(ring)
  }
  const top=el('div','svcTitle'),tag=el('span','svcTag',n.id);
  tag.style.background=serviceTone(n);top.append(tag,el('strong','',n.name));
  detail.replaceChildren(top,el('div','svcWhere',n.zone+' · 中心高 '+serviceLabel(n)));
  note(detail,n.about);
  let c=el('div','miniRow');
  row(c,'回平面','map',()=>{closePanel();selectNode(n.id,true)});
  row(c,'全景定位','cursor',()=>{closePanel();viewService(n)});
  detail.append(c)
 }
 box.append(graph,title);
 info.append(diagramSelect,pickPoint,detail);
 note(info,card.copy);note(info,'编号对应水电图。图示为预留位置，设备、管件与安装尺寸需复核。');
 root.append(box,info);
 update(selectedTerminal);
}

