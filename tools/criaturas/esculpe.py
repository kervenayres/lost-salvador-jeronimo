"""Escultor das criaturas: pega a malha montada em codigo (exporta.mjs), funde as formas organicas, esculpe a superficie de cada material, grava cor/normal/ORM e exporta para public/criaturas.
uso: blender -b --factory-startup --python esculpe.py -- <chave> <pasta de saida>      receitas (material de cada cor, pecas extras) em receitas.py"""
import sys, os; sys.dont_write_bytecode = True; AQ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQ, AQ + '/../herois']
import bpy, bmesh, json, math, struct, subprocess, time, zlib, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from kit import Modelo, nrm, ss, hexc, TAU
import receitas, anatomia
T0 = time.time(); log = lambda *a: print(f'[{time.time() - T0:5.1f}s]', *a, flush=True)
ID, SAI = sys.argv[sys.argv.index('--') + 1:][:2]; J = json.load(open(f'{AQ}/tmp/{ID}.json')); R = receitas.R.get(ID, {}); ALT = J['altura']; ESC = R.get('esc', ALT / 2); VOX = R.get('vox', ALT / 190); NT = R.get('tri', 12000); TAM = R.get('tam', 1024)
bpy.ops.wm.read_factory_settings(use_empty=True)
# ------------------------------------------------------------------ ruido
def h3(i, s=0): i = i.astype(np.int64); n = (i[:, 0] * 73856093) ^ (i[:, 1] * 19349663) ^ (i[:, 2] * 83492791) ^ (s * 2654435); n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffff; return ((n ^ (n >> 16)) & 0xffff) / 65535.
def vn(p, s=0):
    i = np.floor(p); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + h3(i + [a, b, c], s) * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r * 2 - 1
def fbm(p, o=4, s=0): return sum(vn(p * 2.03 ** k, s + k) * .5 ** k for k in range(o))
def crista(p, o=3, s=0): return sum((1 - np.abs(vn(p * 2.1 ** k, s + k)) * 2) * .5 ** k for k in range(o))
def voro(p, s=0):
    i = np.floor(p); A = np.full(len(p), 9.); B = A.copy()
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1): q = i + [a, b, c]; d = np.linalg.norm(q + np.stack([h3(q, s + 1), h3(q, s + 2), h3(q, s + 3)], 1) - p, axis=1); B = np.where(d < A, A, np.minimum(B, d)); A = np.minimum(A, d)
    return A, B
# ------------------------------------------------------------------ relevo esculpido por material (p em unidades de ESC; devolve metros/ESC)
def relevo(cl, p):
    if cl == 'casca': f1, _ = voro(p * 26); g1, _ = voro(p * 9 + 3); return .012 * fbm(p * 5) + .010 * ss(.45, .1, f1) * ss(-.2, .4, vn(p * 3 + 9)) + .010 * ss(.5, .0, g1) + .003 * np.sin(p[:, 1] * 70 + fbm(p * 4) * 5)
    if cl == 'escama': f1, f2 = voro(p * [15, 19, 15]); return .013 * (1 - np.minimum(f1 / .75, 1) ** 2) * ss(0, .14, f2 - f1) + .008 * fbm(p * 5)
    if cl == 'pele': return .013 * fbm(p * 5) + .0065 * crista(p * [7, 15, 7], 3)
    if cl == 'carne': return .012 * crista(p * [16, 6, 16], 3) + .01 * fbm(p * 5)
    if cl == 'pelo': return .020 * crista(p * [15, 4, 15] + fbm(p * 3)[:, None] * .6, 3) + .012 * fbm(p * 4)
    if cl == 'pedra': f1, f2 = voro(p * 5.5); g1, g2 = voro(p * 17 + 5); return .03 * ss(0, .16, f2 - f1) + .010 * ss(0, .22, g2 - g1) + .014 * fbm(p * 8) - .02 * f1
    if cl == 'osso': return .007 * fbm(p * 9) - .006 * ss(.32, .1, voro(p * 20)[0]) + .004 * crista(p * [24, 6, 24], 2)
    if cl == 'planta': return .012 * crista(p * [12, 4, 12], 3)
    if cl == 'madeira': return .010 * crista(p * [22, 4, 22], 3)
    if cl == 'espirito': return .014 * crista(p * [9, 3, 9] + fbm(p * 2.5)[:, None], 3)
    if cl == 'couro': return .008 * fbm(p * 7) + .004 * crista(p * 9, 2)
    if cl == 'pano': return .013 * fbm(p * [6, 2.5, 6]) + .006 * crista(p * [9, 3, 9], 2)
    return np.zeros(len(p))
FUNDE = {'casca', 'escama', 'pele', 'carne', 'pelo', 'pedra', 'osso', 'planta', 'madeira', 'espirito', 'couro', 'pano'}; AGUDO = {'cristal', 'pedra', 'brilho'}
# ------------------------------------------------------------------ pecas do jogo
NB = len(J['ossos']); W, IX = {}, {}
for i, (n, p, o) in enumerate(J['ossos']): W[n] = np.array(o, float) + (W[p] if p else 0); IX[n] = i
P, C, M, SI, SW, I = (np.array(J[k], float).reshape(-1, n) for k, n in (('P', 3), ('C', 3), ('M', 4), ('SI', 4), ('SW', 4), ('I', 3))); I = I.astype(int); SI = SI.astype(int); DW = np.zeros((len(P), NB)); [np.add.at(DW, (np.arange(len(P)), SI[:, k]), SW[:, k]) for k in range(4)]
tohex = lambda c: '#' + ''.join('%02x' % int(round(min(1, max(0, x * 12.92 if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055)) * 255)) for x in c)
class Peca: pass
PC = []; marc = J['partes'] + [[len(P), len(I) * 3]]
def nova(v, f, c, m, w, cl, orig=None):
    """solda vertices iguais; guarda cor e pesos por vertice"""
    k = Peca(); _, a, inv = np.unique(np.round(v * 2e4).astype(np.int64), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); k.v, k.c, k.w = v[a], c[a], w[a]; k.f = [q for q in ([int(inv[x]) for x in t] for t in f) if len(set(q)) == len(q)]; k.m = m; k.cl = cl; k.hex = orig; k.gr = None; k.osso = max(IX, key=lambda n: k.w[:, IX[n]].sum()); k.cen = k.v.mean(0); PC.append(k); return k
def classe(hx, m):
    for q in (hx + ('g' if m[2] > 0 else ''), hx):
        if q in R.get('mat', {}): return R['mat'][q]
    # cores com variacao aleatoria: usa a mais proxima da receita
    L = [q for q in R.get('mat', {}) if ('g' in q[7:]) == (m[2] > 0)]; d = [(max(abs(int(hx[i:i + 2], 16) - int(q[i:i + 2], 16)) for i in (1, 3, 5)), q) for q in L]
    if d and min(d)[0] <= 9: return R['mat'][min(d)[1]]
    return 'aco' if m[1] > .4 else 'brilho' if m[2] > 0 else R.get('padrao', 'pele')
for (v0, i0), (v1, i1) in zip(marc[:-1], marc[1:]):
    if i1 - i0 < 3: continue
    m = M[v0]; hx = tohex(C[v0:v1].max(0)); cl = classe(hx, m); c = C[v0:v1].copy(); k = nova(P[v0:v1], (I[i0 // 3:i1 // 3] - v0).tolist(), c, m.copy(), DW[v0:v1], cl, hx)
    k.alt = ALT; k.ar0 = sum(np.linalg.norm(np.cross(k.v[q[1]] - k.v[q[0]], k.v[q[2]] - k.v[q[0]])) / 2 for q in k.f)
    if R.get('tira') and R['tira'](k): PC.pop(); continue
    t = R.get('tom', {}).get(hx)
    if t: k.c = k.c / np.maximum(k.c.max(0), 1e-4) * np.array(hexc(t))
# ------------------------------------------------------------------ pecas extras da receita: material = (classe, cor[, {rough, metal, glow}])
class Extra(Modelo):
    def fim(s):
        tr = {n: (n[:-1] + ('R' if n[-1] == 'L' else 'L')) for n in IX if n[-1] in 'LR' and n[:-1] + ('R' if n[-1] == 'L' else 'L') in IX}
        for p in s.P:
            cl, cor, *o = p['mat']; o = o[0] if o else {}; pad = dict(aco=(.38, 1.), ouro=(.3, 1.), cristal=(.2, 0.), brilho=(.4, 0.)).get(cl, (.75, 0.)); m = np.array([o.get('rough', pad[0]), o.get('metal', pad[1]), o.get('glow', 0.), 0]); v = p['v']; i, w = s.peso(p['w'])(v); D = np.zeros((len(v), NB)); [np.add.at(D, (np.arange(len(v)), i[:, k]), w[:, k]) for k in range(4)]; c = np.tile(hexc(cor), (len(v), 1)); g = (o['grupo'], o.get('vox', VOX), o.get('forca', 1.), o.get('peso', 1.)) if 'grupo' in o else None; nova(v, p['f'], c, m, D, cl, cor).gr = g
            if p['esp']: T = np.arange(NB); [T.__setitem__(IX[a], IX[b]) for a, b in tr.items()]; nova(v * [-1, 1, 1], [q[::-1] for q in p['f']], c, m, D[:, T], cl, cor).gr = g
if 'extras' in R: X = Extra(W, IX); X.u = ALT / 1.8; R['extras'](X, W, PC); X.fim()
# ------------------------------------------------------------------ pose de escultura: bracos e boca abertos para a fusao nao grudar partes que se mexem; desfeita na exportacao
def giro3(a): cx, sx, cy, sy, cz, sz = [f(x) for x in a for f in (math.cos, math.sin)]; return np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
POSE = {'jaw': (.35, 0, 0)}
if 'upArmL' in IX: POSE.update({'upArmL': (0, 0, .7), 'upArmR': (0, 0, -.7), 'upLegL': (0, 0, .14), 'upLegR': (0, 0, -.14)})
POSE.update(R.get('pose', {})); MO = np.zeros((NB, 4, 4)); mw = {}
for i, (n, p, o) in enumerate(J['ossos']): m = np.eye(4); m[:3, :3] = giro3(POSE.get(n, (0, 0, 0))); m[:3, 3] = o; mw[n] = (mw[p] @ m) if p else m; r0 = np.eye(4); r0[:3, 3] = -W[n]; MO[i] = mw[n] @ r0
def lbs(v, w, volta=False, dirs=None): m = np.einsum('ij,jkl->ikl', w / np.maximum(w.sum(1, keepdims=True), 1e-9), MO); m = np.linalg.inv(m) if volta else m; return np.einsum('ijk,ik->ij', m[:, :3, :3], v) + m[:, :3, 3], (nrm(np.einsum('ijk,ik->ij', m[:, :3, :3], dirs)) if dirs is not None else None)
for k in PC: k.v = lbs(k.v, k.w)[0]; k.cen = k.v.mean(0)
# ------------------------------------------------------------------ separa: funde ou mantem
def med(k):
    v = k.v; vol = ar = 0
    for q in k.f:
        for i in range(1, len(q) - 1): a, b, c = v[q[0]], v[q[i]], v[q[i + 1]]; vol += a @ np.cross(b, c) / 6; ar += np.linalg.norm(np.cross(b - a, c - a)) / 2
    e = {}
    for q in k.f:
        for a, b in zip(q, q[1:] + q[:1]): e[(min(a, b), max(a, b))] = e.get((min(a, b), max(a, b)), 0) + 1
    return abs(vol), ar, all(n == 2 for n in e.values())
grupo = {b: i + 1 for i, L in enumerate(R.get('separa', [])) for b in L}; FU, DU = {}, []
for k in PC:
    vol, k.ar, fech = med(k); esp = 2 * vol / max(k.ar, 1e-9); k.esp = esp
    if k.gr or k.cl in FUNDE and k.cl not in R.get('naofunde', ()) and fech and esp > VOX * R.get('fino', 1.1) and not (R.get('duro') and R['duro'](k)): FU.setdefault(k.gr or (grupo.get(k.osso, 0), VOX, 1., 1.), []).append(k)
    else: DU.append(k)
log(ID, 'pecas', len(PC), 'fundidas', sum(map(len, FU.values())), 'duras', len(DU), 'vox', round(VOX, 4))
# ------------------------------------------------------------------ materiais
exec(open(AQ + '/materiais.py', encoding='utf8').read())
B = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1); iB = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); col = bpy.context.scene.collection
def ob(nome, v, f): me = bpy.data.meshes.new(nome); me.from_pydata(B(np.asarray(v)).tolist(), [], f); o = bpy.data.objects.new(nome, me); col.objects.link(o); return o
def ativa(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def vs(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return iB(a.reshape(-1, 3).astype(float))
def poe(me, v): me.vertices.foreach_set('co', B(v).astype(np.float32).ravel()); me.update()
def ns(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', a); return iB(a.reshape(-1, 3).astype(float))
def arestas(me): a = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', a); return a.reshape(-1, 2)
def suave(x, e, n, k=.5):
    x = np.asarray(x, float); d = np.maximum(np.bincount(e.ravel(), minlength=len(x)), 1); y = x.reshape(len(x), -1)
    for _ in range(n): y = y * (1 - k) + k * np.stack([np.bincount(e[:, 0], y[e[:, 1], j], len(x)) + np.bincount(e[:, 1], y[e[:, 0], j], len(x)) for j in range(y.shape[1])], 1) / d[:, None]
    return y.reshape(x.shape)
def attr(me, c, m):
    for n, a in (('cor', c), ('mat', m[:, :3])): t = me.attributes.new(n, 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', np.c_[a, np.ones(len(a))].astype(np.float32).ravel())
def sopa(L):
    """triangulos de varias pecas + BVH; busca devolve cor, mat, pesos e classe do ponto mais perto"""
    V, F, o = [], [], 0; D = [];
    for i, k in enumerate(L):
        for q in k.f:
            for j in range(1, len(q) - 1): F.append((q[0] + o, q[j] + o, q[j + 1] + o)); D.append(i)
        V.append(k.v); o += len(k.v)
    V = np.concatenate(V); F = np.array(F); D = np.array(D); C = np.concatenate([k.c for k in L]); W_ = np.concatenate([k.w for k in L]); MM = np.array([k.m for k in L]); t = BVHTree.FromPolygons(V.tolist(), F.tolist())
    def busca(p):
        H = [t.find_nearest(x) for x in p.tolist()]; f = np.array([h[2] for h in H]); q = np.array([tuple(h[0]) for h in H]); a, b, c = V[F[f, 0]], V[F[f, 1]], V[F[f, 2]]; v0, v1, v2 = b - a, c - a, q - a; d00, d01, d11, d20, d21 = (v0 * v0).sum(1), (v0 * v1).sum(1), (v1 * v1).sum(1), (v2 * v0).sum(1), (v2 * v1).sum(1); den = np.maximum(d00 * d11 - d01 ** 2, 1e-18); y = np.clip((d11 * d20 - d01 * d21) / den, 0, 1); z = np.clip((d00 * d21 - d01 * d20) / den, 0, 1); x = np.clip(1 - y - z, 0, 1); bc = np.stack([x, y, z], 1); bc /= bc.sum(1, keepdims=True); mix3 = lambda A: (A[F[f]] * bc[..., None]).sum(1); return mix3(C), mix3(W_), D[f]
    return busca, MM
ALTOS, BAIXOS, bvhH, VX = [], [], [], []; area = {g: sum(k.ar for k in L) * g[3] for g, L in FU.items()}; at = sum(area.values()) or 1; dt = sum(k.ar for k in DU); 
for g, L in FU.items(): # ---------------- fundidos: H = escultura, L = malha do jogo
    V, F, o = [], [], 0
    for k in L: V.append(k.v); F += [[a + o for a in q] for q in k.f]; o += len(k.v)
    gn, vx, gf, _ = g; H = ob(f'H{gn}', np.concatenate(V), F); ativa(H); H.data.remesh_voxel_size = vx; H.data.remesh_voxel_adaptivity = 0; bpy.ops.object.voxel_remesh(); me = H.data
    if len(me.vertices) < 8: bpy.data.objects.remove(H); DU += L; continue
    v = vs(me); e = arestas(me); v = suave(v, e, R.get('suave', 3)); v = v + (v - suave(v, e, 2)) * .5; busca, MM = sopa(L); tremor = np.stack([fbm(v / ESC * 16, 3, s) for s in (11, 12, 13)], 1) * vx * R.get('tremor', 1.2); c, w, d = busca(v + tremor); cls = sorted({k.cl for k in L}); ci = np.array([cls.index(k.cl) for k in L])[d]; um = suave(np.eye(len(cls))[ci], e, 3); poe(me, v); n = ns(me); q = v / ESC; esc = np.zeros(len(v)); f = R.get('forca', 1.) * gf
    for i, cl in enumerate(cls):
        s = um[:, i] > .01
        if s.any(): esc[s] += relevo(cl, q[s]) * um[s, i]
    fino = suave(ss(.6, 3., np.array([k.esp for k in L])[d] / vx), e, 2); v = v + n * (esc * ESC * f * (.25 + .75 * fino))[:, None]; poe(me, v); c = suave(c, e, 1); attr(me, c, MM[d]); [me.materials.append(mat(cl)) for cl in cls]; fv = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', fv); ini = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', ini); me.polygons.foreach_set('material_index', ci[fv[ini]]); me.shade_smooth(); me.update()
    Lo = H.copy(); Lo.data = H.data.copy(); Lo.name = f'L{gn}'; col.objects.link(Lo); alvo = max(300, NT * R.get('partefusao', .62) * area[g] / at); md = Lo.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, alvo / (len(me.polygons) * 2)); ativa(Lo); bpy.ops.object.modifier_apply(modifier='d'); ml = Lo.data; p = vs(ml); _, w, _ = busca(p); Lo['w'] = 1; w = suave(w, arestas(ml), R.get('pesosuave', 2)); Lo_w = w; ALTOS.append(H); BAIXOS.append((Lo, w)); VX.append(vx); bvhH.append(BVHTree.FromObject(H, bpy.context.evaluated_depsgraph_get())); ml.materials.clear(); log('grupo', gn, 'H', len(me.vertices), 'L', len(ml.polygons))
RAIOS = [Vector(x).normalized() for x in ((1, .13, .21), (-1, .17, -.11), (.12, 1, .19), (.15, -1, .07), (-.09, .14, 1))]
# ------------------------------------------------------------------ duras: arredonda, tira o que ficou enterrado
DV, DF, DC, DM, DW_, DK, DL, o = [], [], [], [], [], [], [], 0; tdu = sum(len(q) - 2 for k in DU for q in k.f); folga = NT * (1 - R.get('partefusao', .62)) if FU else NT
for k in DU:
    bm = bmesh.new(); vv = [bm.verts.new(x) for x in k.v.tolist()]; cw = np.c_[k.c, k.w]
    for q in k.f:
        try: bm.faces.new([vv[a] for a in q])
        except ValueError: pass
    bm.normal_update(); bmesh.ops.join_triangles(bm, faces=[f for f in bm.faces if len(f.verts) == 3], angle_face_threshold=.02, angle_shape_threshold=1.6, cmp_seam=False, cmp_sharp=False, cmp_uvs=False, cmp_vcols=False, cmp_materials=False); tm = np.ptp(k.v, 0).max(); pano = k.cl in ('pano', 'pena', 'planta', 'couro') and k.esp < VOX * 1.5; niv = 0 if k.cl in AGUDO else 2 if (pano and tm > ALT * .12) else 1 if (tm > ALT * .035 and tdu * 3.2 < folga * 1.6) or tm > ALT * .12 or k.cl == 'chama' and tm > ALT * .05 else 0
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); ang = {tuple(sorted(v.index for v in e.verts)): (e.calc_face_angle(3.) if len(e.link_faces) == 2 else 3.) for e in bm.edges}; bm.free()
    if niv:
        cr = me.attributes.new('crease_edge', 'FLOAT', 'EDGE'); cr.data.foreach_set('value', [1. if ang.get(tuple(sorted(e.vertices)), 3.) > (1.5 if k.cl in ('chama', 'espirito') else 1.1) else 0. for e in me.edges]); chs = [me.attributes.new(f'q{j}', 'FLOAT_VECTOR', 'POINT') for j in range((cw.shape[1] + 2) // 3)]; cp = np.c_[cw, np.zeros((len(cw), 3))]; [a.data.foreach_set('vector', cp[:, j * 3:j * 3 + 3].astype(np.float32).ravel()) for j, a in enumerate(chs)]
        t = bpy.data.objects.new('t', me); col.objects.link(t); s = t.modifiers.new('s', 'SUBSURF'); s.levels = niv; s.boundary_smooth = 'PRESERVE_CORNERS'; m2 = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); v = np.empty(len(m2.vertices) * 3, np.float32); m2.vertices.foreach_get('co', v); v = v.reshape(-1, 3).astype(float); L_ = []
        for j in range(len(chs)): a = np.empty(len(v) * 3, np.float32); m2.attributes[f'q{j}'].data.foreach_get('vector', a); L_.append(a.reshape(-1, 3))
        cw2 = np.concatenate(L_, 1)[:, :cw.shape[1]].astype(float); f = [list(p.vertices) for p in m2.polygons]; bpy.data.objects.remove(t); bpy.data.meshes.remove(m2)
        if pano: ei = np.linalg.eigh(np.cov(v.T))[1][:, 0]; am = min(tm * .05, .03 * ESC); y = v[:, 1]; v = v + ei * (am * (fbm(v / ESC * [5, 1.6, 5], 3, 5) + .35 * fbm(v / ESC * [13, 4, 13], 2, 8)) * ss(0, .3, (y.max() - y) / max(np.ptp(y), 1e-6)))[:, None]
    else: v = k.v; cw2 = cw; f = [list(p.vertices) for p in me.polygons]
    if bvhH: # enterradas
        def dentro(p):
            q = Vector((p[0], -p[2], p[1]))
            for t in bvhH: # enterrado = longe da casca e os 5 raios saem por dentro dela
                h = t.find_nearest(q)
                if h[0] is None or h[3] < VOX * .8: continue
                if all((r := t.ray_cast(q, d))[0] is not None and r[1].dot(d) > 0 for d in RAIOS): return True
            return False
        den = [dentro(x) for x in v]; f = [q for q in f if not all(den[a] for a in q)]
    if not f: continue
    DV.append(v); DF += [[a + o for a in q] for q in f]; DC.append(cw2[:, :3]); DW_.append(cw2[:, 3:]); DM.append(np.tile(k.m, (len(v), 1))); DK += [k.cl] * len(f); o += len(v)
D = None
if DV:
    DV, DC, DW_, DM = map(np.concatenate, (DV, DC, DW_, DM)); D = ob('D', DV, DF); me = D.data; attr(me, DC, DM); cls = sorted(set(DK)); [me.materials.append(mat(c, True)) for c in cls]; me.polygons.foreach_set('material_index', [cls.index(c) for c in DK]); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(50)); td = sum(len(q) - 2 for q in DF)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(me); bm.free(); us = sorted({a for q in DF for a in q}); DW_ = DW_[us]; log('duras tri', td)
    if td > folga * 1.5:
        for i in range(NB): g = D.vertex_groups.new(name=str(i)); [g.add([int(a)], float(DW_[a, i]), 'REPLACE') for a in np.where(DW_[:, i] > .004)[0]]
        md = D.modifiers.new('d', 'DECIMATE'); md.ratio = folga * 1.5 / td; ativa(D); bpy.ops.object.modifier_apply(modifier='d'); DW_ = np.zeros((len(me.vertices), NB)); [DW_.__setitem__((v.index, g.group), g.weight) for v in me.vertices for g in v.groups]; log('duras reduzidas', sum(len(p.vertices) - 2 for p in me.polygons))
    BAIXOS.append((D, DW_))
# ------------------------------------------------------------------ UV: um atlas para tudo
sc = bpy.context.scene; bpy.ops.object.select_all(action='DESELECT')
for o_, _ in BAIXOS: o_.data.uv_layers.new(name='atlas'); o_.select_set(True); bpy.context.view_layer.objects.active = o_
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0, area_weight=.3, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', scale=True, margin_method='FRACTION', margin=.0016 * 1024 / TAM + .0006, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); log('uv')
# ------------------------------------------------------------------ grava
sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = t; pr.get_devices(); [setattr(d, 'use', d.type != 'CPU') for d in pr.devices]; break
    except Exception as ex: print(ex)
sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False; w_ = bpy.data.worlds.new('w'); sc.world = w_; b_ = sc.render.bake; b_.margin = 5; b_.use_clear = False; mb = bpy.data.materials.new('alvo'); mb.use_nodes = True; reg = mb.node_tree.nodes.new('ShaderNodeTexImage'); mb.node_tree.nodes.active = reg; IM = {}
for o_, _ in BAIXOS:
    if o_ is not D: o_.data.materials.append(mb); o_.hide_render = True
for q, spp in (('normal', 12), ('cor', 16), ('orm', 16)):
    im = bpy.data.images.new(q, TAM, TAM, alpha=False, float_buffer=True, is_data=True); im.generated_color = (.5, .5, 1, 1) if q == 'normal' else (0, 0, 0, 1); IM[q] = im; reg.image = im; sc.cycles.samples = spp; tipo = 'NORMAL' if q == 'normal' else 'EMIT'
    for f, r_, N in MODOS: f(q); r_.image = im; N.active = r_; [setattr(x, 'select', x == r_) for x in N]
    for H, (Lo, _), vx in zip(ALTOS, BAIXOS, VX): Lo.hide_render = False; bpy.ops.object.select_all(action='DESELECT'); H.select_set(True); Lo.select_set(True); bpy.context.view_layer.objects.active = Lo; b_.use_selected_to_active = True; b_.cage_extrusion = max(vx * 2.5, VOX * .8); b_.max_ray_distance = max(vx * 7, VOX * 2); bpy.ops.object.bake(type=tipo); Lo.hide_render = True
    if D: ativa(D); b_.use_selected_to_active = False; bpy.ops.object.bake(type=tipo)
    log('gravou', q)
os.makedirs(SAI, exist_ok=True)
for q, im in IM.items():
    a = np.empty(TAM * TAM * 4, np.float32); im.pixels.foreach_get(a); a = np.clip(a.reshape(TAM, TAM, 4)[::-1, :, :3], 0, 1)
    if q == 'cor': a = np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055)
    raw = f'{AQ}/tmp/{ID}_{q}.raw'; (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8).tofile(raw); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{TAM}x{TAM}', '-i', raw, *(['-vf', f'scale={TAM // 2}:-1:flags=area'] if q == 'orm' else []), '-c:v', 'libwebp', '-quality', {'normal': '88', 'cor': '84', 'orm': '80'}[q], '-compression_level', '5', f'{SAI}/{ID}_{q}.webp'], check=True); os.remove(raw)
# ------------------------------------------------------------------ malha final
PP, NN, UU, WW, II, o = [], [], [], [], [], 0
for o_, w in BAIXOS:
    me = o_.data; me.calc_loop_triangles(); nl = len(me.loops); v = vs(me); vi = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', vi); n = np.empty(nl * 3, np.float32); me.corner_normals.foreach_get('vector', n); n = iB(n.reshape(-1, 3)); u = np.empty(nl * 2, np.float32); me.uv_layers['atlas'].data.foreach_get('uv', u); u = u.reshape(-1, 2); tl = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', tl)
    key = np.c_[vi, np.round(n * 60), np.round(u * 1e5)].astype(np.int64); _, a, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); PP.append(v[vi[a]]); NN.append(n[a]); UU.append(u[a]); WW.append(w[vi[a]]); II.append(inv[tl] + o); o += len(a)
P, N_, U, W4 = map(np.concatenate, (PP, NN, UU, WW)); P, N_ = lbs(P, W4, True, N_); I = np.concatenate(II).reshape(-1, 3); A = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1); I = I[A > 1e-11]; JI = np.argsort(-W4, 1)[:, :4]; JW = np.take_along_axis(W4, JI, 1); JW = JW / np.maximum(JW.sum(1, keepdims=True), 1e-9); w = np.round(JW * 255).astype(np.int32); w[:, 0] += 255 - w.sum(1)
partes = [P.astype('<f4').tobytes(), U.astype('<f4').tobytes(), np.c_[np.round(np.clip(N_, -1, 1) * 127), np.zeros(len(P))].astype(np.int8).tobytes(), JI.astype(np.uint8).tobytes(), w.astype(np.uint8).tobytes(), I.astype('<u4').tobytes()]
cab = json.dumps(dict(n=len(P), i=int(I.size))).encode(); cab += b' ' * (-len(cab) % 4); open(f'{SAI}/{ID}.z', 'wb').write(zlib.compress(struct.pack('<I', len(cab)) + cab + b''.join(partes), 9)); log('EXPORTADO', ID, 'vertices', len(P), 'tri', len(I), sum(os.path.getsize(f'{SAI}/{ID}{x}') for x in ('.z', '_cor.webp', '_normal.webp', '_orm.webp')) // 1024, 'KB')
