"""Build compact SehatFit characters from MakeHuman CC0 assets (base mesh hm08, targets, default skeleton + weights).
Output: one .bin per gender with base mesh (fit, average weight), thin/heavy/belly morph deltas, skin weights on a
reduced bone set, vertex colours (skin, top, shorts, shoes, hair, brows, lips) and joint positions.
Usage: python3 -I build_mh.py <mhdir> <outdir>
"""
import sys, json, struct, numpy as np

MH, OUT = sys.argv[1], sys.argv[2]
T = np.load(MH + '/targets.npz', allow_pickle=True)

# ---------- base mesh ----------
V = []; F = []; G = []; groups = {}; cur = None
for ln in open(MH + '/base.obj'):
    if ln.startswith('v '):
        V.append([float(x) for x in ln.split()[1:4]])
    elif ln.startswith('g '):
        cur = ln.split()[1]
    elif ln.startswith('f '):
        idx = [int(p.split('/')[0]) - 1 for p in ln.split()[1:]]
        F.append(idx); G.append(cur)
        groups.setdefault(cur, set()).update(idx)
V = np.array(V, dtype=np.float64)
NV = len(V)

def tgt(name, w=1.0):
    k = 'targets/' + name
    i = T[k + '.index']; v = T[k + '.vector'].astype(np.float64) * 1e-3
    d = np.zeros((NV, 3)); d[i.astype(np.int64)] = v * w
    return d

def has(name):
    return ('targets/' + name + '.index') in T

def macro(gender, muscle, weight, prop=1.0, race=(0.5, 0.25, 0.25)):
    """gender: 'female'/'male'; muscle, weight in [0,1] (MakeHuman macro values); age fixed at young (25 y)."""
    mw = {'minmuscle': max(0, 1 - muscle * 2), 'maxmuscle': max(0, muscle * 2 - 1)}; mw['averagemuscle'] = 1 - mw['minmuscle'] - mw['maxmuscle']
    ww = {'minweight': max(0, 1 - weight * 2), 'maxweight': max(0, weight * 2 - 1)}; ww['averageweight'] = 1 - ww['minweight'] - ww['maxweight']
    d = np.zeros((NV, 3))
    for m, a in mw.items():
        for w_, b in ww.items():
            if a * b <= 0: continue
            d += tgt('macrodetails/universal-%s-young-%s-%s' % (gender, m, w_), a * b)
            pn = 'macrodetails/proportions/%s-young-%s-%s-idealproportions' % (gender, m, w_)
            if has(pn): d += tgt(pn, a * b * prop)
    for r, rw in zip(('caucasian', 'asian', 'african'), race):
        d += tgt('macrodetails/%s-%s-young' % (r, gender), rw)
    return d

# ---------- skeleton ----------
SK = json.load(open(MH + '/default.mhskel'))
JW = json.load(open(MH + '/default_weights.mhw'))['weights']
def jpos(P, j):
    return P[SK['joints'][j]].mean(axis=0)

# reduced bone set: our name -> MakeHuman bones merged into it
KEEP = {
 'hips': ['root', 'pelvis.L', 'pelvis.R', 'spine05'],
 'spine': ['spine04', 'spine03'],
 'chest': ['spine02', 'spine01', 'breast.L', 'breast.R'],
 'neck': ['neck01', 'neck02', 'neck03'],
 'clav.L': ['clavicle.L', 'shoulder01.L'], 'clav.R': ['clavicle.R', 'shoulder01.R'],
 'uarm.L': ['upperarm01.L', 'upperarm02.L'], 'uarm.R': ['upperarm01.R', 'upperarm02.R'],
 'farm.L': ['lowerarm01.L', 'lowerarm02.L'], 'farm.R': ['lowerarm01.R', 'lowerarm02.R'],
 'hand.L': ['wrist.L'], 'hand.R': ['wrist.R'],
 'thigh.L': ['upperleg01.L', 'upperleg02.L'], 'thigh.R': ['upperleg01.R', 'upperleg02.R'],
 'shin.L': ['lowerleg01.L', 'lowerleg02.L'], 'shin.R': ['lowerleg01.R', 'lowerleg02.R'],
 'foot.L': ['foot.L'], 'foot.R': ['foot.R'],
 'head': ['head'],
}
for s_ in 'LR':
    for n in range(1, 6):
        for g in range(1, 4):
            if n == 1 and g == 1: continue
            KEEP['f%d%d.%s' % (n, g, s_)] = ['finger%d-%d.%s' % (n, g, s_)]
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for s in 'LR':
    PARENT.update({'clav.' + s: 'chest', 'uarm.' + s: 'clav.' + s, 'farm.' + s: 'uarm.' + s, 'hand.' + s: 'farm.' + s,
                   'thigh.' + s: 'hips', 'shin.' + s: 'thigh.' + s, 'foot.' + s: 'shin.' + s,
                   })
    for n in range(1, 6):
        for g in range(1, 4):
            if n == 1 and g == 1: continue
            PARENT['f%d%d.%s' % (n, g, s)] = 'hand.' + s if g == 1 or (n == 1 and g == 2) else 'f%d%d.%s' % (n, g - 1, s)
BN = list(KEEP)  # bone order
owner = {}
for k, lst in KEEP.items():
    for b in lst: owner[b] = k
def kept(b):
    while b not in owner:
        p = SK['bones'][b]['parent']
        if p is None: return 'hips'
        b = p
    return owner[b]
HEADJ = {k: SK['bones'][KEEP[k][0]]['head'] for k in KEEP}
TAILJ = {k: SK['bones'][KEEP[k][-1]]['tail'] for k in KEEP}

# skin weights (per vertex, collapsed to kept bones, top 4)
W = np.zeros((NV, len(BN)))
for b, lst in JW.items():
    j = BN.index(kept(b))
    for vi, w in lst: W[vi, j] += w

# ---------- which faces to draw ----------
body_f = [f for f, g in zip(F, G) if g == 'body']
used = sorted(set(i for f in body_f for i in f))
remap = -np.ones(NV, dtype=np.int64); remap[used] = np.arange(len(used))
tris = []
for f in body_f:
    q = [remap[i] for i in f]
    tris.append([q[0], q[1], q[2]])
    if len(q) == 4: tris.append([q[0], q[2], q[3]])
tris = np.array(tris, dtype=np.uint16)

# vertex neighbours (body faces only) for smoothing
NB = [set() for _ in range(NV)]
for f in F:
    for a in f:
        for b in f:
            if a != b: NB[a].add(b)
BREAST = None
def smooth_chest(Pin, it=60):
    global BREAST
    P = Pin.copy()
    if BREAST is None:
        bi = [BN.index('chest')]
        # vertices around the breast joints
        c = [jpos(Pin, 'breast.%s____tail' % s_) for s_ in 'LR']
        d = np.min([np.linalg.norm(Pin - cc, axis=1) for cc in c], axis=0)
        BREAST = np.where(d < 1.1)[0]  # decimetres
        BREAST = BREAST[np.isin(BREAST, used)]
    w = np.clip(1 - np.min([np.linalg.norm(Pin[BREAST] - jpos(Pin, 'breast.%s____tail' % s_), axis=1) for s_ in "LR"], axis=0) / 1.1, 0, 1) ** 0.25
    nb = [list(NB[i]) for i in BREAST]
    for _ in range(it):
        avg = np.array([P[n].mean(axis=0) for n in nb])
        P[BREAST] += (avg - P[BREAST]) * 0.5 * w[:, None]
    import sys as _s; print('chest smooth', len(BREAST), float(np.abs(P-Pin).max()), file=_s.stderr)
    return P

def build(gender, muscle, prop):
    extra = tgt('breast/breast-point-decr', 1.0) if gender == 'female' and has('breast/breast-point-decr') else 0
    FACE = {'female': {'head/head-oval': .55, 'cheek/l-cheek-bones-incr': .35, 'cheek/r-cheek-bones-incr': .35, 'chin/chin-width-decr': .45,
                       'nose/nose-scale-horiz-decr': .35, 'nose/nose-point-width-decr': .3, 'nose/nose-scale-vert-decr': .15,
                       'mouth/mouth-lowerlip-volume-incr': .45, 'mouth/mouth-upperlip-volume-incr': .35, 'mouth/mouth-cupidsbow-incr': .4, 'mouth/mouth-angles-up': .25,
                       'eyes/l-eye-scale-incr': .25, 'eyes/r-eye-scale-incr': .25, 'eyes/l-eye-corner2-up': .3, 'eyes/r-eye-corner2-up': .3,
                       'eyebrows/eyebrows-angle-up': .25, 'neck/neck-scale-horiz-decr': .25},
            'male': {'head/head-square': .35, 'chin/chin-width-incr': .3, 'chin/chin-prominent-incr': .3, 'cheek/l-cheek-bones-incr': .3, 'cheek/r-cheek-bones-incr': .3,
                     'nose/nose-scale-horiz-decr': .15, 'eyebrows/eyebrows-trans-down': .2, 'mouth/mouth-angles-up': .15, 'eyes/l-eye-scale-incr': .1, 'eyes/r-eye-scale-incr': .1}}
    extra = extra + sum((tgt(k, w) for k, w in FACE[gender].items() if has(k)), np.zeros((NV, 3)))
    base = V + macro(gender, muscle, 0.5, prop) + extra
    thin = V + macro(gender, muscle, 0.0, prop) + extra
    heavy = V + macro(gender, muscle, 1.0, prop) + extra
    belly = tgt('stomach/stomach-pregnant-incr', 0.35)
    # MakeHuman units are decimetres; y up, character faces +z. Put feet on y=0.
    s = 0.1
    if gender == 'female':  # smooth the chest under the sports top (no visible nipples)
        base, thin, heavy = (smooth_chest(a) for a in (base, thin, heavy))
    P = base * s; ymin = P[used, 1].min(); P[:, 1] -= ymin
    D = [(thin - base) * s, (heavy - base) * s, belly * s]
    joints = {k: (jpos(P, HEADJ[k]).tolist(), jpos(P, TAILJ[k]).tolist()) for k in BN}
    for s_ in 'LR':
        joints['k2.' + s_] = (jpos(P, SK['bones']['finger2-1.' + s_]['head']).tolist(),) * 2
        joints['k5.' + s_] = (jpos(P, SK['bones']['finger5-1.' + s_]['head']).tolist(),) * 2
        joints['tip3.' + s_] = (jpos(P, SK['bones']['finger3-3.' + s_]['tail']).tolist(),) * 2
        joints['thTip.' + s_] = (jpos(P, SK['bones']['finger1-3.' + s_]['tail']).tolist(),) * 2
    eyes = {s_: jpos(P, 'eye.%s____head' % s_).tolist() for s_ in 'LR'}
    eyes_t = {s_: jpos(P, 'eye.%s____tail' % s_).tolist() for s_ in 'LR'}
    Pu = P[used]; Wu = W[used]
    # top 4 bone weights
    order = np.argsort(-Wu, axis=1)[:, :4]
    ww = np.take_along_axis(Wu, order, axis=1); ww = ww / np.maximum(ww.sum(1, keepdims=True), 1e-9)
    wq = np.round(ww * 255).astype(np.int64)
    wq[:, 0] += 255 - wq.sum(1)
    # ---------- vertex colours by region ----------
    mouth = np.mean([jpos(P, j) for j in SK['joints'] if j.startswith('oris') and j.endswith('____head')], axis=0)
    dom = np.array([b.split('.')[0] for b in BN])[np.argmax(Wu, axis=1)]
    col, hairm = colours(Pu, joints, gender, eyes, mouth, dom)
    mus = muscles(Pu, Wu, joints)
    mus[hairm] = 11  # 11 = hair (never highlighted)
    joints['mouth'] = (mouth.tolist(), mouth.tolist())
    col[:] = col[0] * 0 + colours_skin(gender)
    return Pu, [d[used] for d in D], order.astype(np.uint8), wq.astype(np.uint8), col, joints, eyes, eyes_t, mus

def colours_skin(gender):
    c = np.array([196, 142, 108]) if gender == 'male' else np.array([214, 160, 128])
    return np.round((c / 255.0) ** 2.2 * 255).astype(np.uint8)

def colours(Pu, J, gender, eyes, mouth, dom):
    SK_ = np.array([198, 140, 105]) if gender == 'male' else np.array([214, 160, 125])
    TOP = np.array([46, 92, 168]) if gender == 'male' else np.array([226, 64, 95])
    SH = np.array([26, 32, 44])
    SHOE = np.array([238, 240, 244]); SOLE = np.array([60, 64, 72])
    HAIR = np.array([28, 20, 14]); LIP = np.array([176, 96, 88]) if gender == 'female' else np.array([150, 92, 80])
    c = np.tile(SK_, (len(Pu), 1)).astype(np.float64)
    y, x, z = Pu[:, 1], Pu[:, 0], Pu[:, 2]
    hip_y = J['hips'][0][1]; chest_y = J['chest'][0][1]; neck_y = J['neck'][0][1]
    knee_y = J['shin.L'][0][1]; ank_y = J['foot.L'][0][1]
    sh_x = abs(J['uarm.L'][0][0])
    # shorts: from a little above the hips to mid thigh
    short_top = hip_y + (0.09 if gender == 'male' else 0.06)
    short_bot = knee_y + (knee_y - hip_y) * -0.45 if False else hip_y - (hip_y - knee_y) * 0.45
    m = (y < short_top) & (y > short_bot) & np.isin(dom, ['hips', 'thigh', 'spine'])
    c[m] = SH
    # top
    if gender == 'male':
        tm = (y >= short_top - 0.005) & (y < neck_y - 0.035) & (np.isin(dom, ['hips', 'spine', 'chest', 'clav', 'neck']) | ((dom == 'uarm') & (y > J['uarm.L'][0][1] - 0.11)))
    else:  # sports top that leaves the midriff a little open
        tm = (y > chest_y - 0.06) & (y < neck_y - 0.05) & np.isin(dom, ['spine', 'chest', 'clav', 'neck']) & ~((np.abs(x) > sh_x * 0.55) & (y > J['uarm.L'][0][1] - 0.02))
    c[tm] = TOP
    # shoes
    c[y < ank_y + 0.035] = SHOE
    c[y < 0.012] = SOLE
    # head: hair cap, brows, lips
    hy = J['head'][0][1]
    head = y > hy
    top_h = Pu[head, 1].max()
    hz_front = Pu[head, 2].max()
    hair = head & (((y > hy + (top_h - hy) * (0.62 if gender == 'male' else 0.55)) & (z < hz_front - 0.045)) | ((z < hz_front - 0.11) & (y > hy + 0.02)))
    c[hair] = HAIR
    BROW = np.array([40, 28, 20])
    for e in eyes.values():
        dx = Pu[:, 0] - e[0]; dy = Pu[:, 1] - e[1]
        b = (np.abs(dx) < 0.024) & (dy > 0.016) & (dy < (0.024 if gender == 'female' else 0.027)) & (Pu[:, 2] > e[2] - 0.012) & (np.abs(dx) * 0.25 + dy < 0.028)
        c[b] = BROW
    dx = Pu[:, 0] - mouth[0]; dy = Pu[:, 1] - mouth[1]
    lip = ((dx / 0.025) ** 2 + (dy / 0.0105) ** 2 < 1) & (Pu[:, 2] > mouth[2] - 0.006)
    c[lip] = LIP
    c = (np.clip(c, 0, 255) / 255.0) ** 2.2 * 255  # sRGB -> linear (three.js treats vertex colours as linear)
    return np.clip(np.round(c), 0, 255).astype(np.uint8), hair

MUS = ['', 'chest', 'back', 'abs', 'glute', 'delt', 'traps', 'uarm', 'farm', 'thigh', 'calf']
def muscles(Pu, Wu, J):
    m = np.zeros(len(Pu), dtype=np.uint8)
    dom = np.array(BN)[np.argmax(Wu, axis=1)]
    x, y, z = Pu[:, 0], Pu[:, 1], Pu[:, 2]
    shy = J['uarm.L'][0][1]; shx = abs(J['uarm.L'][0][0]); ch = J['chest'][0]; sp = J['spine'][0]; hp = J['hips'][0]
    hipy = J['thigh.L'][0][1]
    base = np.char.replace(np.char.replace(dom, '.L', ''), '.R', '')
    def put(mask, name): m[mask & (m == 0)] = MUS.index(name)
    put((base == 'uarm') & (np.hypot(np.abs(x) - shx, y - shy) < 0.075), 'delt')
    put((base == 'clav') & (np.abs(x) > shx * 0.7), 'delt')
    put(np.isin(base, ['clav', 'neck', 'chest']) & (z < ch[2] - 0.01) & (y > shy - 0.07) & (np.abs(x) < shx * 0.85) & (y < J['head'][0][1] - 0.06), 'traps')
    put((base == 'chest') & (z > ch[2] + 0.03) & (y < shy + 0.02) & (y > ch[1] - 0.02), 'chest')
    put(np.isin(base, ['chest', 'spine']) & (z < ch[2] - 0.0) & (y > hipy + 0.08), 'back')
    put(np.isin(base, ['spine', 'hips', 'chest']) & (z > sp[2] + 0.04) & (y > hipy + 0.07) & (y < ch[1] + 0.02) & (np.abs(x) < 0.12), 'abs')
    put(np.isin(base, ['hips', 'thigh']) & (z < hp[2] - 0.0) & (y > hipy - 0.13) & (y < hipy + 0.11), 'glute')
    put(base == 'uarm', 'uarm')
    put(base == 'farm', 'farm')
    put(base == 'thigh', 'thigh')
    put((base == 'shin') & (y > J['foot.L'][0][1] + 0.08), 'calf')
    return m

def write(path, gender, data):
    Pu, D, si, sw, col, J, eyes, eyes_t, mus = data
    n = len(Pu)
    hdr = {'v': n, 't': int(len(tris)), 'bones': BN, 'parent': [PARENT[b] for b in BN],
           'joints': J, 'eyes': eyes, 'eyesT': eyes_t, 'morphs': ['thin', 'heavy', 'belly'], 'muscles': MUS,
           'license': 'Mesh, targets, skeleton and weights: MakeHuman CC0 (makehumancommunity.org)'}
    # quantise positions & morph deltas to int16 (0.05 mm / 0.1 mm steps)
    QP = 1 / 15000.0; QD = 1 / 10000.0
    hdr['qp'] = QP; hdr['qd'] = QD
    hb = json.dumps(hdr).encode()
    hb += b' ' * ((4 - len(hb) % 4) % 4)
    parts = [np.round(Pu / QP).astype(np.int16).tobytes()]
    for d in D: parts.append(np.round(d / QD).astype(np.int16).tobytes())
    parts += [tris.astype(np.uint16).tobytes(), si.tobytes(), sw.tobytes(), col.tobytes(), mus.astype(np.uint8).tobytes()]
    with open(path, 'wb') as f:
        f.write(struct.pack('<I', len(hb))); f.write(hb)
        for p in parts:
            f.write(p)
            pad = (4 - len(p) % 4) % 4
            f.write(b'\0' * pad)
    return n

for g, mus, prop in (('female', 0.62, 1.0), ('male', 0.72, 1.0)):
    d = build(g, mus, prop)
    n = write('%s/%s.bin' % (OUT, g), g, d)
    J = d[5]
    print(g, 'verts', n, 'tris', len(tris), 'height %.3f' % d[0][:, 1].max(),
          'hip %.3f knee %.3f ankle %.3f sh %.3f el %.3f wr %.3f neck %.3f head %.3f' % (
              J['thigh.L'][0][1], J['shin.L'][0][1], J['foot.L'][0][1], J['uarm.L'][0][1], J['farm.L'][0][1], J['hand.L'][0][1], J['neck'][0][1], J['head'][0][1]),
          'shx %.3f hipx %.3f' % (J['uarm.L'][0][0], J['thigh.L'][0][0]))
