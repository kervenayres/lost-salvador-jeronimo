"""Receita de cada criatura: 'mat' = material de cada cor do modelo em codigo ('g' no fim = peca que brilha), 'padrao' = material do resto.
Materiais: casca escama pele carne pelo pedra osso planta pena madeira couro pano aco ouro cristal brilho chama espirito.
tom = troca de cor; separa = ossos que nao podem fundir com o resto; duro(peca) = nunca fundir; tira(peca) = descartar; extras(X, W, pecas) = pecas novas (kit.Modelo)."""
import numpy as np, math
from kit import nrm, ss, giro, spline, TAU
import anatomia as an
R = {}
def r(ids, mats, **k): # mats = 'material cor cor; material cor'
    m = {('#' + c): p.split()[0] for p in mats.split(';') for c in p.split()[1:]}
    for i in ids.split(): R[i] = dict(mat=m, **k)
MAO = [['jaw'], ['cape', 'cape2']]
# ---- monstros comuns
r('siri', 'couro 10061c; brilho 46d5ffg', padrao='casca', tri=9000, brilho=.7)
r('caranguejo_mago', 'casca f2b25c 8e2c48 b83a4a; osso f6e6c8 e8705a c98a78 e9c9a0 efe3c8 f0d8b8; chama ffb23ag; cristal b57cffg 8a4bffg d8f4ffg; couro 10061c 6d6276', padrao='casca', tri=11000, brilho=.8)
r('siri_couracado', 'casca d9702a 34536a 6b93a0 3d6478; osso d8d2bd c9b694; madeira 6a4226 4a2e1c; aco 4a3a38 2a2320', padrao='casca', tri=11000, brilho=.7)
r('afogado', 'pele 6fa595; planta 2f7a3a 7a9a26; pano 3b3348 d9d3c0 e4dcc4 2b4f7a; couro 3a2c33 2a1c14 10201e', padrao='pele', tri=9000, separa=MAO)
r('urubu', 'pena 2a2438 3d3557 5a4a8c; pelo e6dcf0; pele 8d7f8c b0455a c9b8b0; osso e8d9a0 4a3a30 2a1c14', padrao='pena', tri=8000)
r('careta', 'pano f4efe2 ffc414 e8303c 1f9e58 2a6fd6 ff7a1a d6379c b3122a; osso fbf3e4; madeira 7a4a24 4a3010; couro 1c0c2a', padrao='pano', tri=11000, sat=.82, claro=.62)
r('careta_mor', 'pano f4efe2 ffc414 e8303c 1f9e58 2a6fd6 ff7a1a d6379c 7a1fa8 5a1a7a; osso d9a836; madeira 4a3010 5b3a24; couro 1c0628 8a1a2a 2a0610', padrao='pano', tri=14000, sat=.82, claro=.62, separa=[['lanca']])
r('saci', 'pele 3a2450 4a2f66 6b45a0; pano e5232e; planta c4803a 6a8a3a; couro 0d0616', padrao='pele', tri=8000)
r('assombracao', 'espirito 7388ccg b9c8eeg aab8e4g 4a58a0g aab8e4; couro 171033', padrao='espirito', tri=8000)
r('l2_fatuo', 'chama 22d6c0g 1fbfa8g bffff0g 2fa8ffg 1fe0a0g 3a7dffg 44d0f9g; couro 1a0b33', padrao='chama', tri=5000)
FANT = 'pano 3f6d96g c98a4cg c98a4c d88a48g f0b070g 2b4a6e 2f5378 b8743c a5632f; couro 2c4560g 2c4560 7d5a44 223448g 22405f 4d5d70 5a4a48; osso a9d8e8g cfe4ee e4f2f8 7fa8c4 eef8ff cfeefc; pena eef8ffg bff4ffg'
r('l2_soldado l2_mosqueteiro', FANT, padrao='pano', tri=10000, separa=MAO)
r('l2_capitao', FANT, padrao='pano', tri=14000, separa=MAO)
OSS = 'osso e3d6b4 e8ddc0 fff6da b9a883; pano b8332f 3b3148; couro 4a2e1c 231a2a 16101c 8a4a30; planta 2f6a58'
r('l2_pirata', OSS, padrao='osso', tri=10000, separa=MAO)
r('l2_bruto', OSS, padrao='osso', tri=13000, separa=MAO)
r('l2_jacare l2_jacare_alfa', 'escama 4f7a34 3a5c28 cfc27c 27402f 1b2c24 a89a68; osso f4eed8 e8dfc0; cristal 46d5ffg 9a55ffg 9d57ffg; couro 1a0d20', padrao='escama', tri=12000, separa=[['jaw']], brilho=.7)
r('l2_bicho', 'pele 308e8c 1e5b6d; carne 8a3a40 e0764a; osso fff6da e9f0c8; pena e0764ag', padrao='pele', tri=10000, separa=MAO)
r('l2_cultista', 'pano 35164f 5b2a8c 1d0f2a; pele b6a0c8; ouro c9a14a; madeira 2a1c28 150a20', padrao='pano', tri=10000)
r('l2_devorador', 'pele 3a2355 221334; osso e6dcff f2e8ff; cristal 9a55ffg 9d57ffg; carne c23a8ag', padrao='pele', tri=11000, separa=[['jaw']])
r('l2_colosso', 'pedra e2dccb 33303a 4e4a46 807b73 dcd7c6 7c776f; osso 2a62b8 f2efe4', padrao='pedra', tri=14000, duro=lambda k: k.hex in ('#2a62b8', '#f2efe4'))
# ---- chefes
B = dict(tam=2048)
r('rei_siri', 'casca 1b6680 2b8c9e 12566e f08a2a; osso ff8e5c e8506a ffd9a8 cfc6b0 f2e3c2; couro 3a2c2c 10061c 101015 0a3346; cristal 8a4bffg c9a0ffg; madeira 7a5232; pano e8cf9f', padrao='casca', tri=55000, vox=.018, brilho=.7, pose={'dedoL': (-.5, 0, 0), 'dedoR': (-.5, 0, 0)}, **B)
r('mula', 'chama ff5a14g ffc83ag; brilho ff6a0ag; pele 1d1726 2e2338; osso 0f0b14; couro 2a1c18 5a2f22', padrao='pele', tri=56000, vox=.016, forca=.55, grao=.7, **B)
r('boss_almirante', 'ouro b89443; aco 7e8f96 5f8f72; pano 1f2a44 5b1f4a 14202c; couro 2b2230 1b1d29 3a2a2c; osso dff4fb b4d8e4 cfe6eeg; cristal 46d5ffg; pena 6a4fd8g 8fcfe0g c9f6ffg', padrao='pano', tri=55000, vox=.018, separa=MAO, brilho=.75, **B)
r('boss_boitata', 'escama 3452a8 27408f 1a2a66; couro 0a0712 8a2a18; chama ff8a1eg d66f1eg f06010g e8912cg; osso f3e2c0', padrao='escama', tri=60000, vox=.024, separa=[['cabeca'], ['maxilar']] + [['s%d' % i] for i in range(18)], brilho=.42, pesosuave=0, **B)
r('chefe_cuca', 'escama 2f6330 3b3b42 b9ad6a; planta 27452f 355a22 3f6b45 8d8d2d; osso eee4c6; madeira b79a66 5d3b22 6c4b26; couro c4762c; pena ff8fc8g', padrao='escama', tri=60000, vox=.02, separa=[['jaw'], ['cape', 'cape2']], brilho=.75, **B)
r('chefe_anhanga', 'pelo c4c0da 8a85ae 56507c 8d88b2; osso 15101f fff7ea; pano 171338', padrao='pelo', tri=60000, vox=.026, separa=MAO, brilho=.7, claro=.48, **B)

# ---------------------------------------------------------------- pecas novas
naCab = lambda *c: (lambda k: k.osso in ('head', 'neck', 'jaw') and k.hex in c)
def com(ids, extras, tira=None, **k):
    for i in ids.split(): R[i].update(extras=extras, **({'tira': tira} if tira else {}), **k)
OSSOS = ('#e3d6b4', '#b9a883', '#fff6da', '#16101c', '#e8ddc0')
def pirata(X, W, P): an.esqueleto(X, W, X.u, '#cdbd94'); an.olhos(X, W, X.u, '#9a55ff', z=.058)
com('l2_pirata', pirata, lambda k: k.hex in OSSOS or (k.osso == 'head' and k.m[2] > 0 and k.ar0 < .012), tri=15000, partefusao=.72)
def bruto(X, W, P): an.esqueleto(X, W, X.u, '#c9b78c', larg=1.35, cab=1.1); an.olhos(X, W, X.u, '#9a55ff', z=.058, esc=1.1)
com('l2_bruto', bruto, lambda k: (k.hex in OSSOS and not (k.osso == 'head' and k.cen[1] > 2.63 + .4)) or (k.osso == 'head' and k.m[2] > 0 and k.ar0 < .03), tri=18000, partefusao=.72)
def afogado(X, W, P): an.cabeca(X, W, X.u, '#5f8f80'); an.maos(X, W, X.u, '#5f8f80'); an.olhos(X, W, X.u, '#46d5ff')
com('afogado', afogado, lambda k: (k.osso in ('head', 'neck', 'handL', 'handR') and k.hex in ('#6fa595',)) or (k.osso == 'head' and k.hex in ('#10201e', '#46d5ff', '#14282a')), tri=12000)
def holandes(X, W, P): an.cabeca(X, W, X.u, '#5f93aa', glow=.05); an.maos(X, W, X.u, '#5f93aa', glow=.05); an.olhos(X, W, X.u, '#46d5ff')
com('l2_soldado l2_mosqueteiro l2_capitao', holandes, lambda k: k.hex == '#a9d8e8' and k.osso in ('head', 'neck', 'handL', 'handR') or k.osso == 'head' and (k.hex == '#7fa8c4' or k.hex == '#46d5ff' and abs(k.cen[0]) < .035 * k.alt and k.cen[2] > .045 * k.alt))
R['l2_soldado']['tri'] = R['l2_mosqueteiro']['tri'] = 13000; R['l2_capitao']['tri'] = 18000
def saciM(v): v = v.copy(); o = np.abs(v[:, 0]) > .066; v[o, 0] *= 1.3; v[o, 1] += (np.abs(v[o, 0]) - .086) * .9; n = np.exp(-((v - [0, 1.575, .1]) ** 2).sum(1) / .018 ** 2); v[:, 2] += n * .022; q = np.exp(-((v - [0, 1.512, .085]) ** 2).sum(1) / .025 ** 2); v[:, 2] += q * .012; return v
def saci(X, W, P): an.cabeca(X, W, 1.18, '#4d3068', morfo=saciM); an.olhos(X, W, 1.18, '#ffd23a', r=.0145)
com('saci', saci, lambda k: k.osso == 'head' and k.hex in ('#6b45a0', '#0d0616', '#ffd23a'), tri=10000, pose={'bracoL': (0, 0, .6), 'bracoR': (0, 0, -.6)})
def cultista(X, W, P): an.maos(X, W, X.u, '#9a86ae')
com('l2_cultista', cultista, lambda k: k.hex == '#b6a0c8' and k.osso in ('handL', 'handR'))
def almirante(X, W, P): an.esqueleto(X, W, X.u, '#a9c4c4', 'cranio mandibula pescoco mao antebraco', cab=1.12, vox=.004, larg=1.15); an.olhos(X, W, X.u, '#46d5ff', z=.056, esc=1.12, r=.0135, glow=2.)
com('boss_almirante', almirante, lambda k: k.osso in ('head', 'neck') and (k.hex in ('#b4d8e4', '#14202c', '#dff4fb') or k.hex == '#46d5ff' and abs(k.cen[0]) < .16 and k.cen[1] < 4.0))
# armadura de guerra da Mula
ACO, OURO = ('aco', '#34323c', dict(rough=.42)), ('ouro', '#a8783a')
def mula(X, W, P):
    b = an.alvo(P, lambda k: k.hex in ('#1d1726', '#2e2338') and k.osso in ('hips', 'chest', 'neck', 'coto')); f = (.05, .03, OURO)
    for i in range(4): z = -.35 - i * .33; an.lamina(X, b, (0, 2.05, z + .12), (0, 2.05, z - .34), (0, 1, 0), -1.55 + i * .06, 1.55 - i * .06, .05 + .012 * (3 - i), ACO, 'hips', f, abre=.05, bico=.12)
    for i in range(3): z = 1.02 - i * .27; an.lamina(X, b, (0, 2.0, z + .1), (0, 2.0, z - .3), (0, 1, 0), -1.75, 1.75, .06 + .012 * (2 - i), ACO, 'chest', f, abre=.05, bico=.12)
    for i in range(3): y = 2.42 - i * .24; an.lamina(X, b, (0, y + .08, .75), (0, y - .3, .75), (0, 0, 1), -1.15 + i * .1, 1.15 - i * .1, .07 + .015 * i, ACO, 'chest', f, abre=.06, bico=.4)
    c0, c1 = np.array([0, 2.38, 1.12]), np.array([0, 3.22, 1.74])
    for i in range(5): a, z = c0 + (c1 - c0) * (i / 5 - .02), c0 + (c1 - c0) * (i / 5 + .26); an.lamina(X, b, z, a, (0, .59, -.8), -2.1, 2.1, .045 + .01 * i, ACO, ['chest', 'neck', 'coto', .2], (.04, .026, OURO), abre=.05, bico=.1, R=1.2)
    for z, w in ((-.55, 'hips'), (-.9, 'hips'), (-1.25, 'hips'), (.9, 'chest'), (.6, 'chest')):
        for a in (-.75, .75): h = b.ray_cast(an.Vector((math.sin(a) * 2, 2.05 + math.cos(a) * 2, z)), an.Vector((-math.sin(a), -math.cos(a), 0))); p = np.array(h[0]) + np.array([math.sin(a), math.cos(a), 0]) * .07; an.espinho(X, p, (math.sin(a), math.cos(a), -.35), .42, .07, ACO, w, .15)
    for g in (1, -1): X.torno([(0, .06), (.09, .05), (.15, .0), (.13, -.03)], OURO, 'chest', seg=16, M=giro(math.pi / 2, g * .75, 0, (g * .52, 2.12, 1.42)))
    # canelas de aco e musculos
    for g, s in ((1, 'L'), (-1, 'R')):
        for q in 'FB':
            u, l, h = W['u' + q + s], W['l' + q + s], W['h' + q + s]; X.tubo([l + [0, .02, .07], (l + h) / 2 + [0, 0, .08], h + [0, .1, .06]], [.13, .125, .13], ACO, 'l' + q + s, seg=12, achat=1.1); an.espinho(X, l + [0, .02, .12], (0, .3, 1), .22, .06, ACO, 'l' + q + s)
            X.tubo([u + [g * .12, .2, -.1], u + [g * .14, -.25, -.02], l + [g * .04, .1, 0]], [.05, .13, .05], ('pele', '#241c2c'), 'u' + q + s, seg=10); X.tubo([u + [g * .08, .25, .2], u + [g * .1, -.2, .14], l + [g * .02, .15, .07]], [.05, .12, .04], ('pele', '#241c2c'), 'u' + q + s, seg=10)
com('mula', mula, partefusao=.45)
def reisiri(X, W, P):
    b = an.alvo(P, lambda k: k.osso == 'body' and k.hex in ('#1b6680', '#12566e', '#2b8c9e', '#12576f'))
    for i in range(26):
        a = -2.7 + i * 5.4 / 25; d = np.array([math.sin(a), 0, math.cos(a)]); h = b.ray_cast(an.Vector(np.array([0, 1.85, 0]) + d * 5), an.Vector(-d))
        if h[0] is not None: an.espinho(X, np.array(h[0]) - d * .06, d + [0, .45, 0], .34 + .2 * (i % 2), .10, ('casca', '#c8742a'), 'body', .1)
    for x in (-.75, 0, .75):
        for z in (-.9, -.35, .25, .8): h = b.ray_cast(an.Vector((x, 5, z)), an.Vector((0, -1, 0))); h[0] is not None and an.espinho(X, np.array(h[0]) - [0, .05, 0], (x * .5, 1, -.5), .3, .09, ('casca', '#c8742a'), 'body', .2)
com('rei_siri', reisiri)
# Boitata: cada labareda do modelo em codigo (dois cones facetados) vira uma lamina de fogo curva
FOGO = ('#ff8a1e', '#d66f1e', '#f06010', '#d92a0a', '#3f8dff', '#ffd04a', '#9fd4ff'); _lab = []
def tiraB(k):
    if k.m[2] <= 0 or k.hex not in FOGO or len(k.v) > 14 or k.ar0 < .02: return False
    _lab.append(k); return True
def boitata(X, W, P):
    i = n = 0
    while i < len(_lab) - 1:
        a, b = _lab[i], _lab[i + 1]
        if a.osso != b.osso or np.linalg.norm(a.cen - b.cen) > 1.2: i += 1; continue
        i += 2; p1 = b.cen; d = np.linalg.norm(a.v - p1, axis=1); p0 = a.v[np.argsort(-d)[:6]].mean(0); e = b.v[np.argmax(np.linalg.norm(b.v - a.cen, axis=1))]; L = np.linalg.norm(e - p0); r = np.linalg.norm(a.v - a.cen, axis=1).max() * .52; m = (p0 + e) / 2 + (a.cen - (p0 + p1) / 2) * .5 + np.array([0, .12, .10]) * L
        if L < .28: continue
        n += 1; X.tubo([p0, p0 * .55 + m * .45, m, e + np.array([0, .10, -.16]) * L], [r * .75, r * 1.05, r * .7, r * .03], ('chama', a.hex, dict(glow=.8 if 'ff' in a.hex[:3] else .6)), a.osso, seg=8, achat=.42, n=8, torce=.06)
    print('labaredas', n)
com('boss_boitata', boitata, tiraB, claro=.5, sat=.95)
R['boss_boitata'].update(brilho=.42, tom={'#1a2a66': '#16245c', '#27408f': '#22357a', '#3452a8': '#2b4590'})
R['rei_siri'].update(forca=.55, claro=.66)
for q in ('siri', 'siri_couracado', 'caranguejo_mago'): R[q].update(forca=.6, claro=.68)
R['l2_colosso'].update(tom={'#e2dccb': '#9d9685', '#e7e1d0': '#9d9685', '#dcd7c6': '#958f7f', '#ddd8c7': '#958f7f', '#f2efe4': '#c9c4b4'}, claro=.66)
for q in ('l2_jacare', 'l2_jacare_alfa'): R[q].update(claro=.6, sat=.8)
