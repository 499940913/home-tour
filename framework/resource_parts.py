"""Emit immutable, individually requested local resources and document sections."""
import json,base64,hashlib,os,mimetypes
from pathlib import Path as P
def put(p,data):
 if p.is_file() and p.stat().st_size==len(data) and p.read_bytes()==data:return
 tmp=p.with_suffix('.part');tmp.write_bytes(data);os.replace(tmp,p)
def sections(db,folder):
 pool=folder/'viewer';pool.mkdir(exist_ok=True)
 index={}
 def emit(name,value):
  body=('receiveSection('+json.dumps(name)+','+json.dumps(value,ensure_ascii=False,separators=(',',':'))+');').encode()
  tag=hashlib.sha256(body).hexdigest()[:24]
  put(pool/(tag+'.js'),body)
  index[name]=tag
 if db.get('album'):
  for p in db['album']['items']:
   if 'html' in p:emit('plate'+str(p['page']),p.pop('html'))
 if 'sunmap' in db:emit('sunplan',{k:db.pop(k) for k in ('sunmap','sunplus') if k in db})
 db['parts']=index
def local(db,folder,items,*,panorama_scripts=False):
 pool=folder/'viewer';pool.mkdir(exist_ok=True)
 spheres={v for k,v in db['frames'].items() if '-P' in k}
 needed=set(db.get('textures',{}).values())|set(db.get('light',{}).values())|set(db.get('circuits',{}).values())|spheres
 files={}
 for key,mime,data in items:
  ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/octet-stream':'bin'}[mime]
  assert hashlib.sha256(data).hexdigest()[:24]==key
  # Offline WebGL needs a local script. Save its original JPEG via the
  # same object URL, avoiding a second copy of every 360° image.
  if panorama_scripts and key in spheres:
   assert mime=='image/jpeg'
   ext='js'
  files[key]=ext
  if ext=='bin' or key in needed:
   put(pool/(key+'.js'),b'acceptLocal("'+key.encode()+b'","'+mime.encode()+b'","'+base64.b64encode(data)+b'");')
  if ext not in ('bin','js'):put(pool/(key+'.'+ext),data)
 assert needed<=files.keys()
 db['localAssets']=files
def sources(files):
 for key,p in files.items():
  mime=mimetypes.guess_type(str(p))[0] if p.suffix!='.z' else None
  yield key,mime or 'application/octet-stream',p.read_bytes()
