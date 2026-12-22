"""Desenhos em relevo (0..1) usados nas armaduras e tecidos, no espirito dos gradis de ferro de Salvador. python orn.py saida.npz"""
import numpy as np, sys
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
N = 512
def tela(): return np.zeros((N, N), bool)
def risco(m, pts, w):
    """traco com largura w (fracao da tela), w pode variar ao longo"""
    p = np.asarray(pts, float) * N; w = np.broadcast_to(np.asarray(w, float) * N / 2, len(p))
    for i in range(len(p) - 1):
        n = max(2, int(np.hypot(*(p[i + 1] - p[i])) * 1.5))
        for k in np.linspace(0, 1, n):
            x, y = p[i] * (1 - k) + p[i + 1] * k; r = w[i] * (1 - k) + w[i + 1] * k; a, b, c, d = int(x - r), int(x + r) + 2, int(y - r), int(y + r) + 2
            a, c = max(a, 0), max(c, 0); b, d = min(b, N), min(d, N)
            if b <= a or d <= c: continue
            Y, X = np.ogrid[c:d, a:b]; m[c:d, a:b] |= (X - x) ** 2 + (Y - y) ** 2 <= r * r
def espiral(cx, cy, r, a0, voltas, sent=1, n=60):
    t = np.linspace(0, 1, n); a = a0 + sent * t * voltas * 2 * np.pi; q = r * (1 - t) ** 0.8; return np.stack([cx + np.cos(a) * q, cy + np.sin(a) * q], 1)
def bez(a, b, c, d, n=40):
    t = np.linspace(0, 1, n)[:, None]; a, b, c, d = map(np.array, (a, b, c, d)); return (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d
def relevo(m, raio):
    d = edt(m) / N; h = np.sqrt(np.clip(1 - (1 - np.clip(d / raio, 0, 1)) ** 2, 0, 1)); return gf(h, 0.7)
def espelha(m): return m | m[:, ::-1]
O = {}
def voluta():
    m = tela(); W = 0.026
    risco(m, [(0.5, 0.06), (0.5, 0.94)], [0.012, 0.03])
    for y, r, s in ((0.24, 0.13, 1), (0.5, 0.155, 1), (0.77, 0.12, 1)):
        c = (0.5 + r + 0.05, y); e = espiral(c[0], c[1], r, np.pi, 1.35, -s); risco(m, e, np.linspace(W, 0.013, len(e))); risco(m, bez((0.5, y - 0.17), (0.5, y - 0.08), (c[0] - r, y - 0.09), (c[0] - r, y)), np.linspace(0.012, W, 40))
        q = e[int(len(e) * 0.32)]; risco(m, bez(q, q + [0.07, 0.0], q + [0.1, 0.05], q + [0.11, 0.12]), np.linspace(0.028, 0.004, 40)); q = e[int(len(e) * 0.12)]; risco(m, bez(q, q + [0.03, -0.05], q + [0.09, -0.07], q + [0.15, -0.05]), np.linspace(0.026, 0.004, 40))
        risco(m, [e[-1], e[-1]], 0.045)
    for y in (0.1, 0.37, 0.64, 0.9): risco(m, [(0.5, y - 0.02), (0.5, y + 0.02)], 0.055)
    return relevo(espelha(m), 0.012)
def barra():
    m = tela(); n = 4
    for i in range(n):
        x = (i + 0.5) / n; s = 1 if i % 2 else -1; e = espiral(x, 0.5 + s * 0.02, 0.095, np.pi / 2 * s, 1.3, s); risco(m, e, np.linspace(0.03, 0.014, len(e)))
        risco(m, bez((x - 0.125, 0.5 - s * 0.16), (x - 0.06, 0.5 - s * 0.2), (x, 0.5 - s * 0.12), (x, 0.5 + s * 0.115)), 0.026); risco(m, bez((x, 0.5 + s * 0.12), (x + 0.05, 0.5 + s * 0.2), (x + 0.1, 0.5 + s * 0.2), (x + 0.125, 0.5 + s * 0.16)), 0.02)
    for y in (0.16, 0.84): risco(m, [(-0.02, y), (1.02, y)], 0.03)
    for y in (0.08, 0.92): risco(m, [(-0.02, y), (1.02, y)], 0.016)
    return relevo(m, 0.012)
def matelasse():
    Y, X = np.mgrid[0:N, 0:N] / N * 6; a, b = (X + Y) % 1, (X - Y) % 1; d = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b)); return np.clip(d / 0.32, 0, 1) ** 0.5
def escama():
    h = np.zeros((N, N)); k = 7; r = N / k * 0.62; Y, X = np.mgrid[0:N, 0:N]
    for j in range(k * 2 + 2, -2, -1):
        for i in range(-1, k + 2):
            cx = (i + (j % 2) * 0.5) * N / k; cy = j * N / k / 2; d = np.hypot(X - cx, (Y - cy) * 0.9) / r; q = d < 1; h[q] = 0.25 + 0.75 * np.clip((1 - d[q]) * 2.5, 0, 1) ** 0.6 * (0.6 + 0.4 * np.clip((Y[q] - cy) / r + 0.5, 0, 1))
    return h
def runas():
    m = tela(); g = np.random.default_rng(5)
    for j in range(5):
        y = 0.1 + j * 0.2
        for i in range(5):
            x = 0.1 + i * 0.2; risco(m, [(x, y - 0.065), (x, y + 0.065)], 0.02)
            for _ in range(2): a = g.uniform(-0.05, 0.05); s = g.choice([-1, 1]); risco(m, [(x, y + a), (x + s * 0.05, y + a + g.uniform(-0.05, 0.05))], 0.018)
    return relevo(m, 0.009)
def renda():
    m = tela(); n = 6
    for i in range(n + 1):
        x = i / n
        for r in (0.075, 0.05): t = np.linspace(0, 2 * np.pi, 60); risco(m, np.stack([x + np.cos(t) * r, 0.28 + np.sin(t) * r], 1), 0.012)
        for a in range(8): risco(m, [(x, 0.28), (x + np.cos(a * np.pi / 4) * 0.05, 0.28 + np.sin(a * np.pi / 4) * 0.05)], 0.01)
        t = np.linspace(0, np.pi, 40); risco(m, np.stack([x + 0.5 / n + np.cos(t) * 0.083, 0.12 - np.sin(t) * 0.09], 1), 0.018)
        for j in range(5): risco(m, [(x - 0.083, 0.42 + j * 0.13), (x + 0.0835, 0.42 + j * 0.13 + 0.12)], 0.009); risco(m, [(x + 0.0835, 0.42 + j * 0.13), (x - 0.083, 0.42 + j * 0.13 + 0.12)], 0.009)
        for j in range(5): risco(m, [(x, 0.48 + j * 0.13), (x, 0.48 + j * 0.13)], 0.045)
    for y in (0.13, 0.38, 0.95): risco(m, [(-0.02, y), (1.02, y)], 0.016)
    return relevo(m, 0.007)
def azulejo():
    m = tela()
    for cx, cy in ((0.25, 0.25), (0.75, 0.25), (0.25, 0.75), (0.75, 0.75)):
        t = np.linspace(0, 2 * np.pi, 200); r = 0.13 + 0.05 * np.cos(4 * t); risco(m, np.stack([cx + np.cos(t) * r, cy + np.sin(t) * r], 1), 0.018); risco(m, np.stack([cx + np.cos(t) * 0.235, cy + np.sin(t) * 0.235], 1), 0.01)
        for a in range(8): b = a * np.pi / 4; risco(m, [(cx + np.cos(b) * 0.03, cy + np.sin(b) * 0.03), (cx + np.cos(b) * 0.1, cy + np.sin(b) * 0.1)], np.array([0.012, 0.034]))
    for cx, cy in ((0, 0), (1, 0), (0, 1), (1, 1), (0.5, 0.5), (0.5, 0), (0, 0.5), (1, 0.5), (0.5, 1)): risco(m, [(cx, cy), (cx, cy)], 0.07)
    return relevo(m, 0.008)
def zigzag():
    m = tela(); n = 6
    for k in range(3): y = 0.34 + k * 0.16; risco(m, [(i / (2 * n), y + (0.07 if i % 2 else -0.07)) for i in range(-1, 2 * n + 2)], 0.034)
    for y in (0.1, 0.9): risco(m, [(-0.02, y), (1.02, y)], 0.045)
    for i in range(n * 2): risco(m, [((i + 0.5) / (2 * n), 0.19)] * 2, 0.03); risco(m, [((i + 0.5) / (2 * n), 0.81)] * 2, 0.03)
    return relevo(m, 0.012)
def losango():
    m = tela(); n = 4
    for i in range(n + 1):
        x = i / n
        for r in (0.30, 0.17): risco(m, [(x - r * 0.42, 0.5), (x, 0.5 - r), (x + r * 0.42, 0.5), (x, 0.5 + r), (x - r * 0.42, 0.5)], 0.022)
        risco(m, [(x, 0.5)] * 2, 0.06); risco(m, [(x + 0.06, 0.16), (x + 0.5 / n, 0.42), (x + 1 / n - 0.06, 0.16)], 0.02); risco(m, [(x + 0.06, 0.84), (x + 0.5 / n, 0.58), (x + 1 / n - 0.06, 0.84)], 0.02)
    for y in (0.06, 0.94): risco(m, [(-0.02, y), (1.02, y)], 0.05)
    return relevo(m, 0.010)
def paete():
    h = np.zeros((N, N)); k = 12; r = N / k * 0.56; Y, X = np.mgrid[0:N, 0:N]
    for j in range(-1, k + 2):
        for i in range(-1, k + 2): cx, cy = (i + (j % 2) * 0.5) * N / k, j * N / k; d = np.hypot(X - cx, Y - cy) / r; q = d < 1; h[q] = np.maximum(h[q], 0.35 + 0.65 * (1 - d[q] ** 4) * (0.7 + 0.3 * (Y[q] - cy) / r))
    return np.clip(h, 0, 1)
if __name__ == '__main__':
    np.savez_compressed(sys.argv[1], **{f.__name__: (f() * 255).astype(np.uint8) for f in (voluta, barra, matelasse, escama, runas, renda, azulejo, zigzag, losango, paete)})
