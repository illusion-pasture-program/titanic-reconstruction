"""A piece of the ship's side laid flat from a photograph, with a rule in metres.

  node fresh/crew/tools/shell-form.mjs form.json
  python fresh/crew/tools/shell-flat.py form.json H1559 36 72 17 23 52 out.png

Photograph, x from and to, z from and to, pixels per metre. Cameras: runs/shell.json.
"""
import importlib.util, json, os, sys
import numpy as np
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('cam', os.path.join(here, 'shell-cam.py')); cam = importlib.util.module_from_spec(spec); spec.loader.exec_module(cam)
ff, key, x0, x1, z0, z1, k, out = sys.argv[1:9]
c = json.load(open(os.path.join(here, '../runs/shell.json')))['cameras'][key]; job = dict(c); job['side'] = 1 if c['side'] == 'port' else -1; job['key'] = key
g = cam.flat(job, cam.Form(ff), np.array(c['camera']), float(x0), float(x1), float(z0), float(z1), float(k), out=out)
print(out, g.shape)
