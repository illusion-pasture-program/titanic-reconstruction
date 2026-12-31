"""The bedstead from four prints at once: Olympic H1485, The Shipbuilder 1911 Figs 108 and 109, and A-37 (st0375).
Scale: the dressing table beside it, 2 ft 9 in (sale list 1935, lot 901; out/cabin-a37/table3.py), in the first
two; the solved camera of A-37 in the last. The breadth of the bed is NOT put in: it comes out, to be held against
"2 ft. 10 wide" of the sale list.   python fresh/ship/props/bed-scroll/solve.py
Bed: a from the head posts toward the foot, c from the wall side to the open side, z up; middles of the posts."""
import json, sys
import numpy as np
from scipy.optimize import least_squares

FIX = '--fix' in sys.argv or __name__ != '__main__'
def rot(a, b, r):
    f = np.array([np.cos(b) * np.sin(a), -np.cos(b) * np.cos(a), np.sin(b)]); x = np.cross(f, [0, 0, 1]); x /= np.linalg.norm(x); y = np.cross(x, f)
    return f, x * np.cos(r) + y * np.sin(r), y * np.cos(r) - x * np.sin(r)
def put(c, p, W):
    """Frame of a room: u to the right along the wall, w out of the wall, z up."""
    f, r, u = rot(*c[3:6]); d = (np.asarray(p, float) - c[:3]) * (-1, 1, 1); t = d @ f; k = W[0]
    return np.array([W[0] * (.5 + c[7]) + k * c[6] * (d @ r) / t, W[1] / 2 + W[0] * c[8] - k * c[6] * (d @ u) / t])
A = json.load(open('fresh/crew/photos/a37.json', encoding='utf8'))['camera']
FW, UP = np.array(A['forward']), np.array(A['up']); RT = np.cross(FW, UP); FLOOR = 25.091
def put37(p):
    d = np.asarray(p, float) - A['eye']; t = d @ FW; return np.array([566 + A['focal'] * (d @ RT) / t, 540 - A['focal'] * (d @ UP) / t])

TABLE = dict(H=.784, D=.473, i=.041, T=1.955, ht=.263, zt=1.86, bt=.378, zs=1.082, bs=.4)
def table():
    t = TABLE; b = .419; D, i, H = t['D'], t['i'], t['H']
    return dict(tl=(-b, D, H), tr=(b, D, H), fl=(-b + i, D - i, 0), fr=(b - i, D - i, 0), bl=(-b + i, i, 0), br=(b - i, i, 0), hl=(-t['ht'], .04, t['T']), hr=(t['ht'], .04, t['T']), pl=(-t['bt'], .05, t['zt']), pr=(t['bt'], .05, t['zt']), sl=(-t['bs'], .02, t['zs']), sr=(t['bs'], .02, t['zs']))
SHOT = {
 'H1485': ((1200, 873), 1.5, dict(tl=(302, 497), tr=(558, 490), fl=(309.6, 743), fr=(535.8, 708), br=(508.8, 664), hl=(348, 145), hr=(493, 156), pl=(313, 169), pr=(522.5, 184), sl=(302, 387), sr=(519, 387)),
   dict(Hn_cap=(570, 365.7), Hn_bl=(557.9, 433.6), Hn_br=(579.3, 435.4), Hw_cap=(752.1, 366.4), Hw_bl=(740.7, 432), Hw_br=(763.9, 433), Fn_cap=(882.5, 443.5), Fn_l=(856.7, 543), Fn_a=(876, 546), Fn_r=(901.5, 543), Fw_cap=(1175.7, 437.5), Fw_l=(1150.5, 523), Fw_r=(1196, 527),
     crest=(667, 376.9), tipw=(733.6, 392), tipn=(592.6, 392), narn=(608.3, 417), narw=(717.4, 418.6), opn=(616.4, 400), opw=(710, 400), oval=(667, 421.7), trn=(580, 440), trw=(740.7, 437),
     corner=(584, 477), roll=(647, 503), scfoot=(656.4, 587), srH=(565.7, 524), srF=(849, 705), srbF=(849, 766),
     fdipn=(922.5, 558.7), fcrest=(1042.5, 529), fdipw=(1130, 543), fundn=(902, 573.7), fundw=(1146, 555), flown=(899, 716), floww=(1146, 676), fbotn=(904, 777.5), fbotw=(1148, 733))),
 'Fig 108': ((3000, 1951), 4, dict(tl=(962, 1192), tr=(1563, 1200), fl=(995, 1730), fr=(1522, 1738), bl=(1050, 1612), hl=(1140, 387), hr=(1470, 392), pl=(1072, 445), pr=(1542, 452), sl=(1052, 940), sr=(1547, 935)),
   dict(Hn_cap=(1700, 883), Hw_cap=(2206.7, 885.8), Hw_bl=(2180.8, 1035.8), Hw_br=(2226.7, 1036), Fn_cap=(1864, 1085.8), Fn_r=(1900, 1331), crest=(1958, 908), tipn=(1765, 943), tipw=(2143, 950), oval=(1958, 1023), narn=(1793, 1008), narw=(2101.7, 1008),
     fdipn=(1987.5, 1376.7), fcrest=(2375, 1326.7), fdipw=(2741.7, 1393), fundn=(1898, 1410), fundw=(2833, 1425), flown=(1891.7, 1758))),
 'Fig 109': ((3000, 1944), 4, {},
   dict(Hn_cap=(1400, 868), Hw_cap=(1890, 861.7), Hw_bl=(1865, 1026.7), Hw_br=(1916.7, 1028), Fn_cap=(1700, 1072.5), Fn_r=(1758, 1325), crest=(1662.5, 888), tipn=(1460, 928), tipw=(1833, 924), narn=(1502, 982.5), narw=(1797.5, 982.5), oval=(1650, 1001.7),
     fdipn=(1841.7, 1370), fcrest=(2216.7, 1288), fdipw=(2550, 1349), fundn=(1758, 1406), flown=(1762.5, 1751.7))),
}
SEEN37 = dict(Hn_cap=(828, 465), Hn_top=(836, 604), corner=(878.7, 668.7), roll=(1070, 677), scfoot=(1100, 830), sr1=(965, 801), sr2=(1016, 812))
K = dict(B=(.82, .3), L=(1.9, .3), p=(.028, .02), Hc=(1.2, .1), Hb=(.92, .1), Fc=(1.18, .1), Fb=(.95, .1),
  crest=(1.17, .1), tipz=(1.13, .1), tip=(.30, .1), narz=(1.07, .1), nar=(.24, .1), opz=(1.11, .1), op=(.22, .1), oval=(1.05, .1), trz=(1.0, .1),
  coz=(.80, .1), coa=(.12, .1), roa=(.45, .3), sfa=(.5, .3), sr=(.57, .1), srb=(.44, .1), fd=(.27, .1), fdz=(.88, .1), fcz=(.94, .1), fuz=(.85, .1), flz=(.55, .1), fbz=(.43, .1))
KEYS = list(K); CAM = {'H1485': [-.55, 3.32, 1.43, -.36, -.037, .03, .74, 0, -.09], 'Fig 108': [.37, 3.62, 1.6, 0, 0, .016, .75, 0, -.1], 'Fig 109': [1.0, 3.2, 1.45, -.2, -.1, 0, .75, 0, 0]}
# where the bed stands in each print: u of the wall-side head post's middle, w of the head posts, small turn
SPOT = {'H1485': [1.42, .08, 0], 'Fig 108': [1.42, .08, 0], 'Fig 109': [1.42, .08, 0]}; S37 = [89.80, -6.27, 0]
def bed(e):
    m, p, B = e['B'] / 2, e['p'], e['B']; H = lambda c, z, a=0: (a, m + c, z); F = lambda c, z, a=0: (e['L'] + a, m + c, z)
    return dict(Hn_cap=H(m, e['Hc']), Hw_cap=H(-m, e['Hc']), Hn_bl=H(m + p, e['Hb'], -p), Hn_br=H(m - p, e['Hb'], p), Hw_bl=H(-m + p, e['Hb'], -p), Hw_br=H(-m - p, e['Hb'], p), Hn_top=H(m, e['Hb'], 0),
      Fn_cap=F(m, e['Fc']), Fw_cap=F(-m, e['Fc']), Fn_l=F(m + p, e['Fb'], -p), Fn_a=F(m + p, e['Fb'], p), Fn_r=F(m - p, e['Fb'], p), Fw_l=F(-m + p, e['Fb'], -p), Fw_r=F(-m - p, e['Fb'], p),
      crest=H(0, e['crest']), tipn=H(e['tip'], e['tipz']), tipw=H(-e['tip'], e['tipz']), narn=H(e['nar'], e['narz']), narw=H(-e['nar'], e['narz']), opn=H(e['op'], e['opz']), opw=H(-e['op'], e['opz']), oval=H(0, e['oval']), trn=H(m - p, e['trz']), trw=H(-m + p, e['trz']),
      corner=H(m, e['coz'], e['coa']), roll=H(m, e['coz'], e['roa']), scfoot=H(m, e['sr'], e['sfa']), srH=H(m + p * .8, e['sr'], p), srbH=H(m + p * .8, e['srb'], p), srF=F(m + p * .8, e['sr'], -p), srbF=F(m + p * .8, e['srb'], -p),
      fdipn=F(e['fd'], e['fdz']), fdipw=F(-e['fd'], e['fdz']), fcrest=F(0, e['fcz']), fundn=F(m - p, e['fuz'], .012), fundw=F(-m + p, e['fuz'], .012), flown=F(m - p, e['flz'], .02), floww=F(-m + p, e['flz'], .02), fbotn=F(m - p, e['fbz'], .02), fbotw=F(-m + p, e['fbz'], .02))
def stand(s, q):  # open side toward -u (left), head at the wall
    a, c, z = q; t = s[2]; return (s[0] - c * np.cos(t) + a * np.sin(t), s[1] + a * np.cos(t) + c * np.sin(t), z)
names = list(SHOT)
def split(x):
    n = len(KEYS); e = dict(zip(KEYS, x[:n])); cams = {k: x[n + 12 * i:n + 12 * i + 9] for i, k in enumerate(names)}; spots = {k: x[n + 12 * i + 9:n + 12 * i + 12] for i, k in enumerate(names)}; return e, cams, spots, x[n + 36:]
def residuals(x, by=False):
    e, cams, spots, s37 = split(x); Q = bed(e); out, tell = [], {}
    for k in names:
        W, sig, tab, seen = SHOT[k]; T = table()
        for n, m in tab.items(): out.append((put(cams[k], T[n], W) - m) / (1.7 * sig))
        for n, m in seen.items():
            d = put(cams[k], stand(spots[k], Q[n]), W) - m; tell[k, n] = d
            out.append(d / sig * ((.1, 1) if n in ('crest', 'fcrest', 'oval', 'fdipn', 'fdipw') else (1, 1)))   # where a flat curve is highest cannot be read
        out.append([cams[k][7] / .03, (cams[k][8] + .05) / .06, cams[k][5] / .03, spots[k][2] / .03, (spots[k][1] - .06) / .03])
    q37 = dict(Q); m, pp = e['B'] / 2, e['p'] ; q37['sr1'], q37['sr2'] = (None, None)
    for n, m in SEEN37.items():
        if q37.get(n) is None: continue
        a, c, z = q37[n]; d = put37((s37[0] + a, s37[1] - c, FLOOR + z)) - m; tell['A-37', n] = d; out.append(d / 4)
    if FIX: out.append([(e['B'] + 2 * e['p'] - .864) / .0005, (e['p'] - .035) / .0005, (e['L'] + 2 * e['p'] - 1.981) / .0005])   # 2 ft 10 in and 6 ft 6 in, once they are known to agree
    out.append([s37[2] / .01]); r = np.concatenate([np.ravel(o) for o in out]); return (r, tell) if by else r
if __name__ == '__main__':
    x0 = np.array([K[k][0] for k in KEYS] + sum((CAM[k] + SPOT[k] for k in names), []) + S37)
    s = least_squares(residuals, x0, x_scale='jac', loss='soft_l1', max_nfev=3000); e, cams, spots, s37 = split(s.x); cov = np.linalg.pinv(s.jac.T @ s.jac) * 2 * s.cost / max(1, len(s.fun) - len(x0)); err = np.sqrt(np.diag(cov))
    print('cost %.1f, readings %d, unknowns %d' % (s.cost, len(s.fun), len(x0)))
    for k, v, d in zip(KEYS, s.x, err): print('%-6s %.3f +- %.3f' % (k, v, d))
    print('over the posts %.3f' % (e['B'] + 2 * e['p'])); print('A-37 stand', s37.round(3))
    for k in names: print(k, cams[k].round(3), 'stand', spots[k].round(3))
    for (k, n), d in residuals(s.x, True)[1].items():
        if np.hypot(*d) > (2.5 if k == 'H1485' else 8): print('  off', k, n, d.round(1))
    np.save(sys.path[0] + '/solved.npy', s.x)
