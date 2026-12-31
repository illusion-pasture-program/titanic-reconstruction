"""Copy what earlier roles fetched from the web out of the scratchpad into the library, by content, once.

python -I fresh/crew/tools/sweep-scratch.py <scratchpad> <agent logs folder> <library folder>

Takes page, document and photograph files, and any other file the logs show being downloaded. Adds only.
"""
import csv, glob, hashlib, os, re, shutil, sys

scratch, logs, lib = sys.argv[1:4]
DOC = {'.jpg', '.jpeg', '.webp', '.gif', '.pdf', '.html', '.htm', '.txt', '.djvu', '.epub'}
CODE = {'.py', '.mjs', '.js', '.pyc', '.ts', '.db', '.bin'}
address = {}
N, U = r'([\w./:-]+\.\w{3,4})', r'(https?://[^"\\ $\']+)'
Q = r'\\?["\']?'
for f in glob.glob(os.path.join(logs, '*.jsonl')):
    with open(f, encoding='utf8', errors='replace') as h:
        for line in h:
            if '"tool_use"' not in line or 'http' not in line:
                continue
            for name, url in re.findall(rf'-o {Q}{N}{Q} +(?:-\w+ +)*{Q}{U}', line):
                address[os.path.basename(name)] = url
            for url, name in re.findall(rf'{Q}{U}{Q} +-o {Q}{N}', line):
                address[os.path.basename(name)] = url

digest = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
have = {digest(p) for p in glob.glob(os.path.join(lib, '**', '*'), recursive=True) if os.path.isfile(p)}
rows, same = [], 0
for path in glob.glob(os.path.join(scratch, '**', '*'), recursive=True):
    rel = os.path.relpath(path, scratch).replace(os.sep, '/')
    base, ext = os.path.basename(path), os.path.splitext(path)[1].lower()
    if not os.path.isfile(path) or rel.startswith(('gaps-', 'lead/', 'clash/', 'tip/')) or ext in CODE:
        continue
    if ext not in DOC and base not in address:
        continue
    d = digest(path)
    if d in have:
        same += 1
        continue
    have.add(d)
    to = os.path.join(lib, 'stage2', rel if '/' in rel else 'root/' + rel)
    if os.path.exists(to):
        print('name taken, left alone:', to)
        continue
    os.makedirs(os.path.dirname(to), exist_ok=True)
    shutil.copy2(path, to)
    assert digest(to) == d, to
    rows.append((os.path.relpath(to, lib).replace(os.sep, '/'), address.get(base, ''), os.path.getsize(to)))
with open(os.path.join(lib, 'stage2-index.csv'), 'a', newline='', encoding='utf-8') as f:
    csv.writer(f).writerows(sorted(rows))
print(len(rows), 'kept,', sum(bool(r[1]) for r in rows), 'with address,', sum(r[2] for r in rows) // 2**20, 'MB;', same, 'had already')
