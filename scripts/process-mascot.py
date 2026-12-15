"""Prepara os assets do mascote para a hero.

- recorta a silhueta usando o contorno branco fino que a renderização traz em volta
  do corpo (é bem mais preciso que separar "corpo escuro x fundo cinza", porque as
  bordas iluminadas do corpo têm o mesmo tom do fundo)
- suaviza o contorno (gaussiana + rampa curta) para borda lisa e antisserrilhada
- limpa a franja clara da borda (cor puxada de dentro do corpo)
- apaga os olhos "pintados" (sombreado suave do visor + granulação) para que
  sejam redesenhados em SVG
- pose "peek": corta reto na linha do parapeito — a base da imagem é a dobra
- salva em public/mascot/*.png + public/mascot/mascot.json (dimensões e olhos em px finais)

Uso: python scripts/process-mascot.py
"""

import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets"
OUT = ROOT / "public" / "mascot"
OUT.mkdir(parents=True, exist_ok=True)

BASE = "Gemini_Generated_Image_lv2b8ulv2b8ulv2b"
# ROIs dos olhos em px da imagem original (x0, y0, x1, y1)
POSES = {
    "peek": dict(
        file=f"{BASE}.png",
        eyes={"left": (830, 1370, 1020, 1640), "right": (1205, 1370, 1385, 1630)},
        cut=1867,  # 1ª linha do parapeito (tudo dali pra baixo é descartado)
    ),
    "jump": dict(
        file=f"{BASE} (2).png",
        eyes={"left": (870, 825, 1030, 1010), "right": (1135, 785, 1285, 960)},
        cut=None,
    ),
}

LINE_T = 188  # contorno branco (fundo fica abaixo de ~180)
DARK_T = 95  # corpo na sombra (fundo nunca chega aqui)
EDGE_SIGMA = 1.8  # suavização do contorno (px da imagem original)
TARGET_W = 1100


# ------------------------------------------------------------------ utilitários


def grow(mask: np.ndarray) -> np.ndarray:
    g = mask.copy()
    g[1:, :] |= mask[:-1, :]
    g[:-1, :] |= mask[1:, :]
    g[:, 1:] |= mask[:, :-1]
    g[:, :-1] |= mask[:, 1:]
    return g


def dilate(mask: np.ndarray, r: int) -> np.ndarray:
    for _ in range(r):
        mask = grow(mask)
    return mask


def erode(mask: np.ndarray, r: int) -> np.ndarray:
    return ~dilate(~mask, r)


def flood(seed: np.ndarray, allowed: np.ndarray) -> np.ndarray:
    region = seed & allowed
    while True:
        prev = region.sum()
        for _ in range(40):
            region = grow(region) & allowed
        if region.sum() == prev:
            return region


def gaussian(img: np.ndarray, sigma: float) -> np.ndarray:
    """Blur gaussiano separável com borda replicada (aceita HxW ou HxWxC)."""
    r = max(1, int(np.ceil(sigma * 3)))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    out = img.astype(np.float64)
    for axis in (0, 1):
        pad = [(0, 0)] * out.ndim
        pad[axis] = (r, r)
        p = np.pad(out, pad, mode="edge")
        acc = np.zeros_like(out)
        n = out.shape[axis]
        for i, w in enumerate(k):
            acc += w * np.take(p, np.arange(i, i + n), axis=axis)
        out = acc
    return out


def jacobi(img: np.ndarray, m: np.ndarray, iters: int) -> np.ndarray:
    cur = img.copy()
    for _ in range(iters):
        p = np.pad(cur, ((1, 1), (1, 1), (0, 0)), mode="edge")
        avg = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
        cur[m] = avg[m]
    return cur


def harmonic_fill(img: np.ndarray, m: np.ndarray, f: int = 4) -> np.ndarray:
    """Preenche m com a solução de Laplace (casa exatamente com a borda, sem
    "fantasma"); resolve primeiro em 1/f da resolução pra convergir no centro."""
    H, W, C = img.shape
    h, w = H // f, W // f
    small = img[: h * f, : w * f].reshape(h, f, w, f, C).mean((1, 3))
    ms = m[: h * f, : w * f].reshape(h, f, w, f).any((1, 3))
    small[ms] = small[~ms].mean(0)
    small = jacobi(small, ms, 800)
    up = np.repeat(np.repeat(small, f, 0), f, 1)
    up = np.pad(up, ((0, H - h * f), (0, W - w * f), (0, 0)), mode="edge")
    cur = img.copy()
    cur[m] = gaussian(up, f)[m]
    return jacobi(cur, m, 500)


def fill_eyes(rgb: np.ndarray, holes: np.ndarray) -> np.ndarray:
    """Apaga os olhos pintados: sombreado do visor interpolado a partir da borda
    + granulação sintética com a intensidade local do material."""
    ys, xs = np.where(holes)
    pad = 60
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, rgb.shape[0])
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, rgb.shape[1])
    crop = rgb[y0:y1, x0:x1]
    m = holes[y0:y1, x0:x1]

    shade = harmonic_fill(crop, m)

    # granulação: amplitude local medida fora dos olhos e estendida pra dentro
    lum = crop.mean(2)
    known = (~dilate(m, 3)).astype(np.float64)
    hp = lum - gaussian(lum, 3)
    var = gaussian(hp**2 * known, 12) / np.maximum(gaussian(known, 12), 1e-9)
    amp = harmonic_fill(np.sqrt(var)[..., None], m)[..., 0]
    rng = np.random.default_rng(7)
    noise = gaussian(rng.normal(0, 1, m.shape), 1.2)
    noise = noise - gaussian(noise, 3)
    noise /= noise.std() or 1

    out = rgb.copy()
    fill = shade + (noise * amp)[..., None]
    out[y0:y1, x0:x1][m] = fill[m]
    return out


# ------------------------------------------------------------------ pipeline


def body_mask(lum: np.ndarray, eyes: dict) -> np.ndarray:
    """Tudo que está dentro do contorno branco e ligado ao visor."""
    line = dilate(lum > LINE_T, 1)
    seed = np.zeros_like(line)
    seed[0, :] = seed[:, 0] = seed[:, -1] = True  # base não: na pose peek ela corta o corpo
    # onde o contorno falha (ex.: sola do pé, na sombra) o corpo é bem escuro e o
    # fundo nunca fica abaixo de ~135 — então o escuro também segura o preenchimento
    outside = flood(seed, ~line & (lum > DARK_T))
    # sai só a faixa clara ligada ao fundo (contorno + brilho em volta);
    # os olhos são "ilhas" claras dentro do visor e ficam
    outline = flood(line & grow(outside), line)
    inside = ~outside & ~outline
    (lx0, ly0, _, _), (_, _, rx1, ry1) = eyes["left"], eyes["right"]
    vis = np.zeros_like(inside)
    vis[ly0:ry1, lx0:rx1] = True
    body = flood(vis & inside, inside)
    # o contorno foi engordado 1px pra fechar falhas: devolve esse 1px ao corpo
    body = dilate(body, 1) & ~outside
    # tapa buracos internos (brilho que encostou no contorno etc.)
    return ~flood(seed, ~body)


def process(name: str, cfg: dict) -> dict:
    rgb = np.asarray(Image.open(SRC / cfg["file"]).convert("RGB")).astype(np.float64)
    if cfg["cut"]:
        rgb = rgb[: cfg["cut"]]
    lum = rgb.mean(2)
    body = body_mask(lum, cfg["eyes"])
    assert body.mean() > 0.1, f"{name}: contorno vazou, máscara quase vazia"

    # --- olhos: geometria + apagar só a elipse de cada olho
    eyes = []
    for side, (x0, y0, x1, y1) in cfg["eyes"].items():
        roi = np.zeros_like(body)
        roi[y0:y1, x0:x1] = True
        ey, ex = np.where(roi & (lum > 150))
        eyes.append(dict(side=side, x0=ex.min(), x1=ex.max(), y0=ey.min(), y1=ey.max()))
    yy, xx = np.ogrid[: lum.shape[0], : lum.shape[1]]
    holes = np.zeros_like(body)
    for e in eyes:
        cx, cy = (e["x0"] + e["x1"]) / 2, (e["y0"] + e["y1"]) / 2
        rx, ry = (e["x1"] - e["x0"]) / 2 + 12, (e["y1"] - e["y0"]) / 2 + 12
        holes |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    rgb = fill_eyes(rgb, holes)

    # --- borda: tira a franja clara puxando a cor de ~4px pra dentro
    # (a faixa fica a no máx. 7px do interior; a gaussiana alcança 9px)
    inner = erode(body, 4)
    w = gaussian(inner.astype(np.float64), 3.0)
    avg = gaussian(rgb * inner[..., None], 3.0) / np.maximum(w, 1e-9)[..., None]
    band = dilate(body, 3) & ~inner
    rgb[band] = np.minimum(rgb[band], avg[band])

    # --- alpha: contorno suavizado + rampa de ~1,5px (antisserrilhado)
    soft = gaussian(body.astype(np.float64), EDGE_SIGMA)
    slope = 1 / (EDGE_SIGMA * np.sqrt(2 * np.pi))
    alpha = np.clip((soft - 0.5) / (slope * 1.5) + 0.5, 0, 1)

    rgba = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).round().astype(np.uint8)
    img = Image.fromarray(rgba, "RGBA")

    bx0, by0, bx1, by1 = Image.fromarray((alpha > 0.03).astype(np.uint8) * 255).getbbox()
    pad = 6
    bx0, by0 = max(bx0 - pad, 0), max(by0 - pad, 0)
    bx1 = min(bx1 + pad, img.width)
    by1 = img.height if cfg["cut"] else min(by1 + pad, img.height)  # peek: base = corte
    img = img.crop((bx0, by0, bx1, by1))
    scale = TARGET_W / img.width
    # redimensiona em alpha pré-multiplicado (evita halo escuro/claro na borda)
    img = img.convert("RGBa").resize((TARGET_W, round(img.height * scale)), Image.LANCZOS).convert("RGBA")
    img.save(OUT / f"{name}.png", optimize=True)

    eye_geo = [
        dict(
            side=e["side"],
            cx=round(float((e["x0"] + e["x1"]) / 2 - bx0) * scale, 1),
            cy=round(float((e["y0"] + e["y1"]) / 2 - by0) * scale, 1),
            rx=round(float(e["x1"] - e["x0"]) / 2 * scale, 1),
            ry=round(float(e["y1"] - e["y0"]) / 2 * scale, 1),
        )
        for e in eyes
    ]
    return dict(width=img.width, height=img.height, eyes=eye_geo)


def main() -> None:
    meta = {name: process(name, cfg) for name, cfg in POSES.items()}
    # largura da pose "pulo" relativa à "peek" para o visor ficar do mesmo tamanho
    def eye_frac(p: dict) -> float:
        return sum(e["rx"] for e in p["eyes"]) / len(p["eyes"]) / p["width"]

    meta["jumpScale"] = round(eye_frac(meta["peek"]) / eye_frac(meta["jump"]), 3)
    (OUT / "mascot.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
