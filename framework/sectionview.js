// Sections are computed by sections.py from the same triangles that are picked
// with the ruler. CAD distances are face projections, with a shared millimetre scale.
function currentCut(key,s=state){
 return key==='G'&&s.push?'GT':key
}
const cutLabels={
 L:[['L1',2240,'墙间'],['L10',1110,'坐姿'],['L3',-334,'柜到沙发']],
 D:[['D1',2190,'墙间'],['D4',-332],['D3',-332],['D5',-332]],
 E:[['E2',-332],['D3',-332]],
 B:[['B3',1190,'柜门至舱门']],
 K:[['K5',1910,'',9130,1910],['K4',-340],['K3',-340]],
 G:[['G2',2100,'室内'],['G4',-338,'床垫'],['G6',344,'',1710,-268]],
 R:[['R2',-334,'床垫'],['R5',1030],['R11',900,'',3140,1330]],
 M:[['M3',-332,'内置'],['M7',1090,'',4820,1370]],
 P:[['P3',-332,'内置'],['P7',1030,'',7140,1440]],
 PB:[['P5',-332,'台面'],['P6',920,'盆内',4775,1410]],
 T:[['T1',-332,'墙间'],['T3',1390,'柜门间']]
};
const cutMemo={
 L:'上方是两面墙之间的宽度。中线从电视屏幕量到 14 号视点的眼睛。下方从矮柜前沿量到坐垫外沿，包含边几。浅灰色是剖切线后方的沙发脚。',
 D:'下方从左到右分别是椅背与餐边台面间距、餐桌宽、餐凳至公卫墙的间距。椅凳按收回位置计算，浅灰色为剖切线后方的支脚和吊索。',
 E:'从左到右是内嵌冰箱、餐岛、水槽侧地柜。标注按冰箱关门时的外沿量取。',
 B:'从图左边的工具柜看到右边的洗衣舱门。窗下柜靠次卧一侧，在这道剖切线之后。',
 K:'吊柜门板到后墙 330 mm，台面深 650 mm，两者相差 320 mm。下方从餐岛到台面边是 900 mm。',
 G:'床尾与桌边预留 45 mm 收口缝。进出靠床侧，窗扇取当前选型的初始姿态。',
 R:'图左为飘窗。右侧标注量到垂下的床品，床架到墙的距离另见平面。',
 M:'主卫进深从隔墙内面量到窗侧墙面。台盆和镜柜均在主卫内。',
 P:'过道在左，公卫内置台盆在右。橙线为湿区纵深，台面深度按外沿量取。',
 T:'两边柜门会占用过道。两柜之间从完成门板外表面量取。'
};
function sectionDrawing(name){
 const c=DB.sections.profiles[name],key=name[0];
 const colors={behind:'#c8c1b5',wall:'#888681',case:'#cdb194',glass:'#abcdcc',metal:'#4b5355',stone:'#e2ddd1',fabric:'#e5cdb7',light:'#f49c25'};
 const green='#105e55',orange='#aa4721';
 const tv=name==='TV';
 const left=tv?175:c.left-45,right=tv?464:c.right+45,top=tv?-630:-2920,bottom=tv?-450:475;
 const size=tv?10.5:Math.max((right-left)/30,121);
 const seg=(x,y,u,v,col,w=1,dash=false)=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" fill="none" stroke="'+col+'" stroke-width="'+(w*size*.071)+'" '+(dash?'stroke-dasharray="'+size*.23+' '+size*.19+'"':'')+'/>';
 const text=(x,y,value,col,font=size)=>stext(x,y,value,'paint-order="stroke" stroke="#faf8f3" stroke-width="'+font*.29+'" stroke-linejoin="round" font-size="'+font+'" font-weight="660" fill="'+col+'"');
 let ink=srect(left,top,right-left,bottom-top,'fill="#faf8f3"');
 // Profiles are real cuts, including additional visible edges of open surfaces.
 for(const [role,solid,d]of c.profiles)ink+='<path d="'+d+'" fill="'+(solid?colors[role]:'none')+'" fill-rule="evenodd" stroke="'+(role==='light'?'#b25b08':role==='behind'?'#aba391':'#514e46')+'" stroke-width="'+(tv?.85:role==='light'?6:4.3)+'" stroke-linejoin="round"/>';
 const arrow=(x,y,u,v,w,z,txt,col=orange,sz=size)=>{
  ink+=seg(x,y,u,v,col,1.25)+seg(u,v,w,v,col,1.25);
  ink+='<circle cx="'+x+'" cy="'+y+'" r="'+sz*.125+'" fill="'+col+'"/>'+text(w,z,txt,col,sz)
 };
 if(tv){
  arrow(260,-540,225,-483,206,-483,'扩散条',orange);
  arrow(290,-527,323,-483,388,-483,'浮板下沿',green);
  ink+=text(202,-568,'墙',green,13)+text(319,-572,'浮板',green,13)
 }else{
  for(const [code,z,title='',ax,az] of cutLabels[name]||cutLabels[key]){
   const r=c[code]||DB.dimensions.rows[code],i=Number(c.axis==='y'),a=r.line[i],b=r.line[i+2];
   const col=z<0?orange:green,y=-z,mid=(a+b)/2;
   for(const x of [a,b]){
    if(z<0)ink+=seg(x,0,x,y,col,.8,true);
    ink+=seg(x,y-size*.32,x,y+size*.32,col,1.24)
   }
   ink+=seg(a,y,b,y,col,1.16);
   const msg=(title?title+' ':'')+r.mm;
   if(ax)arrow(mid,y,ax,-az,ax,-az,msg,col);
   else ink+=text(mid,y,msg,col)
  }
  if(key==='K'){
   const h=DB.dimensions.rows.K7.mm,z=DB.dimensions.rows.K8.mm;
   for(const [a,b]of [[0,h],[h,z]]){
    const x=8915;
    ink+=seg(x,-a,x,-b,green,1.15)+seg(x-42,-a,x+42,-a,green)+seg(x-42,-b,x+42,-b,green)+text(x,-(a+b)/2,b-a,green)
   }
  }
  if(key==='L'){
   const r=DB.dimensions.rows.L10;
   ink+='<circle cx="'+r.line[2]+'" cy="-1110" r="37" fill="'+green+'"/>'
  }
 }
 return '<svg viewBox="'+[left,top,right-left,bottom-top].join(' ')+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(c.title)+'剖面，毫米" style="display:block;width:100%;background:#faf8f3;font-family:inherit">'+ink+'</svg>'
}

function openCut(area){
 if($('cutReader'))return;
 const dlg=el('dialog','cutReader'),bar=el('div','cutBar'),grid=el('div','cutGrid'),visual=el('div','cutPaper');
 dlg.id='cutReader';dlg.setAttribute('aria-label','模型剖面');
 const picker=el('select');picker.setAttribute('aria-label','选择模型剖面');
 const options=['L','D','E','K','B','G','R','T','P','PB','M'];
 for(const k of options){
  const c=DB.sections.profiles[currentCut(k)];
  picker.append(new Option(c.title,k))
 }
 picker.value=options.includes(area)?area:'P';
 bar.append(picker,btn('关闭剖面','close','关闭','',()=>dlg.close()));
 const aside=el('div','cutAside');
 grid.append(visual,aside);dlg.append(bar,grid);
 const fixed={...state,...originals,push:state.push,slide:state.slide,openbook:state.openbook};
 const base=blueprint(fixed,{lite:true});
 function paint(){
  const key=picker.value,id=currentCut(key),s=DB.sections.profiles[id],side=s.axis==='x';
  const line=side?[s.left,s.plane,s.right,s.plane]:[s.plane,s.left,s.plane,s.right];
  visual.innerHTML=sectionDrawing(id);
  const cap=el('div','cutNote',id==='PB'?'沿内置台盆横切，右侧是透明淋浴隔断。台面全长与盆腔内宽分别量取。':cutMemo[key]);
  const map=el('div','sectionMap');
  const [a,b,c,d]=line;
  const direction=side?'从左到右':'从上到下';
  map.innerHTML='<svg viewBox="-90 -90 10100 10530" xmlns="http://www.w3.org/2000/svg" aria-label="剖切线位置" role="img">'+base+
   '<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="white" stroke-width="210"/>'+
   '<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="#aa4721" stroke-width="110"/>'+
   '<circle cx="'+a+'" cy="'+b+'" r="180" fill="#aa4721"/>'+
   '<path transform="translate('+c+' '+d+') rotate('+(side?0:90)+')" d="M-270 -225L250 0L-270 225Z" fill="#aa4721"/></svg>';
  const rule=el('div','cutLegend');
  rule.append(el('b','','剖面位置'),el('span','',direction+'读图'),el('small','',(side?'Y ':'X ')+s.plane+' mm'));
  const head=el('div','cutKey');
  head.append(map,rule);
  const txt=el('small','cutInfo','毫米 · 按模型初始姿态剖切。尺寸取构件外沿在剖面方向的投影，局部轮廓可能内收。');
  aside.replaceChildren(head,cap,txt);
  if(key==='L'){
   const tv=el('div','cutInset');tv.innerHTML=sectionDrawing('TV');
   aside.append(tv,el('small','cutInfo','电视背景板下沿放大。上下各一条连续背光，扩散条藏在板后，朝墙面照。'))
  }
  grid.scrollTop=0
 }
 picker.onchange=paint;paint();
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});
 dlg.addEventListener('click',e=>{
  if(e.target!==dlg)return;
  const b=dlg.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close()
 });
 showMeasureDetail(dlg)
}
