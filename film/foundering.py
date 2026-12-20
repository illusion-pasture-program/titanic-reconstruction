"""Render from the project root with Vite serving on port 5220.

python film/foundering.py preview
python film/foundering.py shoot
python film/foundering_music.py
python film/foundering_finish.py

Use 'resume' after an interrupted shoot with the same shot list and simulation.
The final encode uses FFmpeg with NVENC and libass on Windows.
"""
import argparse
import json
from pathlib import Path
from render import stage
from foundering_shots import work


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['preview','ends','shoot','resume'])
    parser.add_argument('shots',nargs='*',help='optional shot names')
    args=parser.parse_args()
    out=Path('dist/studio/foundering')
    out.mkdir(exist_ok=True,parents=True)
    with stage(1920,1080) as page:
        page.set_default_timeout(300000)
        # Share the native camera's hydraulic calculation in this page only.
        script=Path('film/native.js').read_text(encoding='utf8')
        anchor=' const engine=view.propulsion.clock'
        if anchor not in script:
            raise RuntimeError('Check the native camera setup for the shipWater handle')
        script=script.replace(anchor,' window.filmFlow=flow;'+anchor,1)
        page.route('**/film/native.js*',lambda route:route.fulfill(content_type='text/javascript',body=script))
        meta=page.evaluate("async()=> (await import('/film/native.js')).setup(window.production)")
        (out/'reference.json').write_text(json.dumps(meta,indent=2))
        if meta['end']!=9480:
            raise RuntimeError('Review the 02:18 cut against the changed simulation endpoint')
        work(page,out,[args.action,*args.shots],meta['references'])


if __name__=='__main__':
    main()
