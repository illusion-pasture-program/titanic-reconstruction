"""Render the walk mesh with Blender Cycles. Run via blender -b --python film/cycles.py -- ..."""
import bpy,sys,json,time,os,math,argparse
from pathlib import Path
from mathutils import Vector,Matrix
import numpy as np
from math import sin,cos,radians,pi
sys.path.insert(0,str(Path('film').resolve()))
from sequence import shots
from lighting import rig
args=argparse.ArgumentParser()
args.add_argument('clips',nargs='+')
args.add_argument('--width',type=int,default=1920)
args.add_argument('--samples',type=int,default=24)
args.add_argument('--adaptive',type=float,default=0)
args.add_argument('--still',type=float)
args.add_argument('--frames',type=int)
args.add_argument('--start',type=int,default=0)
args.add_argument('--out',default='dist/studio/frames')
args.add_argument('--save',action='store_true')
args.add_argument('--cpu',action='store_true')
opt=args.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(opt.out).resolve()
out.mkdir(parents=True,exist_ok=True)
base=Path(os.getenv('TITANIC_SET','dist/studio/mesh')).resolve()
data=json.loads((base/'set.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
c=scene.cycles
if not opt.cpu:
 prefs=bpy.context.preferences.addons['cycles'].preferences
 prefs.compute_device_type='OPTIX'
 prefs.refresh_devices()
 for dev in prefs.devices:dev.use=dev.type=='OPTIX'
 assert any(d.use for d in prefs.devices)
 c.device='GPU'
c.samples=opt.samples
c.use_adaptive_sampling=opt.adaptive>0
if c.use_adaptive_sampling:
 c.adaptive_threshold=opt.adaptive
 c.adaptive_min_samples=min(5,opt.samples)
c.use_denoising=True
c.denoiser='OPTIX' if not opt.cpu else 'OPENIMAGEDENOISE'
c.denoising_input_passes='RGB_ALBEDO_NORMAL'
c.max_bounces=5
c.diffuse_bounces=2
at_night=shots[opt.clips[0]]['light']==2
if at_night:
 c.diffuse_bounces=3
 c.adaptive_threshold=min(opt.adaptive,.024) if opt.adaptive else 0
 c.adaptive_min_samples=min(12,opt.samples)
c.glossy_bounces=3
c.transparent_max_bounces=6
c.transmission_bounces=3
c.use_animated_seed=False
c.sample_clamp_indirect=3
c.sample_clamp_direct=12
c.blur_glossy=.6
c.use_light_tree=True
scene.render.use_persistent_data=True
scene.render.resolution_percentage=100
scene.render.resolution_x=opt.width
scene.render.resolution_y=round(opt.width*9/16)
scene.render.fps=24
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.compression=13
scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
cam=bpy.data.cameras.new('Lens')
cam.sensor_width=36
cam.clip_start=.055
cam.clip_end=22000
eye=bpy.data.objects.new('Camera',cam)
scene.collection.objects.link(eye)
scene.camera=eye

def node(tree,kind,**kw):
 n=tree.nodes.new('ShaderNode'+kind)
 for key,value in kw.items():setattr(n,key,value)
 return n
def link(tree,s,a,t,b):tree.links.new(s.outputs[a],t.inputs[b])
def mat(name):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 tr=m.node_tree
 bs=tr.nodes.get('Principled BSDF')
 return m,tr,bs
def point(name,position,color,power,radius,aim=None):
 light=bpy.data.lights.new(name,'AREA' if aim else 'POINT')
 obj=bpy.data.objects.new(name,light)
 scene.collection.objects.link(obj)
 obj.location=position
 if aim:
  obj.rotation_euler=(Vector(aim)-Vector(position)).to_track_quat('-Z','Y').to_euler()
  light.shape='DISK';light.size=radius
 else:light.shadow_soft_size=radius
 light.color=color
 light.energy=power
 return obj
def mesh(name,verts,ids,material,colors=None,uv=None):
 me=bpy.data.meshes.new(name)
 verts=np.ascontiguousarray(verts,np.float32).reshape(-1,3)
 ids=np.ascontiguousarray(ids,np.int32).reshape(-1)
 me.vertices.add(len(verts))
 me.vertices.foreach_set('co',verts.ravel())
 me.loops.add(len(ids))
 me.loops.foreach_set('vertex_index',ids)
 me.polygons.add(len(ids)//3)
 me.polygons.foreach_set('loop_start',np.arange(0,len(ids),3,dtype=np.int32))
 me.update(calc_edges=True)
 me.materials.append(material)
 if colors is not None:
  attr=me.color_attributes.new(name='Shade',type='FLOAT_COLOR',domain='POINT')
  rgba=np.ones((len(verts),4),np.float32)
  rgba[:,:3]=colors
  attr.data.foreach_set('color',rgba.ravel())
 if uv is not None:
  layer=me.uv_layers.new(name='Drawing')
  layer.data.foreach_set('uv',np.ascontiguousarray(uv[ids],np.float32).ravel())
 return me
def put(name,me,world=None):
 ob=bpy.data.objects.new(name,me)
 scene.collection.objects.link(ob)
 if world is not None:ob.matrix_world=Matrix(world)
 return ob

# These colours arrive as linear RGB, not display values.
glass={'window','cabinGlass','screenGlass','glass','litPort'}
lightKeys={'frosted','diffuser','seaLamp','light','starLamp','portLamp'}
glow=[]
def thin_pane(tree,key,texture,solid):
 # Single-surface glazing. Straight rays can cross both the window and
 # the screen without requiring a second refractive surface or caustics.
 clear=node(tree,'BsdfTransparent')
 if key in ('leaded','painted'):
  link(tree,texture,0,clear,'Color')
 else:clear.inputs['Color'].default_value=(.948,.974,.978,1)
 reflection=node(tree,'BsdfAnisotropic')
 reflection.inputs['Roughness'].default_value=.082
 fresnel=node(tree,'Fresnel')
 fresnel.inputs['IOR'].default_value=1.5
 pane=node(tree,'MixShader')
 link(tree,fresnel,0,pane,0);link(tree,clear,0,pane,1);link(tree,reflection,0,pane,2)
 if key in ('leaded','painted'):
  # The ornament is part of the model's colour map. Keep the dark
  # leading opaque even when a lamp is reflected across the window.
  mask=node(tree,'MapRange')
  mask.inputs['From Min'].default_value=.12
  mask.inputs['From Max'].default_value=.6 if key=='leaded' else .32
  link(tree,texture,0,mask,'Value')
  decorated=node(tree,'MixShader')
  link(tree,mask,0,decorated,0);link(tree,solid,0,decorated,1);link(tree,pane,0,decorated,2)
  pane=decorated
 link(tree,pane,0,tree.nodes.get('Material Output'),'Surface')
def material(d):
 key=d['key']
 m,t,b=mat(key)
 rgb=d['color']
 shade=node(t,'VertexColor',layer_name='Shade')
 mix=node(t,'MixRGB',blend_type='MULTIPLY')
 mix.inputs[0].default_value=1
 mix.inputs[1].default_value=(*rgb,1)
 link(t,shade,'Color',mix,2)
 last=mix
 b.inputs['Roughness'].default_value=d['rough']
 b.inputs['Metallic'].default_value=d['metal']
 if key in ('oak','mahogany','dark','walnut','teak','parquet','black','buff','ivory','brass'):
  b.inputs['Coat Weight'].default_value=.29 if key!='teak' else .11
  b.inputs['Coat Roughness'].default_value=.265
 if key=='black':
  b.inputs['Roughness'].default_value=.32
 if key in glass:
  b.inputs['Roughness'].default_value=.115
  b.inputs['Metallic'].default_value=.26
  b.inputs['Transmission Weight'].default_value=.16
  b.inputs['Alpha'].default_value=max(d['opacity'],.34)
 if key=='bathWater':
  b.inputs['Roughness'].default_value=.12
  b.inputs['Metallic'].default_value=.24
  b.inputs['Transmission Weight'].default_value=.44
 if 'texture' in d:
  im=node(t,'TexImage')
  im.image=bpy.data.images.load(str(base/d['texture']),check_existing=True)
  if key in ('scroll','letters','boatNo','sign','lattice'):link(t,im,'Alpha',b,'Alpha')
  tex=node(t,'MixRGB',blend_type='MULTIPLY')
  tex.inputs[0].default_value=1
  link(t,im,0,tex,1);link(t,mix,0,tex,2);last=tex
  if key in ('teak','pine','oak','walnut','mahogany','carpet','tile','lino','runner','quatrefoil'):
   bump=node(t,'Bump')
   bump.inputs['Strength'].default_value=.29
   bump.inputs['Distance'].default_value=.009 if key in ('teak','pine') else .002
   link(t,im,0,bump,'Height');link(t,bump,0,b,'Normal')
 link(t,last,0,b,'Base Color')
 if key=='bulbGlass':
  thin_pane(t,key,last,b)
  return m
 if key in ('opal','cutBowl','filament'):
  # Modelled facets modulate the lit shade as well as its reflection.
  # A solid white emission would completely flatten the cut pattern.
  link(t,last,0,b,'Emission Color')
  # The interior light is just below the shade. Keep its direct
  # highlight from turning the entire bowl into a white disc.
  t.links.remove(b.inputs['Base Color'].links[0])
  b.inputs['Base Color'].default_value=(.037,.027,.02,1)
  b.inputs['Emission Strength'].default_value={'opal':2.5,'cutBowl':.54,'filament':28}[key]
  if key=='cutBowl':
   b.inputs['Base Color'].default_value=(.95,.95,.94,1)
   b.inputs['Transmission Weight'].default_value=.96
   b.inputs['Metallic'].default_value=0
   b.inputs['IOR'].default_value=1.52
   b.inputs['Coat Weight'].default_value=.75
   b.inputs['Coat Roughness'].default_value=.075
  return m
 if at_night and (key in glass or key in ('leaded','painted')):
  thin_pane(t,key,last,b)
  return m
 if key in glass|lightKeys or d['basic']:
  e=d.get('light') or rgb
  if key in glass:e=[1,.49,.145]
  if not sum(e):e=rgb
  b.inputs['Emission Color'].default_value=(*e,1)
  glow.append((key,b.inputs['Emission Strength']))
 return m
materials=[material(d) for d in data['materials']]
files={}
def raw(record,typ=np.float32):
 i,start,n=record
 if i not in files:files[i]=np.memmap(base/f'mesh{i}.bin',mode='r',dtype=np.uint8)
 return np.frombuffer(files[i],dtype=typ,count=n,offset=start)
def matrices(o):
 world=np.array(o['matrix']).reshape(4,4).T
 if 'transforms' in o:return world@raw(o['transforms']).reshape(-1,4,4).transpose(0,2,1)
 return world[None]
def coords(d,g):
 if 'texture' in d and 'uv' in g:
  tx=np.array(d['matrix']).reshape(3,3).T
  return raw(g['uv']).reshape(-1,2)@tx[:2,:2].T+tx[:2,2]
def load(bounds=None):
 groups=[]
 clip=opt.clips[0]
 levels=dict(data['levels'])
 mode=shots[clip]['mode']
 if len(opt.clips)>1 and (mode not in ('walk','outside') or any(shots[k]['mode']!=mode or (shots[k]['light']==2)!=at_night for k in opt.clips)):
  raise ValueError('Group similar shots together. Night shots require the furnished, lit set.')
 for o in data['objects']:
  name=o['path'][0]
  if clip=='assemble' and name not in {deck+' '+part for deck in levels for part in ['structure','surface']}:continue
  if clip=='trace':
   if name=='Passenger lifts':
    if 'Glass roof' in o['path'] or o['path'][2] not in ['Lobby B','Cage','Guides']:continue
   elif name not in ['B · Finishes','Room contents','Hinged doors'] and name not in {deck+' '+part for deck in 'BCDE' for part in ['structure','surface']}:continue
  g=data['geometry'][o['geo']]
  if o['path'] in (['Shell','ivory'],['Shell','black'],['Shell','gold']) and 'normal' not in g:
   raise ValueError('Missing shell normals. Rebuild the scene with python film/export.py')
  d=data['materials'][o['mat']]
  mats=matrices(o)
  verts=raw(g['pos']).reshape(-1,3)
  normals=raw(g['normal']).reshape(-1,3) if 'normal' in g else None
  ids=raw(g['idx'],np.uint32) if 'idx' in g else np.arange(len(verts),dtype=np.int32)
  if clip=='trace' and name=='Passenger lifts' and o['path'][2]=='Guides':
   # Section each shaft at the upper landing. Exclude its roof so the
   # divisions and the three independently parked cars remain visible.
   high=next(e['matrix'][14] for e in data['objects'] if e['path'][:3]==['Passenger lifts','','Lobby A']
             and np.allclose(e['matrix'][12:14],o['matrix'][12:14]))
   verts=verts.copy()
   ids=ids.reshape(-1,3)
   ids=ids[(verts[ids,2]<high).any(axis=1)].ravel()
   verts[:,2]=np.minimum(verts[:,2],high-.06)
  if clip=='trace' and name=='Passenger lifts' and o['path'][2]=='Cage':
   # Match the roofless view into neighbouring rooms.
   ids=ids.reshape(-1,3)
   ids=ids[(verts[ids,2]<1.95).any(axis=1)].ravel()
  # The walk projects paint with polygon offset. Ray tracers require a
  # real separation from the plate, including around the curved counter.
  if d['key']=='letters':
   verts=verts.copy()
   aft=verts[:,0]<-4
   verts[aft,0]-=.002
   verts[~aft,1]+=.002*np.sign(verts[~aft,1])
  colors=raw(g['rgb']).reshape(-1,3) if 'rgb' in g else np.ones_like(verts)
  uv=coords(d,g)
  # Walk shots share the full ship. A short box around either end of
  # the dolly leaves gaps on long sightlines, in reflections and through
  # stair wells. Only intentional sectional views may crop a deck.
  if mode=='walk' or at_night:
   pass
  elif 'transforms' in o:
   if bounds is None:continue
   lo,hi=bounds
   if clip=='trace':lo,hi=[123,-18,21.8],[202,18,24.3]
   keep=((mats[:,:3,3]>=lo)&(mats[:,:3,3]<=hi)).all(axis=1)
   mats=mats[keep]
   if not len(mats):continue
  elif bounds is None:
   if name.split(' ')[0] in ['tankTop','lowerOrlop','orlop','G','F','E','D'] and name!='D surface':continue
   if 'Finishes' in name or 'Lighting' in name or name=='Cabin numbers':continue
  elif clip!='assemble' and name not in ('Shell','Stacks and rigging'):
   lo,hi=bounds
   xyz=verts@np.array(mats[0,:3,:3].T,dtype=np.float32)+np.array(mats[0,:3,3],dtype=np.float32)
   inBox=((xyz>=lo)&(xyz<=hi)).all(axis=1)
   ids=ids.reshape(-1,3)
   ids=ids[inBox[ids].any(axis=1)].ravel()
   if not len(ids):continue
   sel,ids=np.unique(ids,return_inverse=True)
   verts=verts[sel];colors=colors[sel]
   if normals is not None:normals=normals[sel]
   if uv is not None:uv=uv[sel]
  if not len(ids):continue
  part=name+' | '+d['key']
  me=mesh(part,verts,ids,materials[o['mat']],colors,uv)
  if normals is not None:
   # The compiled shell has split vertices around its actual openings.
   # Use the original surface derivatives, keeping the metal rims sharp.
   length=np.linalg.norm(normals,axis=1,keepdims=True)
   if normals.shape!=verts.shape or not np.isfinite(length).all() or np.any(length<1e-6):
    raise ValueError('Invalid surface normals for '+part)
   me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
   me.normals_split_custom_set_from_vertices((normals/length).tolist())
   me.update()
  for x in mats:
   ob=put(part,me,x)
   groups.append((name,ob))
 return groups

# A small wind sea in metres, with fine ripples over the long swell.
def water():
 m,t,b=mat('North Atlantic')
 b.inputs['Base Color'].default_value=(.008,.077,.108,1)
 b.inputs['Roughness'].default_value=.137
 b.inputs['Metallic'].default_value=.32
 b.inputs['IOR'].default_value=1.333
 b.inputs['Coat Weight'].default_value=.72
 b.inputs['Coat Roughness'].default_value=.095
 b.inputs['Coat IOR'].default_value=1.333
 xyz=node(t,'TexCoord')
 n=node(t,'TexNoise',noise_dimensions='4D')
 n.inputs['Scale'].default_value=1.77
 n.inputs['Detail'].default_value=4
 n.inputs['Roughness'].default_value=.56
 link(t,xyz,'Object',n,'Vector')
 bump=node(t,'Bump')
 bump.inputs['Strength'].default_value=.45;bump.inputs['Distance'].default_value=.042
 link(t,n,'Fac',bump,'Height');link(t,bump,'Normal',b,'Normal')
 axis=np.r_[-np.geomspace(363,12000,38)[::-1],np.linspace(-360,360,841),np.geomspace(363,12000,38)]
 x,y=np.meshgrid(axis+123,axis)
 rng=np.random.default_rng(1912)
 z=np.zeros_like(x)
 for i in range(15):
  a=rng.uniform(-.77,1.77)
  length=rng.uniform(2.2,16)
  z+=.00183*length*np.sin(2*pi/length*(x*cos(a)+y*sin(a))+rng.uniform(0,2*pi))
 pos=np.stack((x,y,z+34*0.3048+7*.0254),axis=-1)
 w=len(axis);f=np.arange(w*w).reshape(w,w)[:-1,:-1].ravel()
 ids=f[:,None]+np.array([0,1,1+w,0,1+w,w])
 me=mesh('Sea',pos,ids,m)
 me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))
 return put('Sea',me),n.inputs['W']
def environment():
 world=bpy.data.worlds.new('Maritime sky')
 scene.world=world
 world.use_nodes=True
 t=world.node_tree
 bg=t.nodes.get('Background')
 sky=node(t,'TexSky',sky_type='NISHITA')
 sky.sun_disc=False
 sky.altitude=10
 sky.air_density=1.16
 xyz=node(t,'TexCoord')
 sep=node(t,'SeparateXYZ');link(t,xyz,'Normal',sep,0)
 cloud=node(t,'TexNoise')
 cloud.inputs['Scale'].default_value=3.5;cloud.inputs['Detail'].default_value=6
 cloud.inputs['Roughness'].default_value=.63
 stretch=node(t,'VectorMath',operation='MULTIPLY')
 stretch.inputs[1].default_value=(1.53,2.13,8)
 link(t,xyz,'Normal',stretch,0);link(t,stretch,0,cloud,'Vector')
 ramp=node(t,'ValToRGB')
 ramp.color_ramp.elements[0].position=.513
 ramp.color_ramp.elements[1].position=.72
 link(t,cloud,0,ramp,0)
 mix=node(t,'MixRGB')
 link(t,sky,0,mix,1);link(t,ramp,0,mix,0)
 tint=node(t,'MixRGB',blend_type='MULTIPLY')
 tint.inputs[0].default_value=1
 link(t,mix,0,tint,1)
 horizon=node(t,'MapRange')
 horizon.inputs[1].default_value=-.041
 horizon.inputs[2].default_value=.01
 link(t,sep,2,horizon,0)
 haze=node(t,'MixRGB')
 link(t,horizon,0,haze,0);link(t,tint,0,haze,1)
 link(t,haze,0,bg,0)
 if shots[opt.clips[0]]['mode'] in ('slice','dock'):
  path=node(t,'LightPath')
  back=node(t,'MixShader')
  blank=node(t,'Background')
  blank.inputs[0].default_value=(.006,.022,.042,1)
  link(t,path,'Is Camera Ray',back,0);link(t,bg,0,back,1);link(t,blank,0,back,2)
  link(t,back,0,t.nodes.get('World Output'),0)
 sun=bpy.data.lights.new('Sun','SUN')
 lamp=bpy.data.objects.new('Sun',sun);scene.collection.objects.link(lamp)
 sun.angle=radians(2.8)
 def light(idx):
  elev,azi,intensity,strength,col,cloudRGB=[(35,-17,4.6,.32,(1,.83,.605),(3.1,3.1,3.23,1)),(4.6,150,5,.61,(1,.455,.205),(.75,.375,.33,1)),(24,120,.85,.016,(.42,.59,1),(.89,1.19,1.7,1))][idx]
  tint.inputs[2].default_value=[(.51,.76,1,1),(1,.628,.617,1),(.183,.41,1.12,1)][idx]
  e,a=radians(elev),radians(azi)
  sky.sun_elevation=e;sky.sun_rotation=a-pi/2
  sky.dust_density=[1.05,2.8,.55][idx]
  bg.inputs[1].default_value=strength
  mix.inputs[2].default_value=cloudRGB
  haze.inputs[2].default_value=[(2.01,2.7,3.01,1),(1.66,.549,.158,1),(.32,.72,2.31,1)][idx]
  if opt.clips[0]=='screws':
   bg.inputs[1].default_value=.019
   intensity=.26
  sun.energy=intensity;sun.color=col
  lamp.rotation_euler=Vector((cos(a)*cos(e),sin(a)*cos(e),sin(e))).to_track_quat('Z','Y').to_euler()
  for key,p in glow:
   p.default_value=([.012,1.72,0][idx] if key in glass else (4.3 if key in lightKeys else .09))
 return light
def camera(key,f):
 s=shots[key];a=s['a'];b=s['b']
 u=f/(s['seconds']*24-1)
 u=u*u*(3-2*u) if key=='assemble' else u*.65+.35*u*u*(3-2*u)
 if key=='trace':u=max(0,(u-.25)/.75)
 v=[x+u*(y-x) for x,y in zip(a,b)]
 eye.location=v[:3]
 if key=='trace':
  r=101.27+(36-101.27)*u;theta=.58*u
  eye.location=(163-r*sin(theta)*sin(.335*u),-r*sin(theta)*cos(.335*u),22.8+r*cos(theta))
  eye.rotation_euler=(theta,0,-.335*u)
  v[-1]=math.degrees(2*math.atan((53.1+(37-53.1)*u)*.28125/r))
 elif s['mode']=='walk':
  h,tilt=v[3:5];eye.rotation_euler=(pi/2+tilt,0,h-pi/2)
 else:
  eye.rotation_euler=(Vector(v[3:6])-eye.location).to_track_quat('-Z','Y').to_euler()
 cam.lens=36*9/32/math.tan(radians(v[-1])/2)
 return u
light=environment()
def framing(key):
 if key=='assemble':return np.array([-25,-25,-5]),np.array([290,25,42])
 if key=='trace':return np.array([114,-18,10]),np.array([210,18,26])
 return None
bounds=framing(opt.clips[0])
parts=load(bounds)
if opt.clips[0]=='trace':
 for o in data['objects']:
  if o['path'][0]=='Passenger lifts' and o['path'][2:] == ['Cage','light']:
   x,y,z=o['matrix'][12:15]
   point('Lift light',(x-1,y,z+1.87),(1,.68,.38),26,.33)
print('Compiled',len(parts),'objects',flush=True)
sea,waterTime=water()
shot_lights=[]
def add_light(*args,**kwargs):
 shot_lights.append(point(*args,**kwargs))
if opt.clips[0]=='screws':
 floor,_,b=mat('Keel study')
 b.inputs['Base Color'].default_value=(.008,.026,.044,1)
 b.inputs['Roughness'].default_value=.34
 # Roll the floor into the background along the camera's line of sight.
 profile=[(-80,-1.2)]+[(19+13*sin(t),11.8-13*cos(t)) for t in np.linspace(0,pi/2,65)]+[(32,70)]
 pts=[(.86*x-.51*y,.51*x+.86*y,z) for x,z in profile for y in (-220,220)]
 tris=[[j,j+2,j+3,j,j+3,j+1] for j in range(0,len(pts)-2,2)]
 cyc=mesh('Backdrop',pts,tris,floor)
 cyc.polygons.foreach_set('use_smooth',np.ones(len(cyc.polygons),bool))
 put('Studio floor',cyc)

def pose(key,i):
 u=camera(key,i)
 if shots[key]['mode']=='outside' or key in ('prom','nightprom','deck','cafe','wheel'):
  sea.location=(-.022*i,.009*i,0)
 if key=='assemble':
  levels=dict(data['levels'])
  for name,ob in parts:ob.location.z=(levels[name.split()[0]]-5)*11.8*(1-u)

def animate(key,n,offset):
 for target in (eye,cam,sea):target.animation_data_clear()
 for i in range(n):
  pose(key,i)
  eye.keyframe_insert('location',frame=i+offset)
  eye.keyframe_insert('rotation_euler',frame=i+offset)
  cam.keyframe_insert('lens',frame=i+offset)
  if not sea.hide_render:sea.keyframe_insert('location',frame=i+offset)
  if key=='assemble':
   for name,ob in parts:ob.keyframe_insert('location',frame=i+offset)

def pack_shot(key,n,first):
 # A native shot file can be opened without the exporter or a running site.
 if len(opt.clips)!=1:raise ValueError('Save one animation at a time')
 scene.frame_start=1;scene.frame_end=n
 animate(key,n,1)
 scene.frame_set(first+1)
 scene.render.filepath='//frames/'+key+'-'
 sea.hide_viewport=sea.hide_render
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type=='VIEW_3D':
    space=area.spaces.active
    space.clip_end=22000
    space.region_3d.view_perspective='CAMERA'
    space.overlay.show_overlays=False
    space.shading.color_type='MATERIAL'
    space.shading.light='STUDIO'
    space.shading.show_cavity=True
 for material in bpy.data.materials:
  if not material.use_nodes:continue
  shader=material.node_tree.nodes.get('Principled BSDF')
  if shader and shader.inputs['Base Color'].is_linked:
   color=shader.inputs['Base Color'].links[0].from_node
   if color.type=='MIX_RGB' and color.inputs[2].is_linked:
    color=color.inputs[2].links[0].from_node
   if color.type=='MIX_RGB':material.diffuse_color=color.inputs[1].default_value
 bpy.ops.file.pack_all()
 for image in bpy.data.images:
  if image.source=='FILE':
   if not image.packed_file:raise ValueError('Unpacked texture '+image.name)
   image.filepath='//textures/'+Path(image.filepath).name
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(key+'.blend')),compress=True)

for key in opt.clips:
 start=time.perf_counter()
 s=shots[key]
 for ob in shot_lights:
  bpy.data.lights.remove(ob.data,do_unlink=True)
 shot_lights.clear()
 rig(key,add_light,data.get('lamps'))
 sea.location=(0,0,0)
 light(s['light'])
 sea.hide_render=s['mode'] in ('dock','slice')
 scene.view_settings.exposure=[-.39,-.27,.4][s['light']]+(.26 if key in ('trace','assemble','night') else 0)
 n=round(24*s['seconds'])
 if opt.still is not None:frames=[round(opt.still*(n-1))]
 else:frames=range(opt.start,min(n,opt.start+(opt.frames or n)))
 if (s['mode']=='walk' or key=='night') and opt.still is None and not opt.save:
  # Keep the dependency graph and the full set resident between frames.
  if not frames or all((out/f'{key}-{i:04}.png').exists() for i in frames):continue
  animate(key,n,0)
  scene.frame_start=frames[0];scene.frame_end=frames[-1]
  scene.render.filepath=str(out/(key+'-####'))
  scene.render.use_overwrite=False
  bpy.ops.render.render(animation=True)
  print('Shot',key,round(time.perf_counter()-start,2),flush=True)
  continue
 for i in frames:
  path=out/(key+('.png' if opt.still is not None else f'-{i:04}.png'))
  if opt.still is None and path.exists():continue
  if opt.save and i==frames[0]:pack_shot(key,n,i)
  if opt.save:scene.frame_set(i+1)
  else:pose(key,i)
  scene.render.filepath=str(path)
  bpy.ops.render.render(write_still=True)
  print('Frame',key,i,round(time.perf_counter()-start,2),flush=True)
