'use strict';
const $ = id => document.getElementById(id);
const db = JSON.parse($('project').textContent);
const radians = Math.PI / 180;
const world = ([x, y, h]) => new THREE.Vector3(x / 1000, h / 1000, y / 1000);
const stationById = id => db.stations.find(station => station.id === id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xebe5dc);
const renderer = new THREE.WebGLRenderer({canvas: $('view'), antialias: true});
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const ray = new THREE.Raycaster();
const directions = new Set();
const names = {pano:'全景', still:'实景图', live:'3D 漫游', bird:'鸟瞰', plan:'平面'};
if (db.draft) names.still = '试渲图';
let mode = 'pano', state = db.states[0], station = db.stations[0];
let yaw, pitch, eye, camera, radius, center, scale = 1;
let serial = 0, ready = false, timer, notice, tapDelay, drag, selected;
let mesh, geometryKey, pano, measuring = false, first = null, services = false;
const pending = new Map();
const isOverview = () => mode === 'plan' || mode === 'bird';
const meshMode = () => isOverview() || mode === 'live';
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const hasButtons = n => !!n.closest('button,select');
function message(text, delay = 0) {
  clearTimeout(notice);
  $('status').textContent = text;
  if (delay) notice = setTimeout(() => message(''), delay);
}
function bind(element, label, action) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = action;
  element.append(b);
  return b;
}
function options(id, rows, action) {
  for (const row of rows) $(id).add(new Option(row.label, row.id));
  $(id).onchange = () => action($(id).value);
}
const modeButtons = Object.entries(names).map(([id, label]) => {
  const b = bind($('modes'), label, () => changeMode(id));
  b.dataset.mode = id;
  return b;
});
options('station', db.stations, id => go(id));
options('state', db.states, id => {
  state = db.states.find(item => item.id === id);
  show(mode !== 'pano' && mode !== 'live');
});
$('state').hidden = db.states.length === 1;
$('mep').hidden = !db.services.length;
$('title').textContent = document.title = db.title + (db.draft ? ' · 试渲' : '');
function updateUI() {
  $('room').textContent = station.label + (meshMode() ? ' · 尺寸核对' : '');
  $('station').value = station.id;
  $('state').value = state.id;
  $('photo').hidden = mode !== 'still' || !ready;
  $('view').hidden = mode === 'still' || !ready;
  $('ruler').hidden = !meshMode();
  $('ruler').setAttribute('aria-pressed', measuring);
  $('mep').setAttribute('aria-pressed', services);
  for (const b of modeButtons) b.setAttribute('aria-pressed', mode === b.dataset.mode);
}
function resetPose() {
  eye = world(station.at);
  yaw = station.yaw;
  pitch = station.pitch || 0;
}
function go(id) {
  station = stationById(id);
  resetPose();
  if (isOverview()) mode = 'pano';
  services = false;
  show();
}
function changeMode(target) {
  if (mode === target) return;
  if (mode === 'live' || (mode === 'pano' && target === 'still')) {
    const candidates = db.stations.filter(s => s.room === station.room || station.links?.includes(s.id));
    const score = s => eye.distanceTo(world(s.at)) +
      Math.abs(Math.atan2(Math.sin((yaw - s.yaw) * radians), Math.cos((yaw - s.yaw) * radians))) *
        (target === 'still' ? 0.8 : 0.07);
    station = candidates.sort((a,b) => score(a) - score(b))[0];
  }
  if (target === 'still' || mode === 'still') resetPose();
  if (target === 'pano') eye = world(station.at);
  services = false;
  const sameView = mode === 'pano' && target === 'live';
  mode = target;
  show(!sameView);
}
function step(delta) {
  const count = db.stations.length;
  go(db.stations[(db.stations.indexOf(station) + delta + count) % count].id);
}
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
window.loadMesh = (key, data) => pending.get(key)?.receive(data);
function geometryFor(item) {
  if (pending.has(item.geometry)) return pending.get(item.geometry).promise;
  const script = document.createElement('script');
  const entry = {};
  entry.promise = new Promise((resolve, reject) => {
    entry.receive = data => {
      try {
        const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
        const array = new Float32Array(bytes.buffer);
        const positions = new Float32Array(array.length / 2);
        const colors = new Float32Array(array.length / 2);
        for (let i = 0, j = 0; i < array.length; i += 6, j += 3) {
          positions[j] = array[i]; positions[j+1] = array[i+1]; positions[j+2] = array[i+2];
          colors[j] = array[i+3]; colors[j+1] = array[i+4]; colors[j+2] = array[i+5];
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.computeVertexNormals();
        entry.received = true;
        resolve(geo);
      } catch (error) { reject(error); }
    };
    script.onerror = () => reject(new Error('模型读取失败'));
    script.onload = () => { if (!entry.received) reject(new Error('模型版本不匹配')); };
    script.src = item.mesh;
  }).finally(() => {
    script.remove();
    pending.delete(item.geometry);
  });
  pending.set(item.geometry, entry);
  document.head.append(script);
  return entry.promise;
}
// Local WebGL cannot fetch JPEG textures via file://. Load only the selected wrapper.
const images = new Map();
window.loadPano = (hash, data) => images.get(hash)?.receive(data);
async function sphereTexture(shot) {
  if (location.protocol !== 'file:') return new THREE.TextureLoader().loadAsync(shot.file);
  const key = shot.sha256;
  if (!images.has(key)) {
    const script = document.createElement('script');
    const entry = {};
    entry.promise = new Promise((resolve, reject) => {
      entry.receive = data => {
        entry.received = true;
        resolve('data:image/jpeg;base64,'+data);
      };
      script.onload = () => { if (!entry.received) reject(new Error('全景版本不匹配')); };
      script.onerror = () => reject(new Error('缺少全景文件'));
      script.src = shot.file+'.js';
    }).finally(()=>{ script.remove(); images.delete(key); });
    images.set(key,entry);
    document.head.append(script);
  }
  return new THREE.TextureLoader().loadAsync(await images.get(key).promise);
}
const roomLights = new THREE.Group();
scene.add(roomLights);
function previewLights(lights) {
  roomLights.clear();
  for (const item of lights) {
    const sun = item.type === 'SUN';
    const spot = item.type === 'SPOT';
    const lamp = sun ? new THREE.DirectionalLight() : spot ? new THREE.SpotLight() : new THREE.PointLight();
    lamp.color.fromArray(item.rgb);
    lamp.intensity = sun ? Math.min(item.energy, 3) : item.energy / (4*Math.PI);
    lamp.position.fromArray(item.pos);
    if (spot) lamp.angle = item.cone/2;
    if (sun || spot) {
      lamp.target.position.copy(lamp.position).add(new THREE.Vector3(...item.direction));
      roomLights.add(lamp.target);
    }
    roomLights.add(lamp);
  }
}
const hemi = new THREE.HemisphereLight(0xfff9f2, 0xe1d3c1, 1.8);
const sun = new THREE.DirectionalLight(0xfff6e9, 0.7);
sun.position.set(4,8,6);
scene.add(hemi, sun);
const ball = new THREE.Mesh(new THREE.SphereGeometry(10,64,32), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: {photo:{value:null}},
  vertexShader: 'varying vec3 d; void main(){ d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: renderer.capabilities.isWebGL2 ? `varying vec3 d;
uniform sampler2D photo;
void main(){
 vec3 n=normalize(d);
 vec2 q=vec2(.5+atan(n.x,-n.z)*.15915494309,.5+asin(clamp(n.y,-1.,1.))*.31830988618);
 vec2 dx=dFdx(q),dy=dFdy(q);
 // Use the short derivative across the equirectangular seam.
 dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 vec3 color=textureGrad(photo,q,dx,dy).rgb;
 vec2 size=vec2(textureSize(photo,0));
 float footprint=max(length(dx*size),length(dy*size));
 // Restore a little local contrast only when interpolating enlarged texels.
 float amount=.32*(1.-smoothstep(.6,1.,footprint));
 if(amount>0.){
  vec2 x=vec2(1./size.x,0.),y=vec2(0.,1./size.y);
  vec3 mean=.25*(textureGrad(photo,q+x,dx,dy).rgb+textureGrad(photo,q-x,dx,dy).rgb
                +textureGrad(photo,q+y,dx,dy).rgb+textureGrad(photo,q-y,dx,dy).rgb);
  color+=clamp((color-mean)*amount,vec3(-.024),vec3(.024));
 }
 gl_FragColor=vec4(color,1.);
}
` :
    'uniform sampler2D photo; varying vec3 d; void main(){vec3 v=normalize(d);vec2 uv=vec2(0.5+atan(v.x,-v.z)/6.28318530718,0.5+asin(clamp(v.y,-1.,1.))/3.14159265359);gl_FragColor=texture2D(photo,uv);}'
}));
scene.add(ball);
async function show(resetZoom = true) {
  const token = ++serial;
  const item = state;
  const pair = state.shots[station.id];
  ready = false;
  if (resetZoom) scale = 1;
  measuring = false;
  first = null;
  directions.clear();
  $('sheet').hidden = true;
  hide();
  updateUI();
  message('正在载入…');
  try {
    if (mode === 'still') {
      $('photo').src = pair.still.file;
      $('photo').style.transform = '';
      await $('photo').decode();
    } else if (mode === 'pano') {
      const texture = await sphereTexture(pair.pano);
      if (serial !== token) { texture.dispose(); return; }
      pano?.dispose();
      pano = texture;
      pano.wrapS = THREE.RepeatWrapping;
      ball.material.uniforms.photo.value = texture;
    } else if (geometryKey !== item.geometry) {
      const geo = await geometryFor(item);
      if (serial !== token) return;
      if (!mesh) {
        mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide}));
        scene.add(mesh);
      } else {
        mesh.geometry.dispose();
        mesh.geometry = geo;
      }
      geometryKey = item.geometry;
    }
    if (serial !== token) return;
    const box = new THREE.Box3(...item.bounds.map(v => new THREE.Vector3(...v)));
    center = box.getCenter(new THREE.Vector3());
    radius = box.getSize(new THREE.Vector3()).length() * 0.58;
    ball.visible = mode === 'pano';
    if (mesh) mesh.visible = meshMode();
    if (meshMode()) previewLights(item.lights);
    ready = true;
    updateUI();
    message('');
    if (isOverview()) reveal();
    draw();
  } catch (err) {
    if (serial === token) message('载入失败 · ' + err.message);
  }
}
let azimuth = 0.36, elevation = 1.04;
// The still uses station.hfov. Free viewing keeps a constant diagonal on rotation.
const halfDiagonal = Math.tan(54 * radians);
const minZoom = aspect => halfDiagonal * Math.max(1, aspect) /
  (Math.hypot(1, aspect) * Math.tan(55 * radians));
function aim() {
  const aspect = innerWidth / innerHeight;
  if (isOverview()) {
    const span = radius * (innerHeight < 600 ? 1.65 : 1.32) / Math.min(1, aspect) / scale;
    camera = new THREE.OrthographicCamera(-span * aspect, span * aspect, span, -span, 0.01, radius * 10);
    const top = mode === 'plan';
    const d = radius * 4;
    if (top) {
      camera.position.copy(center).y += d;
      camera.up.set(0,0,-1);
    } else {
      camera.position.setFromSphericalCoords(d, Math.PI/2-elevation, azimuth).add(center);
    }
    camera.lookAt(center);
    mesh.material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0,-1,0), db.cut/1000)];
  } else {
    if (mesh) mesh.material.clippingPlanes = [];
    const halfHeight = halfDiagonal / (Math.hypot(1, aspect) * Math.max(scale, minZoom(aspect)));
    camera = new THREE.PerspectiveCamera(2 * Math.atan(halfHeight) / radians, aspect, 0.01, 3500);
    camera.position.copy(eye);
    camera.rotation.set(pitch*radians, -yaw*radians, 0, 'YXZ');
    ball.position.copy(eye);
  }
  camera.updateMatrixWorld();
}
function draw() {
  if (!ready) return;
  if (mode !== 'still') {
    aim();
    renderer.localClippingEnabled = isOverview();
    renderer.render(scene, camera);
  } else $('photo').style.transform = 'scale(' + scale + ')';
  positionMarkers();
}
function resize() {
  renderer.setSize(innerWidth,innerHeight,false);
  draw();
}
function hide() {
  clearTimeout(timer);
  clearTimeout(tapDelay);
  tapDelay = null;
  $('markers').replaceChildren();
}
function marker(point, index, service) {
  const b = bind($('markers'), point.label, () => {
    if (!service) return go(point.id);
    selected = point;
    $('sheet').querySelector('h2').textContent = point.label;
    $('sheet').querySelector('p').textContent = point.detail;
    const image = $('sheet').querySelector('img');
    image.hidden = !point.sheet;
    if (point.sheet) image.src = point.sheet;
    $('sheet').hidden = false;
  });
  if (service) b.dataset.point = index;
  else {
    const number = document.createElement('i');
    number.textContent = String(index+1).padStart(2,'0');
    b.prepend(number);
    b.dataset.station = point.id;
  }
  b.anchor = world(point.at);
}
function reveal() {
  if (!ready || measuring) return;
  hide();
  if (mode === 'still') {
    const b = bind($('markers'), '同位全景', () => changeMode('pano'));
    b.style.left = '50%'; b.style.top = '45%';
  } else if (services) db.services.forEach((s,i) => marker(s,i,true));
  else db.stations.forEach((s,i) => {
    if (isOverview() || (station.links || []).includes(s.id)) marker(s,i,false);
  });
  if (!services) timer = setTimeout(hide, 5000);
  positionMarkers();
}
function positionMarkers() {
  if (mode === 'still') return;
  const boxes = [];
  const top = document.querySelector('header').getBoundingClientRect().bottom + 6;
  const bottom = document.querySelector('footer').getBoundingClientRect().top - 6;
  for (const b of $('markers').children) {
    const v = b.anchor.clone().project(camera);
    b.style.left = (v.x+1)*innerWidth/2 + 'px';
    b.style.top = (1-v.y)*innerHeight/2 + 'px';
    b.hidden = v.z > 1 || v.z < -1;
    if (b.hidden) continue;
    const r = b.getBoundingClientRect();
    b.hidden = r.left<4 || r.right>innerWidth-4 || r.top<top || r.bottom>bottom ||
      boxes.some(a => a.left<r.right && r.left<a.right && a.top<r.bottom && r.top<a.bottom);
    if (!b.hidden) boxes.push(r);
  }
}
$('close').onclick = () => { $('sheet').hidden = true; };
$('visit').onclick = () => go(selected.station);
$('mep').onclick = () => {
  services = !services;
  mode = 'plan';
  show();
};
$('ruler').onclick = () => {
  measuring = !measuring;
  services = false;
  first = null;
  hide();
  updateUI();
  message(measuring ? '点选两个模型表面' : '');
};
function measure(e) {
  ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
  const hit = ray.intersectObject(mesh).find(h => !isOverview() || h.point.y <= db.cut/1000);
  if (!hit) return message('请点选模型表面');
  if (!first) {
    first = hit.point;
    message('选择终点');
  } else {
    const d = hit.point.sub(first);
    const mm = n => Math.round(1000*n);
    message(mm(d.length())+' mm · 水平 '+mm(Math.hypot(d.x,d.z))+' · 高差 '+mm(Math.abs(d.y)));
    first = null;
  }
}
const stage = $('stage');
stage.onpointerdown = e => {
  if (!ready || hasButtons(e.target) || !e.isPrimary) return;
  stage.setPointerCapture(e.pointerId);
  drag = {x:e.clientX, y:e.clientY, moved:false};
};
stage.onpointermove = e => {
  if (!drag || !e.isPrimary) return;
  const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
  if (!drag.moved && Math.hypot(dx,dy)<6) return;
  drag = {x:e.clientX, y:e.clientY, moved:true};
  if (mode === 'bird') {
    azimuth -= dx*0.006;
    elevation = clamp(elevation+dy*0.004,0.16,1.54);
  } else if (mode === 'live' || mode === 'pano') {
    yaw -= dx*0.16;
    pitch = clamp(pitch+dy*0.16,-86,86);
  } else if (mode === 'plan') {
    center.x -= dx*2*camera.top/innerHeight;
    center.z -= dy*2*camera.top/innerHeight;
  }
  draw();
};
stage.onpointercancel = () => { drag = null; };
stage.onpointerup = e => {
  if (!drag || !e.isPrimary) return;
  const click = !drag.moved && ready;
  drag = null;
  if (!click) return;
  if (measuring) return measure(e);
  if (mode === 'still') {
    if (tapDelay) {
      clearTimeout(tapDelay);
      tapDelay = null;
      hide();
      scale = scale > 1 ? 1 : 2;
      draw();
    } else tapDelay = setTimeout(() => { tapDelay = null; reveal(); }, 300);
  } else reveal();
};
stage.onwheel = e => {
  e.preventDefault();
  const free = mode === 'pano' || mode === 'live';
  scale = clamp(scale * Math.exp(-e.deltaY*0.001),
    free ? minZoom(innerWidth / innerHeight) : mode === 'still' ? 1 : 0.5, free ? 3.25 : 4);
  draw();
};
function walk(now) {
  if (!directions.size || mode !== 'live' || !ready) return;
  const step = Math.min((now - walk.last)/1000,0.06)*1.15;
  walk.last = now;
  const v = new THREE.Vector3(+directions.has('KeyD')-directions.has('KeyA'),0,
    +directions.has('KeyS')-directions.has('KeyW')).normalize();
  v.applyAxisAngle(new THREE.Vector3(0,1,0), -yaw*radians);
  const down = new THREE.Vector3(0,-1,0);
  const next = eye.clone().addScaledVector(v,step + 0.18);
  ray.set(next, down);
  const floor = ray.intersectObject(mesh)[0];
  const clear = [0,-0.6,-1.15].every(h => {
    ray.set(eye.clone().addScaledVector(camera.up,h),v);
    return (ray.intersectObject(mesh)[0]?.distance ?? Infinity) > 0.2 + step;
  });
  if (clear && floor && Math.abs(floor.distance - station.at[2]/1000) < 0.15) {
    eye.addScaledVector(v,step);
    draw();
  }
  requestAnimationFrame(walk);
}
window.onkeydown = e => {
  if (e.code === 'Escape') { hide(); $('sheet').hidden = true; }
  if (!ready || mode!=='live' || !/^Key[WASD]$/.test(e.code) || e.target.closest('select')) return;
  if (!directions.size) { walk.last = performance.now(); requestAnimationFrame(walk); }
  directions.add(e.code);
};
window.onkeyup = e => directions.delete(e.code);
window.onblur = () => directions.clear();
window.onresize = resize;
resize();
resetPose();
show();
