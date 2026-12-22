"""Partes que os tres herois compartilham: traje justo, cabeca, maos, pes, tecidos."""
import numpy as np, math
from kit import *
def cte(x): return lambda s: np.zeros_like(s) + x
def linha(*p):
    """curva por pontos (s, valor)"""
    q = np.array(p, float); return lambda s: np.interp(s, q[:, 0], q[:, 1])
def suave(*p):
    q = np.array(p, float)
    def f(s):
        s = np.asarray(s, float); i = np.clip(np.searchsorted(q[:, 0], s, side='right') - 1, 0, len(q) - 2); t = (s - q[i, 0]) / (q[i + 1, 0] - q[i, 0]); t = t * t * (3 - 2 * t); return q[i, 1] * (1 - t) + q[i + 1, 1] * t
    return f
bico = lambda s, k=1.0: np.clip(1 - np.abs(2 * s - 1), 0, 1) ** k
def sup(M, a0, a1, hB, hT, folga, abaular=0., quina=0., abaB=0., abaT=0., quinaEm=.5, extra=None):
    """superficie sobre o corpo: angulos a0..a1, alturas hB(s)..hT(s)"""
    f = lambda q: q if callable(q) else cte(q); a0, a1, hB, hT = map(f, (a0, a1, hB, hT))
    def F(s, t):
        a = mix(a0(t), a1(t), s); h = mix(hB(s), hT(s), t); d = folga + abaular * 4 * s * (1 - s) * (.3 + .7 * 4 * t * (1 - t)) + quina * np.clip(1 - np.abs(s - quinaEm) * 3.2, 0, 1) ** 1.4 + abaB * (1 - t) ** 3 + abaT * t ** 3
        if extra: d = d + extra(s, t, a, h)
        return M.p(a, h, d)
    return F
eixo = lambda cx: (lambda p: p * [1, 0, 1] - [cx, 0, 0])
de = lambda c: (lambda p: p - np.array(c))
def domo(c, r, f0, f1, tB, tT, dirx=1, aba=0., M=None):
    """gomo de elmo/ombreira: f = angulo em volta (0 = para fora +x, + = frente), tB/tT = elevacao em funcao de s (rad)"""
    g = lambda q: q if callable(q) else cte(q); f0, f1, tB, tT = map(g, (f0, f1, tB, tT)); r = np.broadcast_to(np.array(r, float), 3); c = np.array(c, float)
    def F(s, t):
        f = mix(f0(t), f1(t), s); e = mix(tB(s), tT(s), t); k = 1 + aba * (1 - t) ** 3; p = np.stack([np.cos(e) * np.cos(f) * r[0] * k * dirx, np.sin(e) * r[1], np.cos(e) * np.sin(f) * r[2] * k], -1); p = M(p) if M else p; return p + c
    return F
def traje(M, C, W, u, tronco='couro', perna='couro', braco='couro'):
    hy, ny = W['hips'][1], W['neck'][1]
    M.grade(lambda s, t: C.tronco.p(s * TAU, mix(hy - .055 * u, ny + .03 * u, t), .004), 36, 20, tronco, ['hips', 'spine', 'chest', .08], False, fechaS=True, orn=False)
    a, l = W['upArmL'], W['upLegL']; ts = lambda t: ss(.93, 1.0, t)
    M.grade(lambda s, t: C.arm.p(s * TAU, mix(W['handL'][1] - .005, a[1] + .06 * u, t), .004 - .05 * ts(t)), 16, 18, braco, ['upArmL', 'loArmL', 'handL', .045], True, fechaS=True, orn=False)
    M.grade(lambda s, t: C.leg.p(s * TAU, mix(W['footL'][1], l[1] + .01 * u, t), .004), 20, 20, perna, ['upLegL', 'loLegL', 'footL', .06], True, fechaS=True, orn=False)
def empurra(v, itens):
    """deforma o rosto: (centro, raio, deslocamento[, simetrico])"""
    v = v.copy(); o = v.copy()
    for c, r, d, *sim in itens:
        for g in ((1, -1) if (sim[0] if sim else c[0] != 0) else (1,)):
            w = np.exp(-(((o - np.array(c) * [g, 1, 1]) / r) ** 2).sum(1)); v += w[:, None] * np.array(d) * [g, 1, 1]
    return v
def cabeca(M, dir, W, u, morfo=(), pele='pele', olho='iris', barba=None, sobr='cabelo', corte=1.425, escala=1.0, labio=None, cilios=False, pinta=()):
    d = np.load(dir + '/pele.npz'); v, f = d['v'], d['f']; k = 1.1 * u / 1.0556 * escala; H = W['head']
    T = lambda p: np.stack([p[:, 0] * k, (p[:, 1] - 1.487) * k + H[1], (p[:, 2] + .006) * k * .97], 1); w = ['neck', 'head', .035]
    m = (v[:, 1] > corte) & (np.hypot(v[:, 0], v[:, 2] + .02) < np.where(v[:, 1] < 1.462, .066, .2)); f = f[m[f].all(1)]; us = np.unique(f); re = np.zeros(len(v), int); re[us] = np.arange(len(us)); q = v[us]; f = re[f]; 
    # solda a linha do meio e acerta o lado das faces (as regioes do atlas vem viradas de lados diferentes)
    q[np.abs(q[:, 0]) < .0012, 0] = 0; key = np.round(q / .0006).astype(int); _, i0, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); q = q[i0]; f = inv.ravel()[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    import bmesh; bm = bmesh.new(); vs = [bm.verts.new(x) for x in q]
    for t in f:
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update(); f = np.array([[a.index for a in t.verts] for t in bm.faces]); bm.free(); q = empurra(q, morfo); p = T(q)
    def uvcil(p, f):
        a = np.arctan2(p[:, 0], p[:, 2]); uv = []
        for t in f:
            b = a[t]; b = np.where(b - b[0] > math.pi, b - TAU, np.where(b[0] - b > math.pi, b + TAU, b)); uv += [(x * .105 * u, p[i][1]) for x, i in zip(b, t)]
        return uv
    # normal por vertice, para barba e couro cabeludo
    fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); n = np.zeros_like(p); [np.add.at(n, f[:, i], fn) for i in range(3)]; n = nrm(n)
    if (n * (p - [0, H[1] + .11 * u, 0])).sum() < 0: f = f[:, ::-1]; n = -n
    M.add(p, f, uvcil(p, f), pele, w, res=1.9, esp=False)
    if barba:
        rng = np.random.default_rng(3); x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2]
        lin = 1.538 + ss(.045, .075, x) * .035; g = ss(0, .012, lin - y) * ss(1.462, 1.478, y) * ss(.0, .012, z) * (1 - ss(.0, .010, .021 - np.hypot(x * .85, (y - 1.5262) * 1.9)) ) ; big = ss(.045, .0, x) * ss(1.525, 1.497, y)
        bg = ss(.004, .001, np.abs(y - 1.5415) - .0015) * ss(.031, .025, x) * ss(.08, .09, z); g = np.maximum(g, bg); ds = p + n * (g * (.006 + .014 * big))[:, None] * u + rng.normal(0, .0007, p.shape) * g[:, None]; sel = f[(g[f] > .25).all(1)]; us = np.unique(sel); re = np.zeros(len(p), int); re[us] = np.arange(len(us)); M.add(ds[us], re[sel], uvcil(ds[us], re[sel]), barba, w, res=1.5, esp=False)
    if labio:
        g = 1 - (q[:, 0] / .0255) ** 2 - ((q[:, 1] - 1.5262 - .001 * np.cos(q[:, 0] * 120)) / .0098) ** 2; sel = f[((g[f] > -.12) & (q[f][:, :, 2] > .082)).all(1)]; us = np.unique(sel); re = np.zeros(len(p), int); re[us] = np.arange(len(us)); ds = p + n * (.0011 * ss(-.1, .5, g))[:, None]; M.add(ds[us], re[sel], uvcil(ds[us], re[sel]), labio, w, res=1.6, esp=False)
    for mat_, fn in pinta: # pintura de rosto: fn(q) > 0 onde tem tinta
        g = fn(q); sel = f[((g[f] > 0) & (q[f][:, :, 2] > .03)).all(1)]; us = np.unique(sel); re = np.zeros(len(p), int); re[us] = np.arange(len(us)); ds = p + n * .0009; M.add(ds[us], re[sel], uvcil(ds[us], re[sel]), mat_, w, res=1.2, esp=False)
    if cilios: b = np.linspace(-.0155, .0165, 9); M.tubo(T(empurra(np.stack([.0309 + b, 1.5905 + .0072 * (1 - (b / .0165) ** 2) + .0025 * ss(.006, .0165, b), .0835 - .35 * np.abs(b) ** 1.35 * 2.2], 1), morfo)), [.0005, .0013, .0014, .0007], 'pupila', 'head', True, 5, n=12)
    s = np.load(dir + '/sobrancelha.npz'); sv = s['v']; m = sv[:, 0] > 0; sf = s['f'][m[s['f']].all(1)]; us = np.unique(sf); re = np.zeros(len(sv), int); re[us] = np.arange(len(us)); sp = T(empurra(sv[us], morfo) + [0, 0, .0002]); M.add(sp, re[sf], [(sp[i][0] * 1.5, sp[i][1]) for t in re[sf] for i in t], sobr, 'head', esp=True, res=.6)
    c = T(np.array([[.0309, 1.5902, .0693]]))[0]; r = .0128 * k; M.esfera(c, r, 'olho', 'head', True, 12, .8); M.esfera(c + [-.0005, .0004, .0068 * k], .0071 * k, olho, 'head', True, 10, .8); M.esfera(c + [-.0005, .0004, .0114 * k], .0031 * k, 'pupila', 'head', True, 8, .5)
    return T, k
def punho(M, W, u, mat, g=1.0, chapa=None, friso=None):
    """mao esquerda fechada em volta de um cabo que passa ao longo de z em y=-0.06 (o lado direito sai espelhado)"""
    H = W['handL']; w = 'handL'; T = lambda p: [(np.array(q) * [g, 1, g] + H) for q in p]
    M.esfera(H + np.array([.02, -.028, 0]) * g, np.array([.021, .045, .046]) * g, mat, w, True, 12)
    for i in range(4):
        z = (i - 1.5) * .0235; k = 1 - .1 * abs(i - 1.2); M.tubo(T([(.027, -.028, z), (.038, -.062 * k, z), (.022, -.098 * k, z), (-.012, -.102 * k, z), (-.034, -.078, z), (-.03, -.052, z)]), [.0135 * g, .0135 * g, .012 * g, .011 * g, .009 * g], mat, w, True, 7, n=9)
        if chapa:
            for a, b in (((.040, -.030), (.050, -.066)), ((.0485, -.072), (.034, -.108))):
                A, B = np.array(a), np.array(b); nn = np.array([(B - A)[1], -(B - A)[0]]); nn = nn / np.linalg.norm(nn) * (1 if nn[0] < 0 else 1); nn = nn if nn @ (A + B - np.array([0, -.12])) > 0 else -nn
                M.placa(lambda s, t, A=A, B=B, nn=nn, z=z: H + np.stack([(A[0] + (B[0] - A[0]) * t + nn[0] * .006 * np.sin(s * math.pi)) * g, A[1] + (B[1] - A[1]) * t + nn[1] * .006 * np.sin(s * math.pi), (z + (s - .5) * .0225) * g], -1), 3, 2, chapa, w, True, .004, fora=de(H + [0, -.06, 0]))
    M.tubo(T([(.004, -.012, .034), (-.02, -.03, .05), (-.036, -.056, .044), (-.034, -.082, .026)]), [.0155 * g, .0145 * g, .013 * g, .01 * g], mat, w, True, 7, n=7)
    if chapa: M.placa(lambda s, t: H + np.stack([(.026 + .022 * np.sin(math.pi * s) ** .6 + .004 * t) * g, .012 - .05 * t + .008 * (np.abs(2 * s - 1)) * t, (s - .5) * (.092 + .014 * t) * g], -1), 6, 3, chapa, w, True, .006, friso, fora=lambda p: p * 0 + [1, 0, 0])
def pe(M, W, u, mat, sola='sola', g=1.0, chapa=None, friso=None, bicudo=0.):
    F0 = W['footL']; h = F0[1]; w = 'footL'
    def forma(s, t, d=0.): # t: calcanhar 0 -> ponta 1; s: volta de lado a lado por cima
        z = mix(-.085, .185 + bicudo, t) * u * g; larg = np.interp(t, [0, .12, .35, .65, .85, 1], [.03, .042, .04, .053, .044, .012 + .01 * (bicudo == 0)]) * u * g + d; alt = np.interp(t, [0, .1, .3, .5, .7, .9, 1], [.05, .085, .098, .07, .048, .033, .018]) * u * g + d; a = (s - .5) * math.pi; x = np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .75 * larg + .012 * np.sin(t * math.pi) * u * (-.4); y = np.abs(np.cos(a)) ** .8 * alt; return F0 + np.stack([x, y - h + .012, z + d * (t - .5)], -1)
    M.grade(forma, 12, 14, mat, w, True, orn=False)
    M.placa(lambda s, t: (lambda L, R: L + (R - L) * s[:, None])(forma(s * 0, t, .004), forma(s * 0 + 1, t, .004)) * [1, 0, 1] + [0, .016, 0], 3, 12, sola, w, True, .016, fora=lambda p: p * 0 + [0, 1, 0], res=.4)
    if chapa:
        for i, (a, b2) in enumerate(((.24, .5), (.42, .68), (.6, .86), (.78, 1.0))): M.placa(lambda s, t, a=a, b2=b2, i=i: forma(mix(.1, .9, s), a + (b2 - a) * t + .05 * bico(s) * (t > .5) * (b2 < 1), .014 - i * .002 + .004 * bico(s, 2)), 8, 3, chapa, w, True, .006, friso if i in (0, 1, 2) else None, fora=de(F0 + [0, -.1, .06]), bordas='234')
def pano(M, F, ns, nt, mat, w, esp=False, gros=.008, res=.8, ornrep=(1, 1), friso=None, tras=False): M.placa(F, ns, nt, mat, w, esp, gros, friso, fora=lambda p: p * 0 + ([0, 0, -1] if tras else [0, 0, 1]), verso=True, res=res, ornrep=ornrep)
def dobras(s, t, n=4, amp=.02, fase=0.): return amp * (np.sin(s * TAU * n + fase + 1.3 * np.sin(t * 2.6 + s * 5)) + .45 * np.sin(s * TAU * n * 1.9 + 2.1 + fase + t * 2)) * (1 - t) ** .6
def segue_pernas(ix, W, u, forca=.5):
    def w(v):
        h = W['hips'][1]; k = ss(.0, .38 * u, h - v[:, 1]) * forca; e = ss(-.05, .05, v[:, 0]); I = np.tile([ix['hips'], ix['upLegL'], ix['upLegR'], 0], (len(v), 1)); return I, np.stack([1 - k, k * e, k * (1 - e), k * 0], 1)
    return w
def nu(M, C, W, u, mat='pele', forma=None, corta=None, res=1.5):
    """pele de verdade (peito, bracos e pernas a mostra), so o lado esquerdo: o direito sai espelhado. forma(v0, v, n) -> deslocamento; corta(v0, v, br) -> True onde some. O quadril inteiro fica de fora: sempre junto com sunga()"""
    import bmesh; ix = M.ix; v0 = C.v0.copy(); v = C.v.copy(); f = C.f[(v0[C.f][:, :, 0] > -3e-4).all(1)]; us = np.unique(f); re = np.zeros(len(v), int); re[us] = np.arange(len(us)); f = re[f]; v0, v, br = v0[us], v[us], C.braco[us]
    m = np.abs(v0[:, 0]) < 1.2e-3; v0[m, 0] = 0; v[m, 0] = 0; _, i0, inv = np.unique(np.round(v0 / .0006).astype(int), axis=0, return_index=True, return_inverse=True); v0, v, br = v0[i0], v[i0], br[i0]; f = inv.ravel()[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    y0 = v0[:, 1]; fora = (br & (v[:, 1] < W['handL'][1] - .012 * u)) | (~br & (y0 < .115)) | (y0 > 1.476) | (~br & (y0 > .735) & (y0 < .955)) # o quadril nunca e pele: sunga() cobre
    if corta: fora |= corta(v0, v, br)
    f = f[~fora[f].any(1)]
    for lim in (.014, .010): v0, v, br, f = refina(v0, v, br, f, lim)
    y0 = v0[:, 1]
    bm = bmesh.new(); vs = [bm.verts.new(x) for x in v]
    for t in f:
        try: bm.faces.new([vs[i] for i in t])
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.verts.index_update(); f = np.array([[a.index for a in t.verts] for t in bm.faces]); bm.free()
    def normal(p): fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); n = np.zeros_like(p); [np.add.at(n, f[:, i], fn) for i in range(3)]; n[p[:, 0] == 0, 0] = 0; return nrm(n)
    n = normal(v); peito = (y0 > 1.25) & (y0 < 1.35) & (v0[:, 2] > .05) & (v0[:, 0] < .08)
    if n[peito][:, 2].mean() < 0: f = f[:, ::-1]; n = -n
    # vizinhanca para suavizar pesos
    A = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A = np.concatenate([A, A[:, ::-1]]); g = np.bincount(A[:, 0], minlength=len(v)).astype(float) + 1e-9
    def suaviza(x, k):
        for _ in range(k): s = np.bincount(A[:, 0], weights=x[A[:, 1]], minlength=len(v)); x = .4 * x + .6 * s / g
        return x
    if forma is not None: d = suaviza(forma(v0, v, n, br), 2); v = v + n * d[:, None]; v[v0[:, 0] == 0, 0] = 0
    perna = ~br & (y0 < .90); pa, pp = suaviza(br.astype(float), 16), suaviza(perna.astype(float), 14)
    it, wt = M.peso(['hips', 'spine', 'chest', .09])(v); ia, wa = M.peso(['upArmL', 'loArmL', 'handL', .045])(v); il, wl = M.peso(['upLegL', 'loLegL', 'footL', .06])(v); P = np.zeros((len(v), len(ix))); lin = np.arange(len(v)); ombro = 4 * pa * (1 - pa) * .55 * (y0 > 1.25)
    for i, w, q in ((it, wt, (1 - pa - pp).clip(0)), (ia, wa, pa), (il, wl, pp)):
        for c in range(4): np.add.at(P, (lin, i[:, c]), w[:, c] * q)
    P *= (1 - ombro)[:, None]; P[:, ix['shoL']] += ombro; I = np.argsort(-P, 1)[:, :4]; Q = np.take_along_axis(P, I, 1); Q /= Q.sum(1, keepdims=True)
    ang = lambda cx, cz: np.arctan2(v[:, 0] - cx, v[:, 2] - cz); classe = np.where(br[f].sum(1) >= 2, 1, np.where(perna[f].sum(1) >= 2, 2, 0))
    for c, (cx, cz, r) in enumerate(((0, 0, .15), (W['upArmL'][0], 0, .052), (W['upLegL'][0], 0, .075))):
        s = f[classe == c]
        if not len(s): continue
        k = np.unique(s); rr = np.zeros(len(v), int); rr[k] = np.arange(len(k)); a = ang(cx, cz) - (math.pi / 2 if c else 0); a = np.angle(np.exp(1j * a)); uv = []
        for t in s: b = a[t]; b = np.where(b - b[0] > math.pi, b - TAU, np.where(b[0] - b > math.pi, b + TAU, b)); uv += [(x * r * u, v[i][1]) for x, i in zip(b, t)]
        M.add(v[k], rr[s], uv, mat, (lambda I_, Q_: lambda _: (I_, Q_))(I[k], Q[k]), res=res, esp=True)
    return v0, v, n
def refina(v0, v, br, f, lim):
    """divide as arestas compridas do tronco, sem deixar furos"""
    E = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); E, inv = np.unique(E, axis=0, return_inverse=True); inv = inv.ravel().reshape(3, -1).T; m = v0[E].mean(1); c = (np.linalg.norm(v0[E[:, 0]] - v0[E[:, 1]], axis=1) > lim) & ~br[E].any(1) & (m[:, 1] > .95) & (m[:, 1] < 1.40); k = np.full(len(E), -1); k[c] = len(v0) + np.arange(c.sum()); a, b = E[c].T
    v0, v, br = np.concatenate([v0, (v0[a] + v0[b]) / 2]), np.concatenate([v, (v[a] + v[b]) / 2]), np.concatenate([br, np.zeros(c.sum(), bool)]); o = []
    for t, e in zip(f, k[inv]):
        n = (e >= 0).sum()
        if n == 0: o.append(t); continue
        if n == 3: o += [(t[0], e[0], e[2]), (e[0], t[1], e[1]), (e[2], e[1], t[2]), (e[0], e[1], e[2])]; continue
        i = int(np.argmax(e >= 0)) if n == 1 else int(np.argmax(e < 0)); t, e = np.roll(t, -i), np.roll(e, -i)
        o += [(t[0], e[0], t[2]), (e[0], t[1], t[2])] if n == 1 else [(t[0], t[1], e[1]), (t[0], e[1], e[2]), (e[2], e[1], t[2])]
    return v0, v, br, np.array(o)
def musculos(v0, v, n, br, k=2.1):
    """realca peitoral, abdome, serratil e deltoide (deslocamento ao longo da normal, em metros)"""
    x, y, z = v0[:, 0], v0[:, 1], v0[:, 2]; fr = ss(.0, .05, n[:, 2]) * ~br; G = lambda a, s: np.exp(-(a / s) ** 2); yp = 1.235 + .55 * x ** 1.5 # borda de baixo do peito
    d = .0085 * ss(0, .03, y - yp) * ss(1.40, 1.33, y) * ss(.004, .03, x) * ss(.165, .12, x) * fr - .005 * G(y - yp + .006, .010) * ss(.01, .03, x) * ss(.15, .12, x) * fr # peitoral e sombra
    d += -.0045 * G(x, .007) * ss(.98, 1.05, y) * ss(1.38, 1.33, y) * fr # linha do meio
    ab = ss(.004, .014, x) * ss(.062, .050, x) * fr
    for yc, h in ((1.195, .021), (1.145, .023), (1.093, .024), (1.03, .036)): d += .0045 * G(y - yc, h) ** 2 * ab
    for yc in (1.170, 1.119, 1.066): d += -.0045 * G(y - yc, .0075) * ab
    d += -.0045 * G(x - .068, .010) * ss(.97, 1.02, y) * ss(1.22, 1.17, y) * fr # lateral do reto
    for i in range(4): yc = 1.215 - i * .034 + (x - .11) * .9; d += .0035 * G(y - yc, .011) * ss(.085, .10, x) * ss(.155, .135, x) * ss(-.3, .2, n[:, 2]) * ~br # serratil
    d += -.004 * G(y - (.965 + (x - .02) * .75), .010) * ss(.03, .05, x) * ss(.14, .12, x) * fr # linha da virilha
    tr = ss(0, -.05, n[:, 2]) * ~br; d += -.006 * G(x, .010) * ss(.95, 1.0, y) * ss(1.42, 1.38, y) * tr + .004 * G(x - .035, .022) * ss(.95, 1.0, y) * ss(1.25, 1.15, y) * tr # costas
    d += .004 * G(x - .085, .035) * G(y - 1.30, .05) * tr
    return d * k
def sunga(M, C, W, u, mat, y1=None, coxa=.20):
    """roupa de baixo: cobre o quadril e o alto das coxas (sempre presente)"""
    hy = W['hips'][1]; M.grade(lambda s, t: C.tronco.p(s * TAU, mix(hy - .055 * u, y1 or hy + .05 * u, t), .009), 36, 6, mat, ['hips', 'spine', 'chest', .08], False, fechaS=True, orn=False)
    M.grade(lambda s, t: C.leg.p(s * TAU, mix(W['upLegL'][1] - coxa * u, W['upLegL'][1] + .02 * u, t), .010), 20, 8, mat, ['upLegL', 'loLegL', 'footL', .06], True, fechaS=True, orn=False)
    M.esfera([0, hy - .075 * u, -.012 * u], np.array([.115, .075, .098]) * u, mat, 'hips', False, 20)

# ------------------------------------------------------------------ pelo, penas e contas (herois de peito nu)
def tufo(M, p, d, n, L, r, mat, w, esp=False, seg=4, cai=.5):
    """mecha de pelo: cone achatado que sai de p na direcao d, colado em n (normal) e caindo"""
    p, d, n = (np.array(x, float) for x in (p, d, n)); d = d / np.linalg.norm(d); M.tubo([p - n * r * .5, p + d * L * .45 + n * r * .9, p + d * L + n * r * .1 + np.array([0, -cai * L * .35, 0])], [r * .8, r * .8, r * .04], mat, w, esp, seg, .45, n=4, pontas=False)
def franja(M, pts, L, mat, w, esp=False, n=26, larg=.012, dirz=None, rng=None, abre=.12):
    """franja de couro: tiras penduradas ao longo de uma curva"""
    rng = rng or np.random.default_rng(1); c = spline(np.array(pts, float), n); t = nrm(np.gradient(c, axis=0))
    for i in range(n):
        l = L * (.75 + .4 * rng.random()); o = np.array(dirz(c[i]) if dirz else (0, 0, 1.), float); o /= max(np.linalg.norm(o), 1e-6); a, b = c[i], c[i] + [0, -l, 0] + o * l * abre + t[i] * rng.normal(0, .12) * l
        M.placa(lambda s, q, a=a, b=b, T=t[i], i=i: a + (b - a) * (1 - q)[:, None] + T * ((s - .5) * larg * (.55 + .45 * q))[:, None] + o * (np.sin((1 - q) * 3 + i) * .004)[:, None], 1, 3, mat, w, esp, .003, None, lambda p, o=o: p * 0 + o)
def pena(M, X, L, larg, mats, w, esp=False, curva=.12, falha=0, seg=9):
    """pena ao longo de +y local, face em +z; mats = (base, meio, ponta, talo) e X leva para o lugar"""
    rg = np.random.default_rng(falha + 1); cor = (0, .5, .76, 1)
    larguras = lambda t: larg * np.interp(t, [0, .08, .3, .7, .88, 1], [.12, .5, .88, 1, .75, .04]) * (1 + .05 * np.sin(t * 40 + falha))
    for k in range(3):
        a, b = cor[k], cor[k + 1]
        if mats[k] is None: continue
        M.placa(lambda s, t, a=a, b=b: X((lambda q: np.stack([(s - .5) * larguras(q), q * L - np.abs(s - .5) * larg * .55 * (q > .02), curva * L * q ** 2 - .10 * larg * (np.abs(2 * s - 1)) ** 1.5], -1))(a + (b - a) * t)), 4, max(2, int(seg * (b - a))), mats[k], w, esp, .003, None, lambda p: X(np.array([[0, 0, 1.]])) * 0 + (X(np.array([[0, 0, 1.]])) - X(np.array([[0, 0, 0.]]))), verso=True, res=1.0)
    q = np.linspace(-.06, .93, 6); M.tubo(X(np.stack([q * 0, q * L, curva * L * q ** 2 * np.sign(q).clip(0) + .003], -1)), [larg * .055, larg * .05, larg * .02], mats[3], w, esp, 4, n=7)
def contas(M, pts, r, mats, w, esp=False, seg=6, passo=2.0, larg=1.0):
    """fio de contas: mats em sequencia"""
    c = spline(np.array(pts, float), 160); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); n = max(2, int(L[-1] / (r * passo)))
    for i in range(n):
        s = (i + .5) / n * L[-1]; p = np.array([np.interp(s, L, c[:, j]) for j in range(3)]); M.esfera(p, (r * larg, r * .92, r), mats[i % len(mats)], w, esp, seg, .6)
def olhar(d, cima=(0, 1, 0)):
    """matriz com +y = d e +z o mais perto de `cima` possivel"""
    y = np.array(d, float); y /= np.linalg.norm(y); z = np.array(cima, float); z = z - y * (z @ y); z /= np.linalg.norm(z); return np.stack([np.cross(y, z), y, z], 1)
def saia_(tr, hy, a0, a1, L, flare, n, amp, topo=.03, d=.026, back=.0):
    """aba de saia em volta do quadril: L(s) = comprimento abaixo do quadril"""
    return lambda s, t: (lambda a: np.stack([np.sin(a), a * 0, np.cos(a) * .95], -1) * (tr.r(a, np.interp(1 - t, [0, .1, 1], [hy + topo, hy, hy])) + d + flare * (1 - t) ** 1.1 * (1 + back * np.clip(-np.cos(a), 0, 1)) + amp * np.sin(s * TAU * n + 1.4 * np.sin(t * 2)) * (1 - t) ** .7)[:, None] + np.stack([a * 0, hy + topo - (1 - t) * (L(s) + topo), a * 0], -1))(mix(a0, a1, s))
esq = lambda F: (lambda *a: F(*a) * [-1, 1, 1])
