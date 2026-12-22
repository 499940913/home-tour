// Side section of the secondary bedroom. All heights and the common pin are
// measured in foldpass.py at the same angle as the transform in state.js.
function showSashSection(holder,angle){
 const k=Math.round(4*angle),sweep=DB.foldpass,mark=sweep.range[k],joint=sweep.joint[k];
 const [a,ymin,zlow]=mark,[,,gap,,y,h]=joint,c=Math.cos(a*rad),s=Math.sin(a*rad);
 const bronze='#955630',green='#48665e',dark='#322e29',sand='#e5ded2',paper='#f2efe9';
 const side=(y,z)=>[12+.062*y,157-.062*z],zoom=(Y,Z)=>[258+(Y-y)*1.04,80-(Z-h)*1.04];
 function paint(g,project,detail){
  const at=(d,t)=>project(y+(d-24)*c+t*s,h+g*(t*c-(d-24)*s)).map(x=>x.toFixed(2)).join(',');
  const rect=(u,w,f,b,color,opacity=1)=>'<polygon points="'+[at(u,f),at(w,f),at(w,b),at(u,b)].join(' ')+'" fill="'+color+'" fill-opacity="'+opacity+'"/>';
  const color=g>0?green:bronze;
  return rect(detail?-4:-18,detail?4:18,41.8,725.1,color,detail?.48:.89)+rect(-20,20,2,41.8,color)+rect(-20,20,725.1,765,color)
      +(detail?rect(20,22,5.5,27,dark)+rect(20.9,23.25,2.1,5.9,dark):'')
 }
 const [cx,cy]=side(y,h),low=side(ymin,zlow)[1],midx=side(1630,755)[0],end=side(1630,2*h-2285);
 const tag='上折 '+a+'°，窗扇最低处距地约 '+Math.round(zlow)+' 毫米，框间净距约 '+gap.toFixed(1)+' 毫米。';
 holder.innerHTML='<svg role="img" aria-label="'+tag+'" viewBox="0 0 334 181" class="sash-section">'+
  '<path fill="'+sand+'" d="M90 108h52v3H119v46H91v-46h-1Zm17-98h13v6h-13Z"/>'+
  '<path stroke="#877d71" stroke-width=".8" d="M11 157h147M91 110H147"/>'+
  '<path stroke="#a0978b" stroke-dasharray="3 3" d="M'+midx+' 15V109"/>'+
  '<g>'+paint(1,side,false)+paint(-1,side,false)+'</g>'+
  [[midx,side(1630,2285)[1]],[cx,cy],end].map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="2.6" fill="'+dark+'"/>').join('')+
  '<path d="M15 157h9m-9 '+(low-157)+'h9m-4.5 0V157M26 '+low+'H'+(midx-5)+'" fill="none" stroke="'+bronze+'" stroke-width=".8"/>'+
  '<g fill="'+dark+'" font-size="12" text-anchor="middle">'+
  '<text x="47" y="'+Math.min(low+17,142)+'" fill="'+bronze+'" font-weight="600">'+Math.round(zlow)+'</text>'+
  '<text x="45" y="174">阳台</text><text x="133" y="174">次卧</text>'+
  '<text x="16" y="13" text-anchor="start" font-size="11">单位 mm</text>'+
  '<path d="M169 10V175" stroke="#d6cfc3" stroke-dasharray="3 3"/>'+
  '<text x="258" y="14" font-size="11">中缝放大</text></g>'+
  '<svg x="193" y="24" width="130" height="112" viewBox="193 24 130 112" overflow="hidden">'+
  '<rect width="130" height="112" x="193" y="24" fill="'+paper+'" rx="4"/>'+
  '<path d="M197 80h122M258 26v108" stroke="#c8bda9" stroke-dasharray="3 3"/>'+
  paint(1,zoom,true)+paint(-1,zoom,true)+'<circle cx="258" cy="80" r="3.85" stroke="'+dark+'" stroke-width="1.6" fill="#f7f3ef"/></svg>'+
  '<g font-size="12" fill="'+dark+'" text-anchor="middle"><text x="258" y="156">上下框相距约 '+gap.toFixed(1)+' mm</text>'+
  '<text x="258" y="173" fill="#74685a" font-size="11">折轴向室内偏 24 mm</text></g></svg>'
}
function sashPicker(root,slider,feedback){
 const stops=[[0,'合拢'],[35,'35°'],[82,'全开']];
 const keys=segment(root,'上折位置',stops,null,value=>{
  slider.value=value;
  slider.dispatchEvent(new Event('input',{bubbles:true}));
  slider.dispatchEvent(new Event('change',{bubbles:true}))
 });
 const extra=details(root,'看侧面净高和折缝','',!deviceDock&&[5,25,38].includes(state.room));
 const diagram=el('div');diagram.id='sashSection';extra.append(diagram);
 note(extra,'绿为上扇，棕为下扇。中途位置用来查看开合范围。固定点、限位、防坠和防夹需按选用的五金复核。');
 const update=()=>{
  const value=+slider.value;
  [...keys.children].forEach((button,i)=>select(button,value===stops[i][0]));
  feedback();if(extra.open)showSashSection(diagram,value)
 };
 extra.addEventListener('toggle',update);
 slider.addEventListener('input',update);
 slider.addEventListener('change',update);update();return update
}
