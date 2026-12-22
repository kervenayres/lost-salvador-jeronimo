"""GLB das regioes da pele -> corpo unico soldado. blender -b --factory-startup --python 01_corpo.py -- corpo.glb corpo.blend"""
import bpy, sys, bmesh
src, out = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
S = {'pele': [], 'cabelo': [], 'unha': [], 'sobrancelha': []}
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH' or len(o.data.polygons) < 3 or 'Pubic' in o.name: continue
    n = o.name; S['sobrancelha' if 'eyebrow' in n else 'cabelo' if 'Hairs' in n else 'unha' if 'Nail' in n else 'pele'].append(o)
for t, L in S.items():
    if not L: continue
    bm = bmesh.new()
    for o in L:
        me = o.data.copy(); me.transform(o.matrix_world); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
    print(t, len(L), 'v', len(bm.verts), 'f', len(bm.faces), 'borda', sum(e.is_boundary for e in bm.edges), 'nm', sum(not e.is_manifold for e in bm.edges))
    me = bpy.data.meshes.new(t); bm.to_mesh(me); q = bpy.data.objects.new(t, me); bpy.context.scene.collection.objects.link(q)
    for p in me.polygons: p.use_smooth = True
for L in S.values():
    for o in L: bpy.data.objects.remove(o)
for o in list(bpy.context.scene.objects):
    if o.name not in S: bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=out)
