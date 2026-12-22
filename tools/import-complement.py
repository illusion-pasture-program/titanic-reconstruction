"""Project the local passenger and crew research into anonymous simulation inputs."""
import csv
import json
import sys
from pathlib import Path
from collections import Counter, defaultdict
from openpyxl import load_workbook

root = Path(__file__).resolve().parents[1]
research = Path(sys.argv[1]) if len(sys.argv) > 1 else root.parent / 'titanicGame'
with (research / 'titanic_passengers_and_crew.csv').open(encoding='utf-8-sig') as f:
    rows = list(csv.DictReader(f))
assert len(rows)==len({r['Person ID'] for r in rows})==2207
book = load_workbook(research/'titanic_simulation_data_full_qa.xlsx', read_only=True)
boats = defaultdict(set)
for r in list(book['Boat occupants'].values)[1:]:
    if r[4]:
        boats[r[4]].add(r[0])
starts = defaultdict(set)
for r in list(book['Person trajectories'].values)[1:]:
    if r[0] and r[4]==0:
        starts[r[0]].add(r[5])

# Row numbers are 1-based within the supplied roster, excluding the header.
# The PDF suffix is NOT a manifest offset. The reviewed crosswalk accounts
# for aliases, married names, transliterations and same-name relatives.
with (root/'data/evidence/rescue-links.csv').open(encoding='utf-8') as f:
    links = {int(r['row']):r for r in csv.DictReader(f)}
assert set(links)=={i for i,r in enumerate(rows,1) if r['Survived']=='Survived'}
assert len(links)==len(set(r['pdf_number'] for r in links.values()))==711
if '--verify' in sys.argv:
    import fitz, re
    profiles = {p.stem.rsplit('_',1)[1]:p for p in (research/'reference').rglob('*.pdf')}
    for i,r in links.items():
        with fitz.open(profiles[r['pdf_number']]) as pdf:
            s='\n'.join(page.get_text() for page in pdf)
        m=re.search(r'^Rescued *(?:\(boat (.+?)\))? *$',s,re.M)
        assert (m and m[1] or '')==r['rescue_box'],i

tickets = {}
records = []
for i,r in enumerate(rows,1):
    ticket = r['Ticket No']
    group = tickets.setdefault(ticket, i) if ticket and ticket!='LINE' else i
    pid = r['Person ID']
    hints = set(r['Lifeboat'].split())
    gracie = boats[pid]
    agreed = hints & gracie
    options = sorted(agreed or hints | gracie)
    source = 'conflict' if hints and gracie and not agreed else 'multiple' if len(options)>1 else (
        'both' if agreed else 'manifest' if hints else 'Gracie' if gracie else '')
    at = next(iter(starts[pid])) if len(starts[pid])==1 else ''
    records.append([i,r['Class'].split()[0],r['Gender'][0],float(r['Age']) if r['Age'] else None,
                    group,r['Cabin'],' '.join(options),source,at])
# Choose a route without turning rescue (possibly a transfer or a swim)
# into proof of launch. Preserve alternative readings in columns 6-7 and
# in the crosswalk. A loss with a boat mention is not evidence of a seat.
loads = Counter()
pending = []
for r in records:
    i = r[0]
    if i not in links:
        r.extend(['lost','',''])
        continue
    link = links[i]
    box = link['rescue_box']
    if link['water_pickup']=='1':
        r.extend(['pickup',box,'narrative'])
        continue
    options = r[6].split()
    if box:
        boat = box
        source = 'profile-conflict' if options and box not in options else 'profile'
    elif len(options)==1:
        boat,source = options[0],r[7]
    else:
        pending.append((r,options or link['narrative_candidates'].split()))
        continue
    r.extend(['raft' if boat in ('A','B') else 'launch',boat,source])
    loads[boat]+=1

# A soft preference for lifts with spare room in the workbook estimates.
# Missing No. 10 uses a planning weight. Never use the estimates as counts.
weights = {str(row[0]):min(int(row[2]),int(row[3])) for row in
           list(book['Lifeboats'].values)[1:] if row[0] and str(row[0]) not in ('A','B')}
weights['10']=48
for r,options in sorted(pending,key=lambda item:(not item[1],item[0][4])):
    candidates=[b for b in options if b in weights] or list(weights)
    party = Counter(q[10] for q in records if len(q)>10 and q[4]==r[4] and q[9]=='launch')
    def rank(b):
        side = .12 if r[1] in ('engineering','3rd') and b in ('9','11','13','15','16','10') else 0
        return (party[b]>0,side-loads[b]/weights[b],-loads[b])
    boat=max((b for b in candidates if loads[b] < (40 if b in ('1','2') else 47 if b in ('C','D') else 65)),key=rank)
    r.extend(['launch',boat,'estimated-hint' if options else 'estimated-party' if party[boat] else 'estimated'])
    loads[boat]+=1
print(Counter(r[9] for r in records),Counter(r[11] for r in records),loads)
print(len(records),Counter(r[1] for r in records),Counter(r[7] for r in records))
print(Counter(r[8] for r in records))
out = root/'data/evidence/complement.json'
out.write_text('[\n'+',\n'.join(json.dumps(q,separators=(',',':')) for q in records)+'\n]\n',encoding='utf8')
