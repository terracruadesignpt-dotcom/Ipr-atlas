import sys; sys.path.insert(0, "/usr/local/lib/python3.13/site-packages"); import mpl_toolkits; mpl_toolkits.__path__.insert(0, "/usr/local/lib/python3.13/site-packages/mpl_toolkits")
import json, numpy as np, tifffile, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker
from matplotlib import font_manager as fm
from matplotlib.colors import LinearSegmentedColormap, LightSource
from matplotlib.patches import Polygon as MPoly, FancyBboxPatch
from matplotlib.lines import Line2D
from scipy.ndimage import zoom, binary_erosion

F = "/home/claude/ipr-atlas-design-suite/plugins/ipr_atlas_workspace/fontes/"
for f in ("Outfit-Bold.ttf", "Outfit-SemiBold.ttf", "Inter-Regular.ttf", "Inter-Medium.ttf", "Inter-SemiBold.ttf", "IBMPlexMono-Regular.ttf", "IBMPlexMono-Medium.ttf"):
    fm.fontManager.addfont(F + f)
TIT = "Outfit"; TXT = "Inter"; MONO = "IBM Plex Mono"
plt.rcParams.update({"font.family": TXT, "font.size": 9})
NOITE, LIMA, PAPEL, MUSGO, AZUL, LARANJA = "#14200F", "#94BE39", "#F4F2EB", "#404632", "#2F7FC1", "#E8833A"
MAR = "#76A3B8"; MARc = (118/255, 163/255, 184/255); COSTAc = (196/255, 224/255, 228/255)
S = "/mnt/user-data/uploads/ipr-atlas-design-suite/dist/ensaio/smiguel/"
O = "/mnt/user-data/outputs/smiguel/"
import os; os.makedirs(O, exist_ok=True)

d = np.load(S + "ilha.npz"); z = d["z"].astype(float); z[z < -9000] = np.nan; acc = d["acc"]; gt = d["gt"]
V = json.load(open(S + "vect.json")); R = json.load(open(S + "resumo.json"))
ny, nx = z.shape
ext = (gt[0], gt[0] + nx * gt[1], gt[3] + ny * gt[5], gt[3])
cor_bacia = {"A": "#E5484D", "B": "#E8833A", "C": "#C2569B", "D": "#7E6BD6"}


def aneis(g):
    co = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    return [ring for poly in co for ring in poly[:1]]


def faixa_alt(r):
    return ("do mar aos %d m" % r["z_max"]) if r["z_saida"] < 15 else ("dos %d aos %d m" % (r["z_saida"], r["z_max"]))


def relevo(zz, dx=25, ve=2.0):
    ls = LightSource(azdeg=315, altdeg=40)
    return ls.hillshade(np.nan_to_num(zz, nan=0), vert_exag=ve, dx=dx, dy=dx)


hip = LinearSegmentedColormap.from_list("hip", ["#dfe6cf", "#c7d3a8", "#aebb83", "#a49b6c", "#9b8569", "#8d7a6a", "#efece4"])

# ---------- 1. MAPA DA ILHA ----------
fig = plt.figure(figsize=(16.54, 9.4), dpi=150)
fig.patch.set_facecolor(MAR)
ax = fig.add_axes([0, 0, 1, 1]); ax.set_facecolor(MAR)
hs = relevo(z, ve=3)
zn = np.clip(z / 1000, 0, 1)
rgb = hip(zn)[..., :3]
rgb = rgb * (0.55 + 0.45 * hs[..., None])
from scipy.ndimage import distance_transform_edt
terra = np.nan_to_num(z, nan=0) > 0.5
DC = distance_transform_edt(~terra) * 25
fm_ = np.clip(1 - DC / 1400, 0, 1) ** 1.6
marim = np.array(MARc) + (np.array(COSTAc) - np.array(MARc)) * fm_[..., None]
rgb = np.where(terra[..., None], rgb, marim)
img = np.dstack([rgb, np.ones(z.shape)])
ax.imshow(img, extent=ext, interpolation="bilinear", zorder=1)
# linhas de água por acumulação
for th, lw, al in ((400, 0.35, .45), (2500, 0.8, .7), (15000, 1.4, .85)):
    m = (acc >= th) & ~np.isnan(z)
    yy, xx = np.nonzero(m)
    ax.scatter(gt[0] + (xx + .5) * gt[1], gt[3] + (yy + .5) * gt[5], s=lw * 0.9, c=AZUL, alpha=al, linewidths=0, zorder=2)
ax.contour(np.nan_to_num(z, nan=-10), levels=[0.5], colors=["#2d4a52"], linewidths=0.8, extent=ext, origin="upper", zorder=3)
for b in V["bacias"]:
    s = b["p"]["id"]
    for r in aneis(b["g"]):
        ax.add_patch(MPoly(r, closed=True, fc=cor_bacia[s], ec=cor_bacia[s], lw=1.6, alpha=.30, zorder=4))
        ax.add_patch(MPoly(r, closed=True, fc="none", ec=cor_bacia[s], lw=1.6, zorder=5))
for c in V["canais"]:
    xy = np.array(c["g"]["coordinates"]); ax.plot(xy[:, 0], xy[:, 1], color="#0b4f8a", lw=1.6, zorder=6)
for p in V["sitios"]:
    s = p["p"]["id"]; x, y = p["g"]["coordinates"]
    ax.scatter([x], [y], s=150, c=NOITE, edgecolors=PAPEL, linewidths=1.6, zorder=8)
    ax.text(x, y, s, color=PAPEL, ha="center", va="center", fontsize=8.5, fontfamily=TIT, fontweight="bold", zorder=9)
# estação do IPMA em Nordeste (aprox.)
xn, yn = 663101.9, 4188760.4   # Nordeste (vila), EPSG:5015
ax.scatter([xn], [yn], marker="^", s=90, c=AZUL, edgecolors=PAPEL, linewidths=1.2, zorder=8)
ax.annotate("Nordeste · estação do IPMA\n250 mm em 24 h", (xn, yn), xytext=(-150, 18), textcoords="offset points", fontsize=8, color=NOITE, fontfamily=TXT,
            bbox=dict(boxstyle="round,pad=0.3", fc=PAPEL, ec=AZUL, lw=.8))
# etiquetas das bacias
desl = {"A": (-150, -95), "B": (40, -110), "C": (-40, 70), "D": (-210, -90)}
for s, (dx, dy) in desl.items():
    r = R[s]; x, y = r["saida"]
    txt = "%s  %s\n%s ha a montante · %s\n%s" % (s, r["nome"], f"{r['ha']:.0f}".replace(".", ","), faixa_alt(r), r["o_que"])
    ax.annotate(txt, (x, y), xytext=(dx, dy), textcoords="offset points", fontsize=8, color=NOITE, ha="left",
                bbox=dict(boxstyle="round,pad=0.45", fc="white", ec=cor_bacia[s], lw=1.2),
                arrowprops=dict(arrowstyle="-", color=cor_bacia[s], lw=1))
cxm = (ext[0] + ext[1]) / 2; ax.set_xlim(cxm - 37000, cxm + 37000); ax.set_ylim(ext[2] - 9500, ext[2] - 9500 + 74000 * 9.4 / 16.54); ax.set_aspect("equal"); ax.axis("off")
# escala
x0 = ext[0] + 3000; y0 = ext[2] + 600
for i, cor in enumerate((NOITE, "white", NOITE, "white")):
    ax.add_patch(plt.Rectangle((x0 + i * 1250, y0), 1250, 250, fc=cor, ec=NOITE, lw=.6, zorder=10))
for v in (0, 2.5, 5):
    ax.text(x0 + v * 1000, y0 + 500, ("%g" % v).replace(".", ","), ha="center", fontsize=7.5, fontfamily=MONO, color=NOITE, zorder=10)
ax.text(x0 + 5400, y0 + 500, "km", fontsize=7.5, fontfamily=MONO, color=NOITE)
ax.annotate("N", (ext[1] - 4200, ext[3] - 3200), fontsize=13, fontfamily=TIT, fontweight="bold", ha="center", color=NOITE)
ax.annotate("", (ext[1] - 4200, ext[3] - 2300), (ext[1] - 4200, ext[3] - 4200), arrowprops=dict(arrowstyle="-|>", color=NOITE, lw=1.4))
# títulos
from matplotlib.patches import Rectangle
fig.patches.append(Rectangle((0, 0.835), 1, 0.165, transform=fig.transFigure, fc=PAPEL, alpha=.9, zorder=0))
fig.patches.append(Rectangle((0, 0), 1, 0.085, transform=fig.transFigure, fc=PAPEL, alpha=.9, zorder=0))
fig.text(0.03, 0.925, "São Miguel, 5 de Dezembro de 2026: de onde veio a água", fontsize=24, fontfamily=TIT, fontweight="bold", color=NOITE)
fig.text(0.03, 0.885, "Bacias a montante de quatro locais com enxurradas e derrocadas, traçadas pelo relevo. Cada mancha é toda a área cuja chuva escorre para esse ponto.",
         fontsize=11, color=MUSGO)
fig.text(0.03, 0.852, "Linhas de água calculadas pelo IPR sobre o modelo de superfície Copernicus GLO-30 (30 m). Locais pelas notícias da Lusa de 5/12/2026; em Água de Pau (B) a notícia não diz a rua e o ponto é aproximado.",
         fontsize=8.5, color=MUSGO)
leg = [Line2D([], [], marker="s", ls="", ms=10, mfc=c, mec=c, alpha=.6, label=l) for c, l in ((cor_bacia["A"], "A · Santa Cruz, Lagoa"), (cor_bacia["B"], "B · Água de Pau, Lagoa (aprox.)"), (cor_bacia["C"], "C · Porto Formoso, Ribeira Grande"), (cor_bacia["D"], "D · Fajã do Calhau, Povoação"))]
leg += [Line2D([], [], color="#0b4f8a", lw=1.6, label="caminho principal da água"), Line2D([], [], color=AZUL, lw=1, label="linhas de água (relevo)")]
fig.legend(handles=leg, loc="lower left", bbox_to_anchor=(0.03, 0.025), ncol=3, frameon=False, fontsize=8.5)
fig.text(0.97, 0.035, "IPR · Instituto de Planeamento Regenerativo · regenerativo.pt", ha="right", fontsize=8.5, fontfamily=MONO, color=MUSGO)
fig.text(0.97, 0.018, "Relevo: Copernicus GLO-30 © DLR, Airbus (ESA). Chuva: estação IPMA de Nordeste, via Lusometeo. Cálculo e mapa: IPR, 5/12/2026.", ha="right", fontsize=7, color=MUSGO)
fig.savefig(O + "01_mapa_ilha.png", dpi=150, facecolor=MAR); fig.savefig(O + "01_mapa_ilha.pdf", facecolor=MAR)
plt.close(fig)
print("mapa ok")

# ---------- 2. PERFIS ----------
fig, axs = plt.subplots(2, 2, figsize=(12, 7.2), dpi=150)
fig.patch.set_facecolor(PAPEL)
for ax, s in zip(axs.flat, "ABCD"):
    r = R[s]; dd = np.array(r["perfil"]["d"]) / 1000; zz = np.array(r["perfil"]["z"])
    ax.set_facecolor("white")
    ax.fill_between(dd, 0, zz, color=cor_bacia[s], alpha=.25, lw=0)
    ax.plot(dd, zz, color=cor_bacia[s], lw=2)
    ax.scatter([dd[-1]], [zz[-1]], s=60, c=NOITE, zorder=5)
    ax.annotate(r["nome"].split(" · ")[-1] if " · " in r["nome"] else r["nome"], (dd[-1], zz[-1]), xytext=(-8, 22), textcoords="offset points", ha="right", fontsize=8, color=NOITE, bbox=dict(boxstyle="round,pad=0.25", fc="white", ec="none", alpha=.9))
    gr = (zz[0] - zz[-1]) / max(dd[-1] * 1000, 1) * 100
    ax.set_title("%s · %s" % (s, r["nome"]), loc="left", fontsize=10, fontfamily=TIT, fontweight="bold", color=NOITE)
    ax.text(0.98, 0.95, "%s km de canal · %d m de desnível · %s %% de pendente média" % (f"{dd[-1]:.1f}".replace(".", ","), zz[0] - zz[-1], f"{gr:.0f}"),
            transform=ax.transAxes, ha="right", va="top", fontsize=8, fontfamily=MONO, color=MUSGO)
    ax.set_xlabel("distância ao longo do caminho da água (km)", fontsize=8); ax.set_ylabel("altitude (m)", fontsize=8)
    ax.set_ylim(0, max(zz) * 1.12); ax.set_xlim(0, dd[-1] * 1.02)
    for sp in ("top", "right"): ax.spines[sp].set_visible(False)
    ax.xaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, p: ("%g" % v).replace(".", ",")))
    ax.grid(axis="y", color="#e4e2d8", lw=.6)
fig.suptitle("Perfis do caminho da água, do cimo da bacia até ao local", x=0.06, ha="left", fontsize=16, fontfamily=TIT, fontweight="bold", color=NOITE)
fig.text(0.06, 0.012, "IPR · regenerativo.pt · relevo Copernicus GLO-30", fontsize=7.5, fontfamily=MONO, color=MUSGO)
fig.tight_layout(rect=(0.02, 0.03, 1, 0.94))
fig.savefig(O + "02_perfis.png", dpi=150, facecolor=PAPEL); plt.close(fig)
print("perfis ok")

# ---------- 3. VISTAS 3D ----------
from matplotlib import cm
from mpl_toolkits.mplot3d import Axes3D  # noqa
for b in V["bacias"]:
    s = b["p"]["id"]; r = R[s]
    im = tifffile.imread(S + "img_%s.tif" % s).astype(float) / 255.0
    # caixa da imagem = caixa da vista (o m3 gravou com margem); grelha do MDT nessa caixa
    rings = aneis(b["g"]); cs = np.vstack(rings)
    mg = max(300, 0.25 * max(np.ptp(cs[:, 0]), np.ptp(cs[:, 1])))
    xmn, xmx, ymn, ymx = cs[:, 0].min() - mg, cs[:, 0].max() + mg, cs[:, 1].min() - mg, cs[:, 1].max() + mg
    c0 = int((xmn - gt[0]) / gt[1]); c1 = int((xmx - gt[0]) / gt[1]) + 1
    r0 = int((ymx - gt[3]) / gt[5]); r1 = int((ymn - gt[3]) / gt[5]) + 1
    zs = z[r0:r1, c0:c1]; zs = np.where(np.isnan(zs), 0, zs)
    f = 3 if zs.shape[0] * zs.shape[1] < 60000 else 2
    zf = zoom(zs, f, order=1)
    ny2, nx2 = zf.shape
    xs = np.linspace(gt[0] + c0 * gt[1], gt[0] + c1 * gt[1], nx2); ys = np.linspace(gt[3] + r0 * gt[5], gt[3] + r1 * gt[5], ny2)
    X, Y = np.meshgrid(xs, ys)
    # imagem na mesma grelha
    iy = ((ymx - Y) / (ymx - ymn) * (im.shape[0] - 1)).clip(0, im.shape[0] - 1).astype(int)
    ix = ((X - xmn) / (xmx - xmn) * (im.shape[1] - 1)).clip(0, im.shape[1] - 1).astype(int)
    tex = im[iy, ix, :3]
    # bacia mais clara, fora desmaiada
    from matplotlib.path import Path
    dentro = np.zeros(X.shape, bool)
    for rg in rings:
        dentro |= Path(rg).contains_points(np.c_[X.ravel(), Y.ravel()]).reshape(X.shape)
    hsl = LightSource(azdeg=315, altdeg=35).hillshade(zf, vert_exag=1.5, dx=25 / f, dy=25 / f)
    tex = tex * (0.75 + 0.35 * hsl[..., None])
    tex = np.where(dentro[..., None], tex, tex * 0.45 + 0.55 * 0.93)
    tex = np.clip(tex, 0, 1)
    fig = plt.figure(figsize=(12, 8), dpi=150); fig.patch.set_facecolor(MAR)
    ax = fig.add_axes([-0.08, -0.02, 1.16, 0.96], projection="3d"); ax.set_facecolor(MAR)
    ax.plot_surface(X, Y, zf, facecolors=tex, rstride=1, cstride=1, linewidth=0, antialiased=False, shade=False)
    # contorno da bacia em cima do terreno
    for rg in rings:
        rg = np.asarray(rg)
        jj = ((rg[:, 0] - xs[0]) / (xs[1] - xs[0])).clip(0, nx2 - 1).astype(int); ii = ((rg[:, 1] - ys[0]) / (ys[1] - ys[0])).clip(0, ny2 - 1).astype(int)
        ax.plot(rg[:, 0], rg[:, 1], zf[ii, jj] + 6, color=LIMA, lw=2.2, zorder=10)
    for c in V["canais"]:
        if c["p"]["id"] != s: continue
        xy = np.array(c["g"]["coordinates"])
        jj = ((xy[:, 0] - xs[0]) / (xs[1] - xs[0])).clip(0, nx2 - 1).astype(int); ii = ((xy[:, 1] - ys[0]) / (ys[1] - ys[0])).clip(0, ny2 - 1).astype(int)
        ax.plot(xy[:, 0], xy[:, 1], zf[ii, jj] + 4, color="#3fa9f5", lw=2, zorder=11)
    x, y = r["saida"]; jj = int((x - xs[0]) / (xs[1] - xs[0])); ii = int((y - ys[0]) / (ys[1] - ys[0]))
    ax.scatter([x], [y], [zf[ii, jj] + 30], s=120, c=NOITE, edgecolors="white", linewidths=1.5, zorder=12, depthshade=False)
    ax.text(x, y, zf[ii, jj] + 120, s, color=NOITE, fontsize=12, fontfamily=TIT, fontweight="bold", zorder=13)
    rel = np.nanmax(zf) - np.nanmin(zf)
    ax.set_box_aspect((np.ptp(xs), np.ptp(ys), rel * 2.0), zoom=1.45)
    ax.view_init(elev=36, azim=-120 if s in "AB" else -60)
    ax.set_axis_off()
    fig.text(0.04, 0.93, "%s · %s" % (s, r["nome"]), fontsize=18, fontfamily=TIT, fontweight="bold", color=NOITE)
    fig.text(0.04, 0.895, "%s ha drenam para este ponto · %s · %s %% da bacia com declive acima de 30 %%" % (f"{r['ha']:.0f}", faixa_alt(r), f"{r['pct_30']:.0f}"),
             fontsize=10.5, color=MUSGO)
    fig.text(0.04, 0.03, "Contorno verde: bacia a montante. Azul: caminho principal da água. Relevo exagerado 2×. Imagem: Esri World Imagery. Relevo: Copernicus GLO-30. IPR · regenerativo.pt",
             fontsize=7.5, color=MUSGO)
    fig.savefig(O + "03_3d_%s.png" % s, dpi=150, facecolor=MAR); plt.close(fig)
    print("3d", s)
