"""Ossos e pele reais (atlas Z-Anatomy, CC BY-SA) encaixados no esqueleto HUMAN() do jogo."""
import os, bmesh, numpy as np
from kit import nrm, ss
AQ = os.path.dirname(os.path.abspath(__file__)); _c = {}
def dados(n):
    if n not in _c: _c[n] = dict(np.load(AQ + ('/base/ossos.npz' if n == 'ossos' else '/../herois/base/pele.npz')))
    return _c[n]
def limpa(v, f, fecha=True, solda=.0006):
    v = v.copy(); v[np.abs(v[:, 0]) < .0012, 0] = 0; _, i0, inv = np.unique(np.round(v / solda).astype(int), axis=0, return_index=True, return_inverse=True); v = v[i0]; f = inv.ravel()[f]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; bm = bmesh.new(); q = [bm.verts.new(x) for x in v]
    for t in f:
        try: bm.faces.new([q[i] for i in t])
        except ValueError: pass
    if fecha: bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.triangulate(bm, faces=[x for x in bm.faces if len(x.verts) > 4])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.delete(bm, geom=[x for x in bm.verts if not x.link_faces], context='VERTS'); bm.verts.index_update(); v = np.array([x.co[:] for x in bm.verts]); f = [[a.index for a in t.verts] for t in bm.faces]; bm.free(); return v, f
def recorta(v, f, m): f = f[m[f].all(1)]; us = np.unique(f); re = np.zeros(len(v), int); re[us] = np.arange(len(us)); return v[us], re[f]
def leva(p, J0, J1, K0, K1, r): # segmento J0-J1 -> K0-K1, r = escala radial
    a = J1 - J0; L = np.linalg.norm(a); a = a / L; t = (p - J0) @ a; Q = p - J0 - t[:, None] * a; b = K1 - K0; M = np.linalg.norm(b); b = b / M; c = np.cross(a, b); Q = Q + np.cross(c, Q) + np.cross(c, np.cross(c, Q)) / (1 + a @ b); return K0 + (t * M / L)[:, None] * b + Q * r
A = lambda *a: np.array(a, float); oS, oC, oP, oQ, oJ, oT = A(.196, 1.375, -.035), A(.228, 1.095, -.04), A(.265, .86, .02), A(.09, .85, -.018), A(.084, .46, -.028), A(.086, .08, -.045)
def Tcab(X, W, esc=1.): k = 1.042 * X.uh * esc; H = W['head']; return lambda p: np.stack([p[:, 0] * k, (p[:, 1] - 1.487) * k + H[1], (p[:, 2] + .006) * k + H[2]], 1)
def poe(X, v, f, mat, w, esp=False): X.add(v, f, np.zeros((sum(map(len, f)), 2)), mat, w, None, esp)
def esqueleto(X, W, uh, cor='#d9caa4', grupos='cranio mandibula pescoco torax lombar pelve umero antebraco mao femur tibia pe', cab=1., larg=1., vox=.0045, peso=1., cl='osso', glow=0., boca=.16):
    X.uh = uh; D = dados('ossos'); T = Tcab(X, W, cab); ex = W['upArmL'][0] / .196; u = uh
    for g in grupos.split():
        v, f = D[g + '_v'], D[g + '_f']; op = dict(grupo='ossos', vox=vox * uh, forca=.3, peso=peso, glow=glow)
        if g == 'mao': v, f = recorta(v, f, v[:, 0] > .15)
        if g in ('cranio', 'mandibula'):
            op.update(grupo='cranio', vox=vox * .72 * uh, peso=peso * 1.8)
            if g == 'mandibula': d = v - A(0, 1.56, .012); c, s = np.cos(boca), np.sin(boca); v = np.stack([v[:, 0], 1.56 + d[:, 1] * c - d[:, 2] * s, .012 + d[:, 1] * s + d[:, 2] * c], 1)
            p, w = T(v), ('jaw' if g == 'mandibula' and 'jaw' in X.ix else 'head')
        elif g in ('pescoco', 'torax', 'lombar', 'pelve'): y = np.interp(v[:, 1], [.80, .89, 1.12, 1.375, 1.44, 1.52], [W['upLegL'][1] - .06 * u, W['upLegL'][1] + .02 * u, W['spine'][1] + .06 * u, W['upArmL'][1] - .01 * u, W['neck'][1] + .01 * u, W['head'][1] + .03 * u]); p = np.stack([v[:, 0] * u * np.interp(v[:, 1], [.95, 1.1, 1.35, 1.44], [1.05, 1.1 * larg, ex / u, 1.05]), y, (v[:, 2] + .012 + .03 * ss(1.3, 1.44, v[:, 1])) * u * (.5 + .5 * larg * max(1, ex / u))], 1); w = dict(pescoco=['chest', 'neck', 'head', .03 * u], torax='chest', lombar=['hips', 'spine', 'chest', .05 * u], pelve='hips')[g]
        else: a, b, c, d, bo = dict(umero=(oS, oC, 'upArmL', 'loArmL', 'upArmL'), antebraco=(oC, oP, 'loArmL', 'handL', 'loArmL'), mao=(oC, oP, 'loArmL', 'handL', 'handL'), femur=(oQ, oJ, 'upLegL', 'loLegL', 'upLegL'), tibia=(oJ, oT, 'loLegL', 'footL', 'loLegL'), pe=(oJ, oT, 'loLegL', 'footL', 'footL'))[g]; p = leva(v, a, b, W[c], W[d], u * 1.12 * (1 + (larg - 1) * .6)); w = bo
        poe(X, p, f.tolist(), (cl, cor, op), w, g in ('umero', 'antebraco', 'mao', 'femur', 'tibia', 'pe'))
def cabeca(X, W, uh, cor, cl='pele', glow=0., esc=1., morfo=None, vox=.0042, peso=2.2):
    X.uh = uh; D = dados('pele'); v, f = D['v'], D['f']
    if 'neck' in X.ix: h = W['head']; X.tubo([[0, W['chest'][1] + .13 * uh, -.012 * uh], [0, W['neck'][1], -.012 * uh], [0, h[1] + .02 * uh, -.004 * uh]], np.array([.085, .060, .055]) * uh, (cl, cor, dict(grupo='cabeca', vox=vox * uh, forca=.35, peso=peso, glow=glow)), ['chest', 'neck', 'head', .04 * uh], seg=16)
    m = (v[:, 1] > 1.41) & (np.hypot(v[:, 0], v[:, 2] + .02) < np.where(v[:, 1] < 1.462, .066, .2)); v, f = recorta(v, f, m); v, f = limpa(v, f); v = morfo(v) if morfo else v; poe(X, Tcab(X, W, esc)(v), f, (cl, cor, dict(grupo='cabeca', vox=vox * uh, forca=.35, peso=peso, glow=glow)), ['neck', 'head', .035 * uh] if 'neck' in X.ix else 'head')
def maos(X, W, uh, cor, cl='pele', glow=0., esc=1.12, corte=.90, vox=.0045, peso=1.5, r=1.):
    D = dados('pele'); v, f = D['v'], D['f']; v, f = recorta(v, f, (v[:, 1] < corte) & (v[:, 0] > .172 + (1.15 - v[:, 1]) * .11) & (v[:, 1] > .55)); v, f = limpa(v, f); poe(X, leva(v, oC, oP, W['loArmL'], W['handL'], uh * esc), f, (cl, cor, dict(grupo='maos', vox=vox * uh, forca=.35, peso=peso, glow=glow)), ['loArmL', 'handL', .03 * uh], True)
def olhos(X, W, uh, cor, r=.0125, z=.069, esc=1., glow=1.6, x=.0325, y=1.603):
    X.uh = uh; T = Tcab(X, W, esc)
    for s in (1, -1): X.esfera(T(A(s * x, y, z)[None])[0], r * uh * esc * np.array([1.15, .85, .8]), ('brilho', cor, dict(glow=glow)), 'head', seg=12)

# ---------------------------------------------------------------- armadura moldada sobre o corpo: raios contra as pecas organicas
from mathutils.bvhtree import BVHTree
from mathutils import Vector
def alvo(pecas, filtro=lambda k: True):
    V, F, o = [], [], 0
    for k in pecas:
        if filtro(k): V += k.v.tolist(); F += [[a + o for a in q] for q in k.f]; o += len(k.v)
    return BVHTree.FromPolygons(V, F)
def lamina(X, bvh, c0, c1, cima, a0, a1, folga, mat, w, friso=None, ns=18, nt=6, R=1.6, abre=.0, gros=.03, onda=0., bico=0.):
    """placa em volta do eixo c0->c1; angulo 0 = direcao `cima`; abre = quanto a borda final se afasta; onda/bico recortam a borda final"""
    c0, c1 = A(*c0), A(*c1); z = nrm(c1 - c0); y = A(*cima); y = nrm(y - z * (y @ z)); x = np.cross(y, z)
    def F(s, t):
        s, t = np.broadcast_arrays(np.asarray(s, float), np.asarray(t, float)); q = 2 * s - 1; te = t * (1 + onda * np.cos(q * np.pi * 3) + bico * (1 - np.abs(q)) - bico * .5); a = a0 + (a1 - a0) * s; c = c0 + (c1 - c0) * te[:, None]; d = np.sin(a)[:, None] * x + np.cos(a)[:, None] * y; r = np.zeros(len(a))
        for i in range(len(a)): h = bvh.ray_cast(Vector(c[i] + d[i] * R), Vector(-d[i]), R); r[i] = R - h[3] if h[0] is not None else np.nan
        r = np.where(np.isnan(r), np.nanmedian(r) if not np.isnan(r).all() else .3, r); return c + d * (r + folga + abre * t ** 2)[:, None]
    G = F(*[g.ravel() for g in np.meshgrid(np.linspace(0, 1, ns + 1), np.linspace(0, 1, nt + 1), indexing='ij')]).reshape(ns + 1, nt + 1, 3)
    for _ in range(3): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
    def S(s, t): u = np.clip(np.asarray(s, float), 0, 1) * ns; v = np.clip(np.asarray(t, float), 0, 1) * nt; i = np.minimum(u.astype(int), ns - 1); j = np.minimum(v.astype(int), nt - 1); fu = (u - i)[:, None]; fv = (v - j)[:, None]; return (G[i, j] * (1 - fu) + G[i + 1, j] * fu) * (1 - fv) + (G[i, j + 1] * (1 - fu) + G[i + 1, j + 1] * fu) * fv
    def fora(p): t = np.clip(((p - c0) @ z) / np.linalg.norm(c1 - c0), 0, 1); return p - (c0 + (c1 - c0) * t[:, None])
    X.placa(S, ns, nt, mat, w, False, gros, friso, fora, verso=True); return S
def espinho(X, p, d, L, r, mat, w, curva=0., seg=7, esp=False): p, d = A(*p), nrm(A(*d)); g = A(0, 0, -1) * curva * L; X.tubo([p - d * r * .5, p + d * L * .5 + g * .25, p + d * L + g], [r, r * .62, r * .05], mat, w, esp, seg=seg, n=6)
