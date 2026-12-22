import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from comum import *; import saida as S; from saida import material
modo, dir, dest = sys.argv[sys.argv.index('--') + 1:][:3]
# Guerreiro: pele de lobo sobre a cabeca e as costas, peito nu, colar de presas, espada de uma mao e escudo redondo
extra = [('wp', 'chest', (0, 0, 0)), ('sp', 'chest', (0, 0, 0)), ('sword', 'handR', (0, -.06, 0)), ('shield', 'handL', (0, -.06, 0))]
W, ix, u = esqueleto(1.9, 1.22, 'm', extra); C = Corpo(dir, W, u, 'm', forca=1.15); M = Modelo(W, ix)
A = dict(metal=1., grao='aco', corBorda='#d5dde8', desgaste=.9); K = dict(grao='couro', desgaste=.9)
material('pele', '#9c6443', 0., .46, 'pele', sujeira=.45); material('cabelo', '#15100d', 0., .55, 'cabelo'); material('olho', '#d9d3c8', 0., .2, var=.05, sujeira=.5); material('iris', '#3a2410', 0., .12, var=.2, sujeira=0.); material('pupila', '#050304', 0., .08, var=0., sujeira=0.)
material('peloE', '#24252b', 0., .85, 'cabelo', var=.5); material('peloM', '#54565e', 0., .85, 'cabelo', cor2='#2c2d33', var=.5); material('peloC', '#a9a69d', 0., .85, 'cabelo', cor2='#6c6b69', var=.35); material('focinho', '#0b0b0d', 0., .35, 'couro'); material('ambar', '#ff6a0c', 0., .15, 'cristal', glow=.10, var=.3); material('orelha', '#4a3b3a', 0., .8, 'pele')
material('couro', '#5b2f16', 0., .55, corBorda='#b07a45', **K); material('couroE', '#2a170d', 0., .6, corBorda='#7a5232', **K); material('camurca', '#7a4522', 0., .85, 'couro', cor2='#4c2712', corBorda='#b98652', desgaste=.6); material('zig', '#4a2411', 0., .65, orn='zigzag', ornCor='#d9b06a', ornRough=.7, relevo=.003, corBorda='#a06a3e', **K); material('corda', '#c39a55', 0., .85, 'cabelo', cor2='#8a642e'); material('branco', '#d9d0bd', 0., .85, 'pano', cor2='#a99e8a')
material('osso', '#d8caa6', 0., .45, 'couro', cor2='#a48d62', corBorda='#f3ead0'); material('pedra', '#8f959c', 0., .5, 'couro', cor2='#5f666e'); material('azulc', '#2d6aa8', 0., .3, var=.2); material('penaB', '#e2dccd', 0., .75, 'cabelo', cor2='#b7ad9a', var=.15); material('penaV', '#a81f1a', 0., .75, 'cabelo', var=.25)
material('aco', '#5a6270', rough=.36, **A); material('acoE', '#2a2e37', rough=.45, **A); material('lamina', '#99a5b6', 1., .24, 'aco', corBorda='#ffffff', desgaste=1.); material('laminaR', '#262b36', 1., .4, 'aco', corBorda='#aab4c6', orn='runas', ornCor='#4fd6ff', ornMetal=0., ornGlow=.5, relevo=-.004)
material('madeira', '#4a2c18', 0., .7, 'couro', cor2='#2b180d', corBorda='#94683c', desgaste=.8); material('couroP', '#6d2a18', 0., .65, 'couro', cor2='#3d150d', corBorda='#a8623a', desgaste=.8); material('tinta', '#d8cdb4', 0., .8, 'pano', cor2='#a39577'); material('sola', '#120e0d', 0., .85, 'couro')
hy, sy, ny, sx = W['hips'][1], W['upArmL'][1], W['neck'][1], W['upArmL'][0]; T3 = ['hips', 'spine', 'chest', .08]; tr = C.tronco; fo = eixo(0); rg = np.random.default_rng(4)
nu(M, C, W, u, 'pele', musculos); sunga(M, C, W, u, 'couroE')
# ---------------------------------------------------------------- cabeca
morfo = [((.016, 1.556, .1), .012, (.003, 0, 0)), ((0, 1.575, .1), .013, (0, 0, -.001)), ((0, 1.527, .097), .016, (0, 0, .001)), ((.055, 1.513, .03), .024, (.006, 0, 0)), ((0, 1.494, .085), .018, (0, -.002, .004)), ((.03, 1.606, .09), .016, (0, -.002, .0035)), ((.05, 1.565, .07), .02, (.002, 0, .002)), ((.05, 1.465, 0), .035, (.010, 0, 0)), ((.03, 1.592, .08), .009, (0, -.0012, 0))]
T, k = cabeca(M, dir, W, u, morfo); H = T(np.array([[0, 1.61, -.006]]))[0]
M.placa(domo(H, np.array([.090, .109, .108]) * k, 0, TAU, lambda s: .50 - .75 * (1 - np.sin(s * TAU)) / 2, cte(1.54)), 24, 6, 'cabelo', 'head', False, .004, None, de(H))
for g in (1, -1):
    for i in range(4): a = g * (1.05 + i * .22); p = H + np.array([math.sin(a) * .094, .03 - i * .01, math.cos(a) * .10]) * k; M.tubo([p, p + [g * .008, -.07, .006], p + [g * .012, -.14 - .02 * i, .012 - .006 * i], p + [g * .004, -.20 - .015 * i, .02 - .01 * i]], [.013, .014, .010, .002], 'cabelo', 'head', False, 6, .6, n=8, torce=.4)
# ---------------------------------------------------------------- lobo: manto de pelo da cabeca as costas
def raio(a, y):
    q = np.interp(y, [sy - .6, sy - .1, sy + .02, sy + .10, H[1] - .06, H[1] + .02, H[1] + .08], [.20, .19, .185, .165, .148, .137, .128]); w = ss(sy + .10, sy + .0, y); corpo = tr.r(a, np.minimum(y, sy - .02)) + .024; return np.where(w > 0, mix(q, np.maximum(corpo, np.minimum(q, .17)), w), q) + .035 * ss(sy - .15, sy - .6, y)
A0 = .70; yB = lambda a: np.interp(np.abs(np.angle(np.exp(1j * a))), [.70, .95, 1.25, 1.55, 1.9, 2.4, 2.8, math.pi], [sy - .17, sy - .13, sy - .0, sy + .04, sy + .01, sy - .34, sy - .55, sy - .62]) + .012 * np.sin(a * 17)
yT = H[1] + .065
def manto(s, t): a = mix(A0 + .22 * (1 - t) * 0, TAU - A0, s); y = mix(yB(a), yT, t); r = raio(a, y); return np.stack([np.sin(a) * r, y, np.cos(a) * r - .012 + .02 * ss(H[1] - .05, H[1] - .2, y) * 0], -1)
iC, iN, iH, i1, i2 = (ix[n] for n in ('chest', 'neck', 'head', 'cape', 'cape2'))
def pman(v):
    y = v[:, 1]; h = ss(ny - .01, H[1] - .05, y); tz = ss(-.02, -.12, v[:, 2]); c1 = ss(sy + .0, sy - .16, y) * tz; c2 = ss(sy - .28, sy - .52, y) * tz; P = np.stack([h, (1 - h) * (1 - c1), (1 - h) * c1 * (1 - c2), (1 - h) * c1 * c2], 1); return np.tile([iH, iC, i1, i2], (len(v), 1)), P
M.placa(manto, 40, 18, 'peloM', pman, False, .012, None, lambda p: p * [1, 0, 1], verso=True, res=.9)
for j in range(15):
    n = 38 if j < 11 else 30
    for i in range(n):
        s = (i + .5 * (j % 2) + rg.normal(0, .18)) / (n - .5); s = min(max(s, .004), .996); t = 1 - (j + rg.random() * .6) / 14.6; t = max(t, .0); p = manto(np.array([s, s]), np.array([t, max(t - .06, -.02)])); d = p[1] - p[0]; nn = p[0] * [1, 0, 1]; nn /= np.linalg.norm(nn); costas = -math.cos(mix(A0, TAU - A0, s)); borda = min(s, 1 - s) < .05
        m = 'peloC' if borda or (costas < .1 and rg.random() < .35) else 'peloE' if costas > .55 and rg.random() < .75 else 'peloM' if rg.random() < .7 else 'peloE'; L = .085 + .045 * rg.random() + (.03 if t < .1 else 0); tufo(M, p[0], d / np.linalg.norm(d) + rg.normal(0, .19, 3) + nn * .10, nn, L, .013 + .005 * rg.random(), m, pman, seg=3, cai=.2)
for i in range(44): s = (i + rg.random()) / 44; p = manto(np.array([s, s]), np.array([1., .93])); nn = nrm(p[0] * [1, 0, 1]); tufo(M, p[0] - nn * .010 + [0, .016, 0], [nn[0] * .35, -1, nn[2] * .35], nn, .10, .017, 'peloE' if rg.random() < .6 else 'peloM', pman, cai=.1)
# cranio e focinho do lobo
Q = H + np.array([0, .088, .012]) * k; F = lambda x, y, z: Q + np.array([x, y, z])
M.esfera(Q + [0, .0, -.015], (.112, .078, .132), 'peloM', 'head', False, 24); M.esfera(F(0, .018, .085), (.078, .050, .062), 'peloM', 'head', False, 18)
def foc(s, t): a = s * TAU; z = mix(.075, .232, t); rx = np.interp(t, [0, .35, .8, 1], [.066, .046, .036, .018]); ry = np.interp(t, [0, .35, .8, 1], [.046, .036, .029, .014]); yc = np.interp(t, [0, .4, 1], [.002, -.010, -.022]); return F(0, 0, 0) + np.stack([np.sin(a) * rx, yc + np.cos(a) * ry, z], -1)
M.grade(foc, 20, 10, 'peloC', 'head', False, fechaS=True); M.placa(lambda s, t: foc((s - .5) * .34, t * .93) + [0, .004, 0], 6, 9, 'peloE', 'head', False, .004, None, lambda p: p * 0 + [0, 1, 0]); M.esfera(F(0, -.012, .236), (.021, .016, .016), 'focinho', 'head', False, 12)
for g in (1, -1):
    M.esfera(F(g * .043, .024, .125), (.0125, .010, .010), 'ambar', 'head', False, 10); M.tubo([F(g * .018, .036, .142), F(g * .042, .043, .132), F(g * .070, .042, .098)], [.007, .012, .006], 'peloE', 'head', False, 7, .7, n=8); M.tubo([F(g * .026, .015, .138), F(g * .045, .012, .128), F(g * .062, .020, .108)], .0035, 'focinho', 'head', False, 5, n=7)
    M.tubo([F(g * .012, -.041, .228), F(g * .030, -.045, .19), F(g * .044, -.044, .14), F(g * .062, -.05, .09)], [.004, .006, .006, .004], 'focinho', 'head', False, 6, n=10)
    for z, L in ((.215, .034), (.198, .016), (.18, .018), (.162, .015), (.146, .014)): x = np.interp(z, [.14, .22], [.043, .020]); M.tubo([F(g * x, -.040, z), F(g * (x + .002), -.040 - L * .55, z + .002), F(g * (x - .001), -.040 - L, z - .003)], [.0062 if L > .03 else .0045, .0045, .0004], 'osso', 'head', False, 6, n=5)
    e = F(g * .068, .052, -.018); R_ = giro(-.18, g * .5, -g * .30, e)
    M.placa(lambda s, t: R_(np.stack([(s - .5) * .080 * (1 - t) ** .75 * (1 + .25 * np.sin(t * 3)), t * .115, -.030 * (np.abs(2 * s - 1)) ** 0 + .030 * np.cos((s - .5) * math.pi) * -(1 - t)], -1)), 6, 8, 'peloE', 'head', False, .010, None, lambda p: p * 0 + [0, 0, -1], verso=True)
    M.placa(lambda s, t: R_(np.stack([(s - .5) * .054 * (1 - t) ** .75, .008 + t * .088, -.012 - .016 * np.cos((s - .5) * math.pi) * (1 - t)], -1)), 4, 6, 'orelha', 'head', False, .003, None, lambda p: p * 0 + [0, 0, 1])
    for i in range(6): t = i / 6; p = R_(np.array([[g * .038 * (1 - t) ** .75, t * .11, -.02]]))[0]; tufo(M, p, [g * .3, 1, 0], [g, 0, .2], .035, .008, 'peloM', 'head')
for i in range(330): # pelo do cranio: da testa para tras
    b, e = (rg.random() - .5) * TAU, rg.random() * 1.45 - .15; d = np.array([math.sin(b) * math.cos(e), math.sin(e), math.cos(b) * math.cos(e)]); p = Q + [0, .0, -.012] + d * [.110, .077, .130]
    if d[2] > .82 and abs(d[0]) < .5: continue
    v = np.array([d[0] * .5, .1 - 1.1 * ss(.3, -.7, d[2]), -1. + 1.1 * ss(-.4, -1, d[2])]); v -= d * (v @ d); tufo(M, p, v, d, .045 + .02 * rg.random(), .012, 'peloE' if abs(d[0]) < .35 or rg.random() < .3 else 'peloM', 'head', cai=.3)
for g in (1, -1):
    for i in range(16): t = i / 15; p = F(g * (.066 + .035 * t), -.012 - .05 * t, .105 - .085 * t); tufo(M, p, [g * .55, -.75, -.25], [g, .1, .3], .060, .013, 'peloC' if i % 3 else 'peloM', 'head', cai=.2)
    for i in range(10): t = i / 9; tufo(M, foc(np.array([.5 + g * -.27]), np.array([.05 + .75 * t]))[0], [g * .35, -.25, -1], [g, 0, .1], .028, .007, 'peloC', 'head', cai=.2)
# ---------------------------------------------------------------- colares
for y, d, m in ((ny + .040, .004, 'couro'), (ny + .024, .005, 'couroE'), (ny + .008, .005, 'couro')): a = np.linspace(0, TAU, 37); M.tubo(tr.p(a, y - .012 * np.cos(a), d), .0085, m, ['chest', 'neck', .05], False, 6, n=48)
def colar(a, desce, d=.012): f = np.abs(a) / math.pi; h = mix(sy - desce, ny + .015, ss(0, .62, f)); return tr.p(a, np.minimum(h, sy + .015), d) * [1, 0, 1] + np.stack([a * 0, h, a * 0], -1) if 0 else tr.p(a, h, d)
a = np.linspace(-2.6, 2.6, 41); c = colar(a, .125, .010); M.tubo(c, .0045, 'couroE', 'chest', False, 5, n=60)
for i, b in enumerate(np.linspace(-1.12, 1.12, 13)):
    p = colar(np.array([b]), .125, .013)[0]
    if abs(b) < .1: continue
    n_ = np.array([math.sin(b), .1, math.cos(b)]); L = .040 - .008 * abs(b); M.tubo([p + [0, .003, 0], p + [math.sin(b) * .004, -L * .55, 0] + n_ * .008, p + [-math.sin(b) * .008, -L, 0] + n_ * .003], [.0072, .0062, .0006], 'osso', 'chest', False, 6, n=6); q = colar(np.array([b + .09]), .125, .013)[0]; M.esfera(q, .0085, 'azulc' if i % 2 else 'pedra', 'chest', False, 7)
p = colar(np.array([0.]), .125, .020)[0]; M.esfera(p + [0, -.022, .002], (.027, .023, .011), 'pedra', 'chest', False, 14); M.torno([(.024, -.004), (.030, 0), (.024, .004)], 'couroE', 'chest', False, 16, giro(math.pi / 2, 0, 0, p + [0, -.022, .004])); [tufo(M, p + [(i - 3) * .0055, -.040, .004], [(i - 3) * .10, -1, .10], [0, 0, 1], .055 - .004 * abs(i - 3), .0075, 'camurca', 'chest') for i in range(7)]
# ---------------------------------------------------------------- bracos: faixa bordada com franja, cordas no punho
ar, ey, wy, fa = C.arm, W['loArmL'][1], W['handL'][1], eixo(sx); by = mix(sy, ey, .52)
M.placa(sup(ar, 0, TAU, cte(by), cte(by + .058), .008), 26, 2, 'zig', 'upArmL', True, .006, None, fa, ornrep=(3, 1)); [M.placa(sup(ar, 0, TAU, cte(y), cte(y + .010), .012), 24, 1, m, 'upArmL', True, .005, None, fa) for y, m in ((by - .004, 'couro'), (by + .056, 'branco'))]
a = np.linspace(0, TAU, 40); franja(M, ar.p(a, by + .002, .010), .085, 'camurca', 'upArmL', True, 34, .014, lambda p: (p - [sx, 0, 0]) * [1, 0, 1], rg)
for i in range(5): a = np.linspace(0, TAU, 22) + i; M.tubo(ar.p(a, wy + .018 + i * .0165 + .003 * np.sin(a), .008), .0092, 'corda', 'loArmL', True, 6, n=30, torce=8.)
M.placa(sup(ar, 0, TAU, cte(ey - .075), cte(ey - .058), .006), 18, 1, 'couroE', 'loArmL', True, .004, None, fa); punho(M, W, u, 'pele', 1.0)
# ---------------------------------------------------------------- cinto, tanga e penas
M.placa(sup(tr, 0, TAU, lambda s: hy + .012 - .012 * np.cos(s * TAU), lambda s: hy + .062 - .012 * np.cos(s * TAU), .024), 40, 2, 'couro', 'hips', False, .008, (.006, .005, 'couroE'), fo, bordas='13'); sp = segue_pernas(ix, W, u)
def tab(z0, L, larg, inv=1): return lambda s, t: np.stack([(s - .5) * larg * (1 + .10 * (1 - t)), hy + .055 - (1 - t) * L, inv * (z0 + (1 - t) * .06 + np.sin(s * math.pi) * .014 + dobras(s, t, 1.4, .010))], -1)
z0 = tr.r(0, hy) + .035; pano(M, tab(z0, .47, .25), 14, 16, 'camurca', sp, friso=(.008, .005, 'couro'), gros=.007); b = tab(z0, .47, .25)(np.linspace(0, 1, 30), np.zeros(30)); franja(M, b, .085, 'camurca', sp, False, 24, .012, None, rg)
z1 = tr.r(math.pi, hy) + .03; pano(M, tab(z1, .50, .30, -1), 14, 14, 'camurca', sp, tras=True, friso=(.008, .005, 'couro'), gros=.007); b = tab(z1, .50, .30, -1)(np.linspace(0, 1, 30), np.zeros(30)); franja(M, b, .085, 'camurca', sp, False, 26, .012, lambda p: (0, 0, -1), rg)
M.placa(lambda s, t: tab(z0 + .008, .085, .262)(s, t), 12, 4, 'couro', sp, False, .006, (.006, .004, 'couroE'), lambda p: p * 0 + [0, 0, 1])
for g in (1, -1):
    c = np.array([g * .055, hy - .012, z0 + .038]); M.torno([(0, .010), (.012, .009), (.024, .004), (.026, 0), (.020, -.004)], 'aco', sp, False, 18, giro(math.pi / 2, 0, 0, c)); M.esfera(c + [0, 0, .009], .009, 'acoE', sp, False, 8)
    for i, (rz, L) in enumerate(((.20, .125), (-.12, .145))): X = giro(math.pi - .22, 0, g * rz + (0.), c + [g * .004, -.018, .012 + .006 * i]); pena(M, X, L, .032, ('penaB', 'penaB', 'penaV', 'osso'), sp, falha=i, curva=-.10, seg=8)
# ---------------------------------------------------------------- pernas: botas de couro e pelo amarradas com corda
lg, ky, ay, lx = C.leg, W['loLegL'][1], W['footL'][1], W['upLegL'][0]; fl = eixo(lx)
M.placa(sup(lg, 0, TAU, cte(ay + .01), lambda s: ky - .105 + .012 * np.sin(s * TAU * 3), .012, extra=lambda s, t, a, h: .004 * np.sin(h * 95 + 2 * a)), 22, 12, 'couro', 'loLegL', True, .007, None, fl); M.placa(sup(lg, 0, TAU, cte(ky - .13), cte(ky - .085), .020), 22, 2, 'peloM', 'loLegL', True, .012, None, fl)
for j in range(2):
    for i in range(16): a = (i + .5 * j) / 16 * TAU; p = lg.p(a, ky - .088 - .03 * j, .030); n_ = np.array([math.sin(a), 0, math.cos(a)]); tufo(M, p, n_ * .35 + [0, -1, 0], n_, .085, .019, ('peloM', 'peloC', 'peloE')[(i + j) % 3], 'loLegL', True)
for i in range(4): a = np.linspace(0, TAU, 20); M.tubo(lg.p(a, ay + .05 + i * .062 + .012 * np.sin(a), .021), .0068, 'corda', 'loLegL', True, 5, n=26, torce=6.)
pe(M, W, u, 'couro', 'sola', 1.0, None, None)
# ---------------------------------------------------------------- espada de uma mao (punho na origem, lamina em +z)
w0 = W['sword']; Z = lambda v: np.stack([v[:, 0], v[:, 2], v[:, 1]], 1) + w0; w = 'sword'
pf = [(.036, .105), (.040, .20), (.036, .34), (.040, .55), (.052, .74), (.050, .84), (.030, .96), (0, 1.07)]; M.lamina(pf + [(-x, y) for x, y in pf[::-1][1:]], .028, 'lamina', w, False, Z, .5)
for g in (1, -1): M.placa(lambda s, t: np.stack([(s - .5) * np.interp(t, [0, .8, 1], [.028, .030, .004]), g * (.0165 + .002 * bico(s) - .008 * ss(.85, 1, t)), .12 + t * .66], -1) + w0, 3, 12, 'laminaR', w, False, .006, None, lambda p: p * 0 + [0, g, 0], ornrep=(.3, 1.6))
M.tubo([w0 + [0, 0, -.115], w0 + [0, 0, .075]], [.017, .020, .018, .020, .018], 'couroE', w, False, 10, n=14, torce=1.); [M.tubo([w0 + [0, 0, z - .006], w0 + [0, 0, z + .006]], .0225, 'corda', w, False, 10, n=3) for z in (-.10, .07)]
for g in (1, -1): M.tubo([w0 + [0, 0, .092], w0 + [g * .055, 0, .088], w0 + [g * .105, 0, .11], w0 + [g * .135, 0, .165]], [.024, .021, .015, .001], 'osso', w, False, 8, .8, n=12)
M.torno([(.020, -.012), (.032, -.008), (.034, .006), (.022, .014)], 'aco', w, False, 14, giro(math.pi / 2, 0, 0, w0 + [0, 0, .095])); M.esfera(w0 + [0, 0, -.14], (.027, .027, .030), 'aco', w, False, 12); M.tubo([w0 + [0, 0, -.16], w0 + [.0, .012, -.20], w0 + [0, .004, -.24]], [.012, .009, .001], 'osso', w, False, 7, n=7)
for i in range(3): X = giro(-math.pi / 2 - .3 + .25 * i, .5 * i, 0, w0 + [.012, -.012, -.14]); pena(M, X, .12, .022, ('penaB', 'penaB', 'penaV', 'osso'), w, falha=i, seg=6)
# ---------------------------------------------------------------- escudo redondo (frente = -y do punho esquerdo, cima = +z)
c0 = W['shield'] + [0, -.045, 0]; w = 'shield'; R = .37; prof = lambda r: -.018 - .085 * (1 - (r / R) ** 2)
def disco(r0, r1, d=0.): return lambda s, t: (lambda a, r: c0 + np.stack([np.sin(a) * r, prof(r) - d, np.cos(a) * r], -1))(s * TAU, mix(r1, r0, t))
fr = lambda p: p * 0 + [0, -1, 0]
M.placa(disco(.02, R), 40, 9, 'madeira', w, False, .016, None, fr, verso=True, ornrep=(1, 1)); M.placa(disco(.06, R * .97, .004), 40, 8, 'couroP', w, False, .004, None, fr); M.placa(disco(.235, .315, .010), 44, 2, 'zig', w, False, .005, None, fr, ornrep=(6, 1))
a = np.linspace(0, TAU, 49); M.tubo(np.stack([np.sin(a) * R, prof(R) * 0 - .016 + a * 0, np.cos(a) * R], -1) + c0, .017, 'aco', w, False, 8, n=60)
for i in range(4): b = i / 4 * TAU + TAU / 8; q = np.linspace(.08, R, 7); M.fita(np.stack([np.sin(b) * q, prof(q) - .010, np.cos(b) * q], -1) + c0, np.tile([0, -1., 0], (7, 1)), .034, .008, 'acoE', w, False); [M.esfera(c0 + [math.sin(b) * r, prof(r) - .020, math.cos(b) * r], (.011, .008, .011), 'aco', w, False, 8) for r in (.15, .225, .33)]
for i in range(-1, 2): q = np.linspace(-1, 1, 9); M.fita(np.stack([i * .062 + q * .045, prof(np.hypot(i * .062 + q * .045, q * .155)) - .008, q * .165], -1) + c0, np.tile([0, -1., 0], (9, 1)), np.interp(q, [-1, -.3, 1], [.004, .026, .008]), .004, 'tinta', w, False)
M.torno([(.085, .0), (.082, .014), (.066, .040), (.040, .060), (.016, .068), (.012, .10), (.001, .128)], 'aco', w, False, 24, giro(math.pi, 0, 0, c0 + [0, prof(0) + .012, 0])); M.torno([(.080, -.004), (.100, .002), (.100, .010), (.080, .016)], 'acoE', w, False, 24, giro(math.pi, 0, 0, c0 + [0, prof(0) + .008, 0]))
for i in range(5): b = math.pi + (i - 2) * .30; o = c0 + [math.sin(b) * (R + .004), -.022, math.cos(b) * (R + .004)]; m_ = olhar((math.sin(b) * .5, -.10, -1), (0, -1, 0)); pena(M, lambda v, o=o, m_=m_: v @ m_.T + o, .17 - .02 * abs(i - 2), .036, ('penaB', 'penaB', 'penaV' if i % 2 == 0 else 'peloE', 'osso'), w, falha=i, seg=7)
for i in range(22): b = (i + .5) / 22 * TAU; (abs(math.cos(b)) > -1) and tufo(M, c0 + [math.sin(b) * R * .985, -.002, math.cos(b) * R * .985], [math.sin(b), .10, math.cos(b)], [0, 1, 0], .055, .019, 'peloM' if i % 2 else 'peloE', w, cai=0)
M.tubo([W['shield'] + [0, 0, -.085], W['shield'] + [0, 0, .085]], .014, 'couroE', w, False, 8, n=6); [M.tubo([W['shield'] + [0, 0, g * .085], W['shield'] + [0, -.045, g * .11]], .012, 'acoE', w, False, 7, n=4) for g in (1, -1)]
if modo == 'ver': S.processa('guerreiro', M, W, ix, [], 'ver', ''); S.ver(dest, [(-22, 8, 4.9, 1.03), (18, 40, 4.7, 1.0), (165, 12, 4.9, 1.03), (-28, 8, 1.6, 1.78)], spp=int(os.environ.get("SPP", 16)))
else: S.processa('guerreiro', M, W, ix, [], 'grava', dest)
