// Main bath drawer check. Pull-out limits come from swept facade projections at drawer height.
// The app and the print sheets share this drawing, including the obstructed corner at the far column.
function drawerState(fit,s){
 const side=s.slide,angle=side?0:Math.round(900*(1-s.mainSwing))/10;
 const index=Math.round(angle/fit.step),want=fit.target;
 const mm=fit.banks.map(b=>{
  const n=side?null:b.travel[index];
  return n==null?want:Math.min(n,want)
 });
 const hit=mm.map(v=>v<want),low=mm.map((v,i)=>hit[i]?Math.floor(v):want);
 const status=hit.some(Boolean)?'门侧 '+low[0]+'　外墙侧 '+low[1]+' mm':'两列均可试拉 '+want+' mm';
 return{side,angle,want,mm,hit,low,status}
}
function cabinetSweep(fit,s){
 const {angle,side,want,mm,hit,low,status}=drawerState(fit,s);
 const [cx,cy]=fit.pivot,leaf=fit.banks[0];
 const scale=.154,X=x=>Number((12+(x-7920)*scale).toFixed(2)),Y=y=>Number((5+(y-3720)*scale).toFixed(2));
 const dark='#352f2a',pine='#25695d',warm='#a14c2d',chalk='#f5f2ec',grey='#ded8cd',brown='#805e42';
 const label=(x,y,t,color=dark,anchor='middle',size=12)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="550" fill="'+color+'" text-anchor="'+anchor+'">'+t+'</text>';
 const rect=(l,t,r,b,c,other='')=>'<rect x="'+X(l)+'" y="'+Y(t)+'" width="'+((r-l)*scale).toFixed(2)+'" height="'+((b-t)*scale).toFixed(2)+'" fill="'+c+'" '+other+'/>';
 let g=rect(8060,3750,9680,3870,grey)+rect(8060,3870,8200,4460,grey)+rect(9670,3870,9740,5260,grey);
 let labels='';
 for(let i=0;i<2;i++){
  const [x,,u,y]=fit.banks[i].extent,mid=X((x+u)/2),fill=hit[i]?warm:pine;
  g+=rect(x,3880,u,y,'#e6ded1')+rect(x,y,u,y+want,'none','stroke="#807669" stroke-dasharray="3 3"');
  g+=rect(x,y,u,y+mm[i],fill,'opacity=".17"')+rect(x,y+mm[i]-16,u,y+mm[i],fill);
  if(hit[i])g+=rect(x,y+mm[i],u,y+want,warm,'opacity=".05"');
  labels+=label(mid,Y(4045),i?'外墙侧':'门侧',dark)+label(mid,Y(4212),low[i]+' mm',fill,'middle',15)
 }
 const theta=(90-angle)*Math.PI/180,C=Math.cos(theta),S=Math.sin(theta);
 const points=(side?leaf.rail:leaf.outline).map(([x,y])=>{
  const [a,b]=side?[x,y-s.slider]:[cx+(x-cx)*C-(y-cy)*S,cy+(x-cx)*S+(y-cy)*C];
  return X(a)+','+Y(b)
 }).join(' ');
 if(!side){
  g+='<path d="M'+X(8966)+' '+Y(cy)+' A118 118 0 0 1 '+X(cx)+' '+Y(5226)+'" stroke="#afa694" fill="none" stroke-dasharray="3 3"/>';
  g+='<circle cx="'+X(cx)+'" cy="'+Y(cy)+'" r="3.35" fill="'+dark+'"/>'
 }else{
  g+=rect(7990,4451,8060,5250,'#e5ded2','fill-opacity=".6" stroke-dasharray="2 2" stroke="'+brown+'"')
 }
 g+='<polygon fill="'+dark+'" points="'+points+'"/>';
 if(!side&&angle===90){
  g+='<circle cx="'+X(8953)+'" cy="'+Y(4479)+'" r="7" fill="none" stroke="'+warm+'" stroke-width="1.8"/>';
  g+='<path d="M'+X(8953)+' '+Y(4528)+'l25 39h46" stroke="'+warm+'" fill="none" stroke-width="1.1"/>';
  labels+=label(272,163,'压住 26 mm',warm,'end',12)
 }
 const title=side?'侧移门 · 关门行程 '+s.slider+' mm':'平开门 · '+angle+'°';
 labels+=label(272,208,title,dark,'end',12)+label(272,228,'虚线框为 '+want+' mm 行程','#74695e','end',11);
 return '<svg viewBox="0 0 305 246" xmlns="http://www.w3.org/2000/svg" class="drawer-view" role="img" aria-label="'+title+'，'+status+'"><rect width="305" height="246" rx="7" fill="'+chalk+'"/>'+g+labels+'</svg>'
}
function drawerHint(root,input){
 const fit=DB.drawerFit,output=el('output','drawer-read'),diagram=el('div','drawer-map');
 output.id='drawer-travel';output.htmlFor=input.id;
 input.setAttribute('aria-describedby',output.id);
 const d=details(root,'盆柜抽拉范围','',false);
 d.classList.add('drawer-check');
 d.append(diagram);
 note(d,'按两个抽屉面板向外试拉 350 mm，棕色表示门扇会挡住的位置。数字取到门扇前的行程，不含安装余量。');
 root.insertBefore(output,d);
 function update(){
  const info=drawerState(fit,state);
  output.textContent=info.status;output.classList.toggle('warn',info.hit.some(Boolean));
  if(d.open)diagram.innerHTML=cabinetSweep(fit,state)
 }
 d.addEventListener('toggle',update);input.addEventListener('input',update);input.addEventListener('change',update);update()
}
