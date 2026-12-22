// Register an orthographic section of the live scene with the four exterior CAD
// limits. The screenshot stays intact, including its outside dimensions.
const surveyBounds=Object.freeze({w:1288,h:1284,x0:131,z0:133,dx:974,dz:1016,X:9.92,Z:10.35});
function surveyFrame(){
 const {w,h,x0,z0,dx,dz,X,Z}=surveyBounds;
 const x=X/dx,z=Z/dz;
 return {w,h,x,z,sx:x0,sz:z0,cx:(w/2-x0)*x,cz:(h/2-z0)*z}
}
function surveyDraw(r,s,node,n){
 const {w,h,x,z,cx,cz}=surveyFrame(),a=w*x/2,b=h*z/2;
 const prev=r.camera,ortho=new T.OrthographicCamera(-a,a,b,-b,.028,1400);
 const p={x:cx,z:cz,h:16,yaw:0,pitch:-90,vfov:48};
 try{
  r.camera=ortho;
  r.renderWorld(s,p,w*n,h*n);
  const gl=r.renderer.getContext();
  if(gl.isContextLost()||gl.getError())throw Error('模型俯视图暂时无法显示');
  node.width=w*n;node.height=h*n;
  node.getContext('2d',{alpha:false}).drawImage(r.dom,0,0);
  // Measure screen-space corners after projection, independently of the HTML image.
  const corners=[[0,0],[surveyBounds.X,0],[surveyBounds.X,surveyBounds.Z],[0,surveyBounds.Z]];
  let error=0;
  for(let [X,Z] of corners){
   const t=vs3(X,0,Z).project(ortho);
   const u=w*.5*(1+t.x),v=h*.5*(1-t.y);
   error=Math.max(error,Math.abs(u-(surveyBounds.x0+X/x)),Math.abs(v-(surveyBounds.z0+Z/z)))
  }
  if(error>.01)throw Error('俯视图与 CAD 外框没有对齐');
  node.dataset.error=error.toFixed(5)
 }finally{
  r.camera=prev;
  if(['live','bird','pano'].includes(state.mode)&&ready)drawFrame(false)
 }
}
function openSurvey(){
 const b=surveyFrame(),saved={...state,mode:'bird'};
 if($('registration')?.open)return;
 stopMoving();stopPlay(false);
 const popup=el('dialog');popup.id='registration';popup.setAttribute('aria-labelledby','surveyHeading');
 const bar=el('div','regBar'),heading=el('div','regTitle');
 const title=el('b','','模型对图');title.id='surveyHeading';
 heading.append(title,el('span','','俯视剖切 1.26 m · 图上为阳台'));
 const jump=el('select','regJump');jump.setAttribute('aria-label','放大核对区域');
 const spots=[
  ['全屋'],['阳台开口',.05,.03,4.09,2.28],['家政与内窗',3.46,.04,6.65,2.31],
  ['次卧床与门',3.36,1.36,6.69,5.58],['主卧与飘窗',6.28,.04,9.97,4.55],
  ['主卫洗漱台',7.35,3.11,9.99,6.47],['公卫与过道',3.22,4.67,6.03,8.42],
  ['餐边柜',0,4.68,3.25,8.78],['入户与厨房',-.08,7.31,4.39,10.43],
  ['衣帽间与主卫窗',5.53,5.25,10,8.44]
 ];
 for(const [i,q] of spots.entries())jump.add(new Option(q[0],String(i)));
 const reset=btn('复位至全屋','center','','regIcon',()=>locate(0));
 const close=btn('关闭模型对图','close','','regIcon',()=>popup.close());
 bar.append(heading,jump,reset,close);
 const port=el('div','regPort'),plate=el('div','regPlate'),under=el('canvas'),cad=el('img');
 under.setAttribute('aria-label','当前三维方案，正交俯视');
 cad.alt='原始 CAD 截图';cad.draggable=false;cad.src=asset(DB.cad);
 const busy=el('div','regBusy','生成当前方案俯视图…');busy.setAttribute('role','status');
 plate.append(under,cad);plate.hidden=true;port.append(plate,busy);
 port.tabIndex=0;port.setAttribute('aria-label','拖动平移，双击或双指缩放。键盘可使用方向键和加减键。');
 const deck=el('div','regDeck'),tools=el('div','regTools');
 const scaleNote=el('span','regScale'),divide=el('div','regDivider'),slider=el('input','regBlend');
 slider.type='range';slider.min=0;slider.max=100;slider.step=1;slider.setAttribute('aria-label','CAD 叠加比例');
 function mix(n){
  slider.value=n;cad.style.opacity=n/100;
  slider.setAttribute('aria-valuetext','模型 '+(100-n)+'%，CAD '+n+'%');
  slider.style.setProperty('--amount',n+'%');
  select(only,n===0);select(raw,n===100);select(both,n>0&&n<100)
 }
 const only=btn('仅看当前三维剖面',null,'模型','regText',()=>mix(0));
 const raw=btn('仅看原始 CAD',null,'CAD','regText',()=>mix(100));
 const both=btn('两图叠加','layer','叠图','regText',()=>mix(52));
 slider.oninput=()=>mix(Number(slider.value));
 const zm=btn('缩小对图','minus','','regIcon',()=>zoomBy(.75)),zp=btn('放大对图','plus','','regIcon',()=>zoomBy(1.4));
 tools.append(only,slider,raw,both,divide,zm,scaleNote,zp);
 const footer=el('div','regNote','按外框 9,920 × 10,350 mm 配准。拖动平移，双击放大。原图每像素约 10 mm，门扇角度和方案切换会改变局部轮廓。');
 const focusNotes=[
  footer.textContent,
  '开口约 2,730 mm。电视墙侧保留 L 形端部，另一侧与次卧墙齐平。原结构范围待复核。',
  '内窗朝阳台，当前为'+(saved.push?'推拉窗':'上折窗')+'。两端墙线间按 1,840 mm 试排，原图未标窗型。',
  '床头靠图下，床尾朝窗前书桌。图左下门洞约 810 mm，门扇向次卧内开。',
  '主卧床头靠图右。飘窗按 2,760 mm 试排，与阳台分开，图右留有墙垛。',
  '主卫台盆按最新需求布置在门内。背墙白线与尺寸链位置有出入。主卫门现为'+(saved.slide?'侧移方案。':'图示内平开。'),
  '洗漱台在门内。门口图示宽约 820 mm，扣除右侧收口后约 706 mm。门扇全开后框边净距约 668 mm。',
  '嵌入式冰箱与餐边柜沿墙衔接。冰箱比两边浅柜深，选型时要留出开门和抽屉行程。',
  '图下为入户，门轴方向待核实。厨房侧窗约 710 mm，窗边不做吊柜，吊柜沿灶墙布置。',
  '衣帽间窗约 1,360 mm，主卫窗约 580 mm。这两扇窗都看向小区内侧。'
 ];
 footer.setAttribute('aria-live','polite');
 deck.append(tools,footer);popup.append(bar,port,deck);document.body.append(popup);
 let a=1,w=0,h=0,cx=b.w/2,cz=b.h/2,base=1,step=1,drag=new Map(),lastTap=0,origin=null;
 function paint(){
  a=base*step;
  const capX=w/(2*a),capZ=h/(2*a);
  cx=capX>=b.w/2?b.w/2:clamp(cx,capX,b.w-capX);
  cz=capZ>=b.h/2?b.h/2:clamp(cz,capZ,b.h-capZ);
  plate.style.cssText='width:'+b.w*a+'px;height:'+b.h*a+'px;transform:translate('+(w/2-cx*a)+'px,'+(h/2-cz*a)+'px)';
  scaleNote.textContent=Math.round(step*100)+'%';
  zm.disabled=step<=1.001;zp.disabled=step>=7.999
 }
 function size(){
  w=port.clientWidth;h=port.clientHeight;
  if(!w||!h)return;
  base=Math.min(w/b.w,h/b.h);paint()
 }
 function locate(n){
  jump.value=String(n);footer.textContent=focusNotes[n];
  if(n===0){step=1;cx=b.w/2;cz=b.h/2}
  else{
   const [,x0,z0,x1,z1]=spots[n];
   cx=b.sx+(x0+x1)/(2*b.x);cz=b.sz+(z0+z1)/(2*b.z);
   step=clamp(.94*Math.min(w*b.x/(x1-x0),h*b.z/(z1-z0))/base,1,8)
  }
  paint()
 }
 function zoomBy(f,x=w/2,z=h/2){
  const last=a;step=clamp(step*f,1,8);const delta=1/last-1/(step*base);
  cx+=(x-w/2)*delta;cz+=(z-h/2)*delta;paint()
 }
 function pos(e){
  const p=port.getBoundingClientRect();return [e.clientX-p.left,e.clientY-p.top]
 }
 function span(){
  const [[x,z],[u,v]=[x,z]]=[...drag.values()];
  return [(x+u)*.5,(z+v)*.5,Math.max(2,Math.hypot(u-x,v-z))]
 }
 jump.onchange=()=>locate(Number(jump.value));
 port.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-clamp(e.deltaY,-220,220)*.0028),...pos(e))};
 port.onpointerdown=e=>{
  if(e.button!==0)return;
  port.setPointerCapture(e.pointerId);drag.set(e.pointerId,pos(e));
  origin=drag.size===1?[...pos(e),performance.now()]:null
 };
 port.onpointermove=e=>{
  if(!drag.has(e.pointerId))return;
  const [x,z,d]=span();drag.set(e.pointerId,pos(e));const [u,v,l]=span();
  cx-=(u-x)/a;cz-=(v-z)/a;
  if(drag.size===2)zoomBy(l/d,u,v);else paint()
 };
 port.onpointercancel=port.onlostpointercapture=port.onpointerup=e=>{
  if(!drag.delete(e.pointerId))return;
  if(origin&&e.type==='pointerup'){
   const now=performance.now(),[x,z]=pos(e);
   if(now-origin[2]<310&&Math.hypot(x-origin[0],z-origin[1])<10){
    if(lastTap&&now-lastTap.t<335&&Math.hypot(lastTap.x-x,lastTap.z-z)<28){
     if(step>1.1)locate(0);else zoomBy(2.7,x,z);lastTap=null
    }else lastTap={t:now,x,z}
   }
  }
  origin=null
 };
 popup.onkeydown=e=>{
  e.stopPropagation();
  if(e.target.matches('select,input'))return;
  if(e.key==='-'||e.key==='+'||e.key==='='){e.preventDefault();zoomBy(e.key==='-'?.75:1.4)}
  if(e.key==='0'){e.preventDefault();locate(0)}
  const p={ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0],ArrowUp:[0,-1]}[e.key];
  if(p){e.preventDefault();cx+=p[0]*48/a;cz+=p[1]*48/a;paint()}
 };
 const observer=new ResizeObserver(size);
 popup.onclose=()=>{observer.disconnect();popup.remove();under.width=under.height=1};
 popup.showModal();mix(52);size();observer.observe(port);port.focus({preventScroll:true});
 const active=()=>popup.open;
 (async()=>{
  try{
   await cad.decode();if(!active())return;
   if(cad.naturalWidth!==b.w||cad.naturalHeight!==b.h)throw Error('请检查 CAD 截图的比例');
   const r=currentEngine();
   if(!await r.prepare(saved,active)||!active())return;
   const mul=!gpuSmall()&&r.renderer.capabilities.maxTextureSize>=2576?2:1;
   surveyDraw(r,saved,under,mul);
   busy.hidden=true;plate.hidden=false;size()
  }catch(e){if(active())busy.textContent='无法叠图 · '+e.message}
 })()
}

