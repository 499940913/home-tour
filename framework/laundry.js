// Equipment selection at the original balcony station. The visited model keeps
// the doors shut. This drawing sweeps the measured rim and glass outside them.
function stackDoorInfo(layer,i,d){
 const leaf=layer.toward[i],span=leaf.first?.[0]??181,contacts=leaf.angles[d];
 const [x,y]=leaf.axis,theta=leaf.side*Math.min(span,d)*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
 const turn=([u,v])=>[x+(u-x)*c-(v-y)*s,y+(u-x)*s+(v-y)*c];
 const glass='seal_glass',label=n=>n===glass?'外窗玻璃':n==='阳台 · 正中薄板'?'柜间隔板':n==='阳台 · 家政柜端板'?'柜侧板':'相邻柜体';
 const hit=d>=span;
 const status=hit?'约 '+Math.round(span)+'° 起会碰'+label(leaf.first[1]):'距'+label(contacts[2])+'约 '+Math.round(contacts[1])+' mm';
 return {hit,status,leaf,span,ring:layer.ring.map(turn),face:layer.face.map(turn)}
}
function stackDiagram(layer,i,d){
 const q=stackDoorInfo(layer,i,d),{leaf}=q;
 const ink='#393730',color=q.hit?'#ab492e':'#16695a',fill=q.hit?'#f4c7b1':'#c1ddd4';
 const txt=(x,y,v,sz=52,k=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="'+k+'" font-size="'+sz+'" font-weight="560">'+v+'</text>';
 const projected=([x,y])=>[+(y.toFixed(2)),+((6400-x).toFixed(2))];
 const line=(p,paint,stroke,thick=3,close=true,more='')=>'<path d="M'+p.map(projected).join('L')+(close?'Z':'')+'" stroke="'+stroke+'" stroke-linejoin="round" fill="'+paint+'" stroke-width="'+thick+'" '+more+'/>';
 const [ax,ay]=leaf.axis,[px,py]=projected(leaf.axis);
 const points=[];
 for(let u=0;u<=Math.min(d,q.span);u++){
  const t=u*Math.PI/180;
  points.push([ax-450*Math.sin(t),ay+leaf.side*450*Math.cos(t)])
 }
 let svg='<svg viewBox="-5 -65 1470 1325" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+layer.name+'机舱门，'+(i?'盆侧':'窗侧')+'转轴，'+d+'°，'+q.status+'">';
 svg+='<rect x="-5" y="-65" width="1470" height="1325" fill="#f4f2ec" rx="25"/>';
 svg+='<rect x="115" y="0" width="10" height="1210" fill="#137885"/><rect x="128" y="0" width="1330" height="14" fill="#a95831"/>';
 svg+='<rect x="873" y="14" width="575" height="633" fill="#e2dcd0"/>'+line(layer.body,'#fffcf5',ink,5);
 for(let k of ['阳台 · 家政柜端板','阳台 · 正中薄板'])svg+=line(layer.obstacles[k],'#615e54',ink,3);
 // The new sill cabinet ends 650 mm before the basin, outside this crop.
 svg+=txt(550,247,layer.name+'机')+txt(550,335,'598 × 546',45,'#776f65')+txt(1151,311,'家政盆侧')+'<g transform="translate(54 540) rotate(-90)">'+txt(0,0,'外窗玻璃',47,'#126b75')+'</g>';
 if(d>0){
  svg+=line(layer.ring,'#aaa596','none',0)+line(points,'none',color,5,false,'stroke-dasharray="18 11"');
 }
 svg+=line(q.ring,fill,color,5)+line(q.face,fill,color,5)+'<circle cx="'+px+'" cy="'+py+'" r="15" stroke="#fffcf5" stroke-width="6" fill="'+color+'"/>';
 svg+=txt(550,470,(q.hit?'约 '+Math.round(q.span):d)+'°',72,color)+txt(688,1194,q.status,53,color);
 return svg+'</svg>'
}
function stackPanel(root){
 let pos=0,axis=1;
 const popup=details(root,'洗烘舱门 · 方向试排','',false);popup.classList.add('stack-panel');
 const noteText=el('p','stackIntro','面对叠机，左手是外窗。按门圈和玻璃外形试摆，漫游里仍显示关门状态。');
 popup.append(noteText);
 const unit=segment(popup,'叠机层位',[[0,'下层洗衣'],[1,'上层干衣']],0,k=>{pos=k;apply()});
 const selectAxis=segment(popup,'舱门转轴',[[0,'轴在窗侧'],[1,'轴在盆侧']],1,k=>{axis=k;apply()});
 const drawing=el('div','stack-map'),knob=el('div','knob route-knob'),input=el('input'),tag=el('label','','试开角度'),out=el('output');
 tag.htmlFor=input.id='stackDegrees';out.htmlFor=tag.htmlFor;
 input.type='range';input.min=0;input.max=180;input.step=1;input.value=120;
 input.setAttribute('aria-label','洗烘舱门试开角度');
 knob.append(tag,out,input);
 const tip=el('div','stack-tip');tip.setAttribute('role','status');
 popup.append(drawing,knob,tip);
 note(popup,'按 9 组假设轴位试排。盆侧铰链优先试到 120°，窗侧先按 110° 核对。壳体深 546，含门深 600，背后留 68 mm。按成套安装图核接头、散热与检修空间。');
 function apply(){
  for(let [bar,n]of [[unit,pos],[selectAxis,axis]])Array.from(bar.children).forEach((b,k)=>select(b,n===k));
  const deg=+input.value,f=DB.laundry.items[pos],q=stackDoorInfo(f,axis,deg);
  out.textContent=deg+'°';drawing.innerHTML=stackDiagram(f,axis,deg);
  input.setAttribute('aria-valuetext',deg+'°，'+q.status);
  tip.textContent=q.hit?'图中停在首次接触处。更大角度不能继续打开。':axis?'按图示转轴，约 172° 会碰中间隔板。':'按图示转轴，约 116° 会碰外窗玻璃。';
  tip.classList.toggle('warn',q.hit)
 }
 input.oninput=apply;popup.ontoggle=()=>{if(popup.open)apply()};apply()
}

