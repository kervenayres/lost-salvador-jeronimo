# Materiais das criaturas (executado dentro de esculpe.py). Cor, aspereza, metal e brilho vem de atributos da malha; a classe da o grao, as manchas e o desgaste.
_M, MODOS = {}, []
GR = R.get('sat', .88), R.get('claro', .74)
def mat(cl, duro=False):
    k = cl + ('_d' if duro else '')
    if k in _M: return _M[k]
    m = bpy.data.materials.new(k); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); _M[k] = m; E = 1 / ESC
    def nd(t, **o):
        n = N.new(t); [setattr(n, a, b) for a, b in o.items()]; return n
    def lg(a, s):
        if isinstance(a, (int, float)): s.default_value = a
        elif isinstance(a, tuple): s.default_value = (*a, 1)[:len(s.default_value)]
        else: L.new(a, s)
    def op(o, a, b=0., c=0., cl=False): n = nd('ShaderNodeMath', operation=o, use_clamp=cl); [lg(x, n.inputs[i]) for i, x in enumerate((a, b, c))]; return n.outputs[0]
    mul = lambda a, b: op('MULTIPLY', a, b); som = lambda a, b: op('ADD', a, b); inv = lambda a: op('SUBTRACT', 1., a)
    def mx(f, a, b, modo='MIX'): n = nd('ShaderNodeMix', data_type='RGBA', blend_type=modo); lg(f, n.inputs[0]); lg(a, n.inputs[6]); lg(b, n.inputs[7]); return n.outputs[2]
    def hsv(c, h=.5, s=1., v=1.): n = nd('ShaderNodeHueSaturation'); lg(h, n.inputs[0]); lg(s, n.inputs[1]); lg(v, n.inputs[2]); lg(c, n.inputs[4]); return n.outputs[0]
    def rp(x, a, b): n = nd('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); lg(x, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    pos = nd('ShaderNodeTexCoord').outputs['Object']
    def mapa(e): n = nd('ShaderNodeMapping'); L.new(pos, n.inputs[0]); n.inputs[3].default_value = tuple(x * E for x in e); return n.outputs[0]
    def rd(e, det=4., rg=.55, dis=0.): n = nd('ShaderNodeTexNoise'); L.new(mapa(e if isinstance(e, tuple) else (e,) * 3), n.inputs['Vector']); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = rg; n.inputs['Distortion'].default_value = dis; return n.outputs[0]
    def vo(e, tipo='F1'): n = nd('ShaderNodeTexVoronoi', feature=tipo); L.new(mapa(e if isinstance(e, tuple) else (e,) * 3), n.inputs['Vector']); n.inputs['Scale'].default_value = 1; return n
    a1 = nd('ShaderNodeAttribute', attribute_name='cor').outputs['Color']; s = nd('ShaderNodeSeparateColor'); L.new(nd('ShaderNodeAttribute', attribute_name='mat').outputs['Color'], s.inputs[0]); R0, M0, G0 = s.outputs
    base = hsv(a1, .5, GR[0], GR[1]); esc = hsv(a1, .5, 1.0, .42); cla = hsv(a1, .5, .85, 1.2); gr = rd(4.5, 6., .6); C = mx(rp(gr, .34, .66), mx(.55, base, esc), mx(.5, base, cla)); ro = R0; H = None; dist = .001; G = 0.; M_ = M0; suj = .8; borda = .35; bcor = None
    if cl == 'casca': p = vo(30).outputs[0]; pt = mul(rp(p, .34, .12), rp(rd(5., 3.), .45, .62)); C = mx(mul(pt, .75), C, hsv(a1, .47, .8, 1.5)); C = mx(mul(rp(rd((3, 26, 3), 4., .6, .6), .52, .7), .5), C, esc); H = som(som(mul(rd(70., 4.), .8), mul(p, .5)), mul(rd(16., 5.), 1.2)); dist = .010; ro = som(.24, mul(rd(12., 5.), .34)); borda = .5
    elif cl == 'escama': v = vo((32, 40, 32)); d = vo((32, 40, 32), 'DISTANCE_TO_EDGE').outputs[0]; C = mx(mul(rp(d, .10, .01), .8), C, hsv(a1, .5, .9, .22)); C = mx(.3, C, mx(v.outputs[1], esc, cla)); H = som(mul(rp(d, 0, .22), 1.2), mul(rd(60., 3.), .35)); dist = .010; ro = som(.32, mul(rd(14., 4.), .32)); borda = .5
    elif cl == 'pele': C = mx(mul(rp(rd(3.2, 5.), .5, .68), .55), C, hsv(a1, .44, 1.25, .62)); C = mx(mul(rp(rd((7, 7, 7), 6., .65, 1.6), .6, .7), .5), C, hsv(a1, .56, 1.2, .4)); H = som(som(mul(rd(95., 3.), .5), mul(vo(48).outputs[0], .55)), mul(rd(22., 6.), 1.3)); dist = .009; ro = som(.36, mul(rd(16., 5.), .42)); bcor = 1.3
    elif cl == 'carne': C = mx(rp(rd((22, 22, 5), 5.), .42, .6), C, hsv(a1, .5, 1.2, .3)); H = rd((30, 30, 7), 5.); dist = .014; ro = .3
    elif cl == 'pelo': f = rd((70, 70, 9), 5., .62, .5); C = mx(rp(f, .36, .66), hsv(a1, .5, 1.05, .38), hsv(a1, .5, .85, 1.05)); C = mx(mul(rp(rd(3., 4.), .48, .68), .5), C, esc); H = f; dist = .022; ro = som(.62, mul(f, .3)); borda = .15
    elif cl == 'pedra': d = vo(24., 'DISTANCE_TO_EDGE').outputs[0]; C = mx(rp(rd(18., 6., .7), .4, .66), C, hsv(a1, .52, .6, .5)); C = mx(mul(rp(rd(3.5, 5.), .54, .68), .6), C, (.055, .075, .03)); H = som(mul(rd(48., 7., .7), 1.6), mul(rp(d, 0, .08), .3)); dist = .014; ro = .88; borda = .6
    elif cl == 'osso': C = mx(mul(rp(rd((26, 26, 6), 5.), .5, .66), .7), C, (.13, .075, .03)); H = som(rd((60, 60, 14), 5.), mul(vo(38).outputs[0], .5)); dist = .008; ro = som(.45, mul(rd(20., 4.), .3)); suj = .95; borda = .3
    elif cl in ('planta', 'pena'): f = rd((60, 60, 7), 4.); C = mx(rp(f, .38, .64), esc, C); H = f; dist = .012; ro = som(.5, mul(f, .3))
    elif cl == 'madeira': f = rd((55, 55, 5), 6., .65, .8); C = mx(rp(f, .38, .62), hsv(a1, .5, 1., .35), C); H = f; dist = .014; ro = .8; borda = .5
    elif cl == 'couro': d = vo(110., 'DISTANCE_TO_EDGE').outputs[0]; H = som(rp(d, 0, .25), mul(rd(24., 6.), 1.8)); dist = .006; ro = som(.45, mul(rd(14., 5.), .35)); borda = .6
    elif cl == 'pano': f = rd((130, 130, 130), 2.); C = mx(mul(rp(rd(6., 6., .65), .5, .7), .6), C, hsv(a1, .5, .8, .4)); H = som(mul(f, .4), mul(rd((14, 14, 5), 6.), 2.)); dist = .010; ro = .88
    elif cl in ('aco', 'ouro'): ri = rd((60, 10, 60), 6.); fe = rp(rd(6., 6., .68), .54, .68) if cl == 'aco' else rp(rd(9., 6., .65), .58, .72); C = mx(mul(fe, .6), C, (.10, .035, .014) if cl == 'aco' else hsv(a1, .5, 1., .22)); M_ = mul(1., inv(mul(fe, .5))); H = som(som(mul(rd(38., 4.), .9), mul(ri, .5)), mul(fe, .5)); dist = .005; ro = som(som(.24, mul(ri, .2)), mul(fe, .35)); borda = .8
    elif cl == 'cristal': f = rd((12, 12, 5), 6., .7, .7); C = mx(rp(f, .35, .68), hsv(a1, .52, 1.1, .3), hsv(a1, .5, .7, 1.7)); H = rd(18., 5.); dist = .012; ro = .16; G = mul(G0, som(.25, mul(rp(f, .42, .7), 1.)))
    elif cl == 'espirito': f = rd((14, 14, 4), 6., .65, 1.2); C = mx(rp(f, .34, .66), hsv(a1, .5, 1.25, .35), hsv(a1, .5, .75, 1.4)); H = f; dist = .02; ro = .6; G = mul(G0, som(.35, mul(f, .9))); suj = .5
    elif cl == 'brilho': f = rd(13., 5., .65, .6); C = mx(rp(f, .36, .66), hsv(a1, .5, 1.15, .62), hsv(a1, .5, .85, 1.25)); G = mul(G0, som(.55, mul(f, .75))); ro = .4; suj = 0
    elif cl == 'chama': f = rd((9, 9, 3.4), 5., .6, 1.4); C = mx(rp(f, .36, .64), hsv(a1, .475, 1.15, .40), hsv(a1, .535, 1.0, 1.45)); G = mul(G0, som(.30, mul(rp(f, .34, .68), .95))); H = f; dist = .02; ro = .7; suj = 0
    if G == 0.: G = mul(G0, .8)
    geo = nd('ShaderNodeNewGeometry'); ao = nd('ShaderNodeAmbientOcclusion', samples=10); ao.inputs['Distance'].default_value = .16 * ESC; A = ao.outputs['AO']; a2 = nd('ShaderNodeAmbientOcclusion', samples=8); a2.inputs['Distance'].default_value = .035 * ESC; A2 = a2.outputs['AO']; nor = None
    if duro: bv = nd('ShaderNodeBevel', samples=5); bv.inputs[0].default_value = .009 * ESC; nor = bv.outputs[0]; dt = nd('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(nor, dt.inputs[0]); L.new(geo.outputs['Normal'], dt.inputs[1]); q = rp(inv(dt.outputs['Value']), .015, .16)
    else: q = rp(geo.outputs['Pointiness'], .515, .60)
    if suj or cl == 'brilho': e = mul(mul(q, rp(A2, .4, .9)), mul(rp(rd(16., 6.), .3, .6), borda)); C = mx(e, C, hsv(a1, .5, .7, (bcor or 1.6)))
    if suj: su = mul(inv(rp(mul(A, som(mul(A2, .6), .4)), .1, .82)), suj); C = mx(su, C, mx(.12, (.012, .009, .012), a1)); ro = op('MINIMUM', som(ro, mul(inv(A2), .22)), 1.)
    if H is not None: b = nd('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = dist * ESC * R.get('grao', 1.); L.new(H, b.inputs['Height']); nor and L.new(nor, b.inputs['Normal']); nor = b.outputs[0]
    bs = nd('ShaderNodeBsdfDiffuse'); nor and L.new(nor, bs.inputs['Normal']); out = nd('ShaderNodeOutputMaterial'); em = nd('ShaderNodeEmission'); cc = nd('ShaderNodeCombineColor'); lg(op('MINIMUM', mul(G, .55 * R.get('brilho', 1.)), 1.), cc.inputs[0]); lg(op('MAXIMUM', ro, .08), cc.inputs[1]); lg(M_, cc.inputs[2]); reg_ = nd('ShaderNodeTexImage')
    def modo(q):
        for l in list(em.inputs[0].links): L.remove(l)
        if q == 'normal': L.new(bs.outputs[0], out.inputs[0])
        else: lg(C if q == 'cor' else cc.outputs[0], em.inputs[0]); L.new(em.outputs[0], out.inputs[0])
    MODOS.append((modo, reg_, N)); return m
