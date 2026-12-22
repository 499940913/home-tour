// Show only cards for the selected hour, weather, lights and model variant.
// An unbaked pose uses the currently prepared 3D scene, in a separate framebuffer.
const railAssets=new Set();
function thumbFor(i){
 const s={...state,room:i},key=physicalID(s,'V');
 const map=clockCode(s)==='720'?DB.thumbs:DB.hourThumbs;
 if(!map)return '';
 if(key&&map[key])return map[key];
 if(changedParts(s).some(k=>k!=='drape'&&k!=='bayDrape'))return '';
 return map[thumbID(s)]||''
}
let filmScene='',filmTimer=0,filmTouchUntil=0;
const filmStamp=()=>[state.style,clockCode(state),...Object.keys(originals).map(k=>state[k])].join('|');
function filmImage(item,img){
 item.querySelector('img,canvas')?.remove();
 if(img)item.prepend(img);
 item.classList.toggle('off',!img)
}
function liveCard(r,s){
 const width=216,height=144,buffer=new T.WebGLRenderTarget(width,height,{depthBuffer:true,stencilBuffer:false});
 const camera=r.camera,renderer=r.renderer,pixels=new Uint8Array(width*height*4);
 const target=renderer.getRenderTarget(),originalMode=state.mode;
 // A live preview must never resize or paint the visible canvas. No asynchronous
 // steps between setting the offscreen camera and restoring the viewer.
 try{
  r.camera=new T.PerspectiveCamera();r.apply(s);
  pointCamera(r.camera,stationPose(s,s.room),width/height);
  r.reflected(s,true);
  renderer.setRenderTarget(buffer);renderer.render(r.scene,r.camera);
  renderer.readRenderTargetPixels(buffer,0,0,width,height,pixels)
 }finally{
  renderer.setRenderTarget(target);r.camera=camera;
  if(originalMode==='bird')r.apply(state);
  buffer.dispose()
 }
 const c=el('canvas');c.width=width;c.height=height;c.setAttribute('aria-hidden','true');
 const g=c.getContext('2d',{alpha:false}),data=g.createImageData(width,height);
 for(let i=0;i<height;++i){
  let pos=(height-1-i)*4*width;
  data.data.set(pixels.subarray(pos,pos+4*width),i*4*width)
 }
 g.putImageData(data,0,0);return c
}
function scheduleFilm(delay=200){
 clearTimeout(filmTimer);
 if(!stripOn||clean||timer||draggingTime||state.mode==='mep'||!$('film').querySelector('.off'))return;
 filmTimer=setTimeout(completeFilmCard,delay)
}
function completeFilmCard(){
 if(!stripOn||clean||timer||draggingTime||!ready||lastReady!==epoch||!engine?.U||state.mode==='mep'||document.hidden||filmStamp()!==filmScene)return;
 if(performance.now()<filmTouchUntil||footFrame){scheduleFilm(300);return}
 // A pre-rendered sphere or a saved photograph may not have the matching
 // shaders loaded. Don't request a large 3D download just for navigation.
 if(activeView!=='world'&&!(activeView==='photo'&&lastRender?.how==='world'))return;
 const rail=$('film'),rect=rail.getBoundingClientRect(),mid=(rect.left+rect.right)/2;
 let next,dist=Infinity;
 for(const item of rail.querySelectorAll('.off')){
  const r=item.getBoundingClientRect(),d=Math.abs((r.left+r.right)/2-mid);
  if(r.width&&r.left<rect.right&&r.right>rect.left&&d<dist){next=item;dist=d}
 }
 if(!next||engine.renderer.getContext().isContextLost())return;
 const s={...state,mode:'live',room:+next.dataset.room};
 filmImage(next,liveCard(engine,s));next.dataset.live=filmScene;
 scheduleFilm(90)
}
function filmInput(){
 filmTouchUntil=performance.now()+280
}
let railWatch;
function syncFilm(center=false){
 if(!stripOn||clean||state.mode==='mep')return;
 const rail=$('film');
 rail.classList.toggle('scrubbing',!!timer||draggingTime);
 if(timer||draggingTime)return;
 if(!rail.children.length){
  railWatch=new IntersectionObserver(entries=>{
   for(const e of entries){
    const item=e.target,k=item.dataset.src;
    if(!e.isIntersecting||!stripOn||!k||item.querySelector('img'))continue;
    const img=new Image();img.alt='';img.draggable=false;img.decoding='async';
    img.src=asset(k);filmImage(item,img)
   }
  },{root:rail,rootMargin:'0px 32px'});
  for(let i of filmOrder){
   let b=btn(two(i)+' '+nameOf(i),null,nameOf(i),'filmItem',()=>goRoom(i));
   b.dataset.room=i;b.firstChild.prepend(el('small','',two(i)));rail.append(b)
  }
  rail.addEventListener('scroll',()=>scheduleFilm(175),{passive:true});
  document.addEventListener('visibilitychange',()=>scheduleFilm());
  for(const ev of ['pointerdown','wheel','keydown'])document.addEventListener(ev,filmInput,{passive:true,capture:true});
  document.addEventListener('pointermove',ev=>{if(ev.buttons)filmInput()},{passive:true,capture:true})
 }
 const stamp=filmStamp(),previous=new Set(railAssets);
 railAssets.clear();filmScene=stamp;
 for(const item of rail.children){
  const i=+item.dataset.room,k=thumbFor(i);
  if(k){
   railAssets.add(k);
   if(k!==item.dataset.src){
    item.querySelector('img,canvas')?.remove();item.classList.remove('off');
    item.dataset.src=k;delete item.dataset.live;
    railWatch.unobserve(item);railWatch.observe(item)
   }
  }else if(item.dataset.live!==stamp){
   railWatch.unobserve(item);filmImage(item,null);delete item.dataset.src;delete item.dataset.live
  }
  select(item,i===state.room)
 }
 for(const k of previous)if(!railAssets.has(k)&&!keepAssets.has(k))dropAsset(k);
 if(center)requestAnimationFrame(()=>{
  let b=rail.querySelector('.on');if(!b)return;
  rail.scrollTo({left:b.getBoundingClientRect().x-rail.getBoundingClientRect().x+rail.scrollLeft+(b.offsetWidth-rail.offsetWidth)/2,behavior:'instant'})
 });
 scheduleFilm()
}
