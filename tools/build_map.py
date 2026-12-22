"""Converte OpenStreetMap + relevo (Terrarium) de Salvador nos arquivos que o jogo carrega.

Saida (public/data):
  city.json   nomes, ruas (meta), areas (meta), marcos, lagos, arvores, layout do binario
  city.bin    vetores de predios/ruas/areas (cm, delta int16)
  terrain.bin altura int16 (2 cm) + mascara de agua (uint8)
  terrain.z   o mesmo para a rede: residuo do preditor esquerda+cima-diagonal em zigue-zague, byte baixo e alto separados, mais a mascara, em gzip (ver unpackTerrain em src/map/city.ts)
  city.z      city.bin em gzip. O jogo le os .z; os .bin crus ficam para testes e ferramentas e nao vao para o dist

Sistema de coordenadas do jogo: metros, x = leste, z = SUL, y = cima.
"""
import glob, gzip, json, math, re, struct, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from shapely import STRtree, make_valid
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import split as shp_split, unary_union

sys.stdout.reconfigure(encoding="utf8")
ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "data/raw", ROOT / "public/data"
LAT0, LON0, MX, MZ = -12.9715, -38.5115, 108480.0, 110640.0
S, W, N, E = -13.0240, -38.5420, -12.9100, -38.4780
px = lambda lon: (lon - LON0) * MX
pz = lambda lat: (LAT0 - lat) * MZ
X0, X1, Z0, Z1 = px(W), px(E), pz(N), pz(S)
BOX = box(X0, Z0, X1, Z1)
CELL = 8.0  # terreno
FINE = 4.0  # mascara de agua

load = lambda f: json.load(open(RAW / f"{f}.json", encoding="utf8"))["elements"]
pts = lambda g: [(px(p["lon"]), pz(p["lat"])) for p in g if p]

# marcos com modelo feito a mao: osm id -> id no jogo
LANDMARKS = {
    "w87291138": "farol_barra", "r23057115": "forte_santa_maria", "w865127426": "forte_sao_diogo",
    "w44648583": "teatro_castro_alves", "w59224731": "elevador_lacerda", "w59392558": "mercado_modelo",
    "r18051816": "forte_sao_marcelo", "w92039183": "catedral_basilica", "r3787935": "igreja_sao_francisco",
    "w530127467": "rosario_dos_pretos", "w285592027": "sao_pedro_clerigos", "w530127466": "ordem_terceira_sao_domingos",
    "w402383814": "palacio_rio_branco", "r933560": "camara_municipal", "w1317127241": "conceicao_da_praia",
    "r7628527": "convento_do_carmo", "w444605063": "ordem_terceira_carmo", "w444481105": "igreja_do_passo",
    "w366301430": "igreja_santo_antonio", "w366301422": "forte_capoeira", "w366301428": "forte_barbalho",
    "r3346613": "arena_fonte_nova", "r3446639": "mosteiro_sao_bento", "w116714419": "igreja_bonfim",
    "r18077162": "forte_monte_serrat", "w166172161": "igreja_monte_serrat", "w865136122": "igreja_da_piedade",
    "r3787851": "edificio_oceania", "w1097152529": "igreja_vitoria", "w204081316": "palacio_aclamacao",
}


def rings(e):
    """Aneis externos/internos em metros."""
    if e["type"] == "way":
        g = pts(e.get("geometry", []))
        return ([g] if len(g) >= 4 and g[0] == g[-1] else []), []
    segs = {"outer": [], "inner": []}
    for m in e.get("members", []):
        if m.get("geometry") and m["type"] == "way":
            segs["inner" if m.get("role") == "inner" else "outer"].append(pts(m["geometry"]))
    out = {}
    for role, ss in segs.items():
        done, ss = [], [s for s in ss if len(s) > 1]
        while ss:
            cur = ss.pop()
            grew = True
            while cur[0] != cur[-1] and grew:
                grew = False
                for i, s in enumerate(ss):
                    if s[0] == cur[-1]: cur = cur + s[1:]
                    elif s[-1] == cur[-1]: cur = cur + s[::-1][1:]
                    elif s[-1] == cur[0]: cur = s + cur[1:]
                    elif s[0] == cur[0]: cur = s[::-1] + cur[1:]
                    else: continue
                    ss.pop(i); grew = True
                    break
            if len(cur) >= 4: done.append(cur if cur[0] == cur[-1] else cur + [cur[0]])
        out[role] = done
    return out["outer"], out["inner"]


def polys(e):
    outer, inner = rings(e)
    res = []
    for o in outer:
        p = Polygon(o)
        hs = [h for h in inner if Polygon(h).is_valid and p.is_valid and p.contains(Polygon(h).representative_point())]
        p = make_valid(Polygon(o, hs))
        res += flat(p)
    return res


def flat(g):
    if g.is_empty: return []
    if g.geom_type == "Polygon": return [g]
    return [q for s in getattr(g, "geoms", []) for q in flat(s)]


def no_holes(p, min_hole=60, depth=0):
    """Fatia poligonos com patio interno em pedacos sem furos."""
    p = Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > min_hole])
    if not p.interiors or depth > 6: return [Polygon(p.exterior)]
    c = Polygon(p.interiors[0]).centroid
    b = p.bounds
    r = []
    for q in flat(shp_split(p, LineString([(b[0] - 1, c.y), (b[2] + 1, c.y)]))): r += no_holes(q, min_hole, depth + 1)
    return r


def raster(polylist, cell, shape, value=1, dtype=np.uint8):
    im = Image.new("L", (shape[1], shape[0]), 0)
    d = ImageDraw.Draw(im)
    for p in polylist:
        d.polygon([((x - X0) / cell, (z - Z0) / cell) for x, z in p.exterior.coords], fill=value)
    return np.asarray(im).astype(dtype)


def cut_job(args):
    """Recorta um lote de predios pelos corredores das ruas (garante rua livre)."""
    from shapely import from_wkb
    out = []
    for wkb, cwkb in args:
        g = from_wkb(wkb)
        out.append([q.wkb for q in flat(g.difference(unary_union([from_wkb(c) for c in cwkb])))])
    return out


ROAD = {  # largura, classe (0 avenida,1 rua,2 servico,3 calcadao,4 trilha,5 escada)
    "trunk": (15, 0), "primary": (12, 0), "secondary": (10, 0), "tertiary": (8.5, 1), "residential": (6.5, 1),
    "unclassified": (6, 1), "living_street": (5.5, 1), "service": (4.5, 2), "busway": (7, 0), "pedestrian": (6, 3),
    "footway": (2.6, 3), "cycleway": (2.6, 3), "path": (2, 4), "track": (3, 4), "steps": (3, 5),
}
AREA = {"grass": 0, "park": 1, "wood": 2, "beach": 3, "square": 4, "water": 5, "pitch": 6, "rock": 7, "pier": 8, "parking": 9, "pool": 10, "cemetery": 11}


def area_type(t):
    n, l, u = t.get("natural"), t.get("leisure"), t.get("landuse")
    if n in ("beach", "sand", "shingle"): return "beach"
    if n in ("wood", "scrub") or u == "forest": return "wood"
    if n in ("bare_rock", "rock"): return "rock"
    if n == "water": return "water"
    if n in ("grassland", "wetland", "fell") or u in ("grass", "recreation_ground", "greenfield"): return "grass"
    if l == "swimming_pool": return "pool"
    if l in ("pitch", "track"): return "pitch"
    if t.get("place") == "square" or l == "common": return "square"
    name = t.get("name", "")
    if l in ("park", "garden"):
        return "square" if re.match(r"(Praça|Largo|Terreiro|Pequena pra)", name) else "park"
    if u == "cemetery": return "cemetery"
    if t.get("man_made") in ("pier", "breakwater"): return "pier"
    if t.get("amenity") == "parking": return "parking"
    return None


def pack_terrain(hq, water):
    h = np.asarray(hq, np.int16).astype(np.int32); p = np.zeros_like(h)
    p[1:, 1:] = h[1:, :-1] + h[:-1, 1:] - h[:-1, :-1]; p[0, 1:] = h[0, :-1]; p[1:, 0] = h[:-1, 0]
    e = (h - p).astype(np.int16).astype(np.int32); z = ((e << 1) ^ (e >> 15)).astype(np.uint16)
    raw = (z & 255).astype(np.uint8).tobytes() + (z >> 8).astype(np.uint8).tobytes() + np.asarray(water).astype(np.uint8).tobytes()
    (OUT / "terrain.z").write_bytes(gzip.compress(raw, 9, mtime=0))


def main():
    t0 = time.time()
    log = lambda *a: print(f"[{time.time()-t0:5.1f}s]", *a, flush=True)
    raw_b, raw_r = load("buildings"), load("roads")
    raw_a = load("areas1") + load("areas2") + load("areas3")
    pois = load("pois")

    # ---------- terra x agua ----------
    fw, fh = int((X1 - X0) / FINE), int((Z1 - Z0) / FINE)
    im = Image.new("L", (fw, fh), 0); d = ImageDraw.Draw(im)
    coast = [pts(e["geometry"]) for e in raw_a if e.get("tags", {}).get("natural") == "coastline" and e["type"] == "way"]
    for c in coast: d.line([((x - X0) / FINE, (z - Z0) / FINE) for x, z in c], fill=255, width=2)
    line = np.asarray(im) > 0
    lab, nl = ndi.label(~line)
    vote = np.zeros((nl + 1, 2))
    for c in coast:
        for (ax, az), (bx, bz) in zip(c, c[1:]):
            L = math.hypot(bx - ax, bz - az)
            if L < 1: continue
            # agua fica a direita do sentido da linha (z aponta para o sul)
            nx, nz = -(bz - az) / L, (bx - ax) / L
            mx, mz = (ax + bx) / 2, (az + bz) / 2
            for sgn, k in ((1, 1), (-1, 0)):
                i, j = int((mx + sgn * nx * 11 - X0) / FINE), int((mz + sgn * nz * 11 - Z0) / FINE)
                if 0 <= i < fw and 0 <= j < fh and lab[j, i]: vote[lab[j, i], k] += L
    sea_lab = vote[:, 1] > vote[:, 0]
    sea = sea_lab[lab]
    # linha da costa vai para o vizinho mais proximo
    idx = ndi.distance_transform_edt(line, return_distances=False, return_indices=True)
    sea = sea[idx[0], idx[1]]
    log("mar", f"{sea.mean():.2%}", "componentes", nl)

    areas = []
    for e in raw_a:
        k = area_type(e.get("tags", {}))
        if not k: continue
        for p in polys(e):
            p = p.intersection(BOX)
            for q in flat(p):
                q = q.simplify(0.6)
                if q.area > 25 and q.geom_type == "Polygon":
                    areas.append((k, q, e["tags"].get("name", ""), f"{e['type'][0]}{e['id']}"))
    lakes = [(p, n) for k, p, n, _ in areas if k == "water" and p.area > 400]
    lm_poly = {}
    piers = [p for k, p, _, _ in areas if k == "pier"]
    marcelo = [q for e in raw_b if f"{e['type'][0]}{e['id']}" == "r18051816" for q in polys(e)]
    islet = [marcelo[0].centroid.buffer(62)] if marcelo else []
    land_extra = raster(piers + islet, FINE, (fh, fw)) > 0
    sea &= ~land_extra

    # ---------- relevo ----------
    fs = glob.glob(str(RAW / "dem/*.png"))
    xy = [tuple(map(int, re.findall(r"(\d+)_(\d+)\.png", f)[0])) for f in fs]
    tx0, ty0 = min(x for x, _ in xy), min(y for _, y in xy)
    dem = np.zeros(((max(y for _, y in xy) - ty0 + 1) * 256, (max(x for x, _ in xy) - tx0 + 1) * 256), np.float32)
    for f, (x, y) in zip(fs, xy):
        a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
        dem[(y - ty0) * 256:(y - ty0 + 1) * 256, (x - tx0) * 256:(x - tx0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    gw, gh = int((X1 - X0) / CELL) + 1, int((Z1 - Z0) / CELL) + 1
    lon = W + np.arange(gw) * CELL / MX
    lat = N - np.arange(gh) * CELL / MZ
    n14 = 2 ** 14
    u = ((lon + 180) / 360 * n14 - tx0) * 256 - 0.5
    v = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n14 - ty0) * 256 - 0.5
    H = ndi.map_coordinates(dem, np.meshgrid(v, u, indexing="ij"), order=1, mode="nearest")
    sea8 = ndi.zoom(sea.astype(np.float32), (gh / fh, gw / fw), order=1) > 0.5
    land = (~sea8).astype(np.float32)
    H = np.maximum(H, 0)
    # tira o vies de predios altos (minimo local suave) e alisa sem misturar com o mar
    low = ndi.percentile_filter(H, 30, size=7)
    H = 0.35 * H + 0.65 * low
    sm = lambda a, s: ndi.gaussian_filter(a * land, s) / np.maximum(ndi.gaussian_filter(land, s), 1e-3)
    H = sm(H, 2.0)
    shore = ndi.distance_transform_edt(land) * CELL
    off = ndi.distance_transform_edt(1 - land) * CELL
    H = np.where(land > 0, np.maximum(H, 1.4 + np.minimum(shore, 60) * 0.02), -1.2 - np.minimum(off, 80) * 0.06)
    # escarpa: achata a Cidade Baixa e deixa a subida para a Cidade Alta mais abrupta
    zz = Z0 + np.arange(gh) * CELL
    wz = np.clip((zz + 3600) / 500, 0, 1) * np.clip((1500 - zz) / 400, 0, 1)
    west = ndi.gaussian_filter((shore < 520).astype(np.float32), 6) * wz[:, None]
    tt = np.clip((H - 15) / 33, 0, 1); tt = tt * tt * (3 - 2 * tt)
    flat_h = 2.2 + H * 0.16
    H = np.where(land > 0, H * (1 - west) + west * (flat_h * (1 - tt) + H * tt), H)
    beach8 = raster([p for k, p, _, _ in areas if k == "beach"], CELL, (gh, gw)) > 0
    ramp = 0.35 + np.minimum(shore, 60) * 0.045
    H = np.where(beach8 & (land > 0), np.minimum(H, ramp), H)
    # planaltos das pracas-arena: deixa o combate plano
    lake_out = []
    for p, n in lakes:
        m = raster([p], CELL, (gh, gw)) > 0
        if m.sum() < 4: continue
        lvl = float(np.percentile(H[m], 10))
        H[m] = lvl - 1.6
        rim = ndi.binary_dilation(m, iterations=2) & ~m
        H[rim] = np.maximum(H[rim], lvl + 0.5)
        lake_out.append({"name": n, "level": round(lvl, 2), "poly": p})
    soft = ndi.gaussian_filter(H, 0.8)
    H = np.where(land > 0, soft, H)
    H = np.where((land > 0) & (H < 0.35), 0.35, H)
    for l in lake_out:
        m = raster([l["poly"]], CELL, (gh, gw)) > 0
        H[ndi.binary_erosion(m)] = l["level"] - 1.6
    log("relevo", gw, gh, "max", H.max().round(1))
    hq = np.clip(np.round(H * 50), -32768, 32767).astype("<i2")
    water_f = sea.copy()
    for l in lake_out: water_f |= raster([l["poly"]], FINE, (fh, fw)) > 0
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "terrain.bin").write_bytes(hq.tobytes() + water_f.astype(np.uint8).tobytes()); pack_terrain(hq, water_f)

    def height(x, z):
        i, j = min(max((x - X0) / CELL, 0), gw - 1.001), min(max((z - Z0) / CELL, 0), gh - 1.001)
        a, b = int(i), int(j); fx, fz = i - a, j - b
        return float((H[b, a] * (1 - fx) + H[b, a + 1] * fx) * (1 - fz) + (H[b + 1, a] * (1 - fx) + H[b + 1, a + 1] * fx) * fz)

    # ---------- ruas ----------
    names, nidx = [""], {"": 0}
    def nid(s):
        s = s.strip()
        if s not in nidx: nidx[s] = len(names); names.append(s)
        return nidx[s]
    hist = Polygon([(px(o), pz(a)) for a, o in [(-12.9785, -38.5165), (-12.9700, -38.5120), (-12.9660, -38.5085), (-12.9612, -38.5040), (-12.9612, -38.5000), (-12.9665, -38.4995), (-12.9760, -38.5035), (-12.9850, -38.5120), (-12.9845, -38.5180), (-12.9790, -38.5185)]])
    roads = []
    for e in raw_r:
        t = e.get("tags", {}); hw = t.get("highway", "").replace("_link", "")
        if hw not in ROAD or t.get("tunnel") in ("yes", "building_passage") and hw not in ("footway", "steps") or t.get("indoor") == "yes": continue
        if t.get("area") == "yes": continue
        g = LineString(pts(e["geometry"])).intersection(BOX)
        w, cl = ROAD[hw]
        if t.get("oneway") == "yes" and cl == 0: w *= 0.8
        lanes = re.match(r"\d+", t.get("lanes", ""))
        if lanes and cl == 0: w = max(6, min(20, int(lanes.group()) * 3.4))
        for q in ([g] if g.geom_type == "LineString" else list(getattr(g, "geoms", []))):
            if q.geom_type != "LineString" or q.length < 3: continue
            mid = q.interpolate(0.5, normalized=True)
            surf = 1 if t.get("surface") in ("sett", "cobblestone", "paving_stones", "unhewn_cobblestone") or hist.contains(mid) else 0
            roads.append((q.simplify(0.3), w, cl, surf, nid(t.get("name", "")), 1 if t.get("bridge") else 0))
    log("ruas", len(roads))

    # ---------- predios ----------
    zones = {  # bairros que mudam estilo/altura
        "vitoria": Polygon([(px(o), pz(a)) for a, o in [(-12.9875, -38.5240), (-12.9880, -38.5205), (-13.0000, -38.5245), (-13.0040, -38.5300), (-13.0000, -38.5320)]]),
        "barra": Polygon([(px(o), pz(a)) for a, o in [(-13.0000, -38.5345), (-13.0000, -38.5160), (-13.0120, -38.5120), (-13.0120, -38.5345)]]),
        "comercio": Polygon([(px(o), pz(a)) for a, o in [(-12.9760, -38.5180), (-12.9755, -38.5138), (-12.9700, -38.5110), (-12.9620, -38.5060), (-12.9600, -38.5130)]]),
        "itapagipe": Polygon([(px(o), pz(a)) for a, o in [(-12.9100, -38.5210), (-12.9100, -38.4870), (-12.9400, -38.4960), (-12.9400, -38.5200)]]),
    }
    items = []
    for e in raw_b:
        t = e.get("tags", {}); key = f"{e['type'][0]}{e['id']}"
        ps = [q for q in polys(e) if q.intersects(BOX)]
        if key in LANDMARKS and ps:
            lm_poly[LANDMARKS[key]] = (unary_union(ps), t.get("name", ""))
        for p in ps:
            for q in no_holes(p):
                q = q.simplify(0.35)
                if q.geom_type == "Polygon" and q.area > 12: items.append([q, t, LANDMARKS.get(key)])
    # o forte no mar tem modelo proprio: nada generico dentro dele
    if marcelo:
        mc = marcelo[0].centroid
        items = [i for i in items if i[2] or i[0].centroid.distance(mc) > 70]
    # duplicados / partes dentro de outro predio
    geo = [i[0] for i in items]; tree = STRtree(geo); keep = []
    qi, ti = tree.query(geo, predicate="intersects")
    cand = {}
    for a, b in zip(qi, ti):
        if a != b: cand.setdefault(a, []).append(b)
    for a, it in enumerate(items):
        dead = False
        for b in cand.get(a, []):
            o = items[b]
            if o[2] and not it[2] and geo[a].intersection(geo[b]).area > 0.35 * geo[a].area: dead = True
            elif not it[2] and (geo[b].area, b) > (geo[a].area, a) and geo[a].intersection(geo[b]).area > 0.7 * geo[a].area: dead = True
            if dead: break
        if not dead: keep.append(it)
    items = keep
    log("predios", len(items))
    # corredores de rua atravessando predios
    # pontas redondas: com ponta reta sobrava um dente no encontro de duas vias, e o heroi prendia
    corr = [r[0].buffer(max(1.4, r[1] * 0.42), cap_style="round", quad_segs=3) for r in roads]
    ctree = STRtree(corr); geo = [i[0] for i in items]
    qi, ti = ctree.query(geo, predicate="intersects")
    hit = {}
    for a, b in zip(qi, ti):
        if not items[a][2]: hit.setdefault(a, []).append(corr[b].wkb)
    from shapely import from_wkb
    ks = list(hit); jobs = [[(geo[a].wkb, hit[a]) for a in ks[i::6]] for i in range(6)]
    with ProcessPoolExecutor(6) as ex: res = list(ex.map(cut_job, jobs))
    cutmap = {}
    for i in range(6):
        for a, r in zip(ks[i::6], res[i]): cutmap[a] = [from_wkb(w) for w in r]
    final = []
    for a, it in enumerate(items):
        for q in cutmap.get(a, [it[0]]):
            for q in no_holes(q):
                q = q.simplify(0.3)
                if q.geom_type == "Polygon" and q.area > 14: final.append((q, it[1], it[2]))
    log("recortados", len(cutmap), "->", len(final))

    # preenche bairros com ruas mapeadas mas sem predios no OSM
    r2 = np.random.default_rng(29)
    dens = ndi.uniform_filter(raster([f[0] for f in final], FINE, (fh, fw)).astype(np.float32), 23)
    block = [f[0] for f in final] + [p for k, p, _, _ in areas if k not in ("grass", "parking")]
    btree = STRtree(block); wide = [r[0].buffer(r[1] / 2 + 0.6) for r in roads]; wtree = STRtree(wide)
    grid, added = {}, []
    for g, w, cl, *_ in roads:
        if cl != 1 or g.length < 20: continue
        for side in (-1, 1):
            s_ = r2.uniform(3, 8)
            while s_ < g.length - 4:
                fw_, dp = r2.uniform(6.5, 10.5), r2.uniform(8, 13)
                a, b = g.interpolate(s_), g.interpolate(min(s_ + 1, g.length)); s_ += fw_ + r2.choice([0.05, 0.05, 1.2, 4])
                L = math.hypot(b.x - a.x, b.y - a.y)
                if L < 0.1: continue
                ux, uz = (b.x - a.x) / L, (b.y - a.y) / L; nx, nz = -uz * side, ux * side
                o = w / 2 + 1.4; cx, cz = a.x + nx * (o + dp / 2), a.y + nz * (o + dp / 2)
                i, j = int((cx - X0) / FINE), int((cz - Z0) / FINE)
                if not (3 < i < fw - 3 and 3 < j < fh - 3) or water_f[j - 2:j + 3, i - 2:i + 3].any() or dens[j, i] > 0.10: continue
                q = Polygon([(cx + ux * k1 * fw_ / 2 + nx * k2 * dp / 2, cz + uz * k1 * fw_ / 2 + nz * k2 * dp / 2) for k1, k2 in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
                sh_ = q.buffer(-0.15)
                if len(btree.query(sh_, predicate="intersects")) or len(wtree.query(sh_, predicate="intersects")): continue
                cell = (int(cx // 16), int(cz // 16))
                if any(sh_.intersects(o2) for dx in (-1, 0, 1) for dz in (-1, 0, 1) for o2 in grid.get((cell[0] + dx, cell[1] + dz), [])): continue
                grid.setdefault(cell, []).append(q); added.append((q, {"building": "house"}, None))
    final += added
    log("casas preenchidas", len(added))

    rng = np.random.default_rng(1549)  # fundacao de Salvador
    hdr = bytearray(); vert = bytearray(); nv = 0
    count = {}
    for q, t, lm in final:
        c = q.representative_point(); A = q.area; b = t.get("building", "yes")
        lv = re.match(r"\d+", t.get("building:levels", "")); lv = int(lv.group()) if lv else 0
        hm = re.match(r"[\d.]+", t.get("height", "")); hm = float(hm.group()) if hm else 0
        inz = {k: z.contains(c) for k, z in zones.items()}; old = hist.contains(c)
        r = rng.random()
        church = b in ("church", "cathedral", "chapel") or t.get("amenity") == "place_of_worship"
        # estilo: 0 colonial 1 casa popular 2 apartamento 3 comercial 4 igreja 5 galpao 6 ruina 7 marco 8 cobertura
        if lm: st, f = 7, 3
        elif b == "roof" or b == "carport": st, f = 8, 1
        elif b == "ruins" or t.get("historic") == "ruins": st, f = 6, 1 + int(r * 2)
        elif church and A > 120: st, f = 4, 3
        elif old: st, f = (0, 2 + int(r * 2.2)) if A < 1800 and lv < 7 else (3, 4 + int(r * 5))
        elif b == "apartments" or lv >= 6: st, f = 2, 8 + int(r * 9)
        elif b in ("commercial", "retail", "office", "hospital", "university", "school", "public", "government", "hotel"): st, f = 3, 2 + int(r * 4)
        elif b in ("industrial", "warehouse", "hangar"): st, f = 5, 2
        elif inz["comercio"]: st, f = (0, 3) if r < 0.45 and A < 900 else (3, 5 + int(r * 8))
        elif inz["vitoria"]: st, f = (2, 14 + int(r * 14)) if A > 260 else (0 if r < 0.5 else 1, 2)
        elif inz["barra"]: st, f = (2, 7 + int(r * 10)) if A > 300 else (1 if r < 0.7 else 0, 2 + int(r * 2))
        elif inz["itapagipe"]: st, f = (5, 2) if A > 1500 else ((0, 1 + int(r * 4)) if r < 0.4 else (1, 1 + int(r * 2.5)))
        else: st, f = (5, 2) if A > 2500 else (1, 1 + int(r * 2.8)) if A < 420 else (3, 3 + int(r * 3))
        if lv: f = lv
        h = hm or f * {0: 3.9, 2: 3.0, 3: 3.4, 4: 4.2, 5: 4.0}.get(st, 2.9) + 0.4
        if st == 8: h = 3.6
        q = Polygon(q.exterior).normalize()
        cs = list(q.exterior.coords)[:-1]
        area2 = sum(a[0] * b_[1] - b_[0] * a[1] for a, b_ in zip(cs, cs[1:] + cs[:1]))
        if area2 < 0: cs = cs[::-1]  # sentido fixo: area com sinal positiva em (x,z)
        if len(cs) > 250: continue
        ys = [height(x, z) for x, z in cs]
        ax, az = round(cs[0][0] * 100), round(cs[0][1] * 100)
        dl = [(round(x * 100) - ax, round(z * 100) - az) for x, z in cs]
        if any(abs(v) > 32700 for p in dl for v in p): continue
        # x,z(cm) i32 | yMin,yMax cm i16*2(2cm) | altura dm u16 | semente u16 | nome u16 | n u8 | estilo u8 | andares u8 | pad
        hdr += struct.pack("<iihhHHHBBBBH", ax, az, round(min(ys) * 50), round(max(ys) * 50), min(int(h * 10), 65535), int(rng.integers(65536)), nid(t.get("name", "")), len(cs), st, min(f, 255), 0, 0)
        for p in dl: vert += struct.pack("<hh", *p)
        nv += len(cs); count[st] = count.get(st, 0) + 1
    nb = len(hdr) // 26 if len(hdr) % 26 == 0 else None
    log("estilos", count, "registro", struct.calcsize("<iihhHHHBBBBH"))
    BREC = struct.calcsize("<iihhHHHBBBBH"); nb = len(hdr) // BREC

    # ---------- ruas/areas no binario ----------
    rv = bytearray(); rmeta = []; k = 0
    for g, w, cl, su, nm, br in roads:
        cs = list(g.coords); rmeta.append([k, len(cs), round(w, 1), cl, su, nm, br]); k += len(cs)
        for x, z in cs: rv += struct.pack("<ii", round(x * 100), round(z * 100))
    av = bytearray(); ameta = []; k = 0
    for kd, p, n, _ in areas:
        for q in no_holes(p, 40):
            cs = list(q.exterior.coords)[:-1]; ameta.append([k, len(cs), AREA[kd], nid(n)]); k += len(cs)
            for x, z in cs: av += struct.pack("<ii", round(x * 100), round(z * 100))
    blob, layout = bytearray(), {}
    for nm, s in (("bhdr", hdr), ("bvert", vert), ("road", rv), ("area", av)):
        while len(blob) % 8: blob.append(0)
        layout[nm] = [len(blob), len(s)]; blob += s
    (OUT / "city.bin").write_bytes(blob); (OUT / "city.z").write_bytes(gzip.compress(bytes(blob), 9, mtime=0))

    lms = {}
    for i, (p, n) in lm_poly.items():
        r = p.minimum_rotated_rectangle; cs = list(r.exterior.coords)[:4]
        e1, e2 = (cs[1][0] - cs[0][0], cs[1][1] - cs[0][1]), (cs[2][0] - cs[1][0], cs[2][1] - cs[1][1])
        L1, L2 = math.hypot(*e1), math.hypot(*e2)
        ux = e1 if L1 >= L2 else e2
        lms[i] = {"name": n, "x": round(r.centroid.x, 2), "z": round(r.centroid.y, 2), "w": round(max(L1, L2), 2), "d": round(min(L1, L2), 2),
                  "ang": round(math.atan2(ux[1], ux[0]), 4), "y": round(height(r.centroid.x, r.centroid.y), 2),
                  "poly": [[round(x, 2), round(z, 2)] for x, z in max(flat(p), key=lambda q: q.area).exterior.coords[:-1]]}
    trees = [[round(px(e["lon"]), 1), round(pz(e["lat"]), 1)] for e in pois if e.get("tags", {}).get("natural") == "tree"]
    places = [[e["tags"]["name"], round(px(e["lon"]), 1), round(pz(e["lat"]), 1), e["tags"]["place"]] for e in pois if e.get("tags", {}).get("place") and e["tags"].get("name")]
    squares = [[n, round(p.representative_point().x, 1), round(p.representative_point().y, 1), round(p.area)] for k_, p, n, _ in areas if k_ == "square" and n]
    meta = {"origin": [LAT0, LON0, MX, MZ], "bounds": [round(v, 2) for v in (X0, Z0, X1, Z1)], "cell": CELL, "gw": gw, "gh": gh, "fine": FINE, "fw": fw, "fh": fh,
            "brec": BREC, "nb": nb, "layout": layout, "names": names, "roads": rmeta, "areas": ameta, "landmarks": lms, "trees": trees, "places": places, "squares": squares,
            "historic": [[round(x, 1), round(z, 1)] for x, z in hist.exterior.coords[:-1]],
            "lakes": [{"name": l["name"], "level": l["level"], "poly": [[round(x, 1), round(z, 1)] for x, z in l["poly"].exterior.coords[:-1]]} for l in lake_out]}
    (OUT / "city.json").write_text(json.dumps(meta, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    log("gravado", nb, "predios", nv, "vertices", len(blob) // 1024, "KB bin", (OUT / "city.json").stat().st_size // 1024, "KB json", "arvores", len(trees), "marcos", len(lms), "faltam", set(LANDMARKS.values()) - set(lms))

    # ---------- previa + conectividade das ruas ----------
    c2 = 2.0; sh = (int((Z1 - Z0) / c2), int((X1 - X0) / c2))
    bl = raster([q for q, _, _ in final], c2, sh) > 0
    wt = np.kron(water_f, np.ones((2, 2), bool))[:sh[0], :sh[1]]
    walk = ~bl; walk[:wt.shape[0], :wt.shape[1]] &= ~wt
    lab, nl = ndi.label(walk); big = np.bincount(lab.ravel())[1:].argmax() + 1
    ok = tot = 0
    for g, *_ in roads:
        for s in np.arange(0, g.length, 15):
            p = g.interpolate(s); i, j = int((p.x - X0) / c2), int((p.y - Z0) / c2)
            if 0 <= i < sh[1] and 0 <= j < sh[0]: tot += 1; ok += lab[j, i] == big
    log(f"ruas alcancaveis a pe: {ok/tot:.1%}")
    shade = np.clip(H * 2.2 + 60, 0, 255); im = np.stack([shade * .8, shade, shade * .6], -1).astype(np.uint8)
    im = np.asarray(Image.fromarray(im).resize((sh[1], sh[0]))).copy()
    im[:wt.shape[0], :wt.shape[1]][wt] = (30, 90, 130); im[bl] = (205, 150, 110)
    pi = Image.fromarray(im); d = ImageDraw.Draw(pi)
    for g, w, cl, *_ in roads: d.line([((x - X0) / c2, (z - Z0) / c2) for x, z in g.coords], fill=(240, 235, 210) if cl < 3 else (190, 190, 170), width=2 if cl < 2 else 1)
    pi.save(ROOT / "data/raw/preview.png")


if __name__ == "__main__":
    main()
