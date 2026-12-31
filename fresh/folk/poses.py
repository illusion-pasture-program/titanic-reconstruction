"""People who sit, lie and write, as recorded poses for the bodies of PromenadeLab (which is only read).

From ../PromenadeLab:
../LikenessLab/.venv/Scripts/python.exe -B fresh/folk/poses.py [body ...]   all 63, or these

-> public/fresh-people/folk/poses/<body>.npz
   sit-42 sit-46 sit-50 lie lie-side write    float32 (48, 77, 3, 4), ten a second, a loop; places at rest -> places in the pose, metres.
       sitting: origin on the floor under the middle of the pelvis, he faces +z. write: the same on a seat of .46 at a table .74 high.
       lying: origin on the mattress under the middle of the pelvis, y up, head towards -z, feet towards +z. lie-side: on his right side, face to -x.
   legs/bend (2, K, 3, 4), legs/away (2, K, 896, 3)      more ways for the tables of trouser legs, and
   skirts/bend (K, 3, 4), skirts/away (K, 896, 3)        of skirt or long coat: they go BEHIND the ways a body has already in
                                                         cache/walk-own/<kind>/<body>-give.npz (np.concatenate on the axis of ways), `wide` stays.
       With them arms.glsl draws the poses as it is: no new shader. K is 6, one for each pose, in the order above. Together never over 64 (`share[64]`).
   sit-hang (children only, a seventh way)                 as sit-*, but the origin is ON the seat under the pelvis and the feet hang: for any seat, since a
                                                           child is drawn smaller and his feet do not reach the floor from a grown person's chair
   about                                                  json: what was measured, and what the joints carry

A pose without those ways is drawn too, but trousers are pinched at the hip and a skirt stays where it hung.
Joints 15, 16, 17 (coat skirts) and 25 to 28 (tails) are no turns but whole matrices, fitted so that the cloth lies on lap and seat.
Joint 3 carries skirts and long coats: the deck when somebody sits, the pelvis itself when he lies. 4, 18, 29 to 42 carry nothing: unit matrices.
"""
import json
import os
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
LAB = Path('../PromenadeLab')
if __name__ == '__main__':
    os.chdir(LAB)
sys.path[:0] = [p for p in (str(LAB), str(HERE)) if p not in sys.path]

from scipy.spatial.transform import Rotation as Ro

import refit
from cuts import CHILD, LADIES, PASSENGERS, cut
from hands import BONES
from lay import C, N, R, Body, bends, grid_normals, inv, quat, smooth, turned, unit
from wear import FPS, alive, calm, carried, hers, kit, mixed, worn

OUT = HERE.parent.parent / 'public' / 'fresh-people' / 'folk' / 'poses'
FRAMES, JOINTS = 48, 77
POSES = ('sit-42', 'sit-46', 'sit-50', 'lie', 'lie-side', 'write')
SEATS = {'sit-42': .42, 'sit-46': .46, 'sit-50': .50, 'write': .46, 'sit-hang': 0.}
TABLE = .74
EDGE = .25                                                      # how far ahead of the pelvis the seat ends
PILLOW = .10
X, Y, Z = np.eye(3)
SIDES = (-1., 1.)                                               # right first, as the renderer counts


def rot(axis, a):
    a = np.asarray(a, float)
    return Ro.from_rotvec(a[..., None] * np.asarray(axis, float)).as_matrix()


rx, ry, rz = (lambda a: rot(X, a)), (lambda a: rot(Y, a)), (lambda a: rot(Z, a))


def frame(down, side):
    """As in stances.py: a hanging limb's turn from the way it goes and its other axis."""
    y = -unit(down)
    x = unit(side - (side * y).sum(-1, keepdims=True) * y)
    return np.stack([x, y, np.cross(x, y)], -1)


class Person:
    """What is known of a body before it moves."""
    def __init__(self, name):
        self.name, self.lady = name, name in LADIES
        self.n = refit.new(name)
        self.body = Body(name, 2)
        self.long = 'skirts' in self.body.grid
        self.legs = 'legs' in self.body.grid
        n = self.n
        self.upper = np.linalg.norm(n['hip'][1] - n['knee'][1])
        self.lower = np.linalg.norm(n['knee'][1] - n['ankle'][1])
        hip = n['hip'][1]
        if self.legs:                                            # how thick thigh, knee and calf are in his trousers
            g = self.body.grid['legs']['rest'][0]
            at = lambda y: g[np.abs(g[..., 1].mean(1) - y).argmin()]
            ring = lambda y: (lambda q: np.linalg.norm((q - q.mean(0))[:, [0, 2]], axis=1).mean())(at(y))
            self.thick = np.array([ring(hip[1] - .20), ring(n['knee'][1][1] + .02), ring(n['knee'][1][1] - .12), ring(.20)])
        else:
            self.thick = np.array([.086, .070, .060, .050])
        self.over = 0.
        if self.long:                                            # how far cloth stands off its grid
            b = self.body
            on = np.flatnonzero(np.isin(b.info & 255, (3, 42)) & (b.p[:, 1] < hip[1] - .06))
            g = b.grid['skirts']['rest'][0]
            u, v = ((b.info[on] >> 8) & 4095) / 4096. * C, (b.info[on] >> 20) / 4095. * (R - 1)
            r = np.minimum(v.astype(int), R - 2)
            c = u.astype(int) % C
            near = g[r, c]
            m = grid_normals(g)
            m *= np.sign((m * (g - g.mean(1, keepdims=True))).sum())
            self.over = float(np.clip(np.percentile(((b.p[on] - near) * m[r, c]).sum(1), 90), .002, .045))
        self.phase = (sum(map(ord, name)) * 37 % 100) / 100. * 2 * np.pi
        self.low, self.nod, self.tip, self.heel = {}, .35, .12, .08              # lying: hips over the mattress, and how far the head is bent for the pillow

    def rise(self):
        """How high the hip joint is over the seat. Flesh gives an eighth under his weight."""
        return .88 * self.thick[0] + (2 * self.over + .004 if self.long else 0.) if self.legs else .92 * self.thick[0] + self.over + .004


def put(M, k, Q, at, to):
    M[:, k, :, :3] = Q
    M[:, k, :, 3] = to - np.einsum('...ij,j->...i', np.broadcast_to(Q, (len(M), 3, 3)), np.asarray(at, float))


def at(M, k, p):
    return np.einsum('fij,j->fi', M[:, k, :, :3], np.asarray(p, float)) + M[:, k, :, 3]


def point(q):
    return rz(np.arctan2(q[:, 0], -q[:, 1])) @ rx(np.arctan2(-q[:, 2], np.hypot(q[:, 0], q[:, 1])))


def arm(M, w, i, wrist, fingers, thumb, swivel):
    """An arm from its shoulder to a wrist, as in stances.py: the elbow a hinge, the forearm with most of the hand's turn, no wrist past 62 degrees."""
    n, s, f = w.n, SIDES[i], len(M)
    S, E, W = n['shoulder'][i], n['elbow'][i], n['wrist'][i]
    la, lb = np.linalg.norm(E - S), np.linalg.norm(W - E)
    seat = at(M, 1, S)
    wrist, fingers, thumb, swivel = (np.broadcast_to(np.asarray(v, float), (f, 3)) for v in (wrist, fingers, thumb, swivel))
    d = wrist - seat
    L = np.linalg.norm(d, axis=1)
    reach = np.clip(L, abs(la - lb) + .03, (la + lb) * .9985)
    d = unit(d)
    down = (la ** 2 - lb ** 2 + reach ** 2) / (2 * reach)
    side = unit(swivel - (swivel * d).sum(1, keepdims=True) * d)
    elbow = seat + d * down[:, None] + side * np.sqrt(np.maximum(0, la ** 2 - down ** 2))[:, None]
    wrist = seat + d * reach[:, None]
    axis = unit(np.cross(d, side))
    U = frame(elbow - seat, axis) @ frame((E - S)[None], X[None])[0].T
    F = frame(wrist - elbow, axis) @ frame((W - E)[None], X[None])[0].T
    palm = frame(np.array([[-s * .03, -1, .10]]), np.cross(np.array([[s * .03, 1, -.10]]), Z[None]))[0]
    G = frame(fingers, np.cross(-unit(fingers), unit(thumb))) @ palm.T
    rel = Ro.from_matrix(np.swapaxes(F, 1, 2) @ G)
    ax = unit(W - E)
    q = rel.as_quat()
    twist = 2 * np.arctan2(q[:, :3] @ ax, q[:, 3])
    twist = np.clip(np.arctan2(np.sin(twist), np.cos(twist)), -1.9, 1.9)
    F = F @ rot(ax, .55 * twist)
    v = Ro.from_matrix(np.swapaxes(F, 1, 2) @ G).as_rotvec()
    a = np.linalg.norm(v, axis=1, keepdims=True)
    G = F @ Ro.from_rotvec(v * np.minimum(1, np.radians(62) / np.maximum(a, 1e-6))).as_matrix()
    put(M, 5 + i, U, S, seat)
    put(M, 7 + i, F, E, elbow)
    put(M, 21 + i, G, W, wrist)
    return float((L - reach).max())


def fingers(M, w, open_=(.45, .45)):
    H = kit(hers(w.name))
    A = worn(w.name)
    for s in (0, 1):
        pose = mixed(calm(.10), H.shape('open'), np.array(open_[s]))
        P = H.places(alive(H.within(pose), FRAMES, 11 + s + int(w.phase * 100), .5))
        M[:, 43 + 17 * s:60 + 17 * s] = carried(A[s], P, M[:, 21 + s])


def hand_skin(M, w, f=0):
    """The skin of both hands in a picture of the pose, and which way it faces."""
    from wear import full, normals
    H, A = kit(hers(w.name)), worn(w.name)
    out = []
    for s in (0, 1):
        T = full(M[f, 21 + s][None])[0] @ A[s]
        P = np.linalg.inv(T) @ full(M[f, 43 + 17 * s:60 + 17 * s].astype(float)) @ A[s]
        q = H.skin(P[None, :, :3])[0] @ T[:3, :3].T + T[:3, 3]
        out.append(q[H.x[:, 0] > .004])
    return out


def begin():
    return np.tile(np.eye(3, 4), (FRAMES, JOINTS, 1, 1))


def times(w):
    return np.arange(FRAMES) / FRAMES * 2 * np.pi, w.phase


def trunk(M, w, base, pelvis, chest, head, breath=.006):
    """Hips, chest and head. He breathes twice in the loop: the chest comes up a little, and the head stays where it looks."""
    t, own = times(w)
    n = w.n
    b = np.sin(2 * t + own)
    put(M, 0, pelvis, n['centre'], base)
    put(M, 1, chest @ rx(-breath * b), n['centre'], base)
    put(M, 2, head, n['neck'], at(M, 1, n['neck']))


def looks(w, wide=.20, nod=.03):
    """A slow small look about."""
    t, own = times(w)
    turn = wide * (.7 * np.sin(t + own) + .3 * np.sin(2 * t + 1.7 * own))
    return ry(turn) @ rx(nod * np.sin(t + 2.1 * own) + .02)


def leg(M, w, i, knee, ankle_, foot, toes):
    """Thigh, shin, foot, toes and the hem on the shoe."""
    n = w.n
    b = 9 + 3 * i
    u = at(M, 0, n['hip'][i])
    knee, ankle_ = np.broadcast_to(knee, (FRAMES, 3)), np.broadcast_to(ankle_, (FRAMES, 3))
    top, low = knee - u, ankle_ - knee
    # Both turn about the axis of the knee, which lies across thigh and shin.
    across = np.cross(low, top)
    fore = np.einsum('ij,j->i', np.asarray(foot).reshape(-1, 3, 3)[0], Z)
    if np.linalg.norm(across[0]) < .02:
        across = np.broadcast_to(np.cross(-unit(top[0]), fore), top.shape)
    across = across * np.sign((across @ np.cross(-unit(top[0]), fore)))[:, None]
    A, B = frame(top, across), frame(low, across)
    put(M, b, A, n['hip'][i], u)
    put(M, b + 1, B, n['knee'][i], knee)
    put(M, b + 2, foot, n['ankle'][i], ankle_)
    put(M, 23 + i, toes, n['ball'][i], at(M, b + 2, n['ball'][i]))
    half = Ro.from_matrix(np.swapaxes(B, 1, 2) @ np.broadcast_to(foot, B.shape)).as_rotvec() * .5
    put(M, 19 + i, B @ Ro.from_rotvec(half).as_matrix(), n['ankle'][i], ankle_)


def sit_legs(M, w, seat, open_=None):
    """Thighs as level as the legs are long enough for, feet flat, or the heels up where the seat is too high for them."""
    n = w.n
    open_ = (.03 if w.lady else .15) if open_ is None else open_
    a0 = n['ankle'][0][1]
    ball = n['ball'][1] - n['ankle'][1]
    far = np.hypot(ball[1], ball[2])
    rest = np.arctan2(-ball[1], ball[2])
    said = {}
    boot = not w.legs or w.name in CHILD                         # a high boot is stiff at the ankle and would tear off the stocking: the knees go lower instead
    down, most = np.radians(16 if boot else 11), np.radians(14 if boot else 26)
    for i, s in enumerate(SIDES):
        u = at(M, 0, n['hip'][i])[0]
        want = u[1] - a0 - .997 * w.lower
        slope = np.arcsin(np.clip(want / w.upper, .03, np.sin(down)))
        turn = s * (open_ + (.0 if w.lady else .02))
        k = u + w.upper * np.array([np.sin(turn) * np.cos(slope), -np.sin(slope), np.cos(turn) * np.cos(slope)])
        up = max(0., k[1] - a0 - .997 * w.lower)
        lift = 0.
        if up > 0:                                               # the heel comes up about the ball of the foot
            lift = np.arcsin(min(np.sin(rest + most), (a0 + up) / far)) - rest
        if seat == 0.:                                           # a child on a grown person's chair: the feet hang
            slope, lift = np.radians(5), .14 + .06 * i
            k = u + w.upper * np.array([np.sin(turn) * np.cos(slope), -np.sin(slope), np.cos(turn) * np.cos(slope)])
        ank = far * np.sin(rest + lift)
        drop = min(k[1] - ank, .9995 * w.lower) if seat else w.lower * (.985 - .01 * i)
        ahead = np.sqrt(max(0, w.lower ** 2 - drop ** 2))
        yaw = s * (.06 if w.lady else .14)
        d = np.array([np.sin(yaw) * .3, 0, 1.])
        a = k + ahead * d / np.linalg.norm(d) + [0, -drop, 0]
        leg(M, w, i, k, a, ry(yaw) @ rx(lift), ry(yaw) @ rx(lift * (a[1] - ank > .004 or not seat)))
        said = dict(thigh_down_degrees=round(float(np.degrees(slope)), 1), heel_up_degrees=round(float(np.degrees(lift)), 1), feet_over_floor_mm=round(1000 * float(a[1] - ank), 1))
    return said


def lying(w, pose, rest=None):
    """On the back, asleep, the right hand on the belly, the left beside him; or on the right side with the knees drawn up. w.low: how high the middle of
    the hips is over the mattress, measured on the patches by `make`."""
    n = w.n
    M = begin()
    t, own = times(w)
    rest = np.zeros((2, 2)) + [.030, 0] if rest is None else rest
    base = np.array([0, w.low.get(pose, .15 if pose == 'lie' else .19), 0])
    b = np.sin(2 * t + own)
    said = {}
    if pose == 'lie':
        flat = rx(-np.pi / 2)
        trunk(M, w, base, flat, flat @ rx(np.full(FRAMES, .045)), flat @ rz(np.full(FRAMES, .10)) @ rx(w.nod), .010)
        for i, s in enumerate(SIDES):
            u = at(M, 0, n['hip'][i])[0]
            a = u + np.array([s * .055, 0, 0])
            a[1] = w.heel
            a[2] += np.sqrt((.998 * (w.upper + w.lower)) ** 2 - (a - u) @ (a - u))
            d = unit(a - u)
            r = np.linalg.norm(a - u)
            x = (w.upper ** 2 - w.lower ** 2 + r ** 2) / (2 * r)
            up = unit(Y + X * s * .25 - d * (d @ (Y + X * s * .25)))
            k = u + d * x + up * np.sqrt(max(0, w.upper ** 2 - x ** 2))
            foot = flat @ ry(s * .38) @ rx(.42)
            leg(M, w, i, k, a, foot, foot)
        for i, s in enumerate(SIDES):
            S, hip = at(M, 1, n['shoulder'][i]), at(M, 0, n['hip'][i])[0]
            if i == 0:                                           # on the belly, and it goes up and down with it
                goal = np.tile([s * .045, .30 + rest[i, 0], -.115], (FRAMES, 1)) + np.outer(.0025 * b, Y)
                arm(M, w, i, goal, np.array([.90, rest[i, 1], .10]), np.array([.12, .05, -1.]), np.array([-1., -.55, .1]))
            else:
                la = np.linalg.norm(n['elbow'][i] - n['shoulder'][i]) + np.linalg.norm(n['wrist'][i] - n['elbow'][i])
                goal = np.array([s * (.37 if w.over > .015 else .31 if w.long and not w.lady else .285), .03 + rest[i, 0], 0.])
                goal[2] = S[0, 2] + np.sqrt(max(.01, (.975 * la) ** 2 - (goal[0] - S[0, 0]) ** 2 - (goal[1] - S[0, 1]) ** 2))
                arm(M, w, i, np.tile(goal, (FRAMES, 1)), np.array([-s * .04, rest[i, 1], 1.]), np.array([-s, .1, 0.]), np.array([s * 1., -.10, .1]))
        fingers(M, w, (.45, .20))
        return M, said
    side = np.stack([Y, -Z, -X], 1)                               # his left up, his head to -z, his face to -x
    trunk(M, w, base, side, side @ rx(np.full(FRAMES, .10)), side @ rz(np.full(FRAMES, w.tip)) @ rx(.22), .008)
    for i, s in enumerate(SIDES):
        u = at(M, 0, n['hip'][i])[0]
        th, sh = (.62, -.42) if i == 0 else (.86, -.50)          # thigh forward, shin back: from straight down his body
        own_ = lambda q: np.array([0, -np.cos(q), np.sin(q)])
        k = u + w.upper * side @ own_(th)
        k[1] = (.075 if i == 0 else .215) + (.02 if w.long else 0)
        k = u + unit(k - u) * w.upper
        a = k + w.lower * side @ own_(sh)
        a[1] = .050 if i == 0 else .130
        a = k + unit(a - k) * w.lower
        foot = side @ rx(-sh * .35 + .25)
        leg(M, w, i, k, a, foot, foot)
    for i, s in enumerate(SIDES):
        S = at(M, 1, n['shoulder'][i])[0]
        if i == 0:                                               # the lower arm before him, the hand by the pillow
            goal = S + side @ np.array([0, .04, .36])
            goal[1] = .045 + rest[i, 0]
            f, th, sw = side @ np.array([0, .75, .65]), side @ np.array([.3, .7, -.6]), side @ np.array([0, -1., .1])
        else:                                                    # the upper one laid over in front of him
            goal = S + side @ np.array([0, -.30, .30])
            goal[1] = .045 + rest[i, 0]
            f, th, sw = side @ np.array([0, -.25, 1.]), side @ np.array([.1, 1., .2]), side @ np.array([.7, -.6, -.4])
        f = np.asarray(f) + Y * rest[i, 1]
        arm(M, w, i, np.tile(goal, (FRAMES, 1)), f, th, sw)
    fingers(M, w, (.15, .25))
    return M, said


def sitting(w, pose, rest=None):
    """rest: how high over the thigh's own line each wrist is and how the fingers slope, measured by `settle`."""
    n, seat = w.n, SEATS[pose]
    M = begin()
    t, own = times(w)
    write = pose == 'write'
    base = np.array([0, seat + w.rise(), 0])
    pelvis = rx(-.07)
    chest = rx(np.full(FRAMES, .10 if write else -.035)) @ ry(.012 * np.sin(t + own))
    head = looks(w, .05, .015) @ rx(.34) if write else looks(w)
    trunk(M, w, base, pelvis, chest, head)
    said = sit_legs(M, w, seat)
    rest = np.zeros((2, 2)) + [.030, 0] if rest is None else rest
    for i, s in enumerate(SIDES):
        la = np.linalg.norm(n['elbow'][i] - n['shoulder'][i]) + np.linalg.norm(n['wrist'][i] - n['elbow'][i])
        S = at(M, 1, n['shoulder'][i])
        u, k = at(M, 0, n['hip'][i])[0], at(M, 10 + 3 * i, n['knee'][i])[0]
        if write:
            z = .30 + (.03 if i == 0 else 0)
            goal = np.tile([s * (.13 if i == 0 else .17), TABLE + rest[i, 0], z], (FRAMES, 1))
            if i == 0:                                           # the pen goes along the line, twice in the loop, and back
                line = (t * 2 / (2 * np.pi)) % 1.
                along = np.where(line < .82, line / .82, 1 - smooth((line - .82) / .18))
                goal[:, 0] += .05 - .07 * along[::-1]
                goal[:, 1] += .0015 * np.sin(12 * t) + .004 * (line > .82) * np.sin(np.pi * np.clip((line - .82) / .18, 0, 1))
                goal[:, 2] += .003 * np.sin(12 * t + 1)
            f = unit(np.array([-s * .45, -.12 + rest[i, 1], 1.]))
            M_ = arm(M, w, i, goal, f, np.array([-s * .85, .45, -.35]) if i == 0 else np.array([-s, .08, -.4]), np.array([s * .8, -.55, -.5]))
        else:
            d = unit(k - u)
            up = unit(Y - (Y @ d) * d)
            thick = lambda q: (w.thick[0] * (1 - q) + w.thick[1] * q)
            for q in np.linspace(.80, .30, 51):                   # as far along the thigh as an easy arm goes
                goal = u + d * w.upper * q + up * (thick(q) + rest[i, 0]) + X * s * (.0 if w.lady else .005)
                if np.linalg.norm(goal - S[0]) < .925 * la:
                    break
            f = unit(d + X * -s * .22 + up * (rest[i, 1] - .10))
            M_ = arm(M, w, i, np.tile(goal, (FRAMES, 1)) + np.outer(.0015 * np.sin(2 * t + own), Y), f, X * -s + up * .05, np.array([s * .75, -.25, -.9]))
        said['arm_short_mm'] = round(1000 * max(0, M_), 1)
    fingers(M, w, (.05, .35) if write else (.45, .55))
    return M, said


def cloth_joints(M, w, pose):
    """Coat skirts and tails, until they are fitted: with the pelvis."""
    n = w.n
    for k, p in ((15, n['hip'][0]), (16, n['hip'][1]), (17, n['waist']), (25, n['hinge']), (26, n['hinge']), (27, n['hinge']), (28, n['hinge'])):
        put(M, k, M[:, 0, :, :3], p, at(M, 0, p))
    if pose.startswith('lie'):
        M[:, 3] = M[:, 0]
        if pose == 'lie-side':
            return
    # Of the patches between two joints: the first matrix's part and the second's, one place each, so the matrices come out of least squares.
    b, H, P = w.body, M[0, 0].astype(float), w.n['centre']
    a, c, share = b.info & 255, (b.info >> 8) & 255, (b.info >> 16) / 65535.
    rise, lap = w.rise() - .006, w.thick[0] + .012
    q = b.p - P
    hips = lambda x: x @ H[:, :3].T + H[:, 3]
    base = at(M, 0, P)[0]
    slope = unit(at(M, 10, n['knee'][0])[0] - at(M, 0, n['hip'][0])[0])[1]
    x = hips(b.p) - base                                          # as he sits, before the cloth gives
    front = smooth((q[:, 2] + .03) / .13)
    over = np.maximum(lap - x[:, 1], 0)
    lay = np.column_stack([x[:, 0] * (1 + .25 * np.clip(over, 0, .3)), np.maximum(x[:, 1], lap) + 1.6 * slope * np.maximum(over - .03, 0), x[:, 2] + .55 * over + .006])   # the front gathers on the lap to half its length
    high = .16                                                    # from here down the back of the coat is pressed together above the seat
    low = max(1e-3, high - np.percentile(x[a == 17, 1], .5)) if (a == 17).any() else .3
    squash = np.column_stack([x[:, 0] * 1.03, np.where(x[:, 1] < high, high - (high - x[:, 1]) * min(1, (high + rise) / low), x[:, 1]), x[:, 2]])
    under = np.maximum(-rise - x[:, 1], 0)
    tail = np.column_stack([x[:, 0], np.maximum(x[:, 1], -rise), x[:, 2] + under])

    def fit(on, want, joints, stiff):
        """joints: those to be found. All others are as M has them."""
        k = np.flatnonzero(on)
        if len(k) < 50:
            return
        one = np.column_stack([b.p[k], np.ones(len(k))])
        A, rhs = np.zeros((len(k), 4 * len(joints))), want[k] + base
        for j, by in ((a[k], 1 - share[k]), (c[k], share[k])):
            for z in np.unique(j):
                m = j == z
                if z in joints:
                    A[np.ix_(m, range(4 * joints.index(z), 4 * joints.index(z) + 4))] += one[m] * by[m, None]
                else:
                    rhs[m] -= (one[m] @ M[0, z].T) * by[m, None]
        start = np.concatenate([M[0, z].T for z in joints])
        reg = stiff * len(k) * np.kron(np.eye(len(joints)), np.diag([1., 1., 1., 1.]) * .01)
        S = start + np.linalg.solve(A.T @ A + reg, A.T @ (rhs - A @ start))
        for i, z in enumerate(joints):
            M[:, z] = S[4 * i:4 * i + 4].T
        return 1000 * np.sqrt(((A @ S - rhs) ** 2).sum(1).mean())
    f = front[:, None]
    if pose == 'lie':                                            # the front of the coat sinks from the belly onto the thighs
        top = n['hip'][0][2] + w.thick[0] + .016
        sink = np.maximum(b.p[:, 2] - top, 0) * smooth((P[1] + .06 - b.p[:, 1]) / .14)
        w.fit = [fit((a == 17), hips(b.p - np.outer(sink, Z)) - base, [17, 15, 16], 2e-3)]
        return
    w.fit = [fit((a == 17), squash * (1 - f) + lay * f, [17, 15, 16], 2e-3)]
    w.fit += [fit(((a == 0) & (c == 25 + i) & (share > .02)) | (a == 25 + i), tail, [25 + i, 27 + i], 2e-3) for i in (0, 1)]


def surface(w, M, p, lie, table=None):
    """How high whatever is worn (but the arms), the seat, the table or the mattress stands under each of the points p."""
    from scipy.spatial import cKDTree
    b = w.body
    q, _ = b.points(M, only=np.flatnonzero(~np.isin(b.info & 255, (77, 5, 6, 7, 8, 21, 22)) & ((b.info & 255) < 43) | ((b.info & 255) >= 78)))
    near = cKDTree(q[:, [0, 2]]).query_ball_point(p[:, [0, 2]], .011)
    under = np.array([max([q[k, 1].max() if len(k) else -9.]) for k in near])
    return np.maximum(under, 0. if lie else -9. if table is None else table)


def clear(w, M, pose):
    """How far the skin of each hand is over what is beneath it, right and left: of palm and of fingers, metres."""
    out = []
    lie = pose.startswith('lie')
    for s, q in enumerate(hand_skin(M, w)):
        q = q[::4]
        d = q[:, 1] - surface(w, M[0], q, lie, TABLE if pose == 'write' else None)
        far = np.linalg.norm(q - at(M, 21 + s, w.n['wrist'][s])[0], axis=1)
        out.append([np.percentile(d[far < .09], 4), np.percentile(d[far >= .09], 4)])
    return np.array(out)


def settle(w, pose, M, make_):
    """Lays the hands down: the wrist up or down and the fingers sloped until both palm and fingers touch."""
    rest = np.zeros((2, 2)) + [.030, 0]
    best = [(9., None, None)] * 2
    for turn in range(17):
        c = clear(w, M, pose)
        for s in (0, 1):                                          # the best of either hand is kept: in it counts for three times as much as over it
            off = np.where(c[s] < 0, -3 * c[s], c[s]).max()
            if off < best[s][0]:
                best[s] = off, rest[s].copy(), c[s]
        if max(b[0] for b in best) < .0035 or turn == 16:
            break
        c = np.clip(c - .001, -.03, .03) * (.8 if turn < 5 else .45 if turn < 10 else .22)
        rest[:, 0] -= c[:, 0]
        rest[:, 1] = np.clip(rest[:, 1] - (c[:, 1] - c[:, 0]) / .11, -.7, .7)
        M, said = make_(rest)
    M, said = make_(np.array([b[1] for b in best]))
    return M, clear(w, M, pose)


# ---------------------------------------------------------------- cloth over solid limbs

LINKS = ((1, 0, .97, 1.004, 1.), (0, 1, .96, 1.06, 1.), (1, 1, .94, 1.08, .6), (1, -1, .94, 1.08, .6), (2, 0, .90, 1.006, .6), (0, 2, .90, 1.10, .35), (4, 0, .55, 1.01, .2), (0, 4, .60, 1.15, .10))


def hang(rest, start, held, caps, gravity, planes, steps=1100, keep=.0, thick=.004, box=None):
    """Cloth as a grid (many at once: S x 32 x 28 x 3) let go from `start` until it lies still. held: what does not move. caps: S x Q x (a, b, ra, rb) in
    8 numbers. planes: (normal, offset): it stays where p.n >= offset. box: seat height and front edge: beneath it nothing behind the edge."""
    S = len(rest)
    rest, x = rest.reshape(S, N, 3).astype('f4'), start.reshape(S, N, 3).astype('f4').copy()
    pin, free = x.copy(), (~held.reshape(S, N)).astype('f4')[..., None]
    grid, links = np.arange(N).reshape(R, C), []
    for di, dj, lo, hi, firm in LINKS:
        i, j = np.meshgrid(np.arange(R - di), np.arange(C), indexing='ij')
        colour = (i // di) % 2 if di else np.where(j >= C - C % (2 * dj), 2, (j // dj) % 2)
        for k in np.unique(colour):
            on = colour == k
            a, b = grid[i[on], j[on]], grid[i[on] + di, (j[on] + dj) % C]
            wa, wb = free[:, a], free[:, b]
            L = np.linalg.norm(rest[:, a] - rest[:, b], axis=2, keepdims=True)
            links.append((a, b, L * lo, L * hi, firm * .9 / np.maximum(wa + wb, 1), wa, wb))
    v, dt = np.zeros_like(x), .0025
    g = np.asarray(gravity, 'f4') * 9.81 * dt
    caps = caps.astype('f4')
    for step in range(steps):
        old = x.copy()
        v = (v + g) * (1 - 4. * dt)
        x = x + v * dt * free
        for a, b, lo, hi, c, wa, wb in links:
            e = x[:, a] - x[:, b]
            l = np.sqrt((e * e).sum(2, keepdims=True)) + 1e-7
            q = (l - np.clip(l, lo, hi)) * c / l * e
            x[:, a] -= q * wa
            x[:, b] += q * wb
        for q in range(caps.shape[1]):
            a, b, ra, rb = caps[:, q, None, :3], caps[:, q, None, 3:6], caps[:, q, None, 6:7], caps[:, q, None, 7:8]
            d = b - a
            p = x - a
            s = np.clip((p * d).sum(2, keepdims=True) / np.maximum((d * d).sum(2, keepdims=True), 1e-9), 0, 1)
            p = p - s * d
            l = np.sqrt((p * p).sum(2, keepdims=True)) + 1e-6
            x = x + p / l * np.maximum(ra * (1 - s) + rb * s + thick - l, 0) * free
        for m, off in planes:
            m = np.asarray(m, 'f4')
            deep = np.maximum(np.asarray(off, 'f4').reshape(-1, 1) - x @ m, 0)[..., None]
            x = x + deep * m * free
        if box is not None:
            top, edge = (np.asarray(q, 'f4').reshape(-1, 1) for q in box[:2])
            up, out = top - x[..., 1], edge - x[..., 2]
            inside = (up > 0) & (out > 0)
            lift = inside & box[2].reshape(S, N)                  # what he sits on is on the seat, what hangs from the knees is before it
            x[..., 1] += np.where(lift, up, 0) * free[..., 0]
            x[..., 2] += np.where(inside & ~lift, out, 0) * free[..., 0]
        v = (x - old) / dt
        V = v.reshape(S, R, C, 3)
        mean = (np.roll(V, 1, 2) + np.roll(V, -1, 2)) * .25 + np.concatenate([V[:, :1], V[:, :-1]], 1) * .25 + np.concatenate([V[:, 1:], V[:, -1:]], 1) * .25
        v = (V + (mean - V) * .35).reshape(S, N, 3)
        v *= np.minimum(3 / np.maximum(np.sqrt((v * v).sum(2, keepdims=True)), 1e-6), 1)
        if step > .75 * steps:
            v *= .97
        if step == steps - 200:
            mean_, then = 0., x.copy()
        if step >= steps - 200:
            mean_ = mean_ + x / 200.
    assert np.isfinite(x).all()
    return mean_.reshape(S, R, C, 3).astype(float), float(np.percentile(np.linalg.norm(x - then, axis=2), 99) / (200 * dt))


def capsules(M, w, over=False):
    """Buttocks, thighs, knees, calves and boots of one moment, S = 1: Q x 8. over: with the trousers on, for what is worn above them."""
    n, out = w.n, []
    M = M[None] if M.ndim == 3 else M[:1]
    r = w.thick * ((1.03 if over else .86) if w.legs else np.array([.88, .90, 1.05, 1.25]))   # a lady's boots reach up the calf
    for i, s in enumerate(SIDES):
        hip, knee, ankle = (n[k][i] for k in ('hip', 'knee', 'ankle'))
        go = lambda k, p: at(M, k, p)[0]
        b = 9 + 3 * i
        calf = knee + .34 * (ankle - knee) + [0, 0, -.018]
        out += [[*go(b, hip), *go(b, knee), r[0], r[1]], [*go(b + 1, knee), *go(b + 1, calf), r[1], r[2]], [*go(b + 1, calf), *go(b + 1, ankle + [0, .02, -.01]), r[2], .8 * r[3]],
                [*go(b + 2, ankle + [0, -.045, -.045]), *go(b + 2, n['ball'][i] + [0, .035, .0]), .038, .036], [*go(23 + i, n['ball'][i] + [0, .035, 0]), *go(23 + i, n['ball'][i] + [0, .028, .07]), .036, .026]]
        if over or not w.legs:                                   # the shaft of a boot leans out ahead of the shin, and the cloth's grid is coarse
            out[-2][6:], out[-1][6:] = [.050, .046], [.044, .034]
            out.append([*go(b + 2, ankle + [0, .05, .012]), *go(b + 2, ankle + [0, -.03, .05]), .056, .046])
        if not w.legs:                                           # and where the shaft of a lady's boot really is
            p, k = w.body.p, w.body.info & 255
            on = [np.flatnonzero((k > 8) & (k < 25) & (p[:, 0] * s > 0) & (abs(p[:, 1] - y) < .016)) for y in (.196, .135)]
            if len(on[0]) > 20:
                q = [w.body.points(M[0], only=o)[0] for o in on]
                m = [v.mean(0) for v in q]
                d = unit(m[0] - m[1])
                wide = [np.percentile(np.linalg.norm((v - c) - ((v - c) @ d)[:, None] * d, axis=1), 97) + .010 for v, c in zip(q, m)]
                out.append([*(m[0] + .012 * d), *m[1], *wide])
            else:
                out.append(out[-1])
        elif over:                                               # as many for everybody: they are solved together
            out.append(out[-1])
    return np.array(out)


def wrapped(w, M, p, wide=(.20, .20)):
    """A first guess for a skirt: the whole of it bent once at the hips and once at the knees, as a hose would be."""
    n = w.n
    hip = n['centre']
    L = w.upper
    u, k, a = (np.mean([at(M[None], j + 3 * i, n[q][i])[0] for i in (0, 1)], 0) for j, q in ((9, 'hip'), (10, 'knee'), (11, 'ankle')))
    th, sh = k - u, a - k
    A0, A1 = np.arctan2(th[2], -th[1]), np.arctan2(sh[2], -sh[1])      # from straight down, forward
    t = np.linspace(-.35, 1.1, 1451)
    ang = A0 * smooth((t + wide[0] / 2) / wide[0]) + (A1 - A0) * smooth((t - L + wide[1] / 2) / wide[1])
    y, z = -np.cumsum(np.cos(ang)) * .001, np.cumsum(np.sin(ang)) * .001
    o = np.interp(0, t, y), np.interp(0, t, z)
    d = hip[1] - p[..., 1]
    q = np.interp(d, t, ang)
    out = np.empty_like(p)
    out[..., 0] = p[..., 0]
    out[..., 1] = u[1] + np.interp(d, t, y) - o[0] + p[..., 2] * np.sin(q)
    out[..., 2] = u[2] + np.interp(d, t, z) - o[1] + p[..., 2] * np.cos(q)
    return out


def ways(w, poses, solved, kind):
    """What has to go into the tables so that each of the poses comes out as solved: the ways lie near each other, so together."""
    b = w.body
    limbs = (5,) if kind == 'skirts' else (2, 3)
    bend, away = [], []
    names = list(poses)
    for a, limb in enumerate(limbs):
        g = b.grid[kind]
        B = np.array([bends(poses[p][0], limb) for p in names])
        g0 = g['bend'][a], g['away'][a]
        wide = g['wide'][a]
        far = lambda q, c: 1 - np.einsum('nk,mk->nm', q, c) ** 2
        D = np.stack([far(B[:, j], np.concatenate([g0[0], B])[:, j]) for j in range(3)], -1)
        s = np.exp(-((D ** 2).sum(-1) if kind == 'skirts' else D.sum(-1)) / wide) + 1e-12
        s /= s.sum(1, keepdims=True)
        s = np.where(s > .0005, s, 0)
        K = len(g0[0])
        want = []
        for i, p in enumerate(names):
            x, q = b.base(poses[p][0], limb)
            want.append(turned(inv(q), solved[p][a].reshape(N, 3) - x) - np.einsum('k,knj->nj', s[i, :K], g0[1]))
        want, T = np.array(want), s[:, K:]
        U = np.linalg.solve(T.T @ T + 1e-5 * np.eye(len(names)), T.T @ want.reshape(len(names), -1)).reshape(want.shape)
        bend.append(B)
        away.append(U)
    return (np.array(bend), np.array(away)) if kind == 'legs' else (bend[0], away[0])


def dress(who, poses, pose):
    """Skirts, long coats and trousers of many at once in one pose: body -> kind -> one or two grids."""
    out = {w.name: {} for w in who}
    lie = pose.startswith('lie')
    down = np.array([0, -1., 0])
    for kind, limbs in (('legs', (2, 3)), ('skirts', (5,))):
        jobs = [(w, a, l) for w in who if kind in w.body.grid for a, l in enumerate(limbs)]
        if not jobs:
            continue
        rest, start, held, caps, seat, edge, off, above = [], [], [], [], [], [], [], []
        for w, a, limb in jobs:
            M = poses[w.name][0].astype(float)
            g = w.body.grid[kind]
            X_ = g['rest'][a]
            hip = w.n['centre'][1]
            if kind == 'legs':
                x, _ = w.body.base(M, limb, around=True)
                x = x.reshape(R, C, 3)
                h = np.zeros((R, C), bool)
                h[0], h[-2:] = True, True
                c = capsules(M, w)[[5 - 5 * a, 6 - 5 * a, 7 - 5 * a]]
                c = np.concatenate([c, c[:0]])
                rest.append(X_)
            else:
                x = np.einsum('ij,rcj->rci', M[0, :, :3], X_) + M[0, :, 3]
                h = X_[..., 1] > hip - .012
                if pose != 'lie':
                    H = M[0]                                     # bent as his legs are, seen from his hips
                    own_ = np.concatenate([H[:, :3].T @ M[:, :, :3], (H[:, :3].T @ (M[:, :, 3] - H[:, 3]).T).T[..., None]], 2)
                    bent = np.einsum('ij,rcj->rci', H[:, :3], wrapped(w, own_, X_)) + H[:, 3]
                    k = smooth((hip + .03 - X_[..., 1]) / .06)[..., None]
                    x = x * (1 - k) + bent * k
                c = capsules(M, w, True)
                rest.append(X_)
            start.append(x)
            held.append(h)
            caps.append(c)
            t = .004 if kind == 'legs' else w.over
            seat.append(SEATS.get(pose, -9) + t)
            edge.append(EDGE + t)
            above.append(hip - X_[..., 1] < w.upper - .09)
            off.append(t - .010 if lie else .010 if SEATS[pose] else -9.)
        x, still = hang(np.array(rest), np.array(start), np.array(held), np.array(caps), down, [(Y, np.array(off))], box=None if lie else (np.array(seat), np.array(edge), np.array(above)))
        print('  %s %s: %d cloths, still moving %.0f mm/s' % (pose, kind, len(jobs), 1000 * still), flush=True)
        for (w, a, _), q in zip(jobs, x):
            out[w.name].setdefault(kind, []).append(q)
    return out


def build(w, pose, rest=None):
    M, said = (lying if pose.startswith('lie') else sitting)(w, pose, rest)
    cloth_joints(M, w, pose)
    return M, said


def bed(w, pose):
    """How high he lies, so that the lowest of what he wears is 12 mm in the mattress, and the back of his head as deep in the pillow."""
    b = w.body
    a = b.info & 255
    shoe = np.isin(a, (10, 11, 13, 14, 23, 24))
    bow = (a == 0) & (w.lady and w.name in CHILD)                 # the bow of a girl's sash she lies on: it is pressed into the mattress
    on = np.flatnonzero(~np.isin(a, (77, 5, 6, 7, 8, 21, 22)) & ((a < 43) | (a >= 78)) & ~shoe & ~bow)
    shoe = np.flatnonzero(shoe)
    eye = np.array([0, float(np.load(refit.where() / (w.name + '.npz'))['center'][1]), 0])
    skull = [eye + p for p in ([0, .0, -.096], [0, .04, -.098], [-.076, .02, -.02], [-.078, .02, .01])]
    w.low[pose] = .15 if pose == 'lie' else .19
    for _ in range(5):
        M, _ = build(w, pose)
        w.low[pose] -= np.percentile(b.points(M[0], only=on)[0][:, 1], .1) + .017
        if pose == 'lie':
            w.heel -= np.percentile(b.points(M[0], only=shoe)[0][:, 1], .5) + .012
        gap = min(at(M, 2, p)[0, 1] for p in skull[:2] if pose == 'lie') if pose == 'lie' else min(at(M, 2, p)[0, 1] for p in skull[2:])
        far = eye[1] - w.n['neck'][1] + .02
        if pose == 'lie':
            w.nod += np.clip((PILLOW - .012 - gap) / far, -.2, .2)
        else:
            w.tip += np.clip((PILLOW - .012 - gap) / far, -.2, .2)
    w.nod, w.tip = np.clip(w.nod, 0, .75), np.clip(w.tip, -.5, .5)


def measured(w, pose, M, c):
    """What the request asked to be measured, in millimetres."""
    b, n, lie = w.body, w.n, pose.startswith('lie')
    a = b.info & 255
    p, _ = b.points(M[0])
    out = {}
    if lie:
        on = ~np.isin(a, (77, 5, 6, 7, 8, 21, 22)) & ((a < 43) | (a >= 78)) & ~((a == 0) & (w.lady and w.name in CHILD))
        out['lowest_mm'] = round(1000 * float(np.percentile(p[on, 1], .1)), 1)
    else:
        seat = SEATS[pose]
        on = np.isin(a, (3, 42, 78) if w.long else (78,)) & (abs(p[:, 0]) < .19) & (w.long | (abs(p[:, 0]) > .06)) & (p[:, 2] > (-.10 if w.long else .04)) & (p[:, 2] < EDGE - .03)
        out['under_thigh_from_seat_mm'] = round(1000 * float(np.percentile(p[on, 1], 1) - seat), 1)
    out['palm_and_fingers_clear_mm'] = [[round(1000 * float(v), 1) for v in q] for q in c]
    deep = []
    for q in hand_skin(M, w):
        d = q[::4, 1] - surface(w, M[0], q[::4], lie, TABLE if pose == 'write' else None)
        deep.append(round(100 * float((d < -.004).mean()), 1))
    out['hand_skin_inside_percent'] = deep
    off = [np.linalg.norm(at(M, j, q) - at(M, k, q), axis=1).max() for i in (0, 1) for j, k, q in
           ((0, 9 + 3 * i, n['hip'][i]), (9 + 3 * i, 10 + 3 * i, n['knee'][i]), (10 + 3 * i, 11 + 3 * i, n['ankle'][i]), (1, 5 + i, n['shoulder'][i]), (5 + i, 7 + i, n['elbow'][i]), (7 + i, 21 + i, n['wrist'][i]), (1, 2, n['neck']))]
    out['joints_apart_mm'] = round(1000 * float(max(off)), 2)
    ends = [at(M, 2, [0, n['h'], 0])] + [at(M, 21 + i, n['wrist'][i] - [0, .15, 0]) for i in (0, 1)]
    step = np.array([np.linalg.norm(q - np.roll(q, 1, 0), axis=1) for q in ends]).max(0)
    out['fastest_mm_a_picture'], out['at_the_seam'] = round(1000 * float(step[1:].max()), 1), round(1000 * float(step[0]), 1)
    return out


def make(names, only=None):
    who = [Person(n) for n in names]
    poses, said = {n: {} for n in names}, {n: {} for n in names}
    solved = {n: {'legs': {}, 'skirts': {}} for n in names}
    for pose in only or POSES + ('sit-hang',):
        some = [w for w in who if pose != 'sit-hang' or w.name in CHILD]
        for w in some:
            if pose.startswith('lie'):
                bed(w, pose)
            poses[w.name][pose], said[w.name][pose] = build(w, pose)
        if some:
            for n, q in dress(some, {w.name: poses[w.name][pose] for w in some}, pose).items():
                for kind, x in q.items():
                    solved[n][kind][pose] = x
    OUT.mkdir(parents=True, exist_ok=True)
    for w in who:
        more = {k: ways(w, poses[w.name], solved[w.name][k], k) for k in ('legs', 'skirts') if k in w.body.grid}
        w.body.add(more)
        for pose, M in poses[w.name].items():
            M, c = settle(w, pose, M, lambda r, pose=pose: build(w, pose, r))
            poses[w.name][pose] = M
            said[w.name][pose].update(measured(w, pose, M, c))
            assert np.isfinite(M).all()
        out = {k: v.astype('f4') for k, v in poses[w.name].items()}
        for k, (b, a) in more.items():
            out[k + '/bend'], out[k + '/away'] = b.astype('f4'), a.astype('f4')
        for k, p in said[w.name].items():
            p['joints'] = {'3': 'skirts and long coats: the pelvis itself' if k.startswith('lie') else 'skirts and long coats: the ground he sits over', '4': 'nothing', '30': 'nothing', '38': 'nothing: unit matrix, keep [3].w = 1'}
        np.savez(OUT / (w.name + '.npz'), **out, about=json.dumps(said[w.name]))
        print(w.name, {k: {a: b for a, b in p.items() if a != 'joints'} for k, p in said[w.name].items()}, flush=True)


if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if a in PASSENGERS] or list(PASSENGERS)
    only = [a for a in sys.argv[1:] if a in POSES + ('sit-hang',)]
    if len(todo) < 7:
        make(todo, only)
    else:
        from concurrent.futures import ProcessPoolExecutor
        parts = [todo[i::9] for i in range(9)]
        with ProcessPoolExecutor(9) as pool:
            list(pool.map(make, parts, [only] * len(parts)))
