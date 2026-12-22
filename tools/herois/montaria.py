import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from comum import *; import saida as S; from saida import material
modo, dir, dest = sys.argv[sys.argv.index('--') + 1:][:3]
# Montaria: fera de pelo cinza com armadura vermelha e dourada, elmo de dragao, sela de couro. Ossos na mesma ordem de src/actors/npcs/fera.ts
OS = [('body', None, (0, 1.12, 0)), ('chest', 'body', (0, .05, .46)), ('neck', 'chest', (0, .16, .32)), ('head', 'neck', (0, .02, .34)), ('jaw', 'head', (0, -.10, .10)), ('t1', 'body', (0, .10, -.78)), ('t2', 't1', (0, -.10, -.36)), ('t3', 't2', (0, -.16, -.36)), ('t4', 't3', (0, -.06, -.38))]
for q, g in (('L', 1), ('R', -1)):
    OS += [('aF' + q, 'chest', (g * .27, -.10, .06)), ('bF' + q, 'aF' + q, (g * .02, -.42, -.08)), ('cF' + q, 'bF' + q, (0, -.45, .06)), ('aB' + q, 'body', (g * .26, -.04, -.52)), ('bB' + q, 'aB' + q, (g * .02, -.40, .14)), ('cB' + q, 'bB' + q, (0, -.32, -.24))]
W, ix = {}, {}
for i, (n, p, o) in enumerate(OS): W[n] = np.array(o, float) + (W[p] if p else 0); ix[n] = i
M = Modelo(W, ix); rg = np.random.default_rng(11)
material('pelo', '#6d6d78', 0., .85, 'cabelo', cor2='#43434e', var=.35, sujeira=.8); material('peloC', '#9a9aa4', 0., .85, 'cabelo', cor2='#6c6c77', var=.35); material('peloE', '#3c3c46', 0., .85, 'cabelo', cor2='#24242c', var=.35); material('pata', '#55555f', 0., .75, 'couro', cor2='#34343c', var=.3); material('garra', '#a9a59c', 0., .32, 'couro', cor2='#5c5850', corBorda='#e8e4d8')
K = dict(metal=.75, grao='aco', desgaste=.75, sujeira=.8); material('verm', '#a5140b', rough=.36, corBorda='#ff7a4a', cor2='#6b0a08', **K); material('vermO', '#a5140b', rough=.36, corBorda='#ff7a4a', cor2='#6b0a08', orn='voluta', ornCor='#e2a22c', ornMetal=1., ornRough=.26, relevo=.008, **K); material('vermE', '#4e0a0a', rough=.45, corBorda='#b0452c', **K); material('ouro', '#dc9a26', 1., .28, 'aco', corBorda='#ffe9a0', desgaste=.8, cor2='#a06414', sujeira=.8)
material('sela', '#4a1412', 0., .5, 'couro', cor2='#2c0a0a', corBorda='#9a4a34', desgaste=.8); material('manta', '#5c1016', 0., .8, 'pano', orn='losango', ornCor='#b98a34', ornRough=.55, relevo=.003); material('cinta', '#2a1814', 0., .6, 'couro', corBorda='#7a5236', desgaste=.8); material('boca', '#2a0c0c', 0., .5, 'pele'); material('olho', '#ffb020', 0., .2, 'cristal', glow=.55); material('dente', '#e6dcc0', 0., .3, 'couro', cor2='#a8986c')
# ---------------------------------------------------------------- corpo: secoes ao longo de z
Z = np.array([-.92, -.86, -.72, -.50, -.25, .05, .30, .50, .66, .80, .95, 1.10, 1.20]); RX = np.array([.03, .15, .26, .31, .275, .275, .315, .335, .29, .22, .175, .155, .10]); RT = np.array([.03, .16, .25, .30, .27, .27, .32, .35, .33, .27, .21, .18, .10]); RB = np.array([.03, .16, .26, .28, .25, .29, .34, .36, .32, .26, .21, .17, .10]); CY = np.array([1.14, 1.14, 1.12, 1.11, 1.12, 1.11, 1.12, 1.15, 1.20, 1.26, 1.30, 1.32, 1.33])
from numpy import interp
def B(a, z, d=0.): # a = 0 em cima, + para a esquerda do bicho
    c, s_ = np.cos(a), np.sin(a); zz = np.asarray(z, float); g = lambda T: (interp(zz - .03, Z, T) + interp(zz, Z, T) * 2 + interp(zz + .03, Z, T)) / 4; r = np.where(c > 0, g(RT), g(RB)); return np.stack([s_ * (g(RX) + d) * (1 - .10 * np.clip(-c, 0, 1)), g(CY) + c * (r + d), zz + 0 * c], -1)
def fora(p): return np.stack([p[:, 0], p[:, 1] - interp(p[:, 2], Z, CY), p[:, 0] * 0], -1)
esp_ = ['t1', 'body', 'chest', 'neck', 'head', .13]
M.grade(lambda s, t: B(s * TAU, mix(-.92, 1.2, t)) + (fora(B(s * TAU, mix(-.92, 1.2, t))) * (.03 * np.sin(s * TAU * 5 + t * 40) * np.sin(t * 60))[:, None]) * .35, 36, 44, 'pelo', esp_, False, fechaS=True, res=1.0)
def pelagem(n, F, L, r, w, mats=('pelo', 'pelo', 'peloC', 'peloE'), queda=.5):
    for i in range(n): p, n_, d = F(rg.random(), rg.random()); tufo(M, p, nrm(np.array(d) + n_ * .28 + rg.normal(0, .16, 3)), n_, L * (.75 + .5 * rg.random()), r, mats[rg.integers(len(mats))], w, True, seg=4, cai=queda)
def pc(a0, a1, z0, z1):
    def F(u, v): a, z = mix(a0, a1, u), mix(z0, z1, v); p = B(np.array([a]), np.array([z])); return p[0], nrm(fora(p))[0], np.array([0, -.35, -1.])
    return F
pelagem(120, pc(1.1, 3.14, -.75, .35), .12, .022, esp_); pelagem(90, pc(.5, 3.1, .55, 1.12), .15, .024, esp_, ('peloC', 'pelo', 'peloC', 'pelo')); pelagem(50, pc(.0, 1.5, -.90, -.55), .13, .024, esp_)
# ---------------------------------------------------------------- pernas
def perna(q, pts, r, w): return M.tubo(pts, r, 'pelo', w, True, 12, 1.15, n=26)
f0, f1, f2 = W['aFL'], W['bFL'], W['cFL']; b0, b1, b2 = W['aBL'], W['bBL'], W['cBL']; wF, wB = ['aFL', 'bFL', 'cFL', .07], ['aBL', 'bBL', 'cBL', .07]
PF = [f0 + [-.05, .20, -.02], f0 + [.0, -.02, 0], f0 + [.02, -.24, -.05], f1, f1 + [0, -.22, .02], f2 + [0, .06, 0], f2 + [0, -.06, .03]]; PB = [b0 + [-.15, .13, .02], b0 + [-.005, -.03, .03], b0 + [.02, -.24, .10], b1 + [0, -.02, 0], b1 + [0, -.18, -.14], b2 + [0, .02, 0], b2 + [0, -.16, .06], b2 + [0, -.26, .09]]
perna('F', PF, [.10, .165, .145, .105, .088, .082, .10], wF); perna('B', PB, [.08, .185, .175, .115, .080, .072, .078, .095], wB)
def pp(P, r, t0, t1):
    c = spline(np.array(P, float), 60)
    def F(u, v): i = int(mix(t0, t1, v) * 58); a = u * TAU; n_ = np.array([math.sin(a), 0, math.cos(a)]); return c[i] + n_ * np.interp(i / 59, np.linspace(0, 1, len(r)), r) * .95, n_, np.array([0, -1., -.25])
    return F
RF, RB_ = [.10, .165, .145, .105, .088, .082, .10], [.08, .185, .175, .115, .080, .072, .078, .095]
pelagem(75, pp(PF, RF, .15, .95), .10, .020, wF); pelagem(95, pp(PB, RB_, .12, .92), .11, .021, wB)
def patas(c, w): # c = centro do pe no chao
    M.esfera(c + [0, .055, .02], (.115, .075, .15), 'pata', w, True, 14)
    for i, x in enumerate((-.078, -.027, .027, .078)):
        z = .155 - abs(x) * .45; M.esfera(c + [x, .048, z], (.036, .044, .062), 'pata', w, True, 8); M.tubo([c + [x, .066, z + .03], c + [x * 1.08, .062, z + .092], c + [x * 1.12, .006, z + .135]], [.020, .016, .001], 'garra', w, True, 6, n=6)
    for i in range(16): a = i / 16 * TAU; n_ = np.array([math.sin(a), 0, math.cos(a)]); tufo(M, c + [n_[0] * .095, .125, n_[2] * .10 + .01], n_ * .5 + [0, -1, 0], n_, .08, .020, ('pelo', 'peloC')[i % 2], w, True, cai=.2)
patas(np.array([f2[0], 0, f2[2] + .05]), 'cFL'); patas(np.array([b2[0], 0, b2[2] + .11]), 'cBL')
# ---------------------------------------------------------------- pecas da armadura
fr = (.022, .012, 'ouro')
def chama(cont, T, w, g=.028, esp=True, miolo=.70, mat='verm'): # lamina vermelha com borda de ouro: contorno grande dourado + miolo vermelho mais grosso
    q = np.array(cont, float); c = q.mean(0); M.lamina(q, g, 'ouro', w, esp, T, chanfro=.18); M.lamina(c + (q - c) * miolo, g * 1.7, mat, w, esp, T, chanfro=.18)
def base(p, y, n): # matriz: y = direcao da ponta, z local = normal da chapa
    y = nrm(np.array(y, float)); z = np.array(n, float); z = nrm(z - y * (z @ y)); x = np.cross(y, z); R = np.stack([x, y, z]); return lambda v: np.asarray(v) @ R + np.array(p)
def casco(a0, a1, z0, z1, d, mat, w, ns=12, nt=10, ponta=0., esp=True, incha=.03, orn=(2, 1), bordas='1234', onda=0., d1=None): # chapa sobre o corpo; ponta = bico para tras na borda z0
    def F(s, t): a = mix(a0, a1, s); z = mix(z0 - ponta * (1 - np.abs(2 * s - 1)) - onda * np.abs(np.sin(s * math.pi * 3)), z1, t); return B(a, z, mix(d if d1 is None else d1, d, t) + incha * np.sin(math.pi * np.clip(s, 0, 1)) * np.sin(math.pi * np.clip(t, 0, 1)))
    return M.placa(F, ns, nt, mat, w, esp, .014, fr, fora, ornrep=orn, bordas=bordas)
casco(.22, 1.95, .16, .70, .035, 'vermO', 'chest', 16, 14, ponta=.10, incha=.045, orn=(3, 2)); casco(.40, 1.45, .28, .60, .085, 'verm', 'chest', 12, 8, ponta=.06, incha=.03, orn=(1, 1))
casco(1.2, 3.14159, .46, .80, .030, 'verm', 'chest', 14, 8, ponta=.0, incha=.02, bordas='13'); casco(-.42, .42, -.60, -.36, .040, 'vermO', 'body', 10, 6, ponta=.05, esp=False, orn=(2, 1)); casco(-.48, .48, .30, .66, .060, 'verm', 'chest', 12, 7, ponta=.09, esp=False, incha=.02)
casco(.38, 1.75, -.80, -.36, .040, 'vermO', 'body', 14, 10, ponta=.10, incha=.05, orn=(3, 2)); casco(-.55, .55, -.84, -.60, .035, 'verm', 'body', 10, 6, ponta=.06, esp=False)
# espinhos altos das ancas e dos ombros
ALTO = [(-.075, 0), (.085, 0), (.115, .16), (.070, .30), (.060, .42), (.0, .66), (-.035, .46), (-.10, .36), (-.055, .24), (-.105, .12)]
for a, z, L, d, tr_ in ((.62, -.52, 1.0, (.34, 1, -.62), 'body'), (.95, -.68, .74, (.62, .8, -.80), 'body'), (.62, .30, .62, (.50, .8, -.72), 'chest'), (1.05, .30, .50, (.95, .55, -.75), 'chest')):
    p = B(np.array([a]), np.array([z]), .02)[0]; chama(np.array(ALTO) * L, base(p, d, (1, .35, .25)), tr_, .034 * (.6 + .4 * L)); M.esfera(p + [0, .01, 0], .055 * (.6 + .5 * L), 'ouro', tr_, True, 10)
# juba de laminas em volta do pescoco (tres coroas)
LAM = [(-.070, 0), (.070, 0), (.085, .10), (.045, .22), (.0, .36), (-.045, .22), (-.085, .10)]
for z, n, L, ab, d, w in ((.70, 6, 1.12, .62, .045, ['chest', 'neck', .10]), (.88, 6, .98, .66, .045, 'neck'), (1.04, 5, .84, .72, .045, ['neck', 'head', .10])):
    for i in range(n):
        a = (i + (.0 if n == 6 else .0)) / (n - 1) * 2.25; meio = i == 0; p = B(np.array([a]), np.array([z]), d)[0]; n_ = np.array([math.sin(a), math.cos(a), 0]); chama(np.array(LAM) * [1.12, 1.] * (L * (1.08 if i % 2 == 0 else .92)), base(p, n_ * ab + [0, 0, -1], n_ + np.array([0, 0, ab])), w, .026, esp=not meio, miolo=.72, mat='verm' if (i + n) % 2 else 'vermE')
    b_ = np.linspace(-2.45, 2.45, 33); M.fita(B(b_, b_ * 0 + z + .02, d + .012), nrm(fora(B(b_, b_ * 0 + z))), .034, .016, 'ouro', w, False)
# ---------------------------------------------------------------- cabeca: elmo de dragao
H = W['head']; hz = np.array([1.06, 1.16, 1.28, 1.40, 1.52, 1.64, 1.75, 1.83, 1.87]); hw = np.array([.15, .185, .185, .155, .115, .088, .070, .045, .008]); ht = np.array([1.50, 1.535, 1.525, 1.475, 1.39, 1.325, 1.29, 1.235, 1.17]); hb = np.array([1.27, 1.25, 1.24, 1.235, 1.225, 1.215, 1.20, 1.165, 1.13])
def E(a, z, d=0.): # casco do elmo, secao angulosa com quina no alto
    c, s_ = np.cos(a), np.sin(a); w_, t_, b_ = interp(z, hz, hw), interp(z, hz, ht), interp(z, hz, hb); m = mix(b_, t_, .28); x = np.sign(s_) * np.abs(s_) ** .80 * (w_ + d); y = np.where(c > 0, m + np.abs(c) ** 1.15 * (t_ - m + d), m - np.abs(c) * (m - b_ + d)); return np.stack([x, y, z + 0 * c], -1)
fe = lambda p: np.stack([p[:, 0], p[:, 1] - interp(p[:, 2], hz, mix(hb, ht, .28)), p[:, 0] * 0 + .05], -1)
M.grade(lambda s, t: E(s * TAU, mix(1.06, 1.87, t), -.012), 28, 26, 'peloE', 'head', False, fechaS=True)
M.placa(lambda s, t: E(mix(-1.62, 1.62, s), mix(1.10, 1.868, t), .010 + .012 * ss(.5, 1, t)), 28, 24, 'verm', 'head', False, .016, fr, fe, bordas='1234')
M.placa(lambda s, t: E(mix(-.42, .42, s), mix(1.24, 1.80, t), .030 + .008 * np.cos((s - .5) * math.pi)), 8, 16, 'vermO', 'head', False, .014, fr, fe, ornrep=(1, 2))
zj = np.array([1.14, 1.30, 1.48, 1.64, 1.76, 1.80]); wj = np.array([.135, .125, .09, .066, .042, .010]); yj = np.array([1.17, 1.155, 1.15, 1.145, 1.15, 1.165]); caj = lambda s, t: (lambda a, z: np.stack([np.sin(a) * interp(z, zj, wj), interp(z, zj, yj) + .045 - np.cos(a) * -.0 - (.075 * np.cos(a * .5) ** 2) * (1 - .35 * t), z], -1))(mix(-math.pi * .98, math.pi * .98, s), mix(1.14, 1.80, t))
M.placa(caj, 16, 14, 'vermE', 'jaw', False, .012, fr, lambda p: np.stack([p[:, 0], p[:, 1] - 1.21, p[:, 0] * 0], -1), bordas='24', verso=True); M.placa(lambda s, t: np.stack([(s - .5) * 1.7 * interp(mix(1.16, 1.76, t), zj, wj), mix(1.185, 1.180, t) + .012 * np.cos((s - .5) * 3), mix(1.16, 1.76, t)], -1), 6, 10, 'boca', 'jaw', False, .01, None, lambda p: p * 0 + [0, 1, 0])
for i in range(6): z = 1.40 + i * .066; x = interp(z, hz, hw) * .86; y = interp(z, hz, hb); M.tubo([[x, y + .014, z], [x * 1.02, y - .03, z + .006], [x, y - (.085 if i == 4 else .055), z + .012]], [.013, .011, .001], 'dente', 'head', True, 6, n=4); xj = interp(z - .02, zj, wj) * .86; M.tubo([[xj, 1.17, z - .03], [xj, 1.225 if i != 5 else 1.24, z - .026]], [.010, .001], 'dente', 'jaw', True, 6, n=3)
M.tubo([[0, 1.10, 1.70], [0, 1.06, 1.74], [0, .97, 1.75]], [.030, .022, .002], 'verm', 'jaw', False, 6, n=6); M.tubo([[.04, 1.10, 1.60], [.05, 1.06, 1.62], [.055, .985, 1.60]], [.024, .018, .002], 'verm', 'jaw', True, 6, n=6)
for i, z in enumerate((1.30, 1.36, 1.42)): pass
M.esfera([.122, 1.375, 1.455], (.030, .024, .040), 'olho', 'head', True, 12); M.tubo([[.105, 1.415, 1.53], [.150, 1.420, 1.45], [.180, 1.440, 1.36], [.205, 1.50, 1.24]], [.010, .024, .026, .004], 'ouro', 'head', True, 7, n=12); M.tubo([[.098, 1.335, 1.54], [.140, 1.330, 1.46], [.168, 1.35, 1.37]], [.006, .015, .008], 'ouro', 'head', True, 7, n=9); M.esfera([.052, 1.265, 1.795], (.014, .010, .016), 'peloE', 'head', True, 8)
CH = [(-.045, 0), (.045, 0), (.062, .10), (.030, .17), (.036, .26), (.0, .42), (-.028, .27), (-.060, .19), (-.030, .10)] # chamas da testa e da face
for p, d, n_, L in (((.055, 1.50, 1.36), (.16, .62, -1), (.75, .7, .3), .95), ((.120, 1.48, 1.28), (.42, .52, -1), (.9, .5, .4), 1.05), ((.170, 1.42, 1.24), (.62, .28, -1), (1, .3, .6), 1.05), ((.178, 1.35, 1.22), (.72, .0, -1), (1, .1, .7), .95), ((.165, 1.28, 1.24), (.66, -.34, -1), (1, -.2, .7), .85), ((.130, 1.21, 1.30), (.45, -.62, -.9), (1, -.4, .5), .70)): chama(np.array(CH) * L, base(np.array(p), d, n_), 'head', .026, miolo=.66)
for z, L in ((1.50, .42), (1.38, .62), (1.24, .85)): p = E(np.array([0.]), np.array([z]), .01)[0]; chama(np.array(CH) * L, base(p, (0, .75, -1), (1, 0, 0)), 'head', .030, esp=False, miolo=.66)
M.lamina([(-.030, 0), (.030, 0), (.038, .05), (.0, .16), (-.038, .05)], .02, 'ouro', 'head', False, base(E(np.array([0.]), np.array([1.60]), .03)[0], (0, .28, -1), (0, 1, .3)))
# ---------------------------------------------------------------- sela, manta e correias
casco(-1.55, 1.55, -.33, .20, .022, 'manta', 'body', 34, 10, esp=False, incha=0., orn=(8, 2)); 
def SL(s, t): a = mix(-1.05, 1.05, s); z = mix(-.30, .17, t); k = (2 * t - 1); return B(a, z, .050 + .085 * np.abs(k) ** 3 * np.cos(a) ** 2 + .012 * np.cos(a * 3)) + np.stack([a * 0, .0 * a, .06 * k * np.abs(k) * np.cos(a) ** 2], -1)
M.placa(SL, 26, 16, 'sela', 'body', False, .030, (.020, .012, 'ouro'), fora, bordas='1234', verso=True); M.placa(lambda s, t: SL(mix(.30, .70, s), mix(.12, .88, t)) + [0, .016, 0], 12, 10, 'sela', 'body', False, .016, (.010, .008, 'cinta'), fora)
for z, L in ((.215, .9), (-.34, 1.1)): p = B(np.array([0.]), np.array([z]), .13)[0]; M.esfera(p + [0, .03, 0], (.045, .04, .04), 'ouro', 'body', False, 12)
for z, d in ((-.12, .034), (.06, .034)): b_ = np.linspace(0, TAU, 41); M.fita(B(b_, b_ * 0 + z, d), nrm(fora(B(b_, b_ * 0 + z))), .038, .008, 'cinta', 'body', False, fech=False)
M.torno([(.038, -.008), (.052, -.008), (.052, .008), (.038, .008), (.038, -.008)], 'ouro', 'body', True, 16, giro(0, 0, math.pi / 2, B(np.array([1.5]), np.array([-.12]), .045)[0])); p = B(np.array([1.35]), np.array([-.03]), .05)[0]; M.tubo([p, p + [.045, -.16, .0], p + [.05, -.30, 0]], .010, 'cinta', 'body', True, 6, n=6); M.tubo([p + [.05, -.30, 0], p + [.05, -.38, .06], p + [.05, -.43, .0], p + [.05, -.38, -.06], p + [.05, -.30, 0]], .012, 'ouro', 'body', True, 7, n=20)
for i in range(3): b_ = np.linspace(.95, 1.9, 10); z = -.33 - .015 * i; M.fita(B(b_, z - .10 * (b_ - .95) - .05 * i, .032), nrm(fora(B(b_, b_ * 0 + z))), .026, .008, 'cinta', 'body', True)
# ---------------------------------------------------------------- pernas: coxotes, joelheiras e caneleiras
def tb(P, r): # superficie em volta da perna: (a, t)
    c = spline(np.array(P, float), 80); r = np.interp(np.linspace(0, 1, 80), np.linspace(0, 1, len(r)), r)
    def F(a, t, d=0.): x = np.clip(t, 0, 1) * 78.99; i = x.astype(int); f = (x - i)[:, None]; q = c[i] * (1 - f) + c[i + 1] * f; rr = np.interp(x, range(80), r) + d; return q + np.stack([np.sin(a) * rr * 1.10, a * 0, np.cos(a) * rr * 1.0], -1)
    return F, c
TF, cF = tb(PF, RF); TB, cB = tb(PB, RB_)
def greva(T, c, a0, a1, t0, t1, d, mat, w, bico_=.0, orn=(1, 1), incha=.02, ns=12, nt=8):
    F = lambda s, t: T(mix(a0, a1, s), mix(t0 - bico_ * (1 - np.abs(2 * s - 1)), t1, t), d + incha * np.sin(math.pi * np.clip(s, 0, 1))); M.placa(F, ns, nt, mat, w, True, .012, (.018, .010, 'ouro'), lambda p: (p - c[np.argmin(((p[:, None] - c[None]) ** 2).sum(-1), 1)]) * [1, 0, 1], ornrep=orn)
greva(TF, cF, -.5, 2.4, .13, .34, .032, 'vermO', 'aFL', .03, (2, 1), .03); greva(TF, cF, -1.7, 1.7, .55, .84, .022, 'verm', 'bFL', .07, (1, 1), .016); greva(TF, cF, -1.4, 1.4, .47, .57, .038, 'vermE', 'bFL', .03, (1, 1), .02, nt=4)
greva(TB, cB, -.4, 2.5, .14, .33, .032, 'verm', 'aBL', .02, (2, 1), .03); greva(TB, cB, -.7, 2.2, .30, .44, .028, 'vermO', 'aBL', .03, (2, 1), .03); greva(TB, cB, -1.9, 1.9, .70, .93, .020, 'verm', 'cBL', .06, (1, 1), .014); greva(TB, cB, -1.3, 1.3, .44, .53, .034, 'vermE', 'bBL', .03, (1, 1), .02, nt=4)
ESP = [(-.030, 0), (.030, 0), (.036, .06), (.0, .19), (-.036, .06)]
for T, t, a, w, d, L in ((TF, .50, .35, 'bFL', (.25, .55, 1), .8), (TB, .47, .35, 'bBL', (.25, .5, 1), .85), (TF, .20, 1.3, 'aFL', (1, .75, -.4), 1.2), (TB, .20, 1.3, 'aBL', (1, .75, -.5), 1.25), (TB, .71, math.pi, 'cBL', (0, .7, -1), .8), (TF, .60, math.pi, 'bFL', (0, .7, -1), .8)): p = T(np.array([a]), np.array([t]), .03 if a == 1.3 else -.012 if a > 3 else .015)[0]; chama(np.array(ESP) * L, base(p, d, (0, .3, 1) if a == 1.3 else (1, 0, 0)), w, .024, miolo=.62)
# ---------------------------------------------------------------- cauda blindada
t_ = [W['t1'] + [0, 0, .10], W['t1'], W['t2'], W['t3'], W['t4'], W['t4'] + [0, .06, -.34]]; wt = ['t1', 't2', 't3', 't4', .08]; cT = spline(np.array(t_, float), 90); M.tubo(t_, [.13, .125, .098, .080, .060, .02], 'pelo', wt, False, 12, n=40); tg = nrm(np.gradient(cT, axis=0))
for i in range(11):
    k0 = int(6 + i * 7.1); k1 = min(88, k0 + 10); r_ = np.interp(k0, [0, 89], [.145, .045])
    def F(s, t, k0=k0, k1=k1, r_=r_): a = mix(-2.2, 2.2, s); x = np.clip(k1 - t * (k1 - k0) + 2.2 * (1 - np.abs(2 * s - 1)) * (1 - t), 0, 88.9); j = x.astype(int); c = cT[j]; T_ = tg[j]; U_ = nrm(np.cross(T_, np.tile([1., 0, 0], (len(s), 1)))); U_ *= np.sign(U_[:, 1:2]); r2 = r_ * (1.04 + .20 * (1 - t)); return c + np.stack([np.sin(a) * r2, a * 0, a * 0], -1) + U_ * (np.cos(a) * r2)[:, None]
    M.placa(F, 14, 3, ('verm', 'vermE')[i % 2], wt, False, .010, (.014, .009, 'ouro'), lambda p: p - cT[np.argmin(((p[:, None] - cT[None]) ** 2).sum(-1), 1)], bordas='1' if i % 2 else '13')
    if i % 2 == 0 and i < 10: U_ = nrm(np.cross(tg[k0 + 3], [1., 0, 0])); U_ *= np.sign(U_[1]); chama(np.array(ESP) * (1.1 - i * .05), base(cT[k0 + 3] + U_ * r_ * 1.05, U_ * .8 + tg[k0 + 3] * .9, (1, 0, 0)), wt, .022, esp=False, miolo=.62)
chama(np.array([(-.04, 0), (.04, 0), (.085, .09), (.03, .13), (.0, .30), (-.03, .13), (-.085, .09)]), base(cT[-6], tg[-3], (1, 0, 0)), 't4', .026, esp=False, miolo=.6)
if modo == 'ver': S.processa('montaria', M, W, ix, [], 'ver', ''); S.ver(dest, [(-68, 10, 4.6, .95), (-25, 14, 4.6, .95), (60, 28, 4.6, .95), (-145, 14, 4.6, .95)], res=(900, 760), spp=int(os.environ.get('SPP', 16)))
else: S.processa('montaria', M, W, ix, [], 'grava', dest)
