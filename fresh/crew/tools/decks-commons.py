# Larger copies of ship photographs on Wikimedia Commons.
#   python -I decks-commons.py cat "<category>" | find "<words>" | get "<File:...>" <folder>
import json, sys, os, time, urllib.parse, urllib.request
API = 'https://commons.wikimedia.org/w/api.php?'
UA = {'User-Agent': 'ship-photo-research/1.0 (generic client)'}


def ask(**q):
    time.sleep(1)
    q |= {'format': 'json', 'action': 'query'}
    return json.load(urllib.request.urlopen(urllib.request.Request(API + urllib.parse.urlencode(q), headers=UA), timeout=40))


def show(q, **more):
    cont = {}
    while True:
        r = ask(prop='imageinfo', iiprop='size|url', **q, **more, **cont)
        for p in r.get('query', {}).get('pages', {}).values():
            i = p.get('imageinfo', [{}])[0]; print(f"{i.get('width')}x{i.get('height')}  {p['title']}")
        if 'continue' not in r: break
        cont = r['continue']


what, arg = sys.argv[1:3]
if what == 'cat':
    show({'generator': 'categorymembers', 'gcmtitle': 'Category:' + arg, 'gcmtype': 'file', 'gcmlimit': 200})
    r = ask(list='categorymembers', cmtitle='Category:' + arg, cmtype='subcat', cmlimit=100); print('SUB', [c['title'] for c in r['query']['categorymembers']])
elif what == 'find':
    r = ask(generator='search', gsrsearch=arg, gsrnamespace=6, gsrlimit=60, prop='imageinfo', iiprop='size')
    for p in r.get('query', {}).get('pages', {}).values(): i = p['imageinfo'][0]; print(f"{i['width']}x{i['height']}  {p['title']}")
elif what == 'get':
    r = ask(titles=arg, prop='imageinfo', iiprop='url|size|mime'); i = list(r['query']['pages'].values())[0]['imageinfo'][0]
    if not i['mime'].startswith('image/'): sys.exit('not a picture')
    os.makedirs(sys.argv[3], exist_ok=True); f = os.path.join(sys.argv[3], urllib.parse.unquote(i['url'].split('/')[-1]).replace(':', '_').split('?')[0])
    open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request(i['url'], headers=UA), timeout=180).read()); print(f, i['width'], i['height'])
