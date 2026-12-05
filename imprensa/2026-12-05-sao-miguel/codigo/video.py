import sys, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from matplotlib.colors import LinearSegmentedColormap, LightSource

S = "/mnt/user-data/uploads/ipr-atlas-design-suite/dist/ensaio/smiguel/"
F = "/home/claude/ipr-atlas-design-suite/plugins/ipr_atlas_workspace/fontes/"
OUT = "/tmp/sm/fr4/"
W, H = 1920, 1080
N = int(sys.argv[3]) if len(sys.argv) > 3 else 1000
a0, a1 = int(sys.argv[1]), int(sys.argv[2])

PAPEL = (244, 242, 235); NOITE = (20, 32, 15); MUSGO = (64, 70, 50); LIMA = (148, 190, 57)
MAR = (118, 163, 184); COSTA = (150, 192, 206)
PAPEL = MAR
COR = {"A": (229, 72, 77), "B": (232, 131, 58), "C": (194, 86, 155), "D": (126, 107, 214)}

d = np.load(S + "ilha.npz"); z = d["z"].astype(float); acc = d["acc"]; gt = d["gt"]
z[z < -9000] = np.nan
V = json.load(open(S + "vect.json")); R = json.load(open(S + "resumo.json"))
ny, nx = z.shape
terra = np.nan_to_num(z, nan=0) > 0.5

# textura: hipsometria x relevo, linhas de água, bacias, canais
hip = LinearSegmentedColormap.from_list("hip", ["#dfe6cf", "#c7d3a8", "#aebb83", "#a49b6c", "#9b8569", "#8d7a6a", "#efece4"])
hs = LightSource(azdeg=315, altdeg=40).hillshade(np.nan_to_num(z, nan=0), vert_exag=3, dx=25, dy=25)
tex = hip(np.clip(np.nan_to_num(z, nan=0) / 1000, 0, 1))[..., :3] * (0.55 + 0.45 * hs[..., None])
az = np.array([47, 127, 193]) / 255
for th, al in ((400, .35), (2500, .6), (15000, .85)):
    m = acc >= th
    tex[m] = tex[m] * (1 - al) + az * al
from scipy.ndimage import binary_erosion, binary_dilation
for s in "ABCD":
    m = d["m" + s]; c = np.array(COR[s]) / 255
    tex[m] = tex[m] * 0.55 + c * 0.45
    borda = m & ~binary_erosion(m, iterations=2)
    tex[binary_dilation(borda)] = np.array(LIMA) / 255
for c in V["canais"]:
    xy = np.array(c["g"]["coordinates"])
    for (x0, y0), (x1, y1) in zip(xy[:-1], xy[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) / 8) + 2
        xs = np.linspace(x0, x1, n); ys = np.linspace(y0, y1, n)
        jj = ((xs - gt[0]) / gt[1]).astype(int); ii = ((ys - gt[3]) / gt[5]).astype(int)
        for di in (0, 1):
            for dj in (0, 1):
                tex[np.clip(ii + di, 0, ny - 1), np.clip(jj + dj, 0, nx - 1)] = (0.04, 0.31, 0.54)
tex = (np.clip(tex, 0, 1) * 255).astype(np.uint8)

from scipy.ndimage import distance_transform_edt
DC = distance_transform_edt(~terra) * 25
f = np.clip(1 - DC / 1300, 0, 1) ** 1.6
mar_t = (np.array(MAR) + (np.array(COSTA) - np.array(MAR)) * f[..., None]).astype(np.uint8)
perto = (~terra) & (DC < 1300)
tex[perto] = mar_t[perto]
ii, jj = np.nonzero(terra | perto)
X = gt[0] + (jj + .5) * gt[1]; Y = gt[3] + (ii + .5) * gt[5]; Z = np.where(terra[ii, jj], np.nan_to_num(z[ii, jj], nan=0), 0)
COL = tex[ii, jj]
cx, cy = X.mean(), Y.mean(); X = X - cx; Y = Y - cy
EXA = 2.5
LAND = terra[ii, jj]
Zs = Z * EXA

def zat(x, y):
    j = int((x - gt[0]) / gt[1]); i = int((y - gt[3]) / gt[5]); return float(np.nan_to_num(z[i, j], nan=0))

sitios = []
for p in V["sitios"]:
    s = p["p"]["id"]; x, y = p["g"]["coordinates"]
    sitios.append((s, x - cx, y - cy, zat(x, y) * EXA, R[s]["nome"]))
NORDESTE = (663101.9 - cx, 4188760.4 - cy, zat(663101.9, 4188760.4) * EXA)

def fonte(n, t): return ImageFont.truetype(F + n, t)
fT = fonte("Outfit-Bold.ttf", 40); fS = fonte("Inter-Regular.ttf", 21); fL = fonte("Inter-SemiBold.ttf", 19)
fl = fonte("Inter-Regular.ttf", 16); fM = fonte("IBMPlexMono-Regular.ttf", 15); fP = fonte("Outfit-Bold.ttf", 20)

ELEV = math.radians(38)
ESC = 1720 / 66000.0
OX, OY = W / 2, H / 2 + 70

def proj(x, y, zz, th):
    ESC, OX, OY = ESTADO
    c, s = math.cos(th), math.sin(th)
    xr = x * c - y * s; yr = x * s + y * c
    sx = OX + xr * ESC
    sy = OY - (yr * math.sin(ELEV) + zz * math.cos(ELEV)) * ESC
    dep = yr * math.cos(ELEV) - zz * math.sin(ELEV)   # maior = mais longe
    return sx, sy, dep

PREV = {}
for k in range(a0, a1):
    th = 2 * math.pi * k / N
    c, s = math.cos(th), math.sin(th)
    xr = X * c - Y * s; yr = X * s + Y * c
    u = xr[LAND]; v = -(yr[LAND] * math.sin(ELEV) + Zs[LAND] * math.cos(ELEV))
    esc = min(1500 / np.ptp(u), 640 / np.ptp(v))
    ESTADO = (esc, W / 2 - (u.max() + u.min()) / 2 * esc, 560 - (v.max() + v.min()) / 2 * esc)
    ESC, OX, OY = ESTADO
    img = np.empty((H, W, 3), np.uint8); img[:] = PAPEL
    pil = Image.fromarray(img); dr = ImageDraw.Draw(pil)
    # mar: rectângulo à volta da ilha
    cant = [proj(60000 * math.cos(t), 43000 * math.sin(t), 0, th)[:2] for t in np.linspace(0, 2 * math.pi, 180)]
    dr.polygon(cant, fill=MAR)
    img = np.asarray(pil).copy()
    sx, sy, dep = proj(X, Y, Zs, th) if False else (None, None, None)
    SX = (OX + xr * ESC).astype(np.int32)
    SY = (OY - (yr * math.sin(ELEV) + Zs * math.cos(ELEV)) * ESC).astype(np.int32)
    DEP = yr * math.cos(ELEV) - Zs * math.sin(ELEV)
    o = np.argsort(-DEP, kind="stable")
    SX, SY, CC = SX[o], SY[o], COL[o]
    for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        a = SX + dx; b = SY + dy
        ok = (a >= 0) & (a < W) & (b >= 0) & (b < H)
        img[b[ok], a[ok]] = CC[ok]
    pil = Image.fromarray(img); dr = ImageDraw.Draw(pil)
    # faixas de papel por baixo dos alfinetes
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); do = ImageDraw.Draw(ov)
    do.rectangle([0, 0, W, 140], fill=(244, 242, 235, 230)); do.rectangle([0, H - 140, W, H], fill=(244, 242, 235, 230))
    pil = Image.alpha_composite(pil.convert("RGBA"), ov).convert("RGB"); dr = ImageDraw.Draw(pil)
    # alfinetes com rótulos que não se sobrepõem
    postos = []
    pins = []
    for s_, x, y, zz, nome in sitios + [("N", *NORDESTE, "Nordeste · 250 mm em 24 h (estação IPMA)")]:
        px, py, _ = proj(x, y, zz, th)
        txt = nome if s_ == "N" else nome.split(" · ")[0]
        pins.append((py, s_, px, txt))
    pins.sort()
    for py, s_, px, txt in pins:
        tw = dr.textlength(txt, font=fL)
        esc_ = None
        cands = [(dy, l) for dy in (-95, -140, -185, -230, -55, 70, 115, 160) for l in ((1, -1) if s_ != "A" else (-1, 1))]
        if s_ in PREV: cands.insert(0, PREV[s_])
        for dy, lado in cands:
            if True:
                top = py + dy
                x0 = px - 18 if lado > 0 else px - 32 - tw
                x1 = px + 32 + tw if lado > 0 else px + 18
                box = (x0, top - 20, x1, top + 20)
                if box[1] < 150 or box[3] > H - 150 or box[0] < 10 or box[2] > W - 10:
                    continue
                if any(not (box[2] < b[0] - 6 or box[0] > b[2] + 6 or box[3] < b[1] - 4 or box[1] > b[3] + 4) for b in postos):
                    continue
                esc_ = (top, lado, box); PREV[s_] = (dy, lado); break
        if not esc_:
            esc_ = (max(165, py - 95), 1, None)
        top, lado, box = esc_
        if box: postos.append(box)
        cor = COR.get(s_, (47, 127, 193))
        dr.line([(px, py), (px, top)], fill=NOITE, width=2)
        dr.ellipse([px - 5, py - 5, px + 5, py + 5], fill=NOITE)
        if s_ == "N":
            dr.polygon([(px, top - 16), (px - 12, top + 6), (px + 12, top + 6)], fill=cor, outline=(255, 255, 255))
        else:
            dr.ellipse([px - 17, top - 17, px + 17, top + 17], fill=NOITE, outline=(255, 255, 255), width=3)
            w = dr.textlength(s_, font=fP); dr.text((px - w / 2, top - 13), s_, font=fP, fill=(244, 242, 235))
        bx = px + 24 if lado > 0 else px - 24 - tw; by = top - 14
        dr.rounded_rectangle([bx - 8, by - 5, bx + tw + 8, by + 26], 6, fill=(255, 255, 255), outline=cor, width=2)
        dr.text((bx, by), txt, font=fL, fill=NOITE)
    # títulos e créditos
    dr.text((60, 44), "São Miguel, 5 de Dezembro de 2026: de onde veio a água", font=fT, fill=NOITE)
    dr.text((62, 100), "Bacias a montante dos locais atingidos, traçadas pelo relevo. Relevo exagerado 2,5×.", font=fS, fill=MUSGO)
    ly = H - 120
    for i, (s_, txt) in enumerate((("A", "Santa Cruz, Lagoa · enxurrada"), ("B", "Água de Pau, Lagoa · viaturas arrastadas (local aproximado)"),
                                   ("C", "Porto Formoso · derrocada junto à ribeira"), ("D", "Fajã do Calhau, Povoação · derrocada na estrada de acesso"))):
        x0 = 60 + (i % 2) * 520; y0 = ly + (i // 2) * 30
        dr.rectangle([x0, y0 + 3, x0 + 18, y0 + 19], fill=COR[s_], outline=LIMA, width=2)
        dr.text((x0 + 28, y0), "%s  %s" % (s_, txt), font=fl, fill=NOITE)
    dr.line([(1150, ly + 12), (1185, ly + 12)], fill=(10, 79, 138), width=4); dr.text((1195, ly + 1), "caminho principal da água", font=fl, fill=NOITE)
    dr.line([(1150, ly + 42), (1185, ly + 42)], fill=(47, 127, 193), width=2); dr.text((1195, ly + 31), "linhas de água pelo relevo", font=fl, fill=NOITE)
    dr.text((60, H - 46), "IPR · Instituto de Planeamento Regenerativo · regenerativo.pt", font=fM, fill=MUSGO)
    cr = "Relevo: Copernicus GLO-30. Chuva: estação IPMA de Nordeste, via Lusometeo. Locais: Lusa, 5/12/2026."
    dr.text((W - 60 - dr.textlength(cr, font=fM), H - 46), cr, font=fM, fill=MUSGO)
    pil.save(OUT + "f%04d.png" % k)
    if k % 50 == 0: print(k, flush=True)
