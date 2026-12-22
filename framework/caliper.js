// Direct two-point measurement. Cast the very same perspective rays through
// the evaluated scene, even when the image underneath is an equirectangular map.
function canPickMeasure(){
 return ['live','pano','photo'].includes(state.mode)&&!(state.mode==='photo'&&(pastKey&&!compare||lastRender?.uncalibrated||lastRender?.how==='missing'))
}
function measureProjection(){
 const photo=state.mode==='photo',picture=photo?$('after').querySelector('.panZoom'):$('world');
 const viewport=photo?$('after'):$('space');
 if(!picture||!viewport)return null;
 const rect=picture.getBoundingClientRect(),clip=viewport.getBoundingClientRect();
 if(!rect.width||!rect.height)return null;
 const camera=new T.PerspectiveCamera();
 if(photo){
  const frame=lastRender?.framing;
  pointCamera(camera,frame?.view||stationPose(state),frame?.aspect||1.5);
 }else{
  const [w,h]=pixelSize();
  pointCamera(camera,livePose(w/h),w/h)
 }
 const inFrame=(x,y)=>[clip,rect].every(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);
 const project=p=>{
  const t=p.clone().project(camera);
  const x=rect.left+(t.x+1)*rect.width/2,y=rect.top+(1-t.y)*rect.height/2;
  return {x,y,visible:t.z>=-1&&t.z<=1&&inFrame(x,y)}
 };
 const ray=(x,y)=>{
  if(!inFrame(x,y))return null;
  const r=new T.Raycaster();
  r.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);
  r.near=camera.near/Math.max(.01,r.ray.direction.dot(camera.getWorldDirection(vs3())));
  r.far=17;return r
 };
 return {camera,project,ray,rect,clip}
}
// No second layout, no photographic depth map. Use the existing evaluated
// geometries when loaded. A static photo can also use a CPU-only scene.
async function measureTargets(s){
 const reuse=engine?.ready?engine:null;
 const drape=s.drape||s.bayDrape;
 if(reuse)reuse.drawFabric(s);
 const raw=reuse?null:await inflate(DB.geo);
 const draw=!reuse&&drape?await inflate(DB.drapes.url):null;
 let off=0;
 const targets=[],material=new T.MeshBasicMaterial({side:T.DoubleSide});
 for(const [i,[g,m,n,count]]of DB.mesh.entries.entries()){
  const start=off;off+=40*n+4*count;
  if(g==='context'||!visibleGroup(g,s))continue;
  let geo;
  if(reuse){
   const ob=reuse.groups[i];if(ob.userData.g!==g||ob.userData.m!==m)throw Error('场景分组不同');
   geo=ob.geometry
  }else{
   const data=new Float32Array(raw,start,10*n);
   if(draw)for(const b of DB.drapes.groups){
    if(b.g!==g||b.m!==m||!s[b.key])continue;
    const lookup=new Uint32Array(draw,b.at,b.n),at=b.patch[DB.drapes.options.indexOf(s[b.key])];
    const d=new Int16Array(draw,at,b.n*6);
    for(let k=0;k<b.n;k++)for(let j=0;j<3;j++)data[lookup[k]*10+j]+=d[6*k+j]/20000
   }
   geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(data,10),3,0));
   geo.setIndex(new T.BufferAttribute(new Uint32Array(raw,start+40*n,count),1));
   geo.computeBoundingSphere()
  }
  const q=new T.Mesh(geo,material);
  q.matrixAutoUpdate=false;q.matrixWorld.copy(matrixFor(g,s));q.userData={m,g,bucket:i};
  targets.push(q)
 }
 if(raw&&raw.byteLength!==off)throw Error('尺寸与网格不匹配');
 return {targets,dispose(){material.dispose();if(!reuse)for(const q of targets)q.geometry.dispose();targets.length=0}}
}
function measureHit(source,x,y,proj=measureProjection()){
 const ray=proj?.ray(x,y);if(!ray)return null;
 const first=ray.intersectObjects(source.targets,false)[0];if(!first)return null;
 const {m,g,bucket}=first.object.userData;
 const info=DB.dimensions.hit[bucket].find(([end])=>end>first.faceIndex);
 const point=first.point;
 if(point.x<-.004||point.x>9.93||point.z<-.005||point.z>10.36||point.y>2.754||point.y<-.03)return null;
 return {point,label:info?.[1]||'模型表面',g,m}
}
function pointSpan(a,b){
 const d=b.point.clone().sub(a.point);
 return [d.length(),Math.hypot(d.x,d.z),Math.abs(d.y),Math.abs(d.x),Math.abs(d.z)].map(v=>Math.round(1000*v))
}
function pickMeasure(){
 if(!canPickMeasure()||!ready||touchRuler())return toast('请先等当前视点载入');
 closePanel();stopMoving();stopPlay(false);
 const captured=epoch,ref={...state},dlg=el('dialog','measurePick'),art=document.createElementNS('http://www.w3.org/2000/svg','svg');
 dlg.id='modelTape';dlg.setAttribute('aria-label','在当前画面量取两点');
 const dock=el('div','measureDock dark'),top=el('div','measurePickBar'),foot=el('div','measurePickFoot'),summary=el('div','measureNumbers');
 const status=el('div','measurePickStatus','正在读取模型…');
 status.setAttribute('role','status');summary.setAttribute('aria-live','polite');
 const close=btn('退出量取','close','完成','',()=>dlg.close());
 const clear=btn('重新量取','center','重选','',()=>{hits=[];render()});
 const undo=btn('撤销上个点','back','撤销','',()=>{hits.pop();render()});
 const plot=btn('看平面尺寸','map','看平面','',()=>{back=true;dlg.close()});
 const shift=btn('移到顶部','swap','上移','measureShift',moveDock);
 function moveDock(){
  const high=dock.classList.toggle('above'),name=high?'移到底部':'移到顶部';
  shift.title=name;shift.setAttribute('aria-label',name);shift.querySelector('span').textContent=high?'下移':'上移'
 }
 if(ref.mode==='photo'&&compare&&tall()&&!sideBySide)moveDock();
 top.append(status,shift,close);
 const tray=el('div','measurePickTools');tray.append(undo,clear,plot);
 foot.append(summary,tray);dock.append(top,foot);dlg.append(art,dock);
 $('home').append(dlg);
 let hits=[],source=null,back=false,frame=0;
 function render(){
  if(!dlg.open)return;
  if(captured!==epoch){dlg.close();return}
  dlg.style.setProperty('--tapeBottom',Math.max(12,innerHeight-$('bottom').getBoundingClientRect().top+10)+'px');
  dlg.style.setProperty('--tapeTop',Math.max($('top').getBoundingClientRect().bottom,$('stillTools').getBoundingClientRect().bottom)+10+'px');
  const proj=measureProjection();if(!proj)return;
  undo.disabled=clear.disabled=!hits.length;
  const pts=hits.map(r=>proj.project(r.point));
  const clipped=pts.some(p=>!p.visible);
  let ink='';
  if(pts.length===2&&!clipped){
   const a=pts[0],b=pts[1],d='M'+a.x+' '+a.y+' L'+b.x+' '+b.y;
   ink+='<path d="'+d+'" stroke="#202722" stroke-width="5"/><path d="'+d+'" stroke="#fbdf99" stroke-width="2.6"/>'
  }
  for(const [i,p]of pts.entries())if(p.visible){
   const dx=p.x>innerWidth-38?-18:18,dy=p.y<90?19:-19;
   ink+='<g transform="translate('+p.x+' '+p.y+')"><circle r="6" stroke="#191918" stroke-width="1.5" fill="#ffe0a5"/><circle r="1.5" fill="#231f15"/><circle cx="'+dx+'" cy="'+dy+'" r="11" fill="#332d23"/>'+stext(dx,dy,i?'B':'A','font-size="13" fill="white"')+'</g>'
  }
  art.innerHTML=ink;
  summary.replaceChildren();
  if(source)status.textContent=clipped?'取点已在画外，请重选':!hits.length?(compare&&ref.mode==='photo'?'在新版图上点起点':'点选起点'):hits.length===1?'再点一个位置':'已量取两点';
  if(hits.length===2){
   const [len,h,dy,dx,dz]=pointSpan(...hits);
   const line=el('div','measureLengths');
   for(let [k,t]of [['直线',len],['平面',h],['高差',dy]]){
    const block=el('div');block.append(el('small','',k),el('b','',t.toLocaleString('zh-CN')+' mm'));line.append(block)
   }
   summary.append(line,el('div','measureEnds','A '+hits[0].label+'　B '+hits[1].label),el('small','','沿图横向 '+dx+' mm · 纵向 '+dz+' mm'))
  }else if(hits.length){
   const a=hits[0];
   summary.append(el('b','','A  '+a.label+' · 离地 '+Math.round(1000*a.point.y)+' mm'))
  }else summary.append(el('b','','按模型表面估算'),el('small','','包含玻璃和帘布。点选误差受视角和画面分辨率影响。'))
 }
 function resize(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(render)})
 }
 dlg.addEventListener('click',e=>{
  if(e.target!==dlg||!source)return;
  if(hits.length===2){status.textContent='点「重选」再量一组';return}
  const hit=measureHit(source,e.clientX,e.clientY);
  if(!hit){status.textContent=compare&&ref.mode==='photo'?'请在新版室内画面取点':'请点室内可见的物体表面';return}
  hits.push(hit);render();
  const bounds=dock.getBoundingClientRect();
  if(e.clientX>=bounds.left-9&&e.clientX<=bounds.right+9&&e.clientY>=bounds.top-9&&e.clientY<=bounds.bottom+9)moveDock()
 });
 dlg.addEventListener('close',()=>{
  source?.dispose();removeEventListener('resize',resize);
  $('home').removeEventListener('click',resize);cancelAnimationFrame(frame);dlg.remove();
  body.classList.remove('measureActive');
  if(back)openDimensions()
 },{once:true});
 dlg.show();body.classList.add('measureActive');
 $('home').addEventListener('click',resize);addEventListener('resize',resize);render();
 measureTargets(ref).then(t=>{if(!dlg.open){t.dispose();return}source=t;render()})
 .catch(()=>{if(dlg.open)status.textContent='模型未载入，可先看平面尺寸'})
}
function touchRuler(){return !!$('modelTape')?.open}

