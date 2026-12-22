/* A single measured detail reader for the walk-through and the self-contained file. */
function mountCorners(host, data, config={}){
 const K=data.kitchen,B=data.balcony,W=data.bath,D=data.dining;
 const group=[
  ['灶台与烟机','烟机下沿到锅架顶','灶台正视','伸出侧视','开柜检修'],
  ['开关与插座','灶墙留空，电器分区','点位平面','冰箱开门'],
  ['阳台收纳','窗下柜接到家政盆侧','柜门开合','基站检修','扫拖路线'],
  ['浴室壁龛','浴缸旁的洗护壁龛','壁龛尺寸','包管截面','砖缝标高'],
  ['餐厅侧墙','通高艺术漆与三幅薄框画','墙面排版','拉出长凳']
 ];
 const ids=['hood','power','laundry','bath','dining'];
 const shots=[[126,17,39,9],[117,110,17,39],[18,38,7],[103,40,3],[39,9,110]];
 const labels={200:'底边合上',201:'端板前取',202:'侧盖原位',203:'两仓打开',204:'基站抽出',126:'灶墙正视',117:'餐岛侧面',110:'入口灯控',103:'壁龛近看',17:'灶台近看',39:'从客厅看餐厨',9:'从餐桌看厨房',38:'转角接缝',18:'面对家政台',7:'阳台全貌',40:'浴缸正面',3:'湿区细节'};
 let g=['corner','service'].includes(config.start)?2:Math.max(0,ids.indexOf(config.start)),sub=config.start==='service'?1:0,pic=0,dispose=null;
 const options={reach:0,require:650,ice:90,door:80,withdraw:200,bot:32,cover:0,grout:1,ear:0,seat:470,bottleH:209,bottleD:71};
 const e=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt!=null)n.textContent=txt;return n};
 function button(label,action,cl=''){const b=e('button',cl,label);b.type='button';b.addEventListener('click',action);return b}
 const node=(p,t,cl,text)=>{const n=e(t,cl,text);p.appendChild(n);return n};
 const wipe=n=>n.replaceChildren();
 host.classList.add('sc29');
 const head=node(host,'header','scHead'),aside=node(head,'div','scIntro');
 node(aside,'div','scEyebrow','住宅设计复核');
 node(aside,'h1','','餐厨与家政细节');
 if(config.leave){let x=button('关闭',config.leave,'scX');x.setAttribute('aria-label','关闭细节复核');head.appendChild(x)}
 const top=node(host,'nav','scTop');top.setAttribute('aria-label','查看区域');
 const layout=node(host,'div','scGrid'),left=node(layout,'section','scPaper'),right=node(layout,'aside','scView');
 const panel=node(left,'header','scH2'),title=node(panel,'h2'),units=node(panel,'span','','尺寸单位 mm');
 const tabs=node(left,'div','scSub'),view=node(left,'div','scDiagram'),tune=node(left,'div','scCtrl');
 const facts=node(left,'div','scFacts');facts.setAttribute('aria-live','polite');
 const toneBar=node(right,'div','scTones');
 const tones={K:'胡桃木',W:'浅木白',C:'日光米白'};
 let chosen=config.initialStyle||'K',visible=chosen,firstKey=config.start==='corner'?200:null;
 function chooseTone(bar,keys,active,apply){
  const available=Object.keys(tones).filter(v=>keys.every(n=>config.has(n,v)));
  bar.hidden=available.length<2;
  bar.setAttribute('role','group');bar.setAttribute('aria-label','当前视图配色');
  select(bar,available.map(v=>tones[v]),available.indexOf(active),i=>apply(available[i]));
  [...bar.children].forEach((b,i)=>b.dataset.tone=available[i]);
 }
 const photo=node(right,'div','scPhoto'),caption=node(right,'div','scCaption'),pictureTabs=node(right,'div','scPics');
 const words=node(right,'div','scWords'),result=node(right,'div','scResult');
 const points=node(right,'section','scPlates'),bottom=node(host,'footer','scFoot');
 node(bottom,'span','','依据同一版三维模型量取。平面沿用户图纸的坐标方向，立面按站在室内所见。');
 node(bottom,'span','','尺寸供方案复核，现场需核实完成面、设备安装图及水电条件。');
 function select(n,items,index,cb){
  wipe(n);items.forEach((t,i)=>{const b=button(t,()=>{if(n.children[i]?.getAttribute('aria-pressed')==='true')return;cb(i);n.children[i]?.focus({preventScroll:true})});b.setAttribute('aria-pressed',String(i===index));n.appendChild(b)})
 }
 function strap(s){node(words,'h3','',s)}
 function para(s){node(words,'p','',s)}
 function more(s){node(result,'p','',s)}
 function fact(k,v,unit=''){const a=node(facts,'div');node(a,'span','',k);node(a,'b','',v);if(unit)node(a,'small','',unit)}
 function slide(name,k,max,step=1,unit=' mm',lo=0){
  const r=node(tune,'label','scSlide'),n=node(r,'span','',name);
  const s=node(r,'input');s.type='range';s.min=lo;s.max=max;s.step=step;s.value=options[k];s.setAttribute('aria-label',name);s.dataset.sc=k;
  const out=node(r,'output');
  const adjust=()=>{out.textContent=s.value+unit;s.setAttribute('aria-valuetext',out.textContent);options[k]=Number(s.value)};
  adjust();s.oninput=()=>{adjust();draw()}
 }
 function toggle(name,k,a,b){
  const line=node(tune,'div','scTog');node(line,'span','',name);
  const picks=node(line,'div','scSub');const refresh=()=>select(picks,[a,b],options[k],i=>{options[k]=i;refresh();draw()});refresh()
 }
 const spheres=[
  [[17,'看灶墙',2740,9830,1478,82],[39,'看餐厨',2690,9820,1520,64]],
  [[17,'餐岛侧面',1750,8260,825,75],[39,'入口墙面',3610,7790,1300,72]],
  [[18,'面对家政台',5220,720,905,78],[38,'窗下转角',4820,1400,650,89]],
  [[3,'从缸边看壁龛',8207,6300,1022,76],[40,'从入口看浴缸',8690,6435,950,76]],
  [[39,'看画组',3596,7060,1510,69],[39,'餐厨全貌',2450,8550,1220,84]]
 ];
 function lookAround(list){
  const dlg=e('dialog','scLook'),bar=node(dlg,'header','scLookHead'),labels=node(bar,'div','scSub');
  const bye=button('关闭',()=>dlg.close(),'scX');bar.append(bye);
  const box=node(dlg,'div','scWrap'),screen=node(box,'canvas'),loading=node(box,'span','scLoading','正在打开全景');
  const foot=node(dlg,'footer','scLookFoot'),tag=node(foot,'p'),ctl=node(foot,'div','scSub');
  dlg.setAttribute('aria-label','全景位置复核');screen.setAttribute('aria-label','拖动或按方向键旋转，滚轮调节视角');screen.tabIndex=0;
  host.append(dlg);dlg.showModal();
  const ctx=screen.getContext('2d',{alpha:false}),rad=Math.PI/180;
  let az=0,el=0,fov=72,n=0,frame=0,timer=0,busy=0,release=null,tex=null,ww=0,hh=0;
  const grant=new Map(),cl=(n,a,b)=>Math.min(b,Math.max(a,n));
  function center(){
   if(!tex)return;
   const [room,name,x,y,z,field]=list[n],row=tex.room;
   const a=x/1000-row[1],b=row[2]-y/1000;
   az=Math.atan2(a,b)/rad-row[4];el=Math.atan2(z/1000-row[3],Math.hypot(a,b))/rad;fov=field;
   render()
  }
  function render(moving=false){
   if(!tex||!dlg.open)return;
   const w=box.clientWidth,h=box.clientHeight;if(!h||!w)return;
   const ratio=Math.min(window.devicePixelRatio||1,Math.sqrt((moving?178000:1200000)/(w*h)));
   const W=Math.max(2,Math.round(w*ratio)),H=Math.max(2,Math.round(h*ratio));
   if(W!==screen.width||H!==screen.height){screen.width=W;screen.height=H}
   const src=tex.pixels,dest=ctx.createImageData(W,H),out=dest.data,sp=Math.sin(el*rad),cp=Math.cos(el*rad);
   const scalex=ww/(2*Math.PI),scaley=hh/Math.PI,m=Math.min(W,H*1.48);
   const f=2*Math.tan(.5*fov*rad)/m,uu=(.5+az/360)*ww;
   for(let j=0,offset=0;j<H;j++){
    let yy=(.5*H-j-.5)*f,up=sp+cp*yy,look=cp-sp*yy;
    for(let i=0;i<W;i++,offset+=4){
     let xx=(i+.5-.5*W)*f;
     let u=uu+Math.atan2(xx,look)*scalex;
     u-=ww*Math.floor(u/ww);
     let v=cl(hh*.5-Math.atan2(up,Math.sqrt(xx*xx+look*look))*scaley,0,hh-1.0001);
     let l=u|0,k=v|0,o=(l+k*ww)*4,r=(l+1<ww?o+4:o+4-4*ww),t=ww*4;
     let a=u-l,b=v-k;
     for(let q=0;q<3;q++){
      const A=src[o+q],B=src[o+t+q];
      out[offset+q]=(A+(src[r+q]-A)*a)*(1-b)+(B+(src[r+t+q]-B)*a)*b
     }
     out[offset+3]=255;
    }
   }
   ctx.putImageData(dest,0,0);screen.dataset.view=[n,az.toFixed(1),el.toFixed(1),fov.toFixed(1)].join('_');
  }
  function draw(){
   if(!frame)frame=requestAnimationFrame(()=>{frame=0;render(true)});
   clearTimeout(timer);timer=setTimeout(()=>{cancelAnimationFrame(frame);frame=0;render()},130)
  }
  const delta=(dx,dy,df=0)=>{az=(az+dx)%360;el=cl(el+dy,-85,85);fov=cl(fov+df,42,101);draw()};
  async function open(i){
   n=i;const id=++busy;
   select(labels,list.map(a=>a[1]),n,open);
   let a;
   try{a=await config.orbit(list[n][0])}
   catch(e){if(id===busy){loading.hidden=false;loading.textContent='全景未能打开，请重试'}return}
   if(id!==busy||!dlg.open){a.free?.();return}
   const img=new Image();
   const prev=release;release=a.free;prev?.();
   loading.textContent='正在打开全景';loading.hidden=screen.hidden=false;screen.style.visibility='hidden';tex=null;tag.textContent=a.caption+'　·　拖动环看';
   img.src=a.src;
   try{
    await img.decode();if(id!==busy||!dlg.open)return;
    const temp=e('canvas');ww=temp.width=img.naturalWidth;hh=temp.height=img.naturalHeight;
    const raw=temp.getContext('2d',{willReadFrequently:true});raw.drawImage(img,0,0);
    tex={room:a.view,pixels:raw.getImageData(0,0,ww,hh).data};
    temp.width=temp.height=1;screen.style.visibility='visible';loading.hidden=true;
    center();screen.focus({preventScroll:true})
   }catch(err){if(id===busy){loading.textContent='全景未能打开，请重新选择视点。';console.warn(err)}}
  }
  screen.onpointerdown=ev=>{grant.set(ev.pointerId,[ev.clientX,ev.clientY]);screen.setPointerCapture(ev.pointerId);screen.focus({preventScroll:true})};
  screen.onpointermove=ev=>{
   const old=grant.get(ev.pointerId);if(!old)return;
   const x=ev.clientX,y=ev.clientY;grant.set(ev.pointerId,[x,y]);
   if(grant.size===1){const k=fov/Math.min(box.clientWidth,box.clientHeight*1.48);delta((old[0]-x)*k,(y-old[1])*k)}
   else if(grant.size===2){const p=[...grant.entries()].find(a=>a[0]!==ev.pointerId)[1];delta(0,0,.19*(Math.hypot(p[0]-old[0],p[1]-old[1])-Math.hypot(p[0]-x,p[1]-y)))}
  };
  screen.onlostpointercapture=screen.onpointercancel=screen.onpointerup=ev=>grant.delete(ev.pointerId);
  screen.onwheel=ev=>{ev.preventDefault();delta(0,0,cl(ev.deltaY*.078,-8,8))};
  screen.onkeydown=ev=>{
   const key=ev.key;let step={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,5],ArrowDown:[0,-5],'+':[0,0,-6],'-':[0,0,6]}[key];
   if(step||key==='Home'){ev.preventDefault();ev.stopPropagation();if(step)delta(...step);else center()}
  };
  ctl.append(button('缩小',()=>delta(0,0,7)),button('复位',center),button('放大',()=>delta(0,0,-7)));
  const watch=new ResizeObserver(draw);watch.observe(box);
  dlg.onclick=ev=>{if(ev.target===dlg)dlg.close()};
  dlg.onclose=()=>{++busy;clearTimeout(timer);cancelAnimationFrame(frame);watch.disconnect();tex=null;release?.();dlg.remove()};
  open(0)
 }
 function compareCabinet(initial){
  const stages=[201,202,203,204],types=['端板前取','端板取下','侧盖打开','基站外移'];
  const notes=[
   '托住面板，连同踢脚向前拉出 '+B.remove+' mm。',
   '下方没有固定柜脚或层板。端板取下后，侧面留出 '+B.serviceClear+' mm。',
   '两片侧盖分别打开，上层核对电源，下层核对给排水。',
   '端板留在原位。断开水电和管线后，基站可向外移 '+B.station+' mm。'
  ];
  const dlg=e('dialog','scMatch'),header=node(dlg,'header','scMatchBar');
  dlg.setAttribute('aria-label','窗下转角同机位对照');
  node(header,'strong','','窗下柜与家政盆');
  header.append(button('关闭',()=>dlg.close(),'scX'));
  const strip=node(dlg,'div','scSub'),pair=node(dlg,'div','scPair');
  const colors=e('div','scTones');dlg.insertBefore(colors,strip);
  const all=[200,...stages];
  let shown=[chosen,...Object.keys(tones)].find(v=>all.every(n=>config.has(n,v)));
  config.swatch(shown);
  let ref=config.read(200);
  const a=node(pair,'img','scFull'),b=node(pair,'img','scPart');
  a.alt='平时的窗下柜与基站';a.src=ref.src;
  a.draggable=b.draggable=false;
  const left=node(pair,'span','scLeftLabel','日常'),right=node(pair,'span','scRightLabel');
  const split=node(pair,'span','scCut');split.setAttribute('aria-hidden','true');
  const seek=node(pair,'input');
  Object.assign(seek,{type:'range',min:'0',max:'100',value:'36',step:'1'});
  seek.setAttribute('aria-label','日常与检修画面分界');
  const desc=node(dlg,'div','scMatchNote'),comment=node(desc,'p'),switches=node(desc,'div','scSub');
  comment.setAttribute('aria-live','polite');
  let i=initial>200?initial-201:2,active;
  function move(value){
   if(typeof value==='number')seek.value=value;
   const n=seek.valueAsNumber;
   pair.style.setProperty('--cut',n+'%');
   seek.setAttribute('aria-valuetext','日常 '+n+'%，'+types[i]+' '+(100-n)+'%');
   left.hidden=n<23;right.hidden=n>68;
   [...switches.children].forEach((v,k)=>v.setAttribute('aria-pressed',String((n===100?0:n===0?2:1)===k)));
  }
  ['看日常','拖动对照','看检修'].forEach((text,k)=>switches.append(button(text,()=>move([100,36,0][k]))));
  seek.oninput=move;
  function recolor(v){
   chosen=shown=v;config.swatch(v);
   const next=config.read(200);
   a.src=next.src;ref.free?.();ref=next;show(true)
  }
  function show(sameSplit=false){
   chooseTone(colors,all,shown,recolor);pair.dataset.tone=shown;
   select(strip,types,i,k=>{i=k;show()});
   const next=config.read(stages[i]);
   b.alt=right.textContent=types[i];b.src=next.src;
   active?.free?.();active=next;
   comment.textContent=notes[i];
   move(!sameSplit&&seek.valueAsNumber===100?36:seek.valueAsNumber)
  }
  dlg.onclick=ev=>{if(ev.target===dlg)dlg.close()};
  dlg.onclose=()=>{ref.free?.();active?.free?.();dlg.remove();if(host.isConnected&&photo.isConnected)picture()};
  host.append(dlg);show();dlg.showModal();seek.focus({preventScroll:true})
 }
 function orderedShots(){
  let ids=shots[g];
  if(g===2){
   if(sub===1)ids=options.cover===0?[201,200,202,18]:options.cover===1?[203,202,201,18]:[204,200,18];
   else ids=sub?[18,200,7]:[18,38,7,200];
  }
  return ids.filter(n=>config.has(n))
 }
 function picture(){
  dispose?.();dispose=null;wipe(photo);wipe(caption);wipe(pictureTabs);
  const keys=orderedShots();if(firstKey!==null){pic=Math.max(0,keys.indexOf(firstKey));firstKey=null}
  if(pic>=keys.length)pic=0;
  if(!keys.length){toneBar.hidden=photo.hidden=caption.hidden=pictureTabs.hidden=true;return}
  photo.hidden=caption.hidden=false;pictureTabs.hidden=keys.length<=1;
  const key=keys[pic];
  visible=[chosen,...Object.keys(tones)].find(v=>config.has(key,v));config.swatch(visible);
  chooseTone(toneBar,[key],visible,v=>{chosen=v;picture()});
  config.onPhoto?.(g===2&&!sub&&key===200?'corner':g===2&&sub===1?'service':ids[g],visible);
  const shot=config.read(key),img=node(photo,'img');img.dataset.tone=visible;img.alt=labels[key];img.src=shot.src;
  dispose=shot.free;
  const zoom=button('放大',()=>{const dl=e('dialog','scZoom');dl.setAttribute('aria-label',img.alt);const copy=img.cloneNode(true);dl.append(copy,button('关闭',()=>dl.close(),'scX'));dl.onclick=ev=>{if(ev.target===dl||ev.target===copy)dl.close()};dl.onclose=()=>dl.remove();host.appendChild(dl);dl.showModal()},'scMax');
  photo.append(zoom);
  const orbits=spheres[g].filter(a=>config.hasOrbit?.(a[0]));
  if(orbits.length&&key<200)photo.append(button('360° 环看',()=>lookAround(orbits),'scMax scTurn'));
  if(g===2&&Object.keys(tones).some(v=>[200,201,202,203,204].every(n=>config.has(n,v))))photo.append(button('转角对照',()=>compareCabinet(key),'scMax scMatchOpen'));
  node(caption,'span','',(toneBar.hidden&&!shot.caption.includes(tones[visible])?tones[visible]+' · ':'')+shot.caption);node(caption,'span','',labels[key]+(key===201?' · 200 mm':key===204?' · 700 mm':''));
  select(pictureTabs,keys.map(n=>labels[n]),pic,i=>{pic=i;picture()})
 }
 const line='#61574e',soft='#b7ab9b',sand='#dfd3c1',wash='#f5f1e8',dust='#d9e5e1',tint='#267469',ochre='#b86638',dark='#423e38',white='#fffdf8';
 let chart='';
 const num=x=>Number(x.toFixed(3));
 function rect(x,y,w,h,col='none',c=line,sw=1.2,r=0,ext=''){
  chart+='<rect x="'+num(x)+'" y="'+num(y)+'" width="'+num(w)+'" height="'+num(h)+'" rx="'+r+'" fill="'+col+'" stroke="'+c+'" stroke-width="'+sw+'" '+ext+'/>'
 }
 function path(d,c=line,sw=1.2,fill='none',dash=''){
  chart+='<path d="'+d+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+sw+'" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>'
 }
 function wire(x,y,a,b,c=line,w=1,dash=''){path('M'+x+' '+y+'L'+a+' '+b,c,w,'none',dash)}
 function circle(x,y,r,f=white,c=line,w=1){chart+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+f+'"/>'}
 function txt(x,y,t,c=line,s=18,anc='middle',bold=500,halo=false){
  chart+='<text x="'+x+'" y="'+y+'" dy=".34em" text-anchor="'+anc+'" font-weight="'+bold+'" font-size="'+s+'" fill="'+c+'" '+(halo?'paint-order="stroke" stroke="'+white+'" stroke-width="6" stroke-linejoin="round"':'')+'>'+t+'</text>'
 }
 function dim(x1,y1,x2,y2,t,co=tint,align=0){
  const side=Math.abs(x1-x2)<.01;
  wire(x1,y1,x2,y2,co,1.5);
  for(const [x,y]of[[x1,y1],[x2,y2]])wire(x-(side?5:0),y-(side?0:5),x+(side?5:0),y+(side?0:5),co,1.7);
  txt((x1+x2)/2+(side?align:0),(y1+y2)/2+(side?0:align),t,co,20,'middle',650,true)
 }
 function mark(x,y,v,c=ochre){
  circle(x,y,9,white,c,1.6);circle(x,y,4.6,c,c,.5)
 }
 function mapBox(q,X,Y,c,stroke=line,sw=1,r=0,ext=''){
  const a=X(q[0]),b=Y(q[1]),d=X(q[2]),e=Y(q[3]);rect(Math.min(a,d),Math.min(b,e),Math.abs(a-d),Math.abs(b-e),c,stroke,sw,r,ext)
 }
 const plan=q=>[q[0],q[1],q[3],q[4]],elev=q=>[q[0],q[2],q[3],q[5]],profile=q=>[q[1],q[2],q[4],q[5]];
 function front(open){
  const u=.208,X=x=>182+(3540-x)*u,Y=z=>405-(z-880)*u;
  const box=(q,...args)=>mapBox(elev(q),X,Y,...args);
  box(K.jamb,'#efebe3',soft);box(K.wall,'#f9f5ee',soft);
  box(K.counterBox,sand,line);box(K.cutBox,dark,dark);box(K.grateBox,'none','none');
  for(let x of [2580,2979]){
   rect(X(x+124),Y(K.grate),248*u,(K.grate-K.hob)*u,dark,dark,0,2);
   circle(X(x),Y(905),3.5,sand,dark)
  }
  rect(X(3540),Y(857),1630*u,66,'#d6c9b7',soft);wire(X(3540),Y(812),X(1910),Y(812),line,1);
  for(let n of [3280,3065,2528])wire(X(n),Y(810),X(n),472,soft,1);
  const a=X(3540),b=X(1910),top=Y(2740);
  rect(a,top,b-a,Y(K.sides)-top,open?'#eee8de':'#cabeb0',line);
  if(!open){
   K.openingTop.forEach(q=>box(q,'#e8dfd2',line,1));
   K.panels.forEach(q=>box(q,'#6f645a',dark,1.1,1));
   txt((a+b)/2,top+39,'可拆检修封板',line,17);
   txt(X(2780),Y(2004),'中部检修面板',white,17)
  }else{
   const x=X(2780);rect(x-.075*208,Y(2500),.15*208,454*u,'#c2d0ce',line);
   box(K.serviceBar,'#c2d0ce',line,1,8);
   box(K.body,'#9d978d',line,1.4,3);txt(x,Y(1850),'机身',white,17);
   K.shelvesBox.forEach(q=>box(q,'#baa894',line));
   for(let n of [2327,3233])wire(X(n),Y(K.sides),X(n),Y(K.top),line,2);
   for(let [p,id,d]of [[K.feed,'K04',-1],[K.driver,'K08',1]]){
    let f=X(p[0]),h=Y(p[2]);mark(f,h);wire(f+d*8,h,f+d*55,h,ochre,1.4);
    txt(f+d*63,h,id,ochre,18,d<0?'end':'start',650,true)
   }
   txt(X(2735),Y(2600),'排烟占位',line,16)
  }
  box(K.hoodBox,dark,dark,1,1);for(let i=0;i<4;i++)circle(X(3090+i*36),Y(K.hood+20),1,white,'none');
  const lip=Y(K.hood),counter=Y(K.work),grate=Y(K.grate);
  for(let [z,lab]of [[K.hood,'柜底 '+K.hood],[K.work,'台面 '+K.work]]){
   wire(b,Y(z),627,Y(z),ochre,1,'6 5');txt(642,Y(z),lab,ochre,17,'middle',600,true)
  }
  wire(X(2710),grate,554,grate,tint,1,'6 5');wire(X(2710),lip,554,lip,tint,1,'6 5');
  dim(547,grate,547,lip,K.clear);
  wire(a,lip,66,lip,tint,1,'5 4');wire(a,counter,66,counter,tint,1,'5 4');dim(76,counter,76,lip,K.counter);
  txt(357,372,'锅架顶 '+K.grate,tint,17,'middle',600,true);wire(X(2780),grate-2,347,385,tint,1.4);
  if(!open)txt((a+b)/2,lip+56,'整面挡板 · 无墙面电器',line,19);
  wire(a-11,top,b+11,top,line,1.8);txt(b+16,top,'顶 2740',line,16,'start');
  fact('台面至柜底',K.counter);fact('锅架至烟机',K.clear);fact(open?'柜门距包管最小':'烟机与两侧柜底',open?K.edge:'齐平')
 }
 function profileView(){
  const u=.241,X=y=>244+(y-9460)*u,Y=z=>378-(z-880)*u;
  const box=(q,...args)=>mapBox(profile(q),X,Y,...args);
  const ext=options.reach;
  const back=X(10110),edge=X(9460),d=K.front-ext,chip=X(K.hoodBox[1]-ext);
  rect(back,Y(2270),20,432,wash,soft);box(K.wall,sand,line);
  box(K.counterBox,sand,line,1.3);box(K.cutBox,dark,dark);
  box(K.grateBox,'#645a55',dark,1,1);box(K.sideBox,'#eae1d2',line);
  rect(X(9780),Y(K.top),20*u,(K.top-1664)*u,line,line);box(K.body,'#a1988d',line,1.2,2);
  rect(X(9858),Y(2270),150*u,224*u,'#bed2ce',line,1.2);box(K.base,dark,line);
  rect(chip,Y(1660),X(9801)-chip,40*u,ochre,ochre,1,1);
  wire(chip,Y(1620),chip,432,ochre,1.4,'6 5');wire(edge,Y(880),edge,432,tint,1,'5 4');
  wire(165,Y(K.grate),X(9815),Y(K.grate),tint,1,'5 3');wire(166,Y(K.hood),chip,Y(K.hood),tint,1,'5 3');
  dim(173,Y(K.grate),173,Y(K.hood),K.clear);
  txt(171,161,'锅架净高',tint,16);
  dim(edge,427,chip,427,d,ochre,-17);
  txt(edge,460,'台面前缘',line,16);
  wire(chip,Y(1661),chip-44,146,ochre,1.4);txt(chip-51,142,'抽板前缘',ochre,18,'end',600);
  txt(back+41,Y(1880),'烟机机身',line,19,'start');txt(back+41,Y(1880)+27,'深 290',line,18,'start');
  txt(back+41,Y(K.work),'台面深 650',line,18,'start');
  txt(back+41,Y(1240),'灶墙',line,18,'start');
  fact('前伸量',ext);fact('相对台面前缘内退',d);fact('锅架净高',K.clear)
 }
 function power(){
  const zoom=sub===1,scale=zoom?.30:.174;
  const X=x=>zoom?83+(x-400)*scale:27+x*scale,Y=y=>zoom?58+(y-7690)*scale:42+(y-7770)*scale;
  const box=(b,...args)=>mapBox(b,X,Y,...args);
  if(!zoom){
   box([1910,9460,3540,10110],sand);box([3290,8170,3930,9460],sand);box([3540,9460,3930,9660],sand);
   box([3540,9660,3930,10110],wash,soft);
   box([3610,7615,3830,8160],sand,line);
   box(plan(K.cutBox),dark,line,1,3);
   for(let x of [2580,2979])circle(X(x),Y(9815),21,'none',white,1.4);
   box([3370,8610,3790,9250],white,line,1,8);circle(X(3680),Y(9144),4,line);
   txt(X(3580),Y(8870),'水槽',line,18);
   txt(X(2790),Y(9360),'灶墙无开关插座',tint,17);
   wire(X(1910),Y(10110),X(3540),Y(10110),tint,3);
   txt(X(2780),Y(10110)+22,'K04 烟机电源在吊柜内',line,17);
   const m=K.switch;
   mark(X(m[0]),Y(m[1]));wire(X(m[0])-7,Y(m[1]),X(3050),Y(m[1]),ochre);
   txt(X(3020),Y(m[1]),'K13 入口灯控',ochre,18,'end',650);
   mark(X(K.feed[0]),Y(K.feed[1]));
   txt(X(1335),Y(9480),'入户',line,17);
   txt(X(1350),Y(7665),'往餐厅 ↑',line,17)
  }
  box([275,8060,820,8720],'#e6e1d7',soft);box(plan(K.island),sand,line,1.2,3);
  txt(X(2125),Y(8260),'餐岛',line,20);txt(X(546),Y(8385),'冰箱',line,19);
  const r=zoom?options.ice:0;
  for(let q of Object.values(K.turn)){
   const [x,y,sign]=q.axis;
   chart+='<g transform="rotate('+(sign*r)+' '+X(x)+' '+Y(y)+')">';
   for(const c of q.boxes)if(c[2]<=825&&c[5]>825)box(plan(c),dust,tint,1.5);
   chart+='</g>';circle(X(x),Y(y),3,tint,tint);
   if(zoom)path('M'+X(x)+' '+Y(y-sign*327)+' A'+327*scale+' '+327*scale+' 0 0 '+(sign>0?1:0)+' '+X(x+327)+' '+Y(y),tint,1,'none','5 6')
  }
  const p=K.dry;
  box(plan(p),ochre,ochre,3);for(let y of [8172,8260,8348])circle(X(1750),Y(y),zoom?5:3,white,ochre,1.7);
  if(zoom){
   box(plan(K.plug),'#f3ddc8',ochre,1,0,'stroke-dasharray="5 2"');
   txt(X(1730),Y(7935),'插头伸出 100',ochre,17);
   wire(X(1690),Y(8000),X(1690),Y(8140),ochre,1.4);
   wire(X(892),Y(8720)+4,X(892),Y(8950),soft,1,'3 6');wire(X(1750),Y(8560)+4,X(1750),Y(8950),soft,1,'3 6');
   dim(X(892),Y(8940),X(1750),Y(8940),'858');
   txt(360,467,'冰箱合门线至餐岛侧板',line,17);
   fact('冰箱门角度',r+'°');fact('插头试算',100);fact('全程最近间距',K.fridge)
  }else{
   wire(X(1750),Y(8348),X(1435),Y(8985),ochre,1.2);txt(X(1435),Y(9110),'K01–03 餐岛干侧',ochre,18,'middle',650);
   fact('入口开关中心',K.switch[2]);fact('餐岛插座中心',Math.round((p[2]+p[5])/2));fact('烟机电源中心',K.feed[2])
  }
 }
 function laundry(){
  const X=x=>42+(x-3590)*.227,Y=y=>33+(y-90)*.227;
  const box=(b,...args)=>mapBox(b,X,Y,...args),sweep=sub===0?options.door:0,s=sub===1?options.withdraw:0;
  const cap=B.cap,sk=B.sink;
  const crosses=!sub&&sweep>=B.occupied[2][0]&&sweep<=B.occupied[2][1];
  result.classList.toggle('scWarn',crosses);
  if(!sub)more(crosses?'第三扇柜门正在经过盆前站位的一角。站在盆前时先合上这扇门。':'第三扇柜门在 1° 至 44.75° 之间经过站位左侧。柜门关闭后，站位内没有固定障碍。');
  box([3740,155,6400,188],line,line);txt(X(4865),Y(340),'外窗一侧',line,17);
  box(B.sill,'#e6ded1',soft);txt(X(4760),Y(1630),'次卧固定窗台',line,17);
  box(B.washer,dust,tint);txt(X(6060),Y(494),'洗烘叠放',line,18);
  box(sk,sand,line);for(const q of B.zones)box(q,'#d1c4b1',line);
  if(sub===0){
   box(B.upright,'#dce9e3',tint,1.25,6,'stroke-dasharray="6 5"');
   if(crosses){
    const [x,y,a,b]=B.upright;
    box([x,y,B.unaffected[0],b],'#efc4a1',ochre,.9);
   }
   txt(X(crosses?5465:5400),Y(1000),crosses?'站位交叠':'站位示意',crosses?ochre:tint,17);
   txt(X(crosses?5465:5400),Y(1110),'600 × 520',tint,17);
   txt(X(6060),Y(1090),'水槽',line,18);

  }
  box(cap,sand,line);txt(X(4535),Y(1430),'三格浅柜',line,17);
  const panel=B.end.slice(),service=sub===1,which=options.cover;
  const after=service&&which===1,front=service&&which===0;
  const stopX=X(B.case[2]),sideX=X(B.covers[0][0]);
  box([B.case[2],cap[1],cap[2],cap[3]],'#f5e9d7',ochre,1);
  if(front||after){
   circle(X(B.drain[0]),Y(B.drain[1]),7,white,ochre,1.5);
   txt(X(5390),Y(1433),'地漏待核',ochre,14)
  }else txt(X(5485),Y(1427),'可拆面板',ochre,16);
  if(!after&&!front)box(panel,ochre,ochre,1.2);
  if(service){
   wire(stopX,Y(1318),stopX,Y(719),ochre,1,'4 4');
   wire(sideX,Y(1318),sideX,Y(719),ochre,1,'4 4');
   dim(stopX,Y(711),sideX,Y(711),B.serviceClear,ochre)
  }
  for(let q of B.doors){
   const x=X(q[0]),y=Y(q[1]),r=X(q[2])-x;
   if(sweep)path('M'+x+' '+(y-r)+' A'+r+' '+r+' 0 0 1 '+(x+r)+' '+y,soft,1,'none','4 6');
   chart+='<g transform="rotate('+(-sweep)+' '+x+' '+y+')">';const signal=crosses&&q===B.doors[2]?ochre:tint;box(q,signal,signal,1);chart+='</g>';circle(x,y,3,white,signal)
  }
  if(sub===1){
   if(front){
    box(panel,'none',ochre,1.5,1,'stroke-dasharray="4 3"');
    panel[1]-=s;panel[3]-=s;box(panel,ochre,ochre,1.5);
    for(const pos of [panel[0]+45,panel[2]-45])wire(X(pos),Y(panel[1]),X(pos),Y(B.end[1]),ochre,1.3,'4 3');
    txt(X(5485),Y(940),'面板前取',ochre,16);
    fact('先取下面板',B.stops[3]+' 宽');fact('向前拉出',s);fact('取下后净宽',B.serviceClear)
   }else if(after){
    const q=B.covers[0].slice();q[0]-=s;q[2]-=s;
    box(B.covers[0],line,line);box(q,tint,tint,3);
    wire(X(q[0]),Y(1308),X(q[0]),Y(1130),tint,1);
    txt(X(q[0]),Y(1050),'侧盖向左',tint,16);
    fact('端板状态','已取下');fact('侧盖移出',s);fact('至固定柜体',B.serviceClear-s)
   }else{
    const q=B.dock.slice();q[0]-=s;q[2]-=s;
    box(B.dock,'none',line,1,2,'stroke-dasharray="4 3"');box(q,dust,tint,1.3,4);
    txt(X(q[0]+210),Y(1080),'基站',tint,17);
    wire(X(B.dock[0]),Y(1301),X(q[0]),Y(1301),tint,2);
    fact('端板状态','原位');fact('基站移出',s);fact('侧向余量',B.gap)
   }
  }else if(sub===2){
   box(B.dock,'none',tint,1.7,7,'stroke-dasharray="6 3"');
   let pos=B.path,dist=pos.slice(1).map(([x,y],i)=>Math.hypot(x-pos[i][0],y-pos[i][1])),
    q=dist.reduce((a,b)=>a+b,0)*options.bot/100,x=pos[0][0],y=pos[0][1];
   for(let i=0;i<dist.length;i++){
    const end=pos[i+1];wire(X(Math.max(3440,pos[i][0])),Y(pos[i][1]),X(Math.max(3440,end[0])),Y(end[1]),tint,2,'6 5');
    const step=Math.min(1,Math.max(0,q/dist[i]));x+=(end[0]-pos[i][0])*step;y+=(end[1]-pos[i][1])*step;q-=dist[i]
   }
   if(x>3590){circle(X(x),Y(y),174*.227,dust,tint,1.8);circle(X(x),Y(y),6,tint)}
   else txt(105,Y(480),'← 沿窗前行',tint,17);
   fact('机器人直径',B.bot[2]-B.bot[0]);fact('关门后侧余量',B.side);fact('相对柜门扫掠最近',B.exit)
  }else{
   fact('台板宽 × 外伸',B.width+' × '+B.projection);fact('柜内层板深',B.shelf);fact('可拆面板宽',B.stops[3])
  }
  wire(X(cap[0]),Y(1510),X(cap[0]),454,soft,1,'4 3');wire(X(cap[2]),Y(1510),X(cap[2]),454,soft,1,'4 3');dim(X(cap[0]),454,X(cap[2]),454,B.width);
  txt(X(5997),Y(1642),'台下检修',line,17);
  dim(X(3710),Y(cap[1]),X(3710),Y(cap[3]),B.projection,tint,-2)
 }

 function niche(){
  const N=W.niche,s=.585,y0=115,X=y=>73+(y-N.datum[1])*s,Y=z=>y0+(N.top-z)*s;
  const a=X(N.datum[1]),z=Y(N.front),b=a+N.width*s;
  const h=options.bottleH,d=options.bottleD,head=N.backHeight-h,deep=N.depth-d;
  const err=head<0||deep<0,warning=head<=0||deep<=0;
  const R=warning?ochre:tint;
  // Front view uses both real pump envelopes. The adjacent trial section is independent.
  rect(19,74,426,364,'#f4eee5','none');
  wire(19,y0,445,y0,soft,1.1);
  rect(a,y0,b-a,z-y0,'#e1d5c4',line,1.25);
  rect(a,y0,b-a,10,'#cfc1af','none');
  rect(a,z-7,b-a,7,'#efe7db','none');
  wire(a,z,b,z,dark,1.2);
  dim(a,87,b,87,'净宽 '+N.width);dim(43,y0,43,z,N.height);
  txt(235,32,'正面   /   实际摆放',line,19,'middle',640);
  const colors=['#604739','#fbf7ef'];
  function pump(x,y,w,ht,col,border=line,trans=false){
   const neck=ht*.155,m=x+w*.5;
   rect(x,y-ht+neck,w,ht-neck,col,border,1.4,Math.min(8,w/5),trans?'fill-opacity=".68"':'');
   rect(m-w*.19,y-ht+neck*.53,w*.38,neck*.48,border,border,1,1);
   wire(m,y-ht+neck*.56,m,y-ht+1,border,2.6);
   path('M'+(m-w*.12)+' '+(y-ht+1)+' h'+(w*.5)+' v3',border,3);
  }
  N.bottles.forEach((q,i)=>{
   pump(X(q[1]),z,(q[4]-q[1])*s,(q[5]-N.front)*s,colors[i]);
  });
  const p=N.bottles[0];
  dim(X(p[1])+18,y0,X(p[1])+18,Y(p[5]),N.pump);
  txt(b-27,193,'上沿 '+N.top,line,17,'end',560);
  txt(b-27,227,'下沿 '+N.front,line,17,'end',560);
  dim(X(N.bottles[1][4]),z-38,b,z-38,'余宽 '+N.spare);
  const ty=Y(W.top);
  dim(111,z,111,ty,N.front-W.top);
  rect(19,ty,426,14,white,line,1,4);
  txt(273,ty-25,'浴缸上沿 '+W.top,line,18);
  // Section view with the proposed 2 mm outward fall, to scale.
  const sk=.79,c=506,e=c+N.rear*sk,f=c+N.wall*sk,j=103,y=j+N.backHeight*sk,o=j+N.height*sk;
  txt(581,32,'侧剖   /   试放一瓶',line,19,'middle',640);
  path('M'+c+' 77H'+f+'V'+j+'H'+e+'V'+y+'L'+f+' '+o+'V409H'+c+'Z',line,1.4,sand);
  wire(f,j,f,o,soft,1.15,'6 5');
  dim(e,65,f,65,'净深 '+N.depth);
  dim(480,j,480,y,N.backHeight);
  const x=e+Math.max(0,deep*.5)*sk;
  pump(x,y,d*sk,h*sk,warning?'#e8b998':'#99c6b8',R,true);
  if(head>78)dim((e+f)*.5,j,(e+f)*.5,y-h*sk,head,R);
  wire(e,y,f,o,tint,2);
  wire(f+18,293,f+18,382,line,1,'5 3');
  txt(f+34,274,'墙面',line,16);
  path('M553 389l92 7m-11 -8l11 8l-12 6',tint,2.1);
  txt(590,431,'向缸侧落差 '+(N.back-N.front),tint,18);
  txt(235,469,'标高从完成地面起算',line,17);
  txt(590,469,'按最小净高试放',line,17);
  const fmt=v=>v<0?'超出 '+(-v):String(v);
  fact('内侧净高',N.backHeight);fact('泵头上方余量',fmt(head));fact('前后总余量',fmt(deep));
  result.classList.toggle('scWarn',warning);
  more((err?'尺寸超出壁龛。':warning?'尺寸刚好贴边，取放没有余量。':'按外廓可以放入。')+'正面为模型中的两只泵瓶。侧剖按输入的最大外廓试放，深度包含泵嘴。请用实瓶试按、试取，另留手指和清洁空间。');
 }
 function bath(){
  if(sub===1){
   const ear=W.ears[options.ear],r=ear.radius,s=6.45,a=320,b=227,X=x=>a+(x-ear.center[0])*s,Y=y=>b+(y-ear.center[1])*s;
   const cx=X(ear.core[0]),cy=Y(ear.core[1]),ix=a-r*s,iy=b-r*s;
   path('M'+ix+' 425 V'+b+' A'+(s*r)+' '+(s*r)+' 0 0 1 '+a+' '+iy+' H636 V425 Z',soft,1.2,sand);
   rect(cx,cy,636-cx,425-cy,'#f1eee8',line,1);
   for(let x=cx+7;x<636;x+=19)wire(x,cy,Math.max(cx,x-13),cy+Math.min(13,x-cx),soft,1);
   for(let y=cy+24;y<425;y+=19)wire(cx,y,cx+13,y-13,soft,1);
   wire(ix,b,ix,iy,soft,1,'5 4');wire(ix,iy,a,iy,soft,1,'5 4');
   path('M'+ix+' 422 V'+b+' A'+(s*r)+' '+(s*r)+' 0 0 1 '+a+' '+iy+' H636',tint,3);
   let gap=Math.hypot(a-cx,b-cy),ex=a+(cx-a)*s*r/gap,ey=b+(cy-b)*s*r/gap;
   wire(a,b,ex,ey,tint,1.6);circle(a,b,3,tint);circle(ex,ey,5,tint);circle(cx,cy,5,ochre);
   wire(ex,ey,100,90,tint,1.5);txt(99,67,'外圆 R'+r,tint,19,'middle',650);
   txt(466,95,'圆弧面层',line,18);txt(461,265,'原管井轮廓',line,22);
   txt(460,302,'保留原位',line,17);
   wire(cx,cy,cx+101,cy+32,ochre,1.5);
   txt(cx+111,cy+33,'原角点',ochre,18,'start',600,true);
   txt(371,459,'水平放大截面 · 虚线为直角延长线',line,17);
   fact('包管外圆角','R'+r);fact('原角至外弧最近',ear.skin);fact('浴缸内角','R'+W.rim)
  }else{
   const u=.161,Y=z=>461-z*u,base=80;
   const X=x=>base+(x-8190)*u;
   const left=X(8209),right=X(W.ears[1].bounds[0]),w=W.glass[1][2];
   const folds=[left,right,right+113*u,right+113*u+208*u,right+(113+208+647+235)*u];
   for(let i=0;i<folds.length-1;i++){
    rect(folds[i],Y(2600),folds[i+1]-folds[i],Y(0)-Y(2600),i%2===0?'#ece6da':'#dfd7c8',soft);
   }
   W.datum.forEach((z,i)=>{
    const y=Y(z),t=i===options.grout;
    wire(left,y,folds[4],y,t?tint:soft,t?2.7:1,t?'7 4':'');txt(folds[4]+17,y,z,t?tint:line,18,'start',t?700:400);
   });
   mapBox(elev(w),X,Y,'#d9e4e7',dark,4);
   txt((X(w[0])+X(w[3]))/2,Y(1730),'雾玻璃',line,16);
   rect(left,Y(W.top),right-left,Y(0)-Y(W.top),white,soft,1);
   rect(left,Y(W.top),right-left,11,'#faf9f3',line,1,3);
   txt((left+right)/2,Y(355),'浴缸',line,18);
   for(let [s,label] of [[0,'窗下'],[3,'包管折回']])txt((folds[s]+folds[s+1])/2,23,label,line,16);
   const z=W.datum[options.grout];
   txt((folds[3]+folds[4])/2,Y(z)-20,'H '+z,tint,19,'middle',650,true);
   fact('砖缝基准',z);fact('两卫核查构件',W.tests.length+' 处');fact('横缝间距',W.datum[1]-W.datum[0])
  }
 }
 function dining(){
  if(sub===0){
   const u=.172,X=y=>351+(y-6940)*u,Y=z=>478-z*u;
   mapBox([5920,0,7930,2548],X,Y,'#f3ede3',soft);
   mapBox([5920,0,7930,60],X,Y,dark,line);const y=Y(1955);
   for(let [i,q]of D.art.entries()){
    const a=X(q[1]),b=X(q[4]),t=Y(q[5]),h=Y(q[2])-t;
    rect(a,t,b-a,h,'#faf6ed',dark,2.1);
    const x=(a+b)/2,o=t+h*.5;
    if(i===1){
     path('M'+(x-24)+' '+(o-22)+' q-4 -14 11 -17 h14 q9 0 5 11 q-1 7 6 16 q9 26 -2 44 h-35 q-8 -22 1 -54Z',dark,1,dark);
     path('M'+(x-24)+' '+(o-19)+' c-23 -10 -25 34 -1 30',dark,4);
     path('M'+(x+31)+' '+(o-1)+' c-5 1 -18 33 -4 34 q22 4 10 -19Z','#bc9241',1,'#bc9241')
    }else if(!i){
     path('M'+(x-23)+' '+(o-16)+' l46 -9 v12 l-46 25Z',line,1,line);
     path('M'+(x+21)+' '+(o+20)+' h-28 l28 -23Z',sand,1,sand)
    }else path('M'+(x-20)+' '+(o+18)+' Q'+(x-27)+' '+(o-20)+' '+(x+20)+' '+(o-14)+' L'+(x-7)+' '+(o+10)+'Z','#874437',4,'#874437');
   }
   for(let [i,m] of D.switches.entries()){
    const x=X(m[1]),h=Y(m[2]),d=i?1:-1;
    rect(x-7,h-7,14,14,white,tint,1.5);wire(x-d*7,h,x-d*51,h,tint);
    txt(x-d*56,h,i?'D05':'K13',tint,18,i?'end':'start',650)
   }
   const p=D.panel;
   mark(X(p[1]),Y(p[2]));wire(X(p[1])-8,Y(p[2]),129,Y(p[2])-42,ochre);
   txt(120,Y(p[2])-45,'D00',ochre,19,'end',600);
   dim(X(6500),y-25,X(7620),y-25,D.group);
   dim(X(7150),Y(D.sill),X(7150),Y(0),D.sill);
   txt(X(6910),Y(2326),'细砂艺术漆',line,18);
   fact('画组总宽',D.group);fact('画框厚',D.frame);fact('横竖间缝',60)
  }else {
   const s=.205,X=x=>104+(x-1450)*s,Y=y=>33+(y-6080)*s;
   const t=plan(D.table),a=plan(D.seat),z=options.seat;
   mapBox([3610,6080,3830,8060],X,Y,sand,line);
   mapBox(t,X,Y,'#c8a886',line,1.5,5);
   for(let q of [a,[a[0]+z,a[1],a[2]+z,a[3]]]){
    mapBox(q,X,Y,q===a?'none':dust,tint,1.4,3,q===a?'stroke-dasharray="6 4"':'')
   }
   dim(X(a[2]+z),Y(7190),X(D.wall[0]),Y(7190),D.bench-z);
   txt(X(1930),Y(6840),'餐桌',dark,19);
   txt(X(3679),Y(6450),'墙',line,16);
   dim(X(a[2]),Y(6250),X(D.wall[0]),Y(6250),D.bench,line);
   txt(366,463,'从条凳底板最外沿量至墙面',line,17);
   fact('收好后净距',D.bench);fact('拉出距离',z);fact('当前净距',D.bench-z)
  }
 }
 function draw(){
  chart='';wipe(facts);wipe(result);
  if(g===0){
   if(sub===1)profileView();else front(sub===2);
   const rem=K.clear-options.require;
   if(sub===0){
    result.classList.toggle('scWarn',rem<0);
    more('按锅架顶起量，'+(rem<0?'还差 '+(-rem)+' mm。':rem===0?'刚好达到输入值，没有余量。':'比输入下限多 '+rem+' mm。')+'如说明书采用灶具面板或其他基准，请先换算。')
   }else if(sub===1)more('抽板在平面内前后滑动，净高始终为 '+K.clear+' mm。图中竖虚线标出抽板前缘，照片使用收回状态。');
   else more('两侧柜门按 0–90° 试开。靠管顶板先前移 55 mm，再向中间让 40 mm 取出，拆装五金还需打样。')
  }else if(g===1){
   power();more(sub?'433 mm 为整段开门过程的最近距离，按插头从面板伸出 100 mm 估算。开门取物时这段不宜兼作通道。':'K01–03 仅服务餐岛小电器。灶墙没有照明开关或通用插座，烟机正面的控制键属于设备本身。')
  }else if(g===2){
   laundry();if(sub)more(['','先移开机器人，再拉出基站或拆卸侧盖。检修和站在台盆前洗衣分时进行。','这条路线按机身外径试算。实际转弯、沿墙间距、回充识别和前方净空要核对具体机型。'][sub])
  }else if(g===3){
   if(sub===0)niche();else {bath();more(sub===2?'图为折面示意，纵向按完成地面起量。高亮线在窗口和浴缸处自然中断，另一侧延续同一高度。':'原管井角点保留。图中最薄处是几何余量，需现场核对基层、防水、粘结层、圆角件厚度。空间不足应向外包。')}
  }else{
   dining();more(sub?'拉出条凳后，剩余净距尚未扣除坐人后背及衣物占用。':'D00 标记仅表示待复尺的配电箱中心。装画前须确认完整箱门边界及开启空间，不能只核对中心点。')
  }
  view.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 494" role="img" aria-label="'+group[g][sub+2]+'，尺寸单位毫米">'+chart+'</svg>';
 }
 function render(){
  title.textContent=group[g][1];select(top,group.map(s=>s[0]),g,i=>{g=i;sub=pic=0;render();if(config.onChange)config.onChange(ids[g])});
  select(tabs,group[g].slice(2),sub,i=>{sub=i;if(g===2){pic=0;picture();describe();config.onChange?.(sub===1?'service':ids[g])}update()});
  describe();picture();update()
 }
 function linkedPoints(){
  wipe(points);points.hidden=!config.book;if(points.hidden)return;
  const related=[
   [['K04','烟机'],['K11','柜底灯'],['K09','报警器']],
   [['K13','入口灯控'],['K01','餐岛电源'],['D05','餐灯控制']],
   [['B19','原地漏'],['B03','基站电源'],['B13','基站进水'],['B17','基站排水']],
   [['M05H','泡缸热水'],['M05C','泡缸冷水'],['M08','排水与溢流']],
   [['D00','配电箱'],['D04','画灯'],['D05','灯控']]
  ];
  const bar=node(points,'div','scPlatesTitle');
  node(bar,'strong','','对应水电图页');bar.append(button('全部图页  ›',()=>config.book('')));
  const list=node(points,'div','scPlateChips');
  for(const [id,name]of related[g]){
   const hit=button('',()=>config.book(id));
   node(hit,'b','',id);node(hit,'span','',name);
   hit.dataset.code=id;hit.setAttribute('aria-label','查看 '+id+' '+name+' 的水电图页');list.append(hit)
  }
 }
 function describe(){
  linkedPoints();wipe(words);
  if(g===0){
   strap('同一面墙，分三条线看');
   para('台面高 880，灶具面板高 893，锅架顶高 932。吊柜底和抽拉烟机最低处齐平，距地 1620。常取物放在侧柜下层，顶封板留给管道及检修。');
   const n=node(words,'p');n.append('按宽 898 的平嵌抽拉式试排。');
   let link=node(n,'a','','博世 DFR097A52 图纸');link.href="https://media3.bosch-home.com/Documents/specsheet/en-ZA/DFR097A52.pdf";link.target='_blank';link.rel='noopener noreferrer';
   n.append('列出燃气灶上方最小距离 650。此为尺寸样本，最终按所选烟机与灶具各自的安装图核准。');
  }else if(g===1){
   strap('不越过灶火去开灯');
   para('照明开关 K13 在入口干侧，离地 1300。餐岛靠冰箱一侧留三位电源，中心高 825。烟机电源 K04 和工作灯驱动 K08 分设两侧检修仓。');
   para('岛内进线、底盒、回路及负载待现场水电复核。不要从餐岛跨通道拉线给灶台设备供电。')
  }else if(g===2){
   strap('台面与柜门连续，检修板可拆');
   para('窗下台面长 1900，与窗台齐平，比家政盆低 139。三扇柜门各宽 452，最靠盆的 526 宽面板与柜门齐平。踢脚随端板一起取下，后面不设固定底板、柜脚或层板。');
   if(sub===1)para(['先移开扫拖机，托住面板，连同踢脚向前拉出。地漏 B19 原位、盖板高度与坡度待现场复尺，踢脚底边暂离地 12。','取下端板后，左侧有 532 的操作宽度。先后取出两片侧盖，分别查看上层取电和下层给排水。','基站走独立通道，窗下柜保持关闭。移开机器人，确认管线和电源已脱开，再向外直抽。'][options.cover]);
   else if(sub===2)para('机器人沿盆柜前方直行，然后转向外窗。图中按直径 348 试排，实际转弯和回充距离随机型复核。');
   else para('台面外伸 180，交接处用同色耐水侧条收口。内部层板深 '+B.shelf+'，适合放窄盒和小瓶。靠盆一段由暗托承重，支点与可拆板固定方式待定制方复尺。');
   if(!sub)para('盆前站位按 600 × 520 试排。靠盆的 470 × 520 不在门扇扫过的范围内。');
   else if(sub===2)para('洗烘叠放按机身宽 598、含门深 600 试排，背后余 68。管线、散热及叠放件按实机核定。');
  }else if(g===3){
   strap('洗护瓶收进右侧墙面');
   para('壁龛口与墙砖齐平，上沿接 1194 的横缝。两只泵瓶独立摆放，泵头上方最少余 '+W.niche.pump+'，最前端退进墙面 '+W.niche.free+'。底板内高外低，相差 2。');
   para('两个包管外角拟做 R26 圆弧。浴缸内口为 1116 × 552 的圆角矩形，内角 R74，上口翻边 R16，外侧前沿 R9。两卫外窗的每片玻璃均做磨砂处理。');
   para('按隔墙预留，含饰面厚 '+W.niche.wall+'，龛后只剩 '+W.niche.rear+'。施工前核实墙体性质、暗管、背板承托和连续防水，未核实前不开槽。');
  }else{
   strap('墙面留白，把色彩收在画里');
   para('整面细砂艺术漆，取消竖木条和半墙分色。主画 680 × 820，两幅小画各 380 × 380。框内为平面印画。');
   para('入口和餐厅开关都留在画组外。配电箱中心距画组左边 270，实际箱盖尺寸待复尺。')
  }
 }
 function update(){
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===sub)));wipe(tune);result.classList.remove('scWarn');
  if(g===0&&sub===0)slide('试填机型净高下限','require',850,1,' mm',450);
  if(g===0&&sub===1)slide('抽板前伸','reach',K.extension,1);
  if(g===0&&sub===2)node(tune,'span','scHelp','柜内分层面标高 '+K.shelves.join(' / ')+' mm');
  if(g===1&&!sub)node(tune,'span','scHelp','俯视示意 · 橙色标记电源与开关');
  if(g===1&&sub)slide('两扇冷藏门','ice',90,1,'°');
  if(g===2&&!sub)slide('三扇浅柜门','door',90,1,'°');
  if(g===2&&sub===1){
   const lengths=[B.remove,B.service,B.station];
   const tt=node(tune,'div','scSub');select(tt,['取下端板','拆出侧盖','抽出基站'],options.cover,i=>{options.cover=i;options.withdraw=lengths[i];pic=0;describe();picture();update();tune.querySelectorAll('button')[i]?.focus()});
   slide('移出距离','withdraw',lengths[options.cover],1)
  }
  if(g===2&&sub===2)slide('离站进度','bot',100,1,'%');
  if(g===3&&!sub){slide('含泵头总高','bottleH',380,1,' mm',120);slide('瓶身与泵嘴总深','bottleD',145,1,' mm',40)}
  if(g===3&&sub===1)toggle('选择包管外角','ear','迎面','折回');
  if(g===3&&sub===2){
   const tr=node(tune,'div','scSub');function set(){select(tr,W.datum.map(x=>x+' mm'),options.grout,i=>{options.grout=i;set();draw()})}set()
  }
  if(g===4&&sub)slide('条凳拉出','seat',470,1);
  if(g===4&&!sub)node(tune,'span','scHelp','正对餐厅侧墙 · 框内图案为缩略示意');
  draw()
 }
 render();return ()=>{dispose?.();host.replaceChildren()}
}
function openCorners(start='hood'){
 if(!DB.corners||document.getElementById('cornerReader'))return;
 const sheet=document.createElement('dialog');sheet.id='cornerReader';sheet.setAttribute('aria-label','餐厨与家政细节');
 const inner=document.createElement('article');sheet.appendChild(inner);document.body.appendChild(sheet);
 stopPlay(false);stopMoving();
 const current={...state},get=n=>[current.style,'000',clockCode(current),'V'+two(n)].join('-');
 const show=mountCorners(inner,DB.corners,{start,book:code=>openAlbum(code),initialStyle:current.style,swatch:v=>{current.style=v},leave:()=>sheet.close(),
  hasOrbit:n=>!!(DB.frames[get(n).replace('-V','-P')]||DB.frames[current.style+'-000-720-P'+two(n)]),
  orbit:async n=>{
   const key=get(n).replace('-V','-P'),now=!!DB.frames[key],a=DB.frames[key]||DB.frames[current.style+'-000-720-P'+two(n)];
   return {src:await gpuAsset(a),free:()=>{closeAsset(a);dropAsset(a)},view:DB.rooms[n-1],caption:(now?commonStyle(current):finish[current.style]+' · 晴天 12:00 · 开灯')+' · 默认开合'}
  },
  has:(n,v)=>{
   if(!v)return ['K','W','C'].some(style=>hasAt(style));
   return hasAt(v);
   function hasAt(style){
    if(n>=200)return !!DB.joinViews?.[style+'-join-'+(n-200)];
    if(n>=100)return !!DB.cornerViews?.[style+'-000-720-V'+two(n-100)];
    const key=[style,'000',clockCode(current),'V'+two(n)].join('-');
    return !!(DB.beauty?.[key]||DB.frames[key])
   }
  },
  read:n=>{
   if(n>=200){
    const a=DB.joinViews[current.style+'-join-'+(n-200)];
    return {src:openAsset(a),free:()=>{closeAsset(a);dropAsset(a)},caption:'检修示意 · 正午开灯'}
   }
   if(n>=100){const a=DB.cornerViews[current.style+'-000-720-V'+two(n-100)];return {src:openAsset(a),free:()=>{closeAsset(a);dropAsset(a)},caption:'尺寸特写 · 正午开灯'}}
   const key=get(n),p=DB.beauty?.[key],a=p||DB.frames[key];
   return {src:p||openAsset(a),free:()=>{if(!p){closeAsset(a);dropAsset(a)}},caption:(p?'静态图 · ':'模型透视 · ')+commonStyle(current)+' · 默认开合'}
  }
 });
 sheet.addEventListener('close',()=>{show();sheet.remove()},{once:true});sheet.showModal()
}
function cornerLink(root,start='hood'){
 if(!DB.corners)return;
 return row(root,'餐厨与家政细节','focus',()=>openCorners(start),'烟机高度 · 开关 · 阳台 · 壁龛').dataset.action='corners'
}

