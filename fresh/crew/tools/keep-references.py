"""Copy the pictures and texts the gap agents found into a permanent library and index them.

python -I fresh/crew/tools/keep-references.py <found folder> <agent logs folder> <library folder>

Only adds files. Titles and addresses come from the agents' own logs; where none is found the index says so.
"""
import csv, glob, hashlib, os, re, shutil, sys
from PIL import Image

found, logs, lib = sys.argv[1:4]
PIC = {'.jpg', '.jpeg', '.png', '.webp'}
SKIP = {'.py', '.mjs', '.js', '.pyc'}

text = []
for f in glob.glob(os.path.join(logs, '*.jsonl')):
    if os.path.getmtime(f) < os.path.getmtime(os.path.join(found, 'gaps-working', 'jw.txt')) - 6 * 3600:
        continue
    s = open(f, encoding='utf8', errors='replace').read()
    if re.search(r'gaps-(makers|wash|quarters|working)', s):
        text.append(s)
text = '\n'.join(text)

# object | title | description | picture address, as printed by the Greenwich script
rmg, media = {}, {}
for n, title, pic in re.findall(r'(?<!\d)(\d{5}) \| ([^|\\]{4,160}?) \|[^|]{0,900}\| (https://collections\.rmg\.co\.uk/media/[^\s"\\]+\.jpg)', text):
    rmg[n] = title.strip()
    media[os.path.basename(pic)[:-4]] = n
hw = {}
for n, title in re.findall(r'(?:(?<=\\n)|\b)[Hh](\d{3,4})[ |:]+([A-Z][^\\|"]{12,220}?Ship No: ?[^\\|"]{3,120})', text):
    hw.setdefault(n, title.strip())
for line in open(os.path.join(found, 'gaps-makers', 'cap.txt'), encoding='utf8', errors='replace'):
    m = re.match(r'H(\d{3,4}) (.+)', line)
    if m:
        hw[m[1]] = m[2].strip()
address = {}
for name, url in re.findall(r'-o \\?"?([\w./-]+\.\w{3,4})\\?"? +\\?"(https?://[^"\\ ]+)', text):
    address[os.path.basename(name)] = url
for url, name in re.findall(r'\\?"(https?://[^"\\ $]+)\\?" +-o \\?"?([\w./-]+\.\w{3,4})', text):
    address[os.path.basename(name)] = url
for name, url in re.findall(r'\bg ([\w./-]+\.\w{3,4}) \\?"(https?://[^"\\ $]+)', text):
    address[os.path.basename(name)] = url

best, rows, bad = {}, [], []
for path in glob.glob(os.path.join(found, '**', '*'), recursive=True):
    ext = os.path.splitext(path)[1].lower()
    if not os.path.isfile(path) or ext in SKIP:
        continue
    rel = os.path.relpath(path, found).replace(os.sep, '/')
    base = os.path.basename(path)
    size = None
    if ext in PIC:
        try:
            with Image.open(path) as im:
                im.verify()
            size = Image.open(path).size
        except Exception:
            bad.append(rel)
            continue
    to = title = src = None
    m = re.fullmatch(r'[aAhH](\d{3,4})(-big)?\.jpg', base)
    if m and size:
        to, title = f'harland-wolff/H{m[1]}.jpg', hw.get(m[1])
        src = f'https://collections.nationalmuseumsni.org/object-hoyfm-hw-h{m[1]}'
    m = re.fullmatch(r'(o|g|rmg)(\d{5})\.jpg', base)
    if m and size:
        n = media.get('g' + m[2]) if m[1] == 'g' else m[2]
        if n:
            to, title = f'greenwich/RMG-{n}.jpg', rmg.get(n)
            src = f'https://www.rmg.co.uk/collections/objects/rmgc-object-{n}'
    if not to:
        to, src = 'other/' + rel, address.get(base)
    row = (to, title or '', src or '', f'{size[0]}x{size[1]}' if size else '', rel)
    if to.startswith('other/'):
        rows.append((path, row))
    elif to not in best or size[0] * size[1] > best[to][2]:
        best[to] = (path, row, size[0] * size[1])
rows += [(p, r) for p, r, _ in best.values()]

digest = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
kept = clash = 0
for path, row in rows:
    to = os.path.join(lib, row[0])
    os.makedirs(os.path.dirname(to), exist_ok=True)
    if not os.path.exists(to):
        shutil.copy2(path, to)
    if digest(to) == digest(path):
        kept += 1
    else:
        clash += 1
        print('differs from the one already kept:', row[0])
with open(os.path.join(lib, 'index.csv'), 'w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f)
    w.writerow(['file', 'title', 'source', 'pixels', 'found as'])
    w.writerows(sorted(r for _, r in rows))
for k in ('harland-wolff', 'greenwich', 'other'):
    r = [x for _, x in rows if x[0].startswith(k)]
    print(k, len(r), 'pictures', sum(bool(x[3]) for x in r), 'titled', sum(bool(x[1]) for x in r), 'with source', sum(bool(x[2]) for x in r))
print('kept and checked', kept, 'differing', clash, 'unreadable, left out', bad)
