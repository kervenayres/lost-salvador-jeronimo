"""Materiais, pre-visualizacao, gravacao das texturas (Cycles) e exportacao do heroi."""
import bpy, bmesh, json, math, os, struct, subprocess, zlib, numpy as np
from mathutils import Vector
from kit import AQUI, TAU, nrm, hexc
ORN = np.load(AQUI + '/tmp/orn.npz')
def img_orn(n):
    k = 'orn_' + n
    if k in bpy.data.images: return bpy.data.images[k]
    a = ORN[n].astype(np.float32)[::-1] / 255; h, w = a.shape; im = bpy.data.images.new(k, w, h, float_buffer=True, is_data=True); im.pixels.foreach_set(np.repeat(a.ravel(), 4)); im.pack(); return im
MAT = {}
def material(nome, cor, metal=0., rough=.7, grao=None, orn=None, ornCor=None, ornMetal=None, ornRough=.3, relevo=.004, desgaste=.5, corBorda=None, glow=0., var=.35, cor2=None, sujeira=.75, ornGlow=0., chanfro=.004):
    m = bpy.data.materials.new(nome); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); MAT[nome] = m
    def nd(t, **k):
        n = N.new(t)
        for a, b in k.items():
            if a.startswith('i_'): n.inputs[a[2:].replace('_', ' ')].default_value = b
            else: setattr(n, a, b)
        return n
    def val(x): return x if not isinstance(x, (int, float)) else None
    def liga(a, s):
        if isinstance(a, (int, float)): s.default_value = a
        elif isinstance(a, tuple): s.default_value = (*a, 1)[:len(s.default_value)]
        else: L.new(a, s)
    def op(o, a, b=0., c=0., cl=False): n = nd('ShaderNodeMath', operation=o, use_clamp=cl); [liga(x, n.inputs[i]) for i, x in enumerate((a, b, c))]; return n.outputs[0]
    def mx(f, a, b): n = nd('ShaderNodeMix', data_type='RGBA'); liga(f, n.inputs[0]); liga(a, n.inputs[6]); liga(b, n.inputs[7]); return n.outputs[2]
    def mf(f, a, b): return op('ADD', op('MULTIPLY', a, op('SUBTRACT', 1., f)), op('MULTIPLY', b, f))
    def rampa(x, a, b): n = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); liga(x, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    pos = nd('ShaderNodeTexCoord').outputs['Object']; uv = nd('ShaderNodeUVMap', uv_map='metros').outputs[0]
    def ruido(sc, det=4., v=pos, esc=None, rg=.55):
        if esc: mp = nd('ShaderNodeMapping'); L.new(v, mp.inputs[0]); mp.inputs[3].default_value = esc; v = mp.outputs[0]
        n = nd('ShaderNodeTexNoise'); L.new(v, n.inputs['Vector']); n.inputs['Scale'].default_value = sc; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rg; return n.outputs[0]
    cor, corB = hexc(cor), hexc(corBorda) if corBorda else None; esc = tuple(c * (1 - var) for c in cor); cla = tuple(min(1, c * (1 + var * .7)) for c in cor)
    gr = ruido(7., 5.); C = mx(rampa(gr, .32, .68), esc, cla)
    if cor2: C = mx(op('MULTIPLY', rampa(ruido(3.2, 5.), .4, .75), .75), C, hexc(cor2))
    R, H, dist = rough, None, .0006
    if grao == 'aco': fino = ruido(26., 8.); risc = ruido(9., 6., esc=(14, 1.5, 14)); R = op('ADD', rough - .12, op('MULTIPLY', op('ADD', fino, risc), .15)); H = op('ADD', op('MULTIPLY', ruido(38., 3.), .8), op('MULTIPLY', risc, .5)); dist = .0009
    elif grao == 'couro': v = nd('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); L.new(pos, v.inputs['Vector']); v.inputs['Scale'].default_value = 330; H = op('ADD', rampa(v.outputs[0], 0, .28), op('MULTIPLY', ruido(20., 6.), 1.6)); R = op('ADD', rough - .1, op('MULTIPLY', ruido(30., 5.), .25)); dist = .0007
    elif grao == 'pano': mp = lambda e: op('ABSOLUTE', op('SINE', op('MULTIPLY', op('ADD', e, 0.), 1.))); s = nd('ShaderNodeSeparateXYZ'); L.new(uv, s.inputs[0]); a = mp(op('MULTIPLY', s.outputs[0], 1100.)); b = mp(op('MULTIPLY', s.outputs[1], 1100.)); H = op('ADD', op('MULTIPLY', op('ADD', a, b), .3), op('MULTIPLY', ruido(9., 6.), 2.2)); dist = .0014
    elif grao == 'pele': H = op('ADD', ruido(240., 3.), op('MULTIPLY', ruido(40., 4.), .7)); R = op('ADD', rough - .08, op('MULTIPLY', ruido(60., 3.), .16)); dist = .00035; C = mx(op('MULTIPLY', rampa(ruido(9., 3.), .45, .7), .35), C, tuple(np.array(cor) * [1.25, .82, .75]))
    elif grao == 'cabelo': f = ruido(1., 4., v=uv, esc=(420, 9, 1)); C = mx(rampa(f, .3, .72), tuple(c * .45 for c in cor), tuple(min(1, c * 1.9) for c in cor)); H = f; dist = .0022; R = op('ADD', rough - .1, op('MULTIPLY', f, .25))
    elif grao == 'cristal': C = mx(rampa(ruido(16., 6., rg=.7), .35, .68), tuple(c * .4 for c in cor), tuple(min(1, c * 1.5 + .12) for c in cor)); H = ruido(22., 5.); dist = .004
    bev = nd('ShaderNodeBevel', samples=6); bev.inputs[0].default_value = chanfro; geo = nd('ShaderNodeNewGeometry'); nor = bev.outputs[0]
    dot = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(bev.outputs[0], dot.inputs[0]); L.new(geo.outputs['Normal'], dot.inputs[1]); quina = rampa(op('SUBTRACT', 1., dot.outputs['Value']), .015, .16)
    ao = nd('ShaderNodeAmbientOcclusion', samples=12); ao.inputs['Distance'].default_value = .09; A = ao.outputs['AO']; ao2 = nd('ShaderNodeAmbientOcclusion', samples=8, only_local=False); ao2.inputs['Distance'].default_value = .018; A2 = ao2.outputs['AO']
    M, G = metal, glow
    if H is not None: b = nd('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = dist; L.new(H, b.inputs['Height']); L.new(nor, b.inputs['Normal']); nor = b.outputs[0]
    if corB and desgaste: e = op('MULTIPLY', op('MULTIPLY', quina, rampa(A2, .45, .9)), op('MULTIPLY', rampa(ruido(24., 6.), .34, .6), desgaste), cl=True); C = mx(e, C, corB); R = mf(e, R, .3 if metal > .5 else .6)
    if orn:
        t = nd('ShaderNodeTexImage', image=img_orn(orn), interpolation='Cubic'); L.new(nd('ShaderNodeUVMap', uv_map='orn').outputs[0], t.inputs[0]); h = nd('ShaderNodeSeparateColor'); L.new(t.outputs[0], h.inputs[0]); h = h.outputs[0]; b = nd('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = relevo; L.new(h, b.inputs['Height']); L.new(nor, b.inputs['Normal']); nor = b.outputs[0]; k = rampa(h, .12, .5)
        if ornCor: oc = hexc(ornCor); C = mx(k, C, mx(rampa(gr, .3, .7), tuple(c * .7 for c in oc), oc)); R = mf(k, R, ornRough); M = mf(k, M, metal if ornMetal is None else ornMetal); C = mx(op('MULTIPLY', op('MULTIPLY', op('SUBTRACT', 1., k), rampa(h, .0, .12)), .7), C, tuple(c * .25 for c in cor))
        if ornGlow: G = op('MULTIPLY', k, ornGlow)
    if not glow: C = mx(op('MULTIPLY', op('SUBTRACT', 1., rampa(op('MULTIPLY', A, op('ADD', op('MULTIPLY', A2, .6), .4)), .1, .85)), sujeira), C, tuple(np.array(cor) * [.16, .12, .12])); R = op('MINIMUM', op('ADD', R, op('MULTIPLY', op('SUBTRACT', 1., A2), .25)), 1.)
    bsdf = nd('ShaderNodeBsdfPrincipled'); liga(C, bsdf.inputs['Base Color']); liga(R, bsdf.inputs['Roughness']); liga(M, bsdf.inputs['Metallic']); L.new(nor, bsdf.inputs['Normal']); liga(C, bsdf.inputs['Emission Color']); liga(op('MULTIPLY', G, 3.) if G else 0., bsdf.inputs['Emission Strength'])
    if grao == 'pele': bsdf.inputs['Subsurface Weight'].default_value = .12; bsdf.inputs['Subsurface Scale'].default_value = .01
    out = nd('ShaderNodeOutputMaterial'); L.new(bsdf.outputs[0], out.inputs[0]); em = nd('ShaderNodeEmission'); cc = nd('ShaderNodeCombineColor'); liga(op('MULTIPLY', G, .25) if G else 0., cc.inputs[0]); liga(R, cc.inputs[1]); liga(M, cc.inputs[2]); reg = nd('ShaderNodeTexImage')
    def modo(q):
        for l in list(em.inputs[0].links): L.remove(l)
        if q == 'normal' or q == 'ver': L.new(bsdf.outputs[0], out.inputs[0])
        else: liga(C if q == 'cor' else cc.outputs[0], em.inputs[0]); L.new(em.outputs[0], out.inputs[0])
    m['x'] = 1; m_modo[nome] = (modo, reg, N); return m
m_modo = {}

def objeto(nome, v, f, uvs, orns, mats, nor):
    """v em coordenadas do jogo; nor por canto"""
    me = bpy.data.meshes.new(nome); B = lambda a: np.stack([a[:, 0], -a[:, 2], a[:, 1]], 1); me.from_pydata([tuple(x) for x in B(v)], [], f); ms = sorted(set(mats)); [me.materials.append(MAT[m]) for m in ms]; ix = {m: i for i, m in enumerate(ms)}; me.polygons.foreach_set('material_index', [ix[m] for m in mats]); me.polygons.foreach_set('use_smooth', [True] * len(f))
    for n, d in (('metros', uvs), ('orn', orns), ('atlas', uvs)): l = me.uv_layers.new(name=n); l.data.foreach_set('uv', np.asarray(d, np.float32).ravel())
    me.normals_split_custom_set([tuple(x) for x in B(nor)]); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
def normais(v, f, liso, lim=52):
    fi = np.concatenate([np.full(len(q), i) for i, q in enumerate(f)]); ci = np.concatenate([np.array(q) for q in f]); fn = np.zeros((len(f), 3)); ar = np.zeros(len(f))
    for i, q in enumerate(f): p = v[q]; n = np.cross(p - p[0], np.roll(p, -1, 0) - p[0]).sum(0); a = np.linalg.norm(n); fn[i] = n / max(a, 1e-12); ar[i] = a
    key = np.round(v * 20000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); viz = {}
    for c, (i, a) in enumerate(zip(fi, ci)): viz.setdefault(inv[a], []).append(i)
    out = np.zeros((len(ci), 3)); cos = math.cos(math.radians(lim))
    for c in range(len(ci)):
        i = fi[c]
        if not liso[i]: out[c] = fn[i]; continue
        z = np.array(viz[inv[ci[c]]]); k = z[(fn[z] @ fn[i]) > cos]; n = (fn[k] * ar[k][:, None]).sum(0); out[c] = n / max(np.linalg.norm(n), 1e-12) if len(k) else fn[i]
    return out
def monta(M, W, ix):
    """junta as pecas; devolve arrays do lado-base e espelhado"""
    V, F, U, O, T, NL, SI, SW, ES = [], [], [], [], [], [], [], [], []; o = 0
    for p in M.P:
        i, w = M.peso(p['w'])(p['v']); V.append(p['v']); F += [[a + o for a in q] for q in p['f']]; U.append(p['uv']); O.append(p['orn']); T += [p['mat']] * len(p['f']); NL += [p['liso']] * len(p['f']); SI.append(i); SW.append(w); ES += [p['esp']] * len(p['f']); o += len(p['v'])
    V, U, O, SI, SW = map(np.concatenate, (V, U, O, SI, SW)); nor = normais(V, F, NL); ci = np.concatenate([np.array(q) for q in F]); meio = (np.abs(V[ci][:, 0]) < 1e-6) & np.repeat(np.array(ES), [len(q) for q in F]) & np.repeat(np.array(NL), [len(q) for q in F]); nor[meio, 0] = 0; nor[meio] = nrm(nor[meio]); print('PECAS', len(M.P), 'faces', len(F), 'tri', sum(len(q) - 2 for q in F)); return dict(V=V, F=F, U=U, O=O, T=T, SI=SI, SW=SW, ES=np.array(ES), nor=nor)
def espelho(d, ix):
    troca = np.arange(len(ix)); [troca.__setitem__(i, ix[n[:-1] + 'R']) for n, i in ix.items() if n.endswith('L') and n[:-1] + 'R' in ix]; [troca.__setitem__(i, ix[n[:-1] + 'L']) for n, i in ix.items() if n.endswith('R') and n[:-1] + 'L' in ix]
    [troca.__setitem__(i, ix[n.replace('L2', 'R2') if 'L2' in n else n.replace('R2', 'L2')]) for n, i in ix.items() if n.startswith('fx') and n.endswith('2')]
    of = np.concatenate([[0], np.cumsum([len(q) for q in d['F']])]); sel = np.where(d['ES'])[0]; cant = np.concatenate([np.arange(of[i], of[i + 1])[::-1] for i in sel]) if len(sel) else np.zeros(0, int); F = [d['F'][i][::-1] for i in sel]; us = np.unique(np.concatenate(F)) if len(F) else np.zeros(0, int); re = np.zeros(len(d['V']), int); re[us] = np.arange(len(us))
    return dict(V=d['V'][us] * [-1, 1, 1], F=[[int(re[a]) for a in q] for q in F], U=d['U'][cant], O=d['O'][cant], T=[d['T'][i] for i in sel], SI=troca[d['SI'][us]], SW=d['SW'][us], nor=d['nor'][cant] * [-1, 1, 1], cant=cant)
def cena():
    s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = t; p.get_devices(); [setattr(d, 'use', d.type != 'CPU') for d in p.devices]; break
        except Exception as e: print(e)
    s.cycles.device = 'GPU'; return s
def ver(saida, vistas, res=(620, 1000), spp=40, foco=.95, dist=4.3, lente=62):
    s = cena(); s.cycles.samples = spp; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = res; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .3
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.05, .06, .09, 1); bg.inputs[1].default_value = 1
    for loc, e, c, t in (((-2.2, -3, 3.2), 260, (1, .86, .7), 1.6), ((3, -1.5, 2), 90, (.6, .75, 1), 2), ((2.2, 2.6, 3), 330, (.62, .72, 1), 1.2), ((-2.5, 2.4, 2), 200, (.8, .6, 1), 1.2)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.size = t; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1.1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = lente; cam.data.sensor_fit = 'VERTICAL'; arqs = []
    for i, vi in enumerate(vistas):
        az, el = math.radians(vi[0]), math.radians(vi[1]); d = vi[2] if len(vi) > 2 else dist; c = Vector((0, 0, vi[3] if len(vi) > 3 else foco)); cam.location = c + d * Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); a = saida.replace('.png', f'_{i}.png'); s.render.filepath = a; bpy.ops.render.render(write_still=True); arqs.append(a)
    ent = sum((['-i', a] for a in arqs), []); subprocess.run(['ffmpeg', '-v', 'error', '-y', *ent, '-filter_complex', f'hstack={len(arqs)}', saida] if len(arqs) > 1 else ['ffmpeg', '-v', 'error', '-y', *ent, saida])
def processa(nome, M, W, ix, ossos, modo, saida, tam=2048):
    d = monta(M, W, ix); o = objeto(nome, d['V'], d['F'], d['U'], d['O'], d['T'], d['nor']); e = espelho(d, ix); oe = objeto(nome + '_esp', e['V'], e['F'], e['U'], e['O'], e['T'], e['nor']) if len(e['F']) else None
    print('TRI TOTAL', sum(len(q) - 2 for q in d['F']) + sum(len(q) - 2 for q in e['F']))
    if modo == 'ver': return d
    s = cena(); bpy.context.view_layer.objects.active = o; o.select_set(True); o.data.uv_layers.active = o.data.uv_layers['atlas']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, rotate_method='CARDINAL', scale=True, margin_method='FRACTION', margin=.0022, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(o.data.loops) * 2, np.float32); o.data.uv_layers['atlas'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); print('UV', uv.min(0), uv.max(0)); o.data.uv_layers['atlas'].active_render = True
    s.cycles.use_denoising = False; s.render.bake.margin = 6; s.render.bake.use_clear = True; R = {}
    for q, spp in (('normal', 24), ('cor', 24), ('orm', 24)):
        im = bpy.data.images.new(q, tam, tam, alpha=False, float_buffer=True, is_data=True)
        for n, (f, reg, N) in m_modo.items(): f(q); reg.image = im; N.active = reg; [setattr(x, 'select', x == reg) for x in N]
        s.cycles.samples = spp; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='NORMAL' if q == 'normal' else 'EMIT'); a = np.empty(tam * tam * 4, np.float32); im.pixels.foreach_get(a); R[q] = np.clip(a.reshape(tam, tam, 4)[::-1, :, :3], 0, 1)
    c = R['cor']; R['cor'] = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
    for q, a in R.items():
        raw = f'{AQUI}/tmp/{nome}_{q}.raw'; (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8).tofile(raw); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{tam}x{tam}', '-i', raw, *(['-vf', f'scale={tam // 2}:-1:flags=area'] if q == 'orm' else []), '-c:v', 'libwebp', '-quality', {'normal': '90', 'cor': '86', 'orm': '80'}[q], '-compression_level', '6', f'{saida}/{nome}_{q}.webp'], check=True); os.remove(raw)
    # ---------------------------------- malha final (os dois lados), vertices unicos
    P, NO, UV, I, JI, JW = [], [], [], [], [], []; mapa = {}
    def poe(d, uvs, du):
        k = 0
        for q in d['F']:
            ids = []
            for a in q:
                p, n, t = d['V'][a], d['nor'][k], uvs[k]; key = (*np.round(p, 5), *np.round(n, 2), *np.round(t, 5), du); j = mapa.get(key)
                if j is None: j = mapa[key] = len(P); P.append(p); NO.append(n); UV.append((t[0] + du, t[1])); JI.append(d['SI'][a]); JW.append(d['SW'][a])
                ids.append(j); k += 1
            tri = [(ids[0], ids[i], ids[i + 1]) for i in range(1, len(ids) - 1)]; I.extend(tri)
    poe(d, uv, 0)
    if len(e['F']): poe(e, uv[e['cant']], 1)
    P, NO, UV, JW = np.array(P, np.float32), np.array(NO), np.array(UV, np.float32), np.array(JW); I = np.array(I, np.uint32); A = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1); I = I[A > 1e-10]; w = np.round(JW * 255).astype(np.int32); w[:, 0] += 255 - w.sum(1)
    partes = [P.astype('<f4').tobytes(), UV.astype('<f4').tobytes(), np.c_[np.round(np.clip(NO, -1, 1) * 127), np.zeros(len(P))].astype(np.int8).tobytes(), np.array(JI, np.uint8).tobytes(), w.astype(np.uint8).tobytes(), I.astype('<u4').tobytes()]
    cab = json.dumps(dict(n=len(P), i=int(I.size), ossos=[(n, p, [float(x) for x in o]) for n, p, o in ossos])).encode(); cab += b' ' * (-len(cab) % 4); open(f'{saida}/{nome}.z', 'wb').write(zlib.compress(struct.pack('<I', len(cab)) + cab + b''.join(partes), 9)); print('TOTAL', len(I)); print('EXPORTADO', nome, 'vertices', len(P), 'tri', len(I), os.path.getsize(f'{saida}/{nome}.z') // 1024, 'KB')
