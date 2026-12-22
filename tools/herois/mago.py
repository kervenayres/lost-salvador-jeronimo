import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from comum import *; import saida as S; from saida import material
modo, dir, dest = sys.argv[sys.argv.index('--') + 1:][:3]
# Mago: tunica azul-real de mangas largas com barrado de paetes prateados, lua e estrelas brancas, chapeu pontudo, gola amarela, barba curta
W0, _, u = esqueleto(1.85, .98, 'm'); cy = W0['upArmL'][1] - W0['chest'][1]
extra = [('wp', 'chest', (0, 0, 0)), ('grip', 'chest', (0, 0, 0)), ('staff', 'handR', (0, -.06, 0)), ('gem', 'staff', (0, 1.11, 0)), ('tail', 'hips', (0, -.12, -.12)), ('tail2', 'tail', (0, -.42, -.12))]
for s, q in (('L', 1), ('R', -1)): extra += [('fx' + s, 'chest', (q * .14, cy, -.18)), ('fx' + s + '2', 'fx' + s, (q * .18, -.42, -.22))]
W, ix, u = esqueleto(1.85, .98, 'm', extra); C = Corpo(dir, W, u, 'm', forca=1.0); M = Modelo(W, ix)
O = dict(metal=1., grao='aco', corBorda='#ffffff', desgaste=.8, sujeira=.8)
material('ouro', '#aab4c8', rough=.27, **O); material('ouroV', '#4a5674', rough=.38, orn='voluta', ornCor='#d5deee', ornRough=.2, relevo=.006, **O)
material('azul', '#18318a', 0., .62, 'pano', cor2='#0d1d58', var=.28, sujeira=.85); material('azulE', '#122a78', 0., .5, 'pano', cor2='#0b1a50', var=.3); material('forro', '#0e1a48', 0., .6, 'pano', cor2='#080f2c')
material('paete', '#6f7a94', .45, .55, orn='paete', ornCor='#b9c3d6', ornMetal=.55, ornRough=.42, relevo=.004, sujeira=.6); material('luaB', '#c3c8d2', .05, .6, orn='paete', ornCor='#e2e6ee', ornMetal=.1, ornRough=.5, relevo=.003, var=.08, sujeira=.35); material('amarelo', '#e0a818', 0., .6, 'pano', cor2='#b07a0c')
material('pele', '#a87350', 0., .46, 'pele', sujeira=.4); material('cabelo', '#1c120d', 0., .55, 'cabelo'); material('olho', '#e2ddd4', 0., .16, var=.04, sujeira=.45); material('iris', '#3a2212', 0., .1, var=.2, sujeira=0.); material('pupila', '#050304', 0., .2, var=0., sujeira=0.); material('sola', '#120e14', 0., .8, 'couro'); material('bota', '#16204a', 0., .45, 'couro', corBorda='#5a6cae', desgaste=.7)
material('runa', '#4fd2ff', 0., .18, 'cristal', glow=.36, var=.3); material('gema', '#2f7dff', 0., .12, 'cristal', glow=.12, var=.3); material('madeira', '#2a1a14', 0., .5, 'couro', corBorda='#7a5a3a')
hy, sy, ny, sx = W['hips'][1], W['upArmL'][1], W['neck'][1], W['upArmL'][0]; T3 = ['hips', 'spine', 'chest', .08]; PR = (.007, .005, 'ouro'); tr = C.tronco; fo = eixo(0); rg = np.random.default_rng(2)
traje(M, C, W, u, 'azulE', 'azulE', 'azulE')
_c = np.array([[math.sin(i / 10 * TAU) * (1 if i % 2 == 0 else .40), math.cos(i / 10 * TAU) * (1 if i % 2 == 0 else .40)] for i in range(11)])
def st(s, t, r): return np.interp(s * 10, range(11), _c[:, 0]) * t * r, np.interp(s * 10, range(11), _c[:, 1]) * t * r
# ---------------------------------------------------------------- tunica: tronco com pregas, saia inteira ate o tornozelo
fr_ = lambda s, t, a, h: .0045 * np.sin(a * 9 + 1.5 * np.sin(h * 14)) * ss(sy - .02, sy - .25, h) + .010 * ss(hy + .16, hy + .02, h)
M.placa(sup(tr, 0, TAU, cte(hy + .01), lambda s: ny - .005 + .012 * np.cos(s * TAU) * 0, .020, extra=fr_), 52, 18, 'azul', T3, False, .006, None, fo)
def wsaia(v):
    k = ss(.0, .42 * u, hy - v[:, 1]) * .78; e = ss(-.13, .13, v[:, 0]); b = ss(.0, -.16, v[:, 2]) * ss(.30 * u, .8 * u, hy - v[:, 1]) * .55; return np.tile([ix['hips'], ix['upLegL'], ix['upLegR'], ix['tail2']], (len(v), 1)), np.stack([1 - k, k * e * (1 - b), k * (1 - e) * (1 - b), k * b], 1)
LS = hy - .075; saia = lambda d=0., topo=.05: (lambda s, t: (lambda a: np.stack([np.sin(a), a * 0, np.cos(a) * .96], -1) * (tr.r(a, np.interp(1 - t, [0, .1, 1], [hy + topo, hy, hy])) + .030 + d + .165 * (1 - t) ** .95 * (1 + .18 * np.clip(-np.cos(a), 0, 1)) + (.020 * np.sin(a * 11 + 1.3 * np.sin(a * 3)) + .008 * np.sin(a * 23)) * (1 - t) ** .6)[:, None] + np.stack([a * 0, hy + topo - (1 - t) * (LS + topo) + .010 * np.sin(a * 3), a * 0], -1))(s * TAU))
M.placa(saia(), 88, 22, 'azul', wsaia, False, .006, None, fo, verso=True); F0 = saia(.004); M.placa(lambda s, t: F0(s, t * .085), 88, 3, 'paete', wsaia, False, .007, PR, fo, bordas='13', ornrep=(26, 1.6))
M.placa(lambda s, t: F0((s - .5) * .060 * (1 + .1 * t) % 1, mix(.05, .97, t)), 4, 22, 'paete', wsaia, False, .007, None, fo, ornrep=(1.2, 14))
# cinto de paetes, cordao amarelo e lapela central
M.placa(sup(tr, 0, TAU, cte(hy + .022), cte(hy + .072), .036), 44, 2, 'paete', 'hips', False, .008, PR, fo, bordas='13', ornrep=(16, 1))
for g in (1, -1): p = tr.p(g * .05, hy + .045, .050); M.tubo([p, p + [g * .02, -.10, .020], p + [g * .035, -.24, .045]], .0065, 'amarelo', wsaia, False, 6, n=12, torce=4.); M.torno([(.001, .02), (.014, .012), (.012, -.01), (.018, -.06), (.001, -.062)], 'amarelo', wsaia, False, 10, giro(.1, 0, 0, p + [g * .035, -.25, .046]))
# gola amarela e pala de paetes
M.placa(sup(tr, 0, TAU, lambda s: sy - .035 - .045 * (np.cos(s * TAU) * .5 + .5), cte(ny + .006), .027), 48, 4, 'paete', ['chest', 'neck', .06], False, .007, PR, fo, bordas='1', ornrep=(18, 3)); M.placa(sup(tr, 0, TAU, cte(ny - .012), lambda s: ny + .042 - .018 * np.cos(s * TAU), .016, abaT=.010), 36, 3, 'amarelo', ['chest', 'neck', .05], False, .008, None, fo, verso=True)
M.placa(lambda s, t: (lambda a, r_: np.stack([np.sin(a) * r_, mix(ny + .006, ny + .062, t) - .012 * np.cos(a), np.cos(a) * r_ * .98 - .006], -1))(s * TAU, mix(tr.r(s * TAU, ny + .0) + .020, .083 * u, ss(0, 1, t) ** .6)), 40, 7, 'amarelo', ['chest', 'neck', .05], False, .006, None, fo, verso=True); a = np.linspace(0, TAU, 37); M.tubo(np.stack([np.sin(a) * .084 * u, ny + .063 - .012 * np.cos(a), np.cos(a) * .083 * u - .006], -1), .007, 'paete', ['chest', 'neck', .05], False, 7, n=48)
# lua crescente no peito, estrelas
def lua(cx, cy_, R, giro_):
    def F(s, t): b = mix(-2.25, 2.25, s); e_ = np.stack([np.sin(b), np.cos(b)], -1); q = e_ * (R - (1 - t) * R * .62 * np.clip(np.cos(b / 2.25 * math.pi / 2), 0, 1) ** .75 * 1.0)[:, None]; c_, s_ = math.cos(giro_), math.sin(giro_); x, y = q[:, 0] * c_ - q[:, 1] * s_, q[:, 0] * s_ + q[:, 1] * c_; h = cy_ + y; rr = tr.r(0, h) + .036; return tr.p((cx + x) / rr, h, .034)
    return F
M.placa(lua(-.01, sy - .20, .118, math.pi * .60), 40, 5, 'luaB', T3, False, .008, PR, fo, ornrep=(6, 1.6))
sup0 = lambda ac, hc, d=.034: (lambda x, y: tr.p(ac + x / (tr.r(ac, hc) + d), hc + y, d)); est = lambda ac, hc, r, w=T3: M.placa(lambda s, t: sup0(ac, hc)(*st(s, t, r)), 30, 3, 'luaB', w, False, .006, None, lambda p, ac=ac: p * 0 + [math.sin(ac), 0, math.cos(ac)], ornrep=(4, 1))
est(.52, sy - .15, .050); est(-.62, sy - .33, .036); est(.55, hy + .13, .032); est(math.pi, sy - .17, .085); est(math.pi - .5, sy - .32, .04); est(math.pi + .5, sy - .34, .034)
def estS(a, t0, r):
    c_ = F0(np.array([a / TAU % 1]), np.array([t0]))[0]; n_ = np.array([math.sin(a), .20, math.cos(a)]); n_ /= np.linalg.norm(n_); U_ = np.array([0, 1., 0]) - n_ * n_[1]; U_ /= np.linalg.norm(U_); V_ = np.cross(U_, n_); M.placa(lambda s, t: c_ + n_ * .020 + (st(s, t, r)[0][:, None] * V_ + st(s, t, r)[1][:, None] * U_), 30, 2, 'luaB', wsaia, False, .010, None, lambda p: p * 0 + n_, ornrep=(4, 1))
for a, t0, r in ((.75, .42, .062), (-.8, .30, .050), (-.55, .62, .036), (1.45, .25, .046), (2.3, .36, .07), (-2.4, .50, .055), (math.pi, .28, .06), (-1.6, .55, .04)): estS(a, t0, r)
# ---------------------------------------------------------------- mangas em sino
ar, ey, wy, fa = C.arm, W['loArmL'][1], W['handL'][1], eixo(sx)
def manga(d): return lambda s, t: (lambda a, k: np.stack([sx + np.sin(a) * (.084 * u + d + .084 * k ** 1.4 + (.006 * np.sin(a * 7)) * k) * .92, mix(sy + .010, wy + .005, 1 - t) - (.05 + .16 * np.clip(-np.cos(a) * .75 + .25, 0, 1)) * k ** 2.2, np.cos(a) * (.088 * u + d + .110 * k ** 1.4 + (.006 * np.sin(a * 7)) * k) - .055 * k ** 2], -1))(s * TAU, 1 - t)
cs = np.array([sx + .002, sy - .004, 0]); M.placa(domo(cs, (.100, .098, .104), 0, TAU, cte(-.8), cte(1.5)), 22, 6, 'azul', 'shoL', True, .004, None, de(cs)); wm = ['upArmL', 'loArmL', .05]
M.placa(lambda s, t: manga(0)(s, t * .93), 34, 18, 'azul', wm, True, .005, None, fa); M.placa(lambda s, t: manga(.004)(s, t * .105), 34, 3, 'paete', wm, True, .007, PR, fa, bordas='13', ornrep=(11, 1.6)); M.placa(lambda s, t: manga(-.007)(1 - s, t * .72), 26, 9, 'forro', wm, True, .003, None, lambda p: -fa(p))
M.placa(sup(ar, 0, TAU, cte(wy + .005), cte(wy + .055), .010), 18, 2, 'paete', 'loArmL', True, .005, None, fa, ornrep=(5, 1)); punho(M, W, u, 'pele', .96)
# ---------------------------------------------------------------- botas
lg, ky, ay, lx = C.leg, W['loLegL'][1], W['footL'][1], W['upLegL'][0]; fl = eixo(lx); M.placa(sup(lg, 0, TAU, cte(ay + .01), cte(ky - .10), .011), 18, 9, 'bota', 'loLegL', True, .006, PR, fl, bordas='3'); pe(M, W, u, 'bota', 'sola', .98, None, None, bicudo=.03)
# ---------------------------------------------------------------- cabeca, cabelo curto, barba, chapeu
morfo = [((.014, 1.556, .1), .011, (.002, 0, 0)), ((0, 1.527, .097), .015, (0, 0, .0012)), ((.055, 1.513, .03), .024, (.004, 0, 0)), ((0, 1.494, .085), .016, (0, -.001, .002)), ((.03, 1.606, .09), .016, (0, -.001, .002)), ((.05, 1.545, .06), .025, (.003, 0, .001)), ((0, 1.575, .1), .013, (0, 0, .001))]
T, k = cabeca(M, dir, W, u, morfo, barba='cabelo'); H = T(np.array([[0, 1.61, -.006]]))[0]
M.placa(domo(H, np.array([.0905, .110, .109]) * k, 0, TAU, lambda s: .56 - .98 * (1 - np.sin(s * TAU)) / 2 - .05 * np.sin(s * TAU * 7), cte(1.54)), 30, 8, 'cabelo', 'head', False, .005, None, de(H))
for i in range(40): a = 1.25 + (TAU - 2.5) * i / 39; p = H + np.array([math.sin(a) * .092, -.005 - .055 * max(0, -math.cos(a)), math.cos(a) * .110]) * k; n_ = nrm(np.array([math.sin(a), 0, math.cos(a)])); tufo(M, p, n_ * .02 + [rg.normal(0, .15), -1, 0], n_, .045, .011, 'cabelo', 'head', cai=0)
HX = giro(-.10, 0, 0, H + np.array([0, .040, -.004]) * k)
def cone(s, t): a = s * TAU; r = np.interp(t, [0, .06, .5, 1], [.128, .123, .062, .004]) + .0035 * np.sin(t * 34 + 1.5 * np.sin(a)) * ss(.12, .3, t) * ss(1, .7, t); y = t * .52; return HX(np.stack([np.sin(a) * r + .030 * ss(.55, 1, t), y, np.cos(a) * r * 1.10 - .085 * ss(.45, 1, t) ** 1.5], -1))
M.placa(cone, 40, 26, 'azul', 'head', False, .005, None, lambda p: p - HX(np.array([[0, .1, 0]]))); M.placa(lambda s, t: (lambda q: q + nrm((q - H) * [1, 0, 1]) * (.006 + .006 * np.sin(t * math.pi))[:, None])(cone(s, t * .105)), 44, 4, 'paete', 'head', False, .008, PR, lambda p: p - H, bordas='13', ornrep=(14, 1.6)); M.esfera(cone(np.array([0.]), np.array([1.]))[0], .020, 'luaB', 'head', False, 12)
def estH(a, t0, r):
    c_, c2 = cone(np.array([a / TAU % 1, a / TAU % 1]), np.array([t0, t0 + .03])); U_ = (c2 - c_) / np.linalg.norm(c2 - c_); n_ = np.array([math.sin(a), 0, math.cos(a)]); n_ = n_ - U_ * (n_ @ U_); n_ /= np.linalg.norm(n_); V_ = np.cross(U_, n_); M.placa(lambda s, t: c_ + n_ * (.012 - 5.5 * st(s, t, r)[0] ** 2)[:, None] + (st(s, t, r)[0][:, None] * V_ + st(s, t, r)[1][:, None] * U_), 30, 3, 'luaB', 'head', False, .008, None, lambda p: p * 0 + n_, ornrep=(4, 1))
estH(0, .30, .056); estH(1.9, .34, .036); estH(-1.7, .42, .030); estH(math.pi, .30, .05); estH(.8, .56, .022); estH(-2.4, .58, .022)
# cajado (mao na origem, haste em +y)
o = W['staff']; w = 'staff'; M.tubo([o + [0, -1.12, 0], o + [0, .84, 0]], [.017, .020, .0215, .019, .02], 'madeira', w, False, 9, n=16, torce=2.)
for y, h in ((-1.02, .02), (-.62, .012), (-.13, .014), (.11, .014), (.5, .012), (.66, .02)): M.torno([(.02, -h), (.029, -h * .6), (.026, 0), (.03, h * .6), (.02, h)], 'ouro', w, False, 12, giro(0, 0, 0, o + [0, y, 0]))
M.torno([(.001, -.12), (.012, -.06), (.026, .0), (.02, .03)], 'ouro', w, False, 10, giro(0, 0, 0, o + [0, -1.1, 0])); M.torno([(.02, 0), (.034, .02), (.028, .05), (.05, .09), (.062, .12), (.03, .135), (.001, .135)], 'ouroV', w, False, 14, giro(0, 0, 0, o + [0, .74, 0]))
X = lambda a, r, z=0.: o + np.array([math.sin(a) * r, 1.11 + math.cos(a) * r, z])
M.tubo([X(a, .20) for a in np.linspace(-2.65, 2.65, 15)], [.012, .024, .03, .026, .03, .024, .012], 'ouro', w, False, 8, .62, n=34); M.tubo([X(a, .162) for a in np.linspace(-2.7, 2.7, 13)], .006, 'runa', w, False, 6, n=28)
for i in range(9): a = -1.9 + i * .475; h = (.07, .10, .08, .12, .20, .12, .08, .10, .07)[i]; M.lamina([(-.02, 0), (.02, 0), (.013, h * .5), (0, h), (-.013, h * .5)], .02, 'ouro', w, False, giro(0, 0, -a, X(a, .215)))
for g in (1, -1): M.tubo([o + [g * .03, .84, 0], o + [g * .12, .84, 0], o + [g * .19, .93, 0], o + [g * .30, 1.02, 0], o + [g * .33, 1.16, 0]], [.02, .02, .019, .014, .001], 'ouro', w, False, 8, .6, n=14); M.tubo([o + [g * .05, .80, 0], o + [g * .12, .74, .0], o + [g * .13, .66, .0], o + [g * .085, .64, 0]], [.013, .011, .008, .003], 'ouro', w, False, 7, .7, n=10)
o = W['gem']
for i in range(7):
    a = i / 6 * TAU; b = 0 if i == 0 else .55; h = .15 if i == 0 else .085; q = giro(b * math.cos(a), a, b * math.sin(a), o)
    v = np.array([[0, h, 0], *[[math.cos(j / 5 * TAU) * h * .33, h * .25, math.sin(j / 5 * TAU) * h * .33] for j in range(5)], [0, -h * .8, 0]]); f = [[0, 1 + (j + 1) % 5, 1 + j] for j in range(5)] + [[6, 1 + j, 1 + (j + 1) % 5] for j in range(5)]; M.add(q(v), f, [(v[x][0] + .06 * n_, v[x][1]) for n_, t in enumerate(f) for x in t], 'runa', 'gem', liso=False, esp=False)
if modo == 'ver': S.processa('mago', M, W, ix, [], 'ver', ''); S.ver(dest, [(-22, 8, 5.2, 1.12), (18, 40, 5.0, 1.05), (165, 12, 5.2, 1.12), (-28, 6, 1.9, 1.75)], spp=int(os.environ.get('SPP', 16)))
else: S.processa('mago', M, W, ix, [], 'grava', dest)
