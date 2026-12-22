"""Icones de objetos (fundo transparente): blender -b --factory-startup --python itens.py -- <qual> <dirNpz> <saida.png>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from comum import *; import saida as S; from saida import material
qual, dir, dest = sys.argv[sys.argv.index('--') + 1:][:3]
W, ix, u = esqueleto(1.85, 1., 'm', []); M = Modelo(W, ix); w = 'hips'; O = dict(metal=1., grao='aco', corBorda='#ffe9b0', desgaste=.6, sujeira=.6)
material('ouro', '#d9a03a', rough=.25, **O); material('ouroV', '#8a5f1a', rough=.36, orn='voluta', ornCor='#f0bd55', ornRough=.2, relevo=.006, **O); material('aco', '#26304f', rough=.32, orn='voluta', ornCor='#d9a040', ornRough=.25, relevo=.005, **{**O, 'corBorda': '#a9bce0'}); material('acoL', '#4a587c', rough=.28, **{**O, 'corBorda': '#d0def5'}); material('escuro', '#06070c', 0., .8, 'couro'); material('crina', '#8a1018', 0., .6, 'cabelo')
material('azul', '#1c8fff', 0., .08, 'cristal', glow=.12, var=.35); material('ciano', '#46d5ff', 0., .1, 'cristal', glow=.22, var=.4); material('vermelho', '#e01020', 0., .06, 'cristal', glow=.10, var=.35); material('vidro', '#c9d8e0', 0., .06, var=.05); material('rolha', '#8a5a30', 0., .8, 'couro'); material('couro', '#4d2813', 0., .5, 'couro', corBorda='#b07a45')
C0 = np.array([0, 1., 0]); A = lambda *p: C0 + np.array(p, float); foco, dist, az, el = 1., .9, -25, 12
def gema(X, r, h, m, n=6): v = np.array([[0, 0, h], *[[math.cos(j / n * TAU) * r[0], math.sin(j / n * TAU) * r[1], h * .25] for j in range(n)], *[[math.cos(j / n * TAU) * r[0] * .5, math.sin(j / n * TAU) * r[1] * .5, h] for j in range(n)]]); f = [[1 + j, 1 + (j + 1) % n, 1 + n + (j + 1) % n] for j in range(n)] + [[1 + j, 1 + n + (j + 1) % n, 1 + n + j] for j in range(n)] + [[1 + n + j, 1 + n + (j + 1) % n, 0] for j in range(n)]; M.add(X(v), f, [(v[k][0] * 3, v[k][1] * 3) for t in f for k in t], m, w, liso=False, esp=False)
if qual == 'elmo':
    E = np.array([.105, .125, .135]); de_ = de(C0)
    M.placa(domo(C0, E, 0, TAU, lambda s: -.35 - .35 * (1 - np.cos(s * TAU)) / 2, cte(1.55)), 34, 10, 'aco', w, False, .008, (.009, .007, 'ouro'), de_, bordas='1', ornrep=(4, 1.5)); M.placa(domo(C0, E * .93, -1.2, 1.2, cte(-.75), cte(.35)), 14, 8, 'escuro', w, False, .003, None, de_)
    for g in (1, -1): M.placa(domo(C0, E * 1.05, *((.13, 1.45) if g > 0 else (-1.45, -.13)), lambda s, g=g: -.95 + .15 * np.abs(s - (0 if g > 0 else 1)), lambda s, g=g: -.02 - .26 * (1 - np.abs(s - (0 if g > 0 else 1)))), 10, 7, 'acoL', w, False, .009, (.008, .006, 'ouro'), de_)
    M.placa(domo(C0, E * 1.07, -1.5, 1.5, lambda s: .10 + .10 * np.abs(2 * s - 1), lambda s: .30 + .28 * bico(s, 1.5)), 20, 4, 'ouroV', w, False, .010, (.007, .006, 'ouro'), de_, ornrep=(3, .7)); gema(giro(-.35, 0, 0, C0 + [0, .058, .136]), (.018, .024), .014, 'ciano')
    for g in (1, -1): M.tubo([A(g * .10, .05, .02), A(g * .15, .09, .02), A(g * .175, .17, -.01), A(g * .15, .26, -.05)], [.026, .022, .014, .001], 'ouro', w, False, 9, .7, n=14)
    M.placa(lambda s, t: np.stack([(s - .5) * .02, 1.0 + np.cos(t * 2.9 - .75) * .135, np.sin(-t * 2.9 + .75) * .14], -1), 1, 16, 'ouro', w, False, .02, None, de_)
    for i in range(18): a = .7 - i * .17; d = np.array([0, math.cos(a), math.sin(a)]); h = .07 + .035 * math.sin(i * .19); M.lamina([(-.013, 0), (.013, 0), (.018, h * .6), (.004, h), (-.014, h * .7)], .024, 'crina', w, False, giro(a, 0, 0, C0 + d * [0, .135, .142]))
    dist, foco = .95, 1.02
elif qual == 'amuleto':
    M.torno([(0, 0), (.09, 0), (.098, .010), (.088, .022), (.066, .018), (.06, .010), (.001, .010)], 'ouroV', w, False, 40, giro(math.pi / 2, 0, 0, C0)); gema(giro(0, 0, .52, C0 + [0, 0, .008]), (.058, .058), .034, 'azul', 8); M.torno([(.056, .012), (.066, .012), (.066, .026), (.058, .026)], 'ouro', w, False, 32, giro(math.pi / 2, 0, 0, C0))
    for i in range(12): a = i / 12 * TAU; h = .055 if i % 3 == 0 else .032; M.lamina([(-.016, 0), (.016, 0), (0, h)], .014, 'ouro', w, False, giro(0, 0, -a, C0 + np.array([math.sin(a), math.cos(a), 0]) * .093 + [0, 0, .008]))
    for g in (1, -1): M.tubo([A(0, .14, .0), A(g * .05, .20, 0), A(g * .09, .30, -.01), A(g * .06, .40, -.02), A(0, .43, -.03)], .006, 'ouro', w, False, 6, n=26, torce=9.)
    gema(giro(0, 0, 0, C0 + [0, -.165, .004]), (.018, .030), .014, 'ciano'); foco, dist, az, el = 1.08, 1.12, -14, 6
elif qual == 'pocao':
    M.torno([(.001, -.13), (.06, -.13), (.095, -.09), (.108, -.03), (.095, .035), (.05, .075), (.034, .10), (.034, .14)], 'vermelho', w, False, 32, giro(0, 0, 0, C0)); M.torno([(.032, .135), (.046, .14), (.046, .158), (.032, .162)], 'ouro', w, False, 24, giro(0, 0, 0, C0)); M.torno([(.001, .205), (.026, .203), (.032, .19), (.03, .15), (.001, .15)], 'rolha', w, False, 18, giro(0, 0, 0, C0))
    M.torno([(.097, .018), (.108, .028), (.098, .042), (.088, .04)], 'ouroV', w, False, 32, giro(0, 0, 0, C0)); M.torno([(.055, -.138), (.075, -.136), (.082, -.115), (.07, -.108)], 'ouro', w, False, 28, giro(0, 0, 0, C0)); [M.tubo([A(math.sin(a) * .099, .03, math.cos(a) * .099), A(math.sin(a) * .114, -.03, math.cos(a) * .114), A(math.sin(a) * .078, -.115, math.cos(a) * .078)], .005, 'ouro', w, False, 6, n=8) for a in (0.9, 2.4, 3.9, 5.4)]
    M.esfera(A(-.045, .0, .086), (.012, .022, .006), 'vidro', w, False, 10); foco, dist = 1.03, 1.0
elif qual == 'moeda':
    for i, (x, y, z, rx, rz) in enumerate(((-.03, -.09, 0, .1, .05), (.03, -.065, .02, -.05, -.1), (-.01, -.04, -.01, .08, .02), (.0, .035, .04, 1.25, .15))):
        X = giro(rx, .3 * i, rz, A(x, y, z)); M.torno([(.001, 0), (.075, 0), (.08, .003), (.098, .003), (.102, .012), (.098, .021), (.08, .021), (.075, .018), (.001, .018)], 'ouro', w, False, 36, X); M.lamina([(math.sin(k / 16 * TAU) * (.055 if k % 2 == 0 else .024), math.cos(k / 16 * TAU) * (.055 if k % 2 == 0 else .024)) for k in range(16)], .014, 'ouroV', w, False, lambda v, X=X: X(np.stack([v[:, 0], .02 + v[:, 2] * .5, v[:, 1]], -1)))
    foco, dist, el = 1.0, .85, 24
else:
    for x, h, r, z, b, m in ((0, .17, .05, 0, 0., 'ciano'), (.07, .11, .034, .01, -.42, 'azul'), (-.07, .12, .036, .01, .4, 'azul'), (.03, .08, .026, .05, -.2, 'ciano'), (-.03, .07, .022, .055, .25, 'ciano')):
        n = 6; v = np.array([[0, h, 0], *[[math.cos(j / n * TAU) * r, h * .55, math.sin(j / n * TAU) * r] for j in range(n)], *[[math.cos(j / n * TAU) * r * .7, -.04, math.sin(j / n * TAU) * r * .7] for j in range(n)], [0, -.1, 0]]); f = [[0, 1 + (j + 1) % n, 1 + j] for j in range(n)] + [[1 + j, 1 + (j + 1) % n, 1 + n + j] for j in range(n)] + [[1 + (j + 1) % n, 1 + n + (j + 1) % n, 1 + n + j] for j in range(n)] + [[1 + n + j, 1 + n + (j + 1) % n, 2 * n + 1] for j in range(n)]; M.add(giro(.05, 0, b, A(x, -.03, z))(v), f, [(v[k][0] * 2 + i * .05, v[k][1] * 2) for i, t in enumerate(f) for k in t], m, w, liso=False, esp=False)
    foco, dist = 1.02, .82
S.processa('item', M, W, ix, [], 'ver', '', 1024); c0 = S.cena
def cena(): s = c0(); s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; return s
S.cena = cena; S.ver(dest, [(az, el, dist, foco)], res=(256, 256), spp=64, lente=58)
