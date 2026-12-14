"""Rebuild Cycles shots. Resume the same export and settings in the same directory."""
import argparse, subprocess, os
from pathlib import Path
from sequence import shots

parser=argparse.ArgumentParser()
parser.add_argument('keys',nargs='*')
parser.add_argument('--blender',default=os.getenv('BLENDER','blender'))
parser.add_argument('--out',default='dist/studio/frames')
parser.add_argument('--samples',type=int)
parser.add_argument('--cpu',action='store_true')
parser.add_argument('--width',type=int,default=1920)
parser.add_argument('--threads',type=int,default=12)
parser.add_argument('--still',type=float)
args=parser.parse_args()
keys=args.keys or [k for k in shots if k not in ('broad','dome','prom')]
out=Path(args.out)
out.mkdir(parents=True,exist_ok=True)
def shoot(names,samples,adaptive=0):
 if not names:return
 cmd=[args.blender,'-b','--factory-startup','-t',str(args.threads),'--python-exit-code','1',
      '--python','film/cycles.py','--',*names,'--out',str(out),'--width',str(args.width),
      '--samples',str(args.samples or samples),'--adaptive',str(adaptive)]
 if args.cpu:cmd.append('--cpu')
 if args.still is not None:cmd+=['--still',str(args.still)]
 print('Running',*names,flush=True)
 subprocess.run(cmd,check=True)
 for k in names:
  paths=[out/(k+'.png')] if args.still is not None else [out/f'{k}-{i:04}.png' for i in range(int(24*shots[k]['seconds']))]
  for path in paths:
   if not path.exists() or path.stat().st_size<1024:raise RuntimeError(f'Incomplete negative {path}')
for mode,samples,adaptive in [('walk',22,.045),('outside',36,0)]:
 group=[k for k in keys if shots[k]['mode']==mode]
 shoot([k for k in group if shots[k]['light']!=2],samples,adaptive)
 shoot([k for k in group if shots[k]['light']==2],48,.024)
for k in keys:
 if shots[k]['mode'] not in ('outside','walk'):
  samples={'assemble':26,'trace':28,'screws':29}.get(k,20)
  shoot([k],samples,.045)
