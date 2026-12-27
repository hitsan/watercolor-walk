"""360°画像の左右の継ぎ目の周りだけをColabで描き直し、候補をout/seam/に取得する。

使い方: python scripts/fix_seam.py images/harbor.png images/market.png
描き直しの強さごとに1枚できる。強いほど段差は消えるが、元の絵から変わる。
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from generate import ROOT, SESSION, model_session, run_colab

STRENGTHS = [0.5, 0.7, 0.9]
HALF_WIDTH = 160  # 継ぎ目の左右それぞれ、描き直す列数
FULL_WIDTH = 96   # このうち、描き直した絵だけを使う列数。外側は元の絵へなじませる

REPAINT = """
from diffusers import StableDiffusionXLInpaintPipeline
from PIL import Image

if "inpaint" not in globals():
    pipe.remove_all_hooks()
    inpaint = StableDiffusionXLInpaintPipeline(**pipe.components)
    inpaint.enable_model_cpu_offload()

image = Image.open("/content/center.png").convert("RGB")
mask = Image.open("/content/mask.png").convert("L")
for strength in {strengths}:
    inpaint(
        build_prompt("{spot}"),
        negative_prompt=NEGATIVE,
        image=image,
        mask_image=mask,
        width=image.width,
        height=image.height,
        strength=strength,
        num_inference_steps=30,
        guidance_scale=6.0,
        generator=torch.Generator("cpu").manual_seed(1),
    ).images[0].save(f"/content/seam-{{strength}}.png")
"""


def center_seam(pano):
    return np.roll(pano, pano.shape[1] // 2, axis=1)


def blend_weight(width):
    """継ぎ目を中央に置いた絵の各列で、描き直した絵を使う割合。"""
    distance = np.abs(np.arange(width) - (width - 1) / 2)
    return np.clip((HALF_WIDTH - distance) / (HALF_WIDTH - FULL_WIDTH), 0, 1)


def repaint_mask(size):
    width, height = size
    row = np.where(blend_weight(width) > 0, 255, 0).astype(np.uint8)
    return Image.fromarray(np.tile(row, (height, 1)))


def merge(pano, repainted):
    """中央に継ぎ目を置いて描き直した絵を、元の絵の継ぎ目の周りにだけ重ねる。"""
    weight = blend_weight(pano.shape[1])[None, :, None]
    mixed = center_seam(pano) * (1 - weight) + repainted * weight
    return np.roll(mixed.round().astype(np.uint8), -(pano.shape[1] // 2), axis=1)


def fix(paths, strengths, out, colab=run_colab):
    work = out / "work"
    work.mkdir(parents=True, exist_ok=True)
    with model_session(colab) as run:
        for path in paths:
            pano = np.asarray(Image.open(path).convert("RGB"))
            center = Image.fromarray(center_seam(pano))
            center.save(work / "center.png")
            repaint_mask(center.size).save(work / "mask.png")
            for name in ["center.png", "mask.png"]:
                colab("upload", "-s", SESSION, str(work / name), f"/content/{name}")

            spot = path.stem.split("-")[0]
            run(REPAINT.format(spot=spot, strengths=strengths))
            for strength in strengths:
                got = work / f"{path.stem}-{strength}.png"
                colab("download", "-s", SESSION, f"/content/seam-{strength}.png", str(got))
                repainted = np.asarray(Image.open(got).convert("RGB"))
                Image.fromarray(merge(pano, repainted)).save(out / got.name)


if __name__ == "__main__":
    if not sys.argv[1:]:
        sys.exit(__doc__)
    fix([Path(p) for p in sys.argv[1:]], STRENGTHS, ROOT / "out" / "seam")
