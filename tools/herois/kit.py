"""Ferramentas de modelagem dos herois (Blender, sem janela). Coordenadas do JOGO: x = esquerda do personagem, y = cima, z = frente.
Cada peca guarda malha, UV em metros, pesos de osso e material; no fim tudo vira uma malha so, com texturas gravadas (cor+brilho, relevo, asperezas)."""
import bpy, bmesh, os, math, numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
AQUI = os.path.dirname(os.path.abspath(__file__)); TAU = 2 * math.pi
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * t
def nrm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def hexc(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4))

# ------------------------------------------------------------------ esqueleto: identico a HUMAN() em src/actors/rig.ts
def esqueleto(h, corp, sexo, extra=()):
    u = h / 1.8; f = sexo == 'f'; sh = (0.18 if f else 0.215) * u * (0.55 + 0.45 * corp); hp = (0.095 if f else 0.11) * u
    B = [('hips', None, (0, .95 * u, 0)), ('spine', 'hips', (0, .12 * u, 0)), ('chest', 'spine', (0, .18 * u, 0)), ('neck', 'chest', (0, .24 * u, 0)), ('head', 'neck', (0, .09 * u, 0)), ('cape', 'chest', (0, .18 * u, -.14 * u)), ('cape2', 'cape', (0, -.5 * u, 0))]
    for s, q in (('L', 1), ('R', -1)): B += [('sho' + s, 'chest', (q * .06 * u, .18 * u, 0)), ('upArm' + s, 'sho' + s, (q * (sh - .06 * u), 0, 0)), ('loArm' + s, 'upArm' + s, (0, -.29 * u, 0)), ('hand' + s, 'loArm' + s, (0, -.26 * u, 0)), ('upLeg' + s, 'hips', (q * hp, -.03 * u, 0)), ('loLeg' + s, 'upLeg' + s, (0, -.44 * u, 0)), ('foot' + s, 'loLeg' + s, (0, -.42 * u, 0))]
    B += list(extra); W, ix = {}, {}
    for i, (n, p, o) in enumerate(B): W[n] = np.array(o, float) + (W[p] if p else 0); ix[n] = i
    return W, ix, u

# ------------------------------------------------------------------ corpo do atlas -> proporcoes do heroi
class Corpo:
    def __init__(s, dir, W, u, sexo='m', forca=1.0, peito=0.0, cintura=1.0, quadril=1.0):
        d = np.load(dir + '/pele.npz'); v, f = d['v'], d['f']; keep = (v[:, 0] > -0.36); f = f[keep[f].all(1)]
        s.v0, s.f, s.W, s.u = v, f, W, u; ax = np.abs(v[:, 0]); q = np.sign(v[:, 0]); q[q == 0] = 1; y = v[:, 1]
        # --- braco x tronco
        lim = np.where(y < 1.15, .165 + (1.15 - y) * .1, .165 + (y - 1.15) * .02); wa = ss(-.012, .02, ax - lim) * ss(.6, .7, y); braco = wa > .5
        def seg(p, J0, J1, K0, K1, r): # leva o segmento J0-J1 para K0-K1, r = escala radial
            a = J1 - J0; L = np.linalg.norm(a); a = a / L; t = (p - J0) @ a; R = p - J0 - t[:, None] * a; b = K1 - K0; M = np.linalg.norm(b); b = b / M; c = np.cross(a, b); k = a @ b
            R = R + np.cross(c, R) + np.cross(c, np.cross(c, R)) / (1 + k); return K0 + (t * M / L)[:, None] * b + R * r
        P = np.stack([ax, y, v[:, 2]], 1); A = lambda *a: np.array(a, float); L = lambda n: np.abs(W[n]) * [1, 1, 1]
        oS, oC, oP = A(.178, 1.365, -.045), A(.228, 1.095, -.04), A(.265, .86, .02); up = seg(P, oS, oC, L('upArmL'), L('loArmL'), u * 1.02 * forca); lo = seg(P, oC, oP, L('loArmL'), L('handL'), u * 1.02 * (forca * .5 + .5)); k = ss(.03, -.03, y - 1.095)[:, None]; arm = up * (1 - k) + lo * k
        oQ, oJ, oT = A(.09, .89, -.018), A(.084, .46, -.028), A(.086, .08, -.055); c1 = seg(P, oQ, oJ, L('upLegL'), L('loLegL'), u * 1.02 * (forca * .5 + .5)); c2 = seg(P, oJ, oT, L('loLegL'), L('footL'), u * 1.02); k = ss(.04, -.04, y - .46)[:, None]; leg = c1 * (1 - k) + c2 * k
        yy = np.interp(y, [.80, .89, 1.12, 1.365, 1.44, 1.487], [W['upLegL'][1] - .095 * u, W['upLegL'][1], W['spine'][1] + .06 * u, W['upArmL'][1], W['neck'][1] + .02 * u, W['head'][1]]); lx = np.interp(y, [.9, 1.05, 1.3, 1.4, 1.46], [quadril, cintura, 1.0, 1.0, 1.0]); esp = W['upArmL'][0] / .178
        sx = np.interp(y, [.9, 1.05, 1.25, 1.42, 1.47], [u * 1.03, u * 1.02, esp, esp, u * 1.05]) * lx; tor = np.stack([ax * sx, yy, (v[:, 2] + .012 + .03 * ss(1.3, 1.44, y)) * u * 1.04 * (lx * .5 + .5) * (1 + (forca - 1) * ss(1.0, 1.25, y))], 1)
        kp = ss(.90, .80, y)[:, None]; T = tor * (1 - kp) + leg * kp; T = T * (1 - wa[:, None]) + arm * wa[:, None]; T[:, 0] *= q; s.v = T; s.braco = braco; s.y0 = y
        bv = lambda m: BVHTree.FromPolygons([tuple(x) for x in T], [tuple(t) for t in f[m[f].all(1)]])
        s.tronco = s._mapa(bv(~braco & (y > .84) & (y < 1.5)), 0, W['hips'][1] - .06 * u, W['neck'][1] + .05 * u, .5)
        s.arm = s._mapa(bv(wa > .02), W['upArmL'][0], W['handL'][1] - .02 * u, W['upArmL'][1] + .09 * u, .17)
        s.leg = s._mapa(bv((y < .95) & (v[:, 0] > -.0)), W['upLegL'][0], W['footL'][1] - .02 * u, W['upLegL'][1] + .02 * u, .15)
        if peito: # busto suave
            M = s.tronco; a = M.A[:, None]; h = M.H[None]; yb = W['upArmL'][1] - .13 * u
            for g in (-1, 1): M.R += peito * np.exp(-((np.angle(np.exp(1j * (a - g * .48)))) / .36) ** 2 - ((h - yb) / (.058 * u)) ** 2)
    def _mapa(s, bvh, cx, y0, y1, R):
        nA, nH = 72, 90; M = Mapa(); M.A = np.arange(nA) / nA * TAU; M.H = np.linspace(y0, y1, nH); M.R = np.full((nA, nH), np.nan); M.cx = cx
        for i, a in enumerate(M.A):
            d = Vector((math.sin(a), 0, math.cos(a)))
            for j, h in enumerate(M.H):
                hit = bvh.ray_cast(Vector((cx, h, 0)) + d * R, -d, R)
                if hit[0] is not None: M.R[i, j] = R - hit[3]
        for _ in range(60): # tapa buracos com os vizinhos
            b = np.isnan(M.R)
            if not b.any(): break
            n = [np.roll(M.R, 1, 0), np.roll(M.R, -1, 0), np.concatenate([M.R[:, 1:], M.R[:, -1:]], 1), np.concatenate([M.R[:, :1], M.R[:, :-1]], 1)]
            with np.errstate(all='ignore'):
                import warnings; warnings.simplefilter('ignore'); m = np.nanmean(n, 0)
            M.R[b] = m[b]
        M.R = np.nan_to_num(M.R, nan=.08)
        for _ in range(3): M.R = (np.roll(M.R, 1, 0) + 2 * M.R + np.roll(M.R, -1, 0)) / 4; P = np.pad(M.R, ((0, 0), (1, 1)), 'edge'); M.R = (P[:, :-2] + 2 * P[:, 1:-1] + P[:, 2:]) / 4
        return M
class Mapa:
    """raio do corpo em volta de um eixo vertical: angulo 0 = frente, positivo para a esquerda (+x)"""
    def r(s, a, h):
        a = np.asarray(a, float); h = np.asarray(h, float); a, h = np.broadcast_arrays(a, h); n = len(s.A); x = (a / TAU * n) % n; i = np.floor(x).astype(int) % n; fx = x - np.floor(x); y = np.clip((h - s.H[0]) / (s.H[-1] - s.H[0]) * (len(s.H) - 1), 0, len(s.H) - 1.001); j = y.astype(int); fy = y - j; k = (i + 1) % n
        return (s.R[i, j] * (1 - fx) + s.R[k, j] * fx) * (1 - fy) + (s.R[i, j + 1] * (1 - fx) + s.R[k, j + 1] * fx) * fy
    def p(s, a, h, d=0): r = s.r(a, h) + d; a, h, r = np.broadcast_arrays(np.asarray(a, float), np.asarray(h, float), r); return np.stack([s.cx + np.sin(a) * r, h, np.cos(a) * r], -1)

# ------------------------------------------------------------------ pecas
class Modelo:
    def __init__(s, W, ix): s.W, s.ix, s.P, s.uvesc = W, ix, [], 1.0
    def peso(s, w):
        """'osso' | ['a','b','c', raio] cadeia suave | funcao(v)->(idx,peso)"""
        if callable(w): return w
        if isinstance(w, str): i = s.ix[w]; return lambda v: (np.tile([i, i, 0, 0], (len(v), 1)), np.tile([1., 0, 0, 0], (len(v), 1)))
        nomes, raio = (w[:-1], w[-1]) if not isinstance(w[-1], str) else (w, .08); ids = [s.ix[n] for n in nomes]; J = [s.W[n] for n in nomes]
        def f(v):
            a = np.zeros(len(v), int); t = np.zeros(len(v))
            for i in range(1, len(ids)):
                d = nrm(J[i] - J[i - 1]); q = ss(0, 1, .5 + ((v - J[i]) @ d) / (2 * raio)); m = q > 0; a[m] = i - 1; t[m] = q[m]
            I = np.array(ids); return np.stack([I[a], I[np.minimum(a + 1, len(ids) - 1)], a * 0, a * 0], 1), np.stack([1 - t, t, t * 0, t * 0], 1)
        return f
    def add(s, v, f, uv, mat, w, orn=None, esp=True, res=1.0, liso=True):
        """v (n,3); f lista de faces; uv lista por canto de face (m); orn uv 0..1 por canto; espelhar=True cria tambem o lado direito"""
        s.P.append(dict(v=np.asarray(v, float), f=[list(map(int, q)) for q in f], uv=np.asarray(uv, float) * res, orn=np.asarray(orn if orn is not None else np.zeros((len(uv), 2)), float), mat=mat, w=w, esp=esp, liso=liso)); return s.P[-1]
    # -- grade parametrica: F(s,t) -> pontos
    def grade(s, F, ns, nt, mat, w, esp=True, fechaS=False, dentro=None, res=1.0, orn=True, vira=False):
        S, T = np.meshgrid(np.linspace(0, 1, ns + 1), np.linspace(0, 1, nt + 1), indexing='ij'); v = F(S.ravel(), T.ravel()).reshape(ns + 1, nt + 1, 3); U = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(v, axis=0), axis=2).mean(1))]); V = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(v, axis=1), axis=2).mean(0))]); g = lambda i, j: (i % ns if fechaS else i) * (nt + 1) + j; f, uv, o = [], [], []
        for i in range(ns):
            for j in range(nt):
                c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; c = c[::-1] if vira else c; f.append([g(*q) for q in c]); uv += [(U[a], V[b]) for a, b in c]; o += [(a / ns, b / nt) for a, b in c]
        return s.add(v.reshape(-1, 3) if not fechaS else v[:-1].reshape(-1, 3), f, uv, mat, w, o if orn else None, esp, res)
    def placa(s, F, ns, nt, mat, w, esp=True, grossura=.012, friso=None, fora=None, res=1.0, ornrep=(1, 1), bordas='1234', verso=False):
        """chapa com espessura. F(s,t)->pontos; fora = funcao(p)->direcao para fora. friso=(largura, altura, material)"""
        S, T = np.meshgrid(np.linspace(0, 1, ns + 1), np.linspace(0, 1, nt + 1), indexing='ij'); e = 1e-3; P = lambda a, b: F(np.clip(a, 0, 1), np.clip(b, 0, 1)); s0, t0 = S.ravel(), T.ravel(); v = P(s0, t0)
        def normal(a, b): n = nrm(np.cross(P(a + e, b) - P(a - e, b), P(a, b + e) - P(a, b - e))); d = fora(P(a, b)); return n * np.where((n * d).sum(1) < 0, -1, 1)[:, None]
        n = normal(s0, t0); vira = (np.cross(P(s0 + e, t0) - P(s0 - e, t0), P(s0, t0 + e) - P(s0, t0 - e)) * n).sum() < 0; G = v.reshape(ns + 1, nt + 1, 3); D = (v - n * grossura).reshape(G.shape)
        U = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=2).mean(1))]); V = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(G, axis=1), axis=2).mean(0))]); N = (ns + 1) * (nt + 1); g = lambda i, j: i * (nt + 1) + j; f, uv, o = [], [], []
        for i in range(ns):
            for j in range(nt):
                c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; c = c[::-1] if vira else c; f.append([g(*q) for q in c]); uv += [(U[a], V[b]) for a, b in c]; o += [(a / ns * ornrep[0], b / nt * ornrep[1]) for a, b in c]
        s.add(v, f, uv, mat, w, o, esp, res)
        # verso e laterais, com pouca textura
        f, uv = [], []
        for i in range(ns if verso else 0):
            for j in range(nt): c = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; c = c[::-1] if vira else c; f.append([g(*q) + N for q in c]); uv += [(U[a], V[b]) for a, b in c]
        volta = [(i, 0) for i in range(ns)] + [(ns, j) for j in range(nt)] + [(i, nt) for i in range(ns, 0, -1)] + [(0, j) for j in range(nt, 0, -1)]; x = 0; y1 = V[-1] + .02
        for q in range(len(volta)):
            a, b = volta[q], volta[(q + 1) % len(volta)]; L = np.linalg.norm(G[a] - G[b]); c = [g(*a), g(*a) + N, g(*b) + N, g(*b)]; u4 = [(x, y1 + grossura), (x, y1), (x + L, y1), (x + L, y1 + grossura)]; f.append(c[::-1] if vira else c); uv += u4[::-1] if vira else u4; x += L
        s.add(np.concatenate([v, D.reshape(-1, 3)]), f, uv, mat, w, None, esp, res * .3)
        if friso:
            lw, lh, fm = friso; ca = {'1': [(k / ns, 0) for k in range(ns)], '2': [(1, k / nt) for k in range(nt)], '3': [(1 - k / ns, 1) for k in range(ns)], '4': [(0, 1 - k / nt) for k in range(nt)]}; fech = bordas == '1234'; pts = [q for b in bordas for q in ca[b]]
            if not fech: u = pts[-1]; b = bordas[-1]; pts.append({'1': (1, 0), '2': (1, 1), '3': (0, 1), '4': (0, 0)}[b])
            q = np.array(pts, float); c = P(q[:, 0], q[:, 1]); nn = normal(np.clip(q[:, 0], .01, .99), np.clip(q[:, 1], .01, .99)); s.fita(c, nn, lw, lh, fm, w, esp, fech)
    def fita(s, c, n, larg, alt, mat, w, esp=True, fech=False, res=1.2):
        """filete em relevo ao longo de pontos c com normal n: secao meia-cana"""
        m = len(c); t = nrm(np.roll(c, -1, 0) - np.roll(c, 1, 0)) if fech else nrm(np.gradient(c, axis=0)); b = nrm(np.cross(t, n)); sec = [(-.5, -.45), (-.42, .5), (0, .9), (.42, .5), (.5, -.45)]; larg = np.broadcast_to(larg, m)[:, None]; v = np.stack([c + b * larg * x + n * alt * y for x, y in sec], 1); K = len(sec); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([c, c[:1]]), axis=0), axis=1))]); Q = np.concatenate([[0], np.cumsum([math.hypot((sec[(i + 1) % K][0] - sec[i][0]) * larg.mean(), (sec[(i + 1) % K][1] - sec[i][1]) * alt) for i in range(K)])]); f, uv = [], []
        for i in range(m if fech else m - 1):
            for k in range(K - 1): j, l = (i + 1) % m, (k + 1) % K; f.append([i * K + k, i * K + l, j * K + l, j * K + k]); uv += [(L[i], Q[k]), (L[i], Q[k + 1]), (L[i + 1], Q[k + 1]), (L[i + 1], Q[k])]
        if not fech: f += [list(range(K)), list(range((m - 1) * K, m * K))[::-1]]; uv += [(L[-1] + .01 + x * larg.mean(), y * alt) for x, y in sec] * 2
        s.add(v.reshape(-1, 3), f, uv, mat, w, None, esp, res)
    def tubo(s, pts, r, mat, w, esp=False, seg=8, achat=1.0, res=1.0, n=None, torce=0.0, pontas=True):
        """tubo/chifre/mecha ao longo de pontos; r numero ou lista; achat = achatamento da secao"""
        c = spline(np.array(pts, float), n or max(4, len(pts) * 3)); m = len(c); r = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r)); t = nrm(np.gradient(c, axis=0)); up = np.array([0, 0, 1.]) if abs(t[0][2]) < .8 else np.array([1., 0, 0]); X = [];
        for i in range(m): up = up - t[i] * (up @ t[i]); up /= np.linalg.norm(up); X.append(up)
        X = np.array(X); Y = np.cross(t, X); a = np.arange(seg) / seg * TAU; tw = (np.linspace(0, 1, m) * torce * TAU)[:, None]; v = c[:, None] + r[:, None, None] * (np.cos(a + tw)[..., None] * X[:, None] + achat * np.sin(a + tw)[..., None] * Y[:, None]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); C = TAU * r.mean(); f, uv = [], []
        for i in range(m - 1):
            for k in range(seg): l = (k + 1) % seg; f.append([i * seg + k, i * seg + l, (i + 1) * seg + l, (i + 1) * seg + k]); uv += [(k / seg * C, L[i]), ((k + 1) / seg * C, L[i]), ((k + 1) / seg * C, L[i + 1]), (k / seg * C, L[i + 1])]
        if pontas: f += [list(range(seg))[::-1], list(range((m - 1) * seg, m * seg))]; q = [(C + .01 + r.mean() * (1 + math.cos(x)), r.mean() * (1 + math.sin(x))) for x in a]; uv += q[::-1] + q
        return s.add(v.reshape(-1, 3), f, uv, mat, w, None, esp, res)
    def esfera(s, c, r, mat, w, esp=False, seg=12, res=1.0):
        c = np.array(c, float); r = np.broadcast_to(np.array(r, float), 3); R = r.mean()
        def F(a, b): x, y = a * TAU, (b - .5) * math.pi * .998; return c + np.stack([np.sin(x) * np.cos(y) * r[0], np.sin(y) * r[1], np.cos(x) * np.cos(y) * r[2]], -1)
        return s.grade(F, seg, max(4, seg // 2), mat, w, esp, fechaS=True, res=res)
    def torno(s, perfil, mat, w, esp=False, seg=16, M=None, res=1.0, orn=True):
        """perfil [(raio, y)]; M = funcao aplicada aos pontos"""
        q = np.array(perfil, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); L /= L[-1]; n = len(q) - 1
        def F(a, b): r, y = np.interp(b, np.linspace(0, 1, n + 1), q[:, 0]), np.interp(b, np.linspace(0, 1, n + 1), q[:, 1]); p = np.stack([np.sin(a * TAU) * r, y, np.cos(a * TAU) * r], -1); return M(p) if M else p
        return s.grade(F, seg, n, mat, w, esp, fechaS=True, res=res, orn=orn)
    def lamina(s, cont, grossura, mat, w, esp=False, M=None, chanfro=.35, res=1.0):
        """chapa plana de contorno [x,y] com fio: face central recuada e bordas afiadas (losango)"""
        q = np.array(cont, float); c = q.mean(0); k = len(q); d = np.roll(q, -1, 0) - np.roll(q, 1, 0); n = nrm(np.stack([d[:, 1], -d[:, 0]], 1)); area = ((np.roll(q, -1, 0)[:, 0] - q[:, 0]) * (np.roll(q, -1, 0)[:, 1] + q[:, 1])).sum(); n = n if area < 0 else -n; w_ = np.ptp(q, 0).min(); g = q - n * w_ * chanfro * .5; v = np.concatenate([np.c_[q, q[:, 0] * 0], np.c_[g, g[:, 0] * 0 + grossura / 2], np.c_[g, g[:, 0] * 0 - grossura / 2]]); f, uv = [], []; ox = np.ptp(q[:, 0]) + .01
        for i in range(k): j = (i + 1) % k; f += [[i, j, j + k, i + k], [j, i, i + 2 * k, j + 2 * k]]
        f += [[k + i for i in range(k)], [2 * k + i for i in range(k)][::-1]]
        if area > 0: f = [x[::-1] for x in f]
        for x in f: verso = any(i >= 2 * k for i in x); uv += [(v[i][0] + (ox if verso else 0), v[i][1]) for i in x]
        return s.add(M(v) if M else v, f, uv, mat, w, None, esp, res, liso=False)
def spline(p, n):
    if len(p) == 2: return p[0] + (p[1] - p[0]) * np.linspace(0, 1, n)[:, None]
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); t = np.linspace(0, len(p) - 1 - 1e-9, n); i = t.astype(int); f = (t - i)[:, None]; a, b, c, d = q[i], q[i + 1], q[i + 2], q[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def giro(rx=0, ry=0, rz=0, p=(0, 0, 0), e=1.0):
    """funcao de transformacao: escala, gira (XYZ como no three) e desloca"""
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz); R = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); return lambda v: (np.asarray(v) * e) @ R.T + np.array(p)
