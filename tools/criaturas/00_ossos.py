"""Esqueleto do atlas Z-Anatomy -> tools/criaturas/base/ossos.npz (grupos em coordenadas do jogo, lado esquerdo = +x). blender -b <atlas>/template/Z-Anatomy/Startup.blend --python 00_ossos.py -- ossos.npz"""
import bpy, bmesh, os, sys, re, json, numpy as np
out = sys.argv[sys.argv.index('--') + 1]; I = json.load(open(os.path.expanduser('~/Assets/z-anatomy/index.json'), encoding='utf8'))['meshes']; sk = {m['name'] for m in I if any(c.startswith('1: Skeletal') for c in m['collections'])}
G = {}; dg = bpy.context.evaluated_depsgraph_get(); visto = set()
def grupo(n, c):
    l = n.lower()
    if re.search(r'hyoid|cartilage|malleus|incus|stapes|labyrinth|cochlea|sesamoid|suture|foramen|canal|line|fossa|process|tubercle|crest|angle|part of|surface|cavity|sinus|margin|notch|groove|fontanel|disc|ligament', l): return None
    if 'mandible' in l or 'lower' in l: return 'mandibula'
    if re.search(r'tooth|teeth|molar|incisor|canine', l): return 'cranio' if c[1] > 1.515 else 'mandibula'
    if c[1] > 1.49 and 'vertebra' not in l and 'atlas' not in l and 'axis' not in l: return 'cranio'
    if re.search(r'rib|sternum|manubrium|xiphoid|clavicle|scapula', l): return 'torax'
    if 'vertebra' in l or 'atlas' in l or 'axis' in l: return 'pescoco' if c[1] > 1.40 else 'torax' if c[1] > 1.10 else 'lombar'
    if re.search(r'hip bone|sacrum|coccyx|ilium|ischium|pubis', l): return 'pelve'
    if 'humerus' in l: return 'umero'
    if 'radius' in l or 'ulna' in l: return 'antebraco'
    if 'femur' in l: return 'femur'
    if re.search(r'tibia|fibula|patella', l): return 'tibia'
    return 'mao' if abs(c[0]) > .15 and c[1] > .5 else 'pe' if c[1] < .15 else None
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name not in sk or len(o.data.polygons) < 20: continue
    me = o.data.copy(); me.transform(o.matrix_world); v = np.array([(q.co.x, q.co.z, -q.co.y) for q in me.vertices]); c = (v.max(0) + v.min(0)) / 2; lado = 1 if o.name.endswith('.l') else -1 if o.name.endswith('.r') else 0; g = grupo(o.name, c)
    if not g: continue
    if lado == -1 and g in ('umero', 'antebraco', 'mao', 'femur', 'tibia', 'pe'): continue
    k = (g, *np.round(c, 3)); 
    if k in visto: continue
    visto.add(k); G.setdefault(g, []).append((o.name, me))
R = {}; ALV = dict(cranio=3600, mandibula=1500, torax=6500, pescoco=1200, lombar=1300, pelve=1500, umero=350, antebraco=600, mao=1500, femur=450, tibia=600, pe=1100)
for g, L in G.items():
    bm = bmesh.new(); [bm.from_mesh(m) for _, m in L]; me = bpy.data.meshes.new(g); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0002); bm.to_mesh(me); n0 = len(me.polygons); o = bpy.data.objects.new(g, me); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, ALV[g] / n0); m2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); m2.calc_loop_triangles()
    v = np.array([(q.co.x, q.co.z, -q.co.y) for q in m2.vertices]); f = np.array([tuple(t.vertices) for t in m2.loop_triangles]); R[g + '_v'], R[g + '_f'] = v, f; print('OSSO', g, len(L), n0, '->', len(f), v.min(0).round(3), v.max(0).round(3), [n for n, _ in L][:3])
np.savez_compressed(out, **R)
