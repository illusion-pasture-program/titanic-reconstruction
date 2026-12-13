"""Export compiled geometry directly from the local renderer for Blender."""
from render import stage
from pathlib import Path
import os,re
out=Path(os.getenv('TITANIC_SET','dist/studio/mesh'))
out.mkdir(parents=True,exist_ok=True)
def receive(route):
    filename=route.request.url.split('/')[-1]
    assert re.fullmatch(r'(mesh\d+\.bin|texture\d+\.png|set\.json)',filename)
    (out/filename).write_bytes(route.request.post_data_buffer)
    route.fulfill(status=200,body='ok')
with stage(960,540) as t:
    t.route('**/__film/*',receive)
    print(t.evaluate("async()=> (await import('/film/bridge.js')).exportSet(window.production)"))
