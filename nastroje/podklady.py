#!/usr/bin/env python3
"""Vyrobí assets/tex: povrchy krajin (Poly Haven, CC0) a vlastní povrchy pancířů, efektů. Vstupní složka = argument."""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'tex')
def uloz(a, n, q=86): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=q, method=4)
def cti(n, s=1024): return np.asarray(Image.open(f'{SRC}/{n}.jpg').convert('RGB').resize((s, s), Image.LANCZOS)).astype(np.float32)
# povrchy krajin: _d barva se zapečenou okluzí, _n normála xy + drsnost
Z = dict(trava='rocky_terrain_02', louka='leafy_grass', skalTrava='aerial_grass_rock', pisek='sand_01', plaz='aerial_beach_01', dunaC='sandy_gravel_02', stepni='dry_ground_rocks', snih='snow_02', snihK='snow_03', dzungle='brown_mud_leaves_01', les='forrest_ground_01', bahno='brown_mud_03', laterit='red_laterite_soil_stones', popraskane='mud_cracked_dry_03', spalene='burned_ground_01', asfalt='asphalt_02', dlazba='cobblestone_floor_04', skala='rock_08', skalaC='rock_face_03', skalaH='cliff_side', pobrezi='coast_sand_rocks_02',
         beton='concrete_floor_worn_001', betonZ='concrete_wall_006', zdivo='castle_wall_slates', tasky='roof_tiles_14', cihly='red_sandstone_wall', omitka='grey_plaster')
def nh(h, k):  # normála z výšky, dlaždicově
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    l = np.sqrt(dx * dx + dy * dy + 1); return -dx / l, dy / l
if '--jen-vlastni' not in sys.argv:
    for n, s in Z.items():
        d, a, r = cti(s + '_diff'), cti(s + '_arm'), cti(s + '_nor_gl')
        d *= (.45 + .55 * a[..., :1] / 255); uloz(d, n + '_d', 84); uloz(np.dstack([r[..., 0], r[..., 1], a[..., 1]]), n + '_n', 88)
N = 1024; R = np.random.default_rng(7)
def sum_(s, okt=4, seed=0):  # dlaždicový šum
    r = np.random.default_rng(seed); o = np.zeros((N, N), np.float32); w = 1; c = 0
    for i in range(okt):
        g = r.random((s, s)).astype(np.float32); z = nd.zoom(np.tile(g, (3, 3)), N / s, order=3, mode='grid-wrap', grid_mode=True)
        k = (z.shape[0] - N) // 2; o += z[k:k + N, k:k + N] * w; c += w; w *= .5; s *= 2
        if s > 256: break
    return o / c
def zabal(n, h, alb, dr, mask, k, foto=None):
    """_p: R světlost, G drsnost, B maska (zlato, oděrky, svítící spáry); _q: normála + okluze"""
    if foto: f = cti(foto + '_diff', N).mean(2); f = f / nd.gaussian_filter(f, 90, mode='wrap'); alb = alb * (.55 + .45 * f); dr = dr * (.8 + .2 * f)
    nx, ny = nh(h, k); ao = np.clip(1 - (nd.gaussian_filter(h, 7, mode='wrap') - h) * 1.6, .35, 1)
    if foto: g = cti(foto + '_nor_gl', N) / 127.5 - 1; nx = nx + g[..., 0] * .35; ny = ny + g[..., 1] * .35
    uloz(np.dstack([alb * 255, dr * 255, mask * 255]), n + '_p', 90); uloz(np.dstack([nx * 127 + 128, ny * 127 + 128, ao * 255]), n + '_q', 92)
# --- Aliance: svařované pláty, nýty, větráky, oprýskaný lak
h = np.ones((N, N), np.float32); alb = np.ones((N, N), np.float32)
def plat(x, y, w, v, hl):
    if hl and (w > 330 or v > 330 or (R.random() < .72 and max(w, v) > 110)):
        if w > v: c = max(40, min(w - 40, int(w * R.choice([.33, .5, .62])))); plat(x, y, c, v, hl - 1); plat(x + c, y, w - c, v, hl - 1)
        else: c = max(40, min(v - 40, int(v * R.choice([.33, .5, .62])))); plat(x, y, w, c, hl - 1); plat(x, y + c, w, v - c, hl - 1)
        return
    t = 1 + R.choice([0, 0, .25, .5]); h[y:y + v, x:x + w] = t; h[y:y + 3, x:x + w] = 0; h[y:y + v, x:x + 3] = 0; alb[y:y + v, x:x + w] *= .86 + R.random() * .22
    q = R.random()
    if q < .13 and w > 60 and v > 60:
        for i in range(12, v - 12, 9): h[y + i:y + i + 5, x + 12:x + w - 12] = t - .9; alb[y + i:y + i + 5, x + 12:x + w - 12] *= .5
    elif q < .3 and w > 70 and v > 70: h[y + 16:y + v - 16, x + 16:x + w - 16] += .45; h[y + 26:y + v - 26, x + 26:x + w - 26] -= .3
    if R.random() < .75:
        for a, b in [(x + i, y + j) for i in range(10, w - 6, 22) for j in (9, v - 8)] + [(x + i, y + j) for j in range(31, v - 20, 22) for i in (10, w - 8)]:
            yy, xx = np.ogrid[-4:5, -4:5]; s = h[b - 4:b + 5, a - 4:a + 5]
            if s.shape == (9, 9): s += np.clip(1.3 - np.sqrt(xx * xx + yy * yy) / 3.2, 0, 1) * .8
plat(0, 0, N, N, 9); h = nd.gaussian_filter(h, .8, mode='wrap'); sp = sum_(6, 6, 3); hr = np.clip((h - nd.gaussian_filter(h, 5, mode='wrap')) * 3, 0, 1)
otl = np.clip((hr * 1.1 + sp * 1.4 - 1.18) * 5, 0, 1); spina = sum_(4, 5, 9); alb = alb * (.8 + .3 * spina) * (1 - .35 * np.clip((.5 - h) * 2, 0, 1)); zabal('lide', h, alb * .86, .55 + .3 * spina - .25 * otl, otl, 2.2, 'green_metal_rust')
# --- Mloci: kůže a krunýř z buněk, bradavice, svijonožci
def bunky(n, seed):
    r = np.random.default_rng(seed); p = r.random((n, 2)) * N; P = np.concatenate([p + [i * N, j * N] for i in (-1, 0, 1) for j in (-1, 0, 1)]); yy, xx = np.mgrid[0:N, 0:N]; d, i = cKDTree(P).query(np.c_[xx.ravel(), yy.ravel()], k=2, workers=-1); return d[:, 0].reshape(N, N).astype(np.float32), d[:, 1].reshape(N, N).astype(np.float32), (i[:, 0] % n).reshape(N, N), r.random(n).astype(np.float32)
a1, b1, i1, v1 = bunky(260, 1); a2, b2, i2, v2 = bunky(3200, 2); a3, b3, i3, v3 = bunky(90, 5)
hr1 = np.clip((b1 - a1) / 26, 0, 1); hr2 = np.clip((b2 - a2) / 7, 0, 1); w = np.clip(1 - a3 / (13 + 16 * v3[i3]), 0, 1); kr = np.clip(1 - np.abs(w - .45) * 5, 0, 1)
h = np.sqrt(hr1) * 1.5 + np.sqrt(hr2) * .4 + kr * 1.4 + sum_(8, 4, 4) * .5; alb = (.5 + .35 * v1[i1]) * (.62 + .38 * hr1) * (.85 + .15 * hr2) * (.7 + .5 * sum_(5, 5, 8)); alb = alb * (1 - kr * .1) + kr * .38; zabal('mloci', h, alb * 1.05, .28 + .35 * sum_(7, 5, 6) + kr * .35, np.clip(1 - (b1 - a1) / 6, 0, 1) * (sum_(3, 3, 12) > .52), 2.0)
# --- Zahradníci: glazovaná keramika, zlaté žilky jako v listu, jemné krakelování
a1, b1, i1, v1 = bunky(46, 21); a2, b2, i2, v2 = bunky(420, 22); zil = np.clip(1.6 - (b1 - a1) / 5, 0, 1); zil2 = np.clip(1.3 - (b2 - a2) / 1.7, 0, 1); h = np.clip((b1 - a1) / 34, 0, 1) ** .5 * 1.6 - zil * .4 - zil2 * .12
alb = .9 + .07 * v1[i1] - zil2 * .1 - .12 * np.clip(sum_(4, 4, 23) - .45, 0, 1); zabal('zahr', nd.gaussian_filter(h, 1, mode='wrap'), alb, .2 + .12 * sum_(6, 4, 24) + zil2 * .25, zil, 1.7)
# --- mokřad mloků
a1, b1, i1, v1 = bunky(700, 31); hr1 = np.clip((b1 - a1) / 12, 0, 1); f = sum_(5, 6, 32); h = np.sqrt(hr1) * (.6 + f) + f; uloz(np.dstack([x * 255 for x in ((.10 + .16 * hr1 * f), (.17 + .22 * hr1 * f), (.14 + .19 * hr1 * f))]), 'mokrad_d'); nx, ny = nh(h, 3); uloz(np.dstack([nx * 127 + 128, ny * 127 + 128, 255 * (.12 + .5 * f)]), 'mokrad_n')
# --- atlas efektů 4x2 (256 px): kouř 2x, oheň, jiskra, kruh, záblesk, voda, záře
T = 256; A = np.zeros((2 * T, 4 * T, 4), np.float32); yy, xx = np.mgrid[0:T, 0:T]; X = (xx - T / 2 + .5) / (T / 2); Y = (yy - T / 2 + .5) / (T / 2); r = np.sqrt(X * X + Y * Y); F = [sum_(s, 6, q)[:T, :T] for s, q in ((26, 41), (30, 42), (36, 43), (24, 44))]
def dej(i, a, l): x, y = i % 4 * T, i // 4 * T; A[y:y + T, x:x + T] = np.dstack([l, l, l, np.clip(a, 0, 1)])
for i in (0, 1): q = np.clip((1 - r * 1.05) * 2.2 + (F[i] - .5) * 1.9 - .3, 0, 1) * np.clip((1 - r) * 5, 0, 1); dej(i, q * q * (3 - 2 * q) * .9, np.clip(.62 + (F[i] - np.roll(np.roll(F[i], 9, 0), 6, 1)) * 5 + (F[i] - .5) * .5, .15, 1))
q = np.clip((1 - r) * 2.4 + (F[2] - .5) * 3 - .5, 0, 1) * np.clip((1 - r) * 6, 0, 1); dej(2, q, np.clip(.35 + q * .8, 0, 1)); dej(3, np.exp(-(X * X * 60 + Y * Y * 2.2)) * np.clip((1 - np.abs(Y)) * 3, 0, 1), np.ones((T, T))); dej(4, np.exp(-((r - .82) / .055) ** 2) + np.exp(-((r - .74) / .14) ** 2) * .35, np.ones((T, T)))
an = np.arctan2(Y, X); dej(5, (np.exp(-r * r * 14) + np.exp(-r * 4.2) * (.25 + .75 * np.abs(np.cos(an * 3 + np.sin(an * 5))) ** 6)) * np.clip((1 - r) * 2, 0, 1), np.ones((T, T))); q = np.clip((1 - r) * 2 + (F[3] - .55) * 9 - .6, 0, 1); dej(6, q * np.clip((1 - r) * 5, 0, 1), np.clip(.7 + F[3] * .5, 0, 1)); dej(7, np.exp(-r * r * 5) * np.clip((1 - r) * 4, 0, 1), np.ones((T, T)))
Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/efekty.png')
kr = np.clip((1 - r) * 2.1 + (F[0] - .5) * 2.6, 0, 1); Image.fromarray(np.dstack([np.full((T, T), 18), np.full((T, T), 15), np.full((T, T), 13), kr * 235]).astype(np.uint8)).save(f'{OUT}/spalenina.png')
