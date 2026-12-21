"""Pravi mekane oblake za ekran učitavanja 3D mape (map-app/src/oblaci/oblak-N.webp).

Oblak je unija kugli gledana odozgo (visinska mapa), s fraktalnim šumom na rubu; osvijetljen je
odozgo lijevo, pa su vrhovi bijeli, a strane i udubljenja plavkasto sivi. Pokretanje: python3 tools/oblaci-mape.py
"""
import os
import numpy as np
from PIL import Image, ImageFilter

W, H = 720, 440
IZLAZ = os.path.join(os.path.dirname(__file__), '..', 'map-app', 'src', 'oblaci')


def sum_(rng, oktava=6, osnova=4):
    """fraktalni šum 0..1 (zbir uvećanih nasumičnih mreža)"""
    s, amp, uk = np.zeros((H, W), np.float32), 1.0, 0.0
    for o in range(oktava):
        n = osnova * 2 ** o
        mreza = rng.random((max(2, n * H // W), n)).astype(np.float32)
        slika = Image.fromarray((mreza * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
        s += amp * np.asarray(slika, np.float32) / 255
        uk += amp
        amp *= 0.5
    return s / uk


def zamuti(a, r):
    img = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(img.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def oblak(sjeme):
    """kumulus odozgo: unija kugli (velike, pa manje po njihovim rubovima) kao visinska mapa"""
    rng = np.random.default_rng(sjeme)
    visina = np.zeros((H, W), np.float32)

    def kugla(cx, cy, r):
        x0, x1 = int(max(0, cx - r)), int(min(W, cx + r + 1))
        y0, y1 = int(max(0, cy - r)), int(min(H, cy + r + 1))
        if x0 >= x1 or y0 >= y1:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        h = np.sqrt(np.clip(r * r - (xx - cx) ** 2 - (yy - cy) ** 2, 0, None))
        np.maximum(visina[y0:y1, x0:x1], h, out=visina[y0:y1, x0:x1])

    velike = []
    for _ in range(rng.integers(5, 8)):
        a, d = rng.uniform(0, 2 * np.pi), rng.uniform(0, 1) ** 0.7
        velike.append((W / 2 + np.cos(a) * d * W * 0.27, H / 2 + np.sin(a) * d * H * 0.2, rng.uniform(0.13, 0.2) * H * 1.25))
    for cx, cy, r in velike:
        kugla(cx, cy, r)
        # srednje i male kugle na rubu velike daju karfiol
        for _ in range(16):
            a = rng.uniform(0, 2 * np.pi)
            rr = r * rng.uniform(0.32, 0.55)
            d = r * rng.uniform(0.55, 0.95)
            mx, my = cx + np.cos(a) * d, cy + np.sin(a) * d
            kugla(mx, my, rr)
            for _ in range(5):
                b = rng.uniform(0, 2 * np.pi)
                kugla(mx + np.cos(b) * rr * 0.8, my + np.sin(b) * rr * 0.8, rr * rng.uniform(0.25, 0.45))
    sitno, srednje = sum_(rng, 6, 12), sum_(rng, 4, 6)
    # šum samo na oblaku: krupniji lomi savršene kugle, sitni čupa rub
    unutra = np.clip(visina / 8, 0, 1)
    v = visina + unutra * (16 * (sitno - 0.5) + 0.25 * visina * (srednje - 0.5))
    alfa = np.clip(v / 18, 0, 1)
    alfa = alfa * alfa * (3 - 2 * alfa)
    alfa = 0.55 * alfa + 0.45 * zamuti(alfa, 7)   # mekani, pahuljasti rub
    # normale iz zamućene visine, svjetlo odozgo lijevo
    meko = zamuti(v / max(1, v.max()), 5) * v.max()
    gy, gx = np.gradient(meko)
    n = np.dstack([-gx, -gy, np.full_like(gx, 1.6)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array([-0.55, -0.6, 0.58]); L /= np.linalg.norm(L)
    lambert = np.clip((n * L).sum(axis=2), 0, 1)
    # udubljenja između kugli su tamnija
    okolina = zamuti(meko / max(1, meko.max()), 14) * meko.max()
    udubljenje = np.clip((okolina - meko) / 25, 0, 1)
    svjetlo = np.clip(0.46 + 0.7 * lambert - 0.3 * udubljenje + 0.12 * (sitno - 0.5), 0, 1)
    sjena = np.array([150, 166, 192], np.float32)
    bijelo = np.array([255, 255, 253], np.float32)
    boja = sjena + (bijelo - sjena) * svjetlo[..., None]
    rgba = np.dstack([boja, alfa * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA').filter(ImageFilter.GaussianBlur(1.2))


if __name__ == '__main__':
    os.makedirs(IZLAZ, exist_ok=True)
    for n, sjeme in enumerate([11, 23, 37, 58], 1):
        put = os.path.join(IZLAZ, 'oblak-%d.webp' % n)
        oblak(sjeme).save(put, 'WEBP', quality=72, method=6)
        print(put, os.path.getsize(put))
