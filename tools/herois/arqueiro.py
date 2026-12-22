import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from comum import *; import saida as S; from saida import material
modo, dir, dest = sys.argv[sys.argv.index('--') + 1:][:3]
# Arqueiro: guerreiro indigena de peito nu, cocar de penas, pintura vermelha, colares de contas, saia de couro e pele, aljava no quadril, arco de madeira
extra = [('bw', 'chest', (0, 0, 0)), ('dr', 'chest', (0, 0, 0)), ('nk', 'chest', (0, 0, 0)), ('bow', 'handL', (0, -.06, 0)), ('sc1', 'chest', (0, .23, -.16)), ('sc2', 'sc1', (0, -.36, -.035)), ('sc3', 'sc2', (0, -.36, -.035))]
W, ix, u = esqueleto(1.85, 1.02, 'm', extra); C = Corpo(dir, W, u, 'm', forca=1.08); M = Modelo(W, ix); K = dict(grao='couro', desgaste=.9)
material('pele', '#87583c', 0., .44, 'pele', sujeira=.45); material('cabelo', '#0c0a0c', 0., .42, 'cabelo'); material('olho', '#d9d3c8', 0., .2, var=.05, sujeira=.5); material('iris', '#2a1509', 0., .12, var=.2, sujeira=0.); material('pupila', '#050304', 0., .08, var=0., sujeira=0.); material('tinta', '#8e1210', 0., .55, 'pele', var=.3, sujeira=.3)
material('penaB', '#e6e0d3', 0., .75, 'cabelo', cor2='#b9ae9d', var=.18); material('penaM', '#9a8168', 0., .75, 'cabelo', cor2='#6a5647', var=.35); material('penaE', '#221c20', 0., .7, 'cabelo', cor2='#3b2c26', var=.4); material('penaV', '#8f1c1a', 0., .75, 'cabelo', var=.3); material('talo', '#cdbf9f', 0., .6, 'couro')
material('faixa', '#d8d0ba', 0., .7, 'pano', orn='losango', ornCor='#35506f', ornRough=.6, relevo=.003, var=.12, sujeira=.6); material('verm', '#8d1f1c', 0., .6, 'pano', cor2='#5c1212'); material('contaV', '#a01c1a', 0., .28, var=.3); material('contaB', '#e8e2d4', 0., .3, var=.12); material('contaA', '#2b5a94', 0., .28, var=.3); material('contaP', '#17141a', 0., .3, var=.3)
material('couro', '#5a3a22', 0., .7, cor2='#3c2413', corBorda='#a8845a', **K); material('couroE', '#24160f', 0., .55, corBorda='#7a5232', **K); material('camurca', '#7d5c38', 0., .88, 'couro', cor2='#4f3620', corBorda='#b79a6c', desgaste=.7); material('azul', '#232a4a', 0., .8, 'pano', cor2='#14182c', var=.4); material('sola', '#120e0d', 0., .85, 'couro')
material('peloB', '#d9cdb2', 0., .88, 'cabelo', cor2='#a8987a', var=.25); material('peloC', '#8b7a68', 0., .88, 'cabelo', cor2='#57493e', var=.4); material('metal', '#8d8f94', 1., .35, 'aco', corBorda='#e6e8ec', desgaste=.8); material('osso', '#d8caa6', 0., .45, 'couro', cor2='#a48d62', corBorda='#f3ead0')
material('madeira', '#6e2f1a', 0., .4, 'couro', cor2='#3a170d', corBorda='#b5673c', desgaste=.6); material('enrola', '#4a3a2c', 0., .85, 'cabelo', cor2='#2a2019', var=.4)
hy, sy, ny, sx = W['hips'][1], W['upArmL'][1], W['neck'][1], W['upArmL'][0]; T3 = ['hips', 'spine', 'chest', .08]; tr = C.tronco; fo = eixo(0); rg = np.random.default_rng(6)
nu(M, C, W, u, 'pele', lambda *a: musculos(*a, k=1.9)); sunga(M, C, W, u, 'couroE')
# ---------------------------------------------------------------- cabeca com pintura de guerra
morfo = [((.016, 1.556, .1), .012, (.0025, 0, 0)), ((0, 1.575, .1), .013, (0, .001, .003)), ((0, 1.527, .097), .016, (0, 0, .0015)), ((.055, 1.513, .03), .024, (.005, 0, 0)), ((0, 1.494, .085), .018, (0, -.002, .003)), ((.03, 1.606, .09), .016, (0, -.0022, .0035)), ((.052, 1.568, .068), .018, (.004, .001, .004)), ((.05, 1.465, 0), .035, (.006, 0, 0)), ((.03, 1.592, .08), .009, (0, -.0014, 0))]
def bochecha(q): x, y = np.abs(q[:, 0]), q[:, 1]; lim = 1.545 + .010 * np.sin(x * 420) + .006 * np.sin(x * 910 + 1); return np.minimum(np.minimum(x - .019, .058 - x), np.minimum(y - lim, 1.5785 - .10 * np.abs(x - .034) - y))
def testa(q): x, y = np.abs(q[:, 0]), q[:, 1]; return np.minimum(np.minimum(.0085 - x + .002 * np.sin(y * 500), y - 1.578), 1.66 - y)
def queixo(q): x, y = np.abs(q[:, 0]), q[:, 1]; return np.minimum(np.minimum(.006 - np.abs(x - .012), y - 1.488), 1.513 - y)
T, k = cabeca(M, dir, W, u, morfo, pinta=(('tinta', bochecha), ('tinta', testa), ('tinta', queixo))); H = T(np.array([[0, 1.61, -.006]]))[0]
M.placa(domo(H, np.array([.091, .110, .109]) * k, 0, TAU, lambda s: .56 - .85 * (1 - np.sin(s * TAU)) / 2, cte(1.54)), 28, 7, 'cabelo', 'head', False, .004, None, de(H))
an = lambda a, y, d=0.: H + np.array([math.sin(a) * (.092 + d), y, math.cos(a) * (.112 + d)]) * k
for i in range(26): # cabelo comprido: lateral cai no peito, o resto nas costas (ossos sc)
    a = .95 + (TAU - 1.9) * i / 25; c_, s_ = math.cos(a), math.sin(a); atras = max(0, -c_); p0, p1 = an(a, .02, .004), an(a, -.07, .012); yb = mix(sy - .16, sy - .36, atras) - .05 * rg.random(); p3 = np.array([s_ * mix(.155, .13, atras) + rg.normal(0, .008), yb, mix(.135 if abs(s_) > .5 and c_ > 0 else .02, -.215, ss(-.35, .6, -c_))]); p2 = np.array([s_ * mix(.125, .125, atras), sy + .03, mix(.085, -.17, ss(-.35, .5, -c_))])
    if c_ > -.25: p3 = np.array([math.copysign(.105 + .028 * (i % 3), s_), yb + .02 * (i % 2), tr.r(math.copysign(.62 + .18 * (i % 3), s_), sy - .1) * .86 + .028]); p2 = np.array([math.copysign(.105 + .015 * (i % 3), s_), sy + .045, .075])
    M.tubo([p0, p1, p2, (p2 + p3) / 2 + [0, 0, -.012 if c_ < -.25 else .010], p3], [.018, .021, .020, .015, .002], 'cabelo', ['head', 'chest', .06] if c_ > -.25 else (lambda v: (lambda b, q: (np.tile([ix['head'], ix['sc1'], ix['sc2'], 0], (len(v), 1)), np.stack([b, (1 - b) * (1 - q), (1 - b) * q, q * 0], 1)))(ss(sy + .06, H[1] - .05, v[:, 1]), ss(sy - .08, sy - .30, v[:, 1]))), False, 6, .55, n=12, torce=.5)
for g in (1, -1): # trancas finas com contas e brinco
    p = an(g * 1.12, .0, .010); q = [p, p + [g * .010, -.12, .015], np.array([g * .125, sy + .02, .10]), np.array([g * .112, sy - .13, tr.r(g * .7, sy - .13) * .86 + .03])]; M.tubo(q, [.009, .010, .010, .006], 'cabelo', ['head', 'chest', .06], False, 6, n=18, torce=3.); contas(M, [np.array(q[2]) + (np.array(q[3]) - q[2]) * t for t in (.55, .95)], .0095, ('contaV', 'contaB', 'contaA'), 'chest', False, 6)
    e = T(np.array([[g * .083, 1.551, .004]]))[0]; M.tubo([e, e + [g * .004, -.03, 0]], .003, 'metal', 'head', False, 5, n=3); M.tubo([e + [g * .004, -.03, 0], e + [g * .005, -.085, .002]], [.006, .007, .002], 'osso', 'head', False, 6, n=5)
# ---------------------------------------------------------------- faixa e cocar
fx = lambda s, t: (lambda a: H + np.stack([np.sin(a) * .098, mix(.036, .072, t) + .010 * np.cos(a) * 0 - .004 * np.cos(a), np.cos(a) * .1175], -1) * k)(s * TAU); M.placa(fx, 40, 3, 'faixa', 'head', False, .006, None, de(H), ornrep=(4, 1))
for y in (.034, .074): a = np.linspace(0, TAU, 41); M.tubo(H + np.stack([np.sin(a) * .1005, y - .004 * np.cos(a), np.cos(a) * .120], -1) * k, .0052, 'verm', 'head', False, 6, n=60, torce=14.)
def fileira(n, a0, el0, el1, L0, L1, tras, y, sem):
    for i in range(n):
        f = (i / (n - 1) - .5) * 2; a = math.pi - f * (math.pi - a0); w_ = abs(f); el = math.radians(mix(el1, el0, w_)); r_ = np.array([math.sin(a), 0, math.cos(a)]); h = r_ + np.array([0, 0, -tras]); h /= np.linalg.norm(h); d = h * math.cos(el) + np.array([0, math.sin(el), 0]) + rg.normal(0, .035, 3); base = H + np.array([math.sin(a) * .100, y, math.cos(a) * .118]) * k; L = mix(L1, L0, w_) * (1 + .07 * rg.normal()); R_ = olhar(d, -r_ * .5 + np.array([0, .2, 1.])); m = [('penaB', 'penaB', 'penaE'), ('penaB', 'penaM', 'penaE'), ('penaB', 'penaB', 'penaE'), ('penaM', 'penaB', 'penaE')][(i * 3 + sem) % 4]
        pena(M, lambda v, R_=R_, b=base: v @ R_.T + b, L * u, .062 * u, (*m, 'talo'), 'head', falha=i + sem * 20, curva=-.10, seg=9); [tufo(M, base + d * .02, d + rg.normal(0, .5, 3), r_, .055, .012, 'peloB', 'head', seg=3, cai=0) for _ in range(2)]
fileira(17, .70, 74, 52, .34, .45, 1.05, .070, 0); fileira(13, 1.2, 40, 26, .38, .46, 1.0, .058, 1); fileira(9, 1.65, 10, -6, .36, .42, .7, .046, 2)
# ---------------------------------------------------------------- colares, medalhao, alca
fio = lambda desce, lim=.6, d=.012: (lambda a: (lambda h: tr.p(a, h, d))(mix(sy - desce, ny + .018, ss(0, lim, np.abs(a) / math.pi) ** .8)))
a = np.linspace(-math.pi, math.pi, 41)
for y, m in ((ny + .053, ('contaV', 'contaP', 'contaV')), (ny + .036, ('contaB', 'contaB', 'contaA')), (ny + .020, ('contaB', 'contaA', 'contaB'))): contas(M, tr.p(a, y - .010 * np.cos(a), .008), .0085, m, ['chest', 'neck', .05], passo=1.9)
for desce, d, m, r_ in ((.045, .012, ('contaV', 'contaV', 'contaB'), .0085), (.085, .014, ('contaA', 'contaB', 'contaV', 'contaP'), .009), (.125, .013, ('contaV', 'contaV', 'contaP', 'contaB'), .0095)): b = np.linspace(-2.2, 2.2, 41); contas(M, fio(desce, .55, d)(b), r_, m, 'chest', passo=1.9)
c = fio(.125)(np.array([0.]))[0] + [0, -.038, .014]; b = np.linspace(0, TAU, 25); M.tubo(np.stack([np.sin(b) * .030, np.cos(b) * .030, b * 0], -1) + c, .0068, 'couroE', 'chest', False, 6, n=30, torce=8.); M.esfera(c + [0, 0, -.003], (.024, .024, .007), 'osso', 'chest', False, 14); M.esfera(c + [0, 0, .003], (.008, .008, .006), 'contaA', 'chest', False, 8)
for i in range(7): q = (i - 3) * .28; p = c + [math.sin(q) * .032, -math.cos(q) * .032, 0]; M.tubo([p, p + [math.sin(q) * .016, -.030, .003], p + [math.sin(q) * .02, -.044, 0]], [.0045, .004, .0006], 'osso', 'chest', False, 5, n=4)
for g in (1, -1): p = [c + [g * .026, -.022, 0], tr.p(g * .16, sy - .27, .014), tr.p(g * .14, sy - .37, .012), tr.p(g * .15, sy - .42, .012)]; contas(M, p, .0075, ('contaV', 'contaV', 'contaV', 'contaB'), T3, passo=1.9); tufo(M, p[-1], [0, -1, .05], [0, 0, 1], .05, .010, 'penaV', T3)
band = lambda a, b, d, larg: (lambda s, t: tr.p(mix(a[0], b[0], s), mix(a[1], b[1], s) + (t - .5) * larg, d + .003 * np.sin(t * math.pi)))
for a_, b_ in (((-1.35, hy + .06), (1.0, sy + .035)), ((1.75, sy + .035), (4.93, hy + .06))): M.placa(band(a_, b_, .012, .050), 26, 2, 'camurca', T3, False, .006, (.005, .004, 'couroE'), fo, bordas='13')
# ---------------------------------------------------------------- bracos: bracadeira azul desfiada (direita), faixas vermelha e azul (esquerda)
ar, ey, wy, fa, q9 = C.arm, W['loArmL'][1], W['handL'][1], eixo(sx), math.pi / 2; fb = lambda p: p * [1, 0, 1] + [sx, 0, 0]
BR = esq(sup(ar, 0, TAU, cte(wy + .035), cte(ey - .045), .010, extra=lambda s, t, a, h: .0035 * np.abs(np.sin(h * 75 + 1.2 * np.sin(a)))))
M.placa(BR, 26, 14, 'azul', 'loArmR', False, .007, None, fb)
for i in range(34):
    a_ = i / 34 * TAU; n_ = np.array([-math.sin(a_), 0, math.cos(a_)])
    for y, dy in ((wy + .040, -1), (ey - .050, 1)): tufo(M, ar.p(a_, y, .012) * [-1, 1, 1], n_ * .35 + [0, dy, 0] + rg.normal(0, .15, 3), n_, .032 + .02 * rg.random(), .0075, 'azul' if i % 4 else 'peloB', 'loArmR', seg=3, cai=0)
for i in range(3): b = np.linspace(0, TAU, 20); M.tubo(ar.p(b, wy + .010 + .010 * i, .007) * [-1, 1, 1], .0062, 'couroE' if i % 2 else 'azul', 'loArmR', False, 6, n=24)
for y0, y1, m in ((wy + .012, wy + .045, 'azul'), (wy + .045, wy + .095, 'verm'), (wy + .095, wy + .115, 'azul')): M.placa(sup(ar, 0, TAU, cte(y0), cte(y1), .009, .003), 22, 2, m, 'loArmL', False, .006, None, fa)
for i in range(18): a_ = i / 18 * TAU; n_ = np.array([math.sin(a_), 0, math.cos(a_)]); tufo(M, ar.p(a_, wy + .112, .010), n_ * .3 + [0, 1, 0], n_, .025, .007, 'peloB', 'loArmL', seg=3, cai=0)
for y in (sy - .13, sy - .145): b = np.linspace(0, TAU, 24); M.tubo(ar.p(b, y, .006), .0055, 'couroE' if y > sy - .14 else 'verm', 'upArmL', True, 6, n=28, torce=8.)
punho(M, W, u, 'pele', .98)
# ---------------------------------------------------------------- cintura: rolo de pele, cinto, saia de couro rasgada, pelo pendurado
wl = ['hips', 'upLegL', 'loLegL', .17]; wr = ['hips', 'upLegR', 'loLegR', .17]
rasgo = lambda base, amp, n, f=0.: (lambda s: base + amp * (np.abs(((np.asarray(s) * n + f) % 1) - .5) * 2 - .5) + amp * .5 * np.sin(np.asarray(s) * 23 + f * 5))
M.placa(saia_(tr, hy, .22, 1.9, rasgo(.50, .05, 4.), .13, 1.6, .012, .04, .020), 22, 13, 'camurca', wl, True, .007, None, fo, verso=True); M.placa(saia_(tr, hy, 1.75, 3.22, rasgo(.55, .06, 3., .3), .16, 1.5, .014, .04, .014), 18, 13, 'couro', wl, True, .007, None, fo, verso=True)
sp = segue_pernas(ix, W, u); z0 = tr.r(0, hy) + .030; pano(M, lambda s, t: np.stack([(s - .5) * .19 * (1 + .25 * (1 - t)), hy + .04 - (1 - t) * (.50 + .05 * np.sin(s * 19)), z0 + (1 - t) * .085 + dobras(s, t, 1.5, .012)], -1), 14, 14, 'couro', sp, gros=.007)
M.placa(saia_(tr, hy, .30, .95, lambda s: .20 + .21 * bico(s, .8), .115, .8, .006, .045, .040), 12, 9, 'peloB', wl, False, .010, None, fo, verso=True); M.placa(esq(saia_(tr, hy, .55, 1.5, lambda s: .15 + .11 * bico(s, .8), .08, .8, .006, .045, .040)), 12, 7, 'peloC', wr, False, .010, None, lambda p: p * [1, 0, 1], verso=True)
for F_, w_, n, L, ms in ((saia_(tr, hy, .30, .95, lambda s: .20 + .21 * bico(s, .8), .115, .8, .006, .045, .050), wl, 70, .07, ('peloB', 'peloB', 'peloC')), (esq(saia_(tr, hy, .55, 1.5, lambda s: .15 + .11 * bico(s, .8), .08, .8, .006, .045, .050)), wr, 56, .06, ('peloC', 'peloB', 'peloC'))):
    for i in range(n): s_, t_ = rg.random(), rg.random() ** 1.6; p = F_(np.array([s_]), np.array([t_]))[0]; n_ = nrm(p * [1, 0, 1]); tufo(M, p - n_ * .006, n_ * .18 + [rg.normal(0, .2), -1, 0], n_, L * (.8 + .5 * rg.random()), .013, ms[i % 3], w_, seg=3, cai=.1)
b = np.linspace(0, TAU, 41); M.tubo(tr.p(b, hy + .072 - .012 * np.cos(b), .018), .024, 'peloB', 'hips', False, 8, n=50)
for i in range(84): a_ = rg.random() * TAU; n_ = np.array([math.sin(a_), 0, math.cos(a_)]); y = hy + .055 + .035 * rg.random() - .012 * math.cos(a_); tufo(M, tr.p(a_, y, .034), n_ * .5 + [rg.normal(0, .4), -.9 if i % 3 else .7, 0], n_, .045 + .025 * rg.random(), .012, 'peloB' if i % 4 else 'peloC', 'hips', seg=3, cai=.1)
M.placa(sup(tr, 0, TAU, cte(hy + .010), cte(hy + .046), .036), 36, 2, 'couroE', 'hips', False, .008, (.005, .004, 'couro'), fo, bordas='13'); c = tr.p(0, hy + .028, .050)
q = np.array([[-.030, -.022, 0], [.030, -.022, 0], [.030, .022, 0], [-.030, .022, 0], [-.030, -.022, 0]]) + c; [M.tubo(q[i:i + 2], .0045, 'metal', 'hips', False, 6, n=2) for i in range(4)]; M.tubo([c + [-.03, 0, 0], c + [.012, 0, .004]], .003, 'metal', 'hips', False, 5, n=3)
# ---------------------------------------------------------------- aljava no quadril direito, com flechas
X = giro(.35, 0, -.42, W['hips'] + [-.225 * u, .01, -.055]); PQ = [(.001, -.42), (.030, -.42), (.045, -.38), (.052, -.15), (.058, .04), (.064, .075), (.056, .075), (.050, .03), (.001, .0)]; wq = ['hips', 'upLegR', .16]
M.torno(PQ, 'couro', 'hips', False, 18, X); [M.torno([(r, y - .012), (r + .008, y - .008), (r + .008, y + .008), (r, y + .012)], m, 'hips', False, 18, X) for y, r, m in ((-.30, .049, 'couroE'), (-.10, .054, 'verm'), (.03, .058, 'couroE'))]
for i in range(9):
    a_ = i * 2.4; r = .012 + .028 * (i % 3) / 2; h = .24 + .06 * rg.random(); b = np.array([math.cos(a_) * r, 0, math.sin(a_) * r]); M.tubo(X(np.array([b, b * 1.4 + [0, h, 0]])), .0045, 'madeira', 'hips', False, 5, n=3)
    for j in range(3): Y = giro(0, j * TAU / 3 + i, 0, b * 1.35 + [0, h - .115, 0]); M.lamina([(.003, 0), (.026, .02), (.028, .085), (.003, .112)], .004, ('penaE', 'penaB', 'penaV')[i % 3], 'hips', False, lambda v, Y=Y: X(Y(v)))
for i in range(12): a_ = i / 12 * TAU; p = X(np.array([[math.sin(a_) * .060, .06, math.cos(a_) * .060]]))[0]; n_ = X(np.array([[math.sin(a_), 0, math.cos(a_)]]))[0] - X(np.array([[0, 0, 0.]]))[0]; tufo(M, p, n_ * .5 + [0, -1, 0], n_, .055, .012, 'peloC' if i % 2 else 'peloB', 'hips', seg=3)
# ---------------------------------------------------------------- pernas: mocassins altos com faixas e franja
lg, ky, ay, lx = C.leg, W['loLegL'][1], W['footL'][1], W['upLegL'][0]; fl = eixo(lx)
M.placa(sup(lg, 0, TAU, cte(ay + .01), lambda s: ky - .06 + .012 * np.sin(s * TAU * 3), .011, extra=lambda s, t, a, h: .003 * np.sin(h * 85 + 2 * a)), 22, 12, 'camurca', 'loLegL', True, .007, None, fl)
b = np.linspace(0, TAU, 30); franja(M, lg.p(b, ky - .058, .016), .085, 'camurca', 'loLegL', True, 26, .014, lambda p: (p - [lx, 0, 0]) * [1, 0, 1], rg); M.placa(sup(lg, 0, TAU, cte(ky - .068), cte(ky - .044), .016), 22, 1, 'verm', 'loLegL', True, .006, None, fl)
for i in range(3): b = np.linspace(0, TAU, 20); M.tubo(lg.p(b, ay + .05 + i * .055 + .014 * np.sin(b + i), .019), .0068, 'couroE', 'loLegL', True, 5, n=26)
pe(M, W, u, 'camurca', 'sola', 1.0, None, None)
# ---------------------------------------------------------------- arco de madeira enrolado (punho na origem, pontas em y=+-0.76..0.86, barriga em +z)
o = W['bow']; w = 'bow'; lado = np.array([[0, .0, .0], [0, .12, .012], [0, .26, .07], [0, .45, .06], [0, .63, -.06], [0, .76, -.15], [0, .87, -.10]]); P = np.concatenate([lado[:0:-1] * [1, -1, 1], lado]) + o; M.tubo(P, [.010, .018, .023, .027, .028, .025, .024, .025, .028, .027, .023, .018, .010], 'madeira', w, False, 10, 1.0, n=64)
S_ = spline(P, 200); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(S_, axis=0), axis=1))]); em = lambda x: np.array([np.interp(x * L[-1], L, S_[:, j]) for j in range(3)])
def enrola(a, b, r, m, voltas):
    t = np.linspace(0, 1, voltas * 8 + 1); c_ = np.stack([em(x) for x in mix(a, b, t)]); tg = nrm(np.gradient(c_, axis=0)); lx_ = np.tile([1., 0, 0], (len(t), 1)); nz = nrm(np.cross(lx_, tg)); f = t * voltas * TAU; M.tubo(c_ + (lx_ * np.cos(f)[:, None] + nz * np.sin(f)[:, None]) * r, .0052, m, w, False, 5, n=len(t))
for a_, b_, m, v in ((.43, .57, 'enrola', 13), (.27, .40, 'enrola', 11), (.60, .73, 'enrola', 11), (.21, .245, 'couroE', 4), (.755, .79, 'verm', 4), (.12, .15, 'couroE', 3), (.85, .88, 'couroE', 3)): enrola(a_, b_, .0265 if .2 < a_ < .78 else .022, m, v)
for x, g in ((.27, 1), (.40, 1), (.60, -1), (.73, 1)):
    for i in range(4): p = em(x); tufo(M, p, [rg.normal(0, .5), -.7, .6 * g + rg.normal(0, .3)], [0, 0, 1], .05, .005, 'talo', w, seg=3)
p = em(.245); M.tubo([p, p + [.0, -.05, .015]], .003, 'couroE', w, False, 5, n=3); pena(M, giro(math.pi, .4, .1, p + [0, -.05, .015]), .16, .036, ('penaV', 'penaV', 'penaE', 'talo'), w, falha=3); pena(M, giro(math.pi, -.5, -.18, p + [.004, -.05, .015]), .12, .030, ('penaV', 'penaV', 'penaV', 'talo'), w, falha=5)
if modo == 'ver': S.processa('arqueiro', M, W, ix, [], 'ver', ''); S.ver(dest, [(-22, 8, 5.2, 1.08), (18, 40, 5.0, 1.05), (165, 12, 5.2, 1.08), (-28, 6, 1.8, 1.72)], spp=int(os.environ.get('SPP', 16)))
else: S.processa('arqueiro', M, W, ix, [], 'grava', dest)
