"""Cinematic fill for daylight shots and model-based lights for night shots."""
def night_lights(lamps,point,deck=None):
 """Use the compiled fittings, even when the visitor is in another room."""
 if not lamps:
  raise ValueError('Missing fixture positions. Rebuild the scene with python film/export.py')
 for q in lamps:
  if deck and q['d']!=deck:continue
  outside=q.get('kind')=='promenade'
  # Browser intensities are relative. Shade size and output here are
  # artistic choices. Put each source just below its opaque globe.
  xyz=(q['x'],q['y'],q['z']-(.14 if outside else 0))
  color=(1,.67,.38) if outside else (1,.53,.235)
  # Allow for subpixel windows in the distant shot across the water.
  power=q['watts']*(7 if outside else 28)*(1 if deck else 5)
  name='Promenade' if outside else q.get('room') or q['d']+' passage'
  point(name,xyz,color,power,.115 if outside else .09 if q.get('fixture') else .21)

def rig(key,point,lamps=None):
 amber=(1,.53,.226)
 gold=(1,.675,.392)
 day=(.69,.86,1)
 sea=(.28,.68,1)
 white=(1,.874,.72)
 def pool(x,y,z,p=43,r=.29,c=gold):
  point('Practical',(x,y,z),c,p,r)
 def box(a,b,p,size,c=white):
  point('Softbox',a,c,p,size,b)
 if key=='trace':
  box((159,-.5,29.55),(163,0,22.72),334,4,gold)
 if key=='screws':
  box((-5,-14,12),(0,-3,4),5100,10,day)
  box((-12,9,4),(1,2,4),3000,7,gold)
  box((-12,-7,2),(0,0,4),780,10,sea)
 if key=='wheel':
  pool(193.5,2.1,31,64)
  box((194,-1,30.64),(196,0,30.04),109,1.5,gold)
  pool(195.07,1.35,30.75,23,.44,day)
  box((196.15,-3,30.9),(195,0,30),90,2,day)
 if key=='prom':
  for x in range(125,153,6):
   box((x,14.81,26.93),(x+1,9.6,26.1),405,3.4,day)
   pool(x+1,10.36,27.27,31,.48,white)
 if key in ('grand','dome'):
  box((158,-1.1,29.42),(162,.1,27.5),86,2.8,gold)
  for x in (157,162):
   for y in (-4.1,4.1):pool(x,y,27.46,54,.38,amber)
 if key=='hall':
  for x in range(97,163,4):pool(x,7.83,21.77,22,.29)
 if key=='cabin':
  box((73.68,12.05,21.62),(74.2,9.4,20.7),145,1.54,day)
  pool(74.3,9.82,21.82,23)
 if key=='lounge':
  for x in (121,126,131,136):
   for y in (-3,2):pool(x,y,27.49,64,.49)
  box((124,5.6,27.3),(125,0,26.4),320,3.7,day)
 if key=='cafe':
  box((77.3,-13.32,24.19),(76.5,-9,23.5),133,2.32,day)
  for x in (71,75,79):pool(x,-10,24.43,34,.32)
 if key=='saloon':
  for x in range(112,143,5):
   for y in (-8,-3,2,7):pool(x,y,18.92,76,.48)
  for x in (119,128,134):box((x,-9.75,18.7),(x-1,-2,17),291,3,day)
 if key=='turkish':
  pool(159.7,-8.24,13.52,39,.48,white)
  pool(158.68,-9.38,13.52,35,.4,amber)
  pool(162.13,-8.9,13.5,38,.42,amber)
  box((160.2,-6.9,13.2),(159,-10,12.5),36,1.83,day)
 if key=='pool':
  for x in range(170,185,4):
   pool(x,-10,13.55,84,.45,day)
   pool(x,-9.8,11.06,32,.6,sea)
 if key=='heat':
  for y in (-4,0,4,8):
   pool(125.73,y,4.08,100,.48,amber)
   pool(126.04,y,2.93,40,.5,day)
  for x in range(119,131,3):
   pool(x,-2,5.1,72,.49)
   pool(x,2,4.9,67,.49,day)
  box((126,-5,3.8),(124,0,3.3),96,1.7,amber)
 if key=='engine':
  for x in (82,86,90):
   for z in (4,8,12):pool(x,0,z,138,.78,gold if z<8 else day)
  for x in (81,86,91):
   for y in (-4,3):pool(x,y,6.36,130,.38)
   pool(x,0,10.3,225,.64,day)
  box((81,-2,4),(86,0,5),204,2.4,gold)
 if key=='nightprom':night_lights(lamps,point,'A')
 if key=='night':night_lights(lamps,point)
