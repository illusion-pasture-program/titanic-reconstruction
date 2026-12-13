"""Export unscaled windows in registered scan pixels, including NARA elevation."""
from pathlib import Path
from PIL import Image
import json

root = Path(__file__).resolve().parents[1]
sources = json.loads((root / 'data/evidence/plan-registration.json').read_text())['sources']
out = root / 'evidence/stairs'
out.mkdir(exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
windows = {}
for source, rows in {
    'plateIII': [('boat',7010,3583,3095,3589), ('A',6980,4860,3090,4873)],
    'plateIV': [('B',7000,988,3080,1015), ('C',6980,2297,3080,2319),
                ('D',6980,3499,3080,3536), ('E',6845,4797,2950,4825)],
    'plateV': [('F',6700,1019,2790,1045)],
    'naraProfile': [('nara-boat',8180,4945,4030,4916), ('nara-a',8180,6505,4030,6482),
                    ('nara-b',8180,8094,4030,8075), ('nara-c',8180,9668,4030,9641),
                    ('profile',8160,3090,4020,3090)]
}.items():
    with Image.open(sources[source]) as plate:
        for sheet,x,y,u,v in rows:
            for core,a,b in [('grand',x,y),('second',u,v)]:
                w,h = (310,510) if sheet == 'profile' else (330,250)
                key = core+'-'+sheet
                windows[key] = [a-w,b-h]
                plate.crop((a-w,b-h,a+w,b+h)).save(out / (key+'.png'))
(out / 'windows.json').write_text(json.dumps(windows,indent=2)+'\n')
