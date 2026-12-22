# uso: python tests/audio_analise.py  -> tabela de pico/RMS/DC/silencio/espectro e shots/audio_espectro.png
import glob, os, wave, numpy as np
from PIL import Image, ImageDraw
root = os.path.join(os.path.dirname(__file__), '..', 'shots')
def load(p):
    w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768.0; w.close(); return a
def spec(m, W=600, H=150):
    n = 2048; hop = max(1, (len(m) - n) // W)
    S = np.array([np.abs(np.fft.rfft(m[i:i+n] * np.hanning(n))) for i in range(0, max(1, len(m) - n), hop)][:W]).T
    f = np.geomspace(2, len(S) - 1, H).astype(int)
    db = 20 * np.log10(S[f][::-1] + 1e-4); v = np.clip((db + 40) / 85, 0, 1)
    rgb = np.stack([np.clip(v * 2, 0, 1), np.clip(v * 2 - .6, 0, 1), np.clip(.5 * v + (v - .8) * 2, 0, 1)], -1)
    return Image.fromarray((rgb * 255).astype(np.uint8)).resize((W, H))
cells = []; sfx = []
for p in sorted(glob.glob(os.path.join(root, 'audio_*.wav'))):
    a = load(p); name = os.path.basename(p)[6:-4]; m = a.mean(1); pk = np.abs(a).max(); long = not name.startswith('sfx_')
    act = m if long else m[:max(1, np.nonzero(np.abs(m) > pk * .02)[0].max() + 1) if pk > 0 else 1]
    rms = 20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-9); dc = abs(m.mean())
    hop = 22050; frames = [np.sqrt((m[i:i+hop] ** 2).mean()) for i in range(0, len(m) - hop, hop)]
    sil = sum(x < 10 ** (-55 / 20) for x in frames[1:]) if name.startswith(('tema', 'combate', 'chefe2', 'amb')) else 0
    P = np.abs(np.fft.rfft(m)) ** 2; fr = np.fft.rfftfreq(len(m), 1 / 44100); tot = P.sum() + 1e-12
    bands = [P[(fr >= lo) & (fr < hi)].sum() / tot * 100 for lo, hi in ((0, 120), (120, 500), (500, 2000), (2000, 6000), (6000, 22050))]
    flag = (' PICO' if pk >= .98 else '') + (' DC' if dc > .003 else '') + (' SILENCIO' if sil else '') + (' VAZIO' if pk < .02 else '')
    line = f'{name:22s} pico {pk:.2f} rms {rms:6.1f} dc {dc:.4f} bandas ' + ' '.join(f'{b:3.0f}' for b in bands) + flag
    if long: print(line); cells.append((name, spec(m)))
    else: sfx.append((name[4:], pk, rms, flag)); cells.append((name, spec(m, 300, 90))) 
print('SFX:', '  '.join(f'{n} {p:.2f}/{r:.0f}{f}' for n, p, r, f in sfx))
for prefix, W, H, cols, out in ((False, 600, 150, 2, 'audio_espectro.png'), (True, 300, 90, 5, 'audio_espectro_sfx.png')):
    cs = [c for c in cells if c[0].startswith('sfx_') == prefix]
    if not cs: continue
    sheet = Image.new('RGB', (cols * (W + 6), ((len(cs) + cols - 1) // cols) * (H + 6)), (40, 40, 40))
    for i, (n, im) in enumerate(cs):
        x, y = (i % cols) * (W + 6), (i // cols) * (H + 6); sheet.paste(im, (x, y)); ImageDraw.Draw(sheet).text((x + 4, y + 2), n, fill=(120, 255, 255))
    sheet.save(os.path.join(root, out))
